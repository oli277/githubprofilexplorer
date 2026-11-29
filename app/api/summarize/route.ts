import { streamText } from "ai";
import { google } from "@ai-sdk/google";
import { unstable_cache } from "next/cache";
import type { User, Repo } from "@/lib/types";
import {
  fetchUser,
  fetchAllRepos,
  getUserUrl,
  getRepoUrl,
} from "@/lib/getQueryParams";
import { buildProfileContext } from "@/lib/buildProfileContext";
import { SYSTEM_PROMPT, buildPrompt } from "@/lib/profilePrompt";

export const maxDuration = 300;

const LOGIN_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

const SUMMARY_ERROR_SENTINEL =
  "\n\n[SUMMARY_ERROR] The summary could not be completed. Please try again.";


const getCachedUser = unstable_cache(
  async (login: string) =>
    fetchUser({ userUrl: getUserUrl({ query: login }) }),
  ["github-profile-user"],
  { revalidate: 300 },
);

const getCachedRepos = unstable_cache(
  async (login: string) =>
    fetchAllRepos({ reposUrl: getRepoUrl({ query: login }) }),
  ["github-profile-repos"],
  { revalidate: 300 },
);

function jsonError(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`Timed out after ${ms}ms`)),
      ms,
    );
  });

  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  }) as Promise<T>;
}

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 10;

const rateBuckets = new Map<
  string,
  { count: number; resetAt: number }
>();

function checkRateLimit(ip: string) {
  const now = Date.now();

  if (rateBuckets.size > 10_000) {
    for (const [key, bucket] of rateBuckets) {
      if (bucket.resetAt <= now) rateBuckets.delete(key);
    }
  }

  const bucket = rateBuckets.get(ip);

  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { ok: true as const };
  }

  if (bucket.count >= RATE_MAX) {
    return {
      ok: false as const,
      retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return { ok: true as const };
}

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  const limited = checkRateLimit(ip);
  if (!limited.ok) {
    return new Response(
      JSON.stringify({
        error: "Too many requests. Please wait a minute and try again.",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(limited.retryAfter),
        },
      },
    );
  }

  const contentType = req.headers.get("content-type") ?? "";
  if (contentType && !contentType.toLowerCase().includes("application/json")) {
    return jsonError(415, "Expected application/json.");
  }

  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (contentLength > 10_000) {
    return jsonError(413, "Request body too large.");
  }

  const body = await req.json().catch(() => null);
  const login = body?.login;

  if (typeof login !== "string" || !LOGIN_RE.test(login)) {
    return jsonError(400, "Invalid GitHub username.");
  }

  let user: User | null;
  let repos: Repo[];

  try {
    user = await getCachedUser(login);

    repos = user
      ? await withTimeout(getCachedRepos(login), 20_000)
      : [];
  } catch (error) {
    console.error("GitHub fetch failed:", error);
    return jsonError(
      502,
      "Couldn't load GitHub data. Please try again shortly.",
    );
  }

  if (!user) {
    return jsonError(404, `No GitHub user found for "${login}".`);
  }

  if (repos.length === 0) {
    return jsonError(422, "This user has no public repositories to analyze.");
  }

  const result = streamText({

    model: google("gemini-3.5-flash"),
    system: SYSTEM_PROMPT,
    prompt: buildPrompt(buildProfileContext(user, repos)),
    maxOutputTokens: 3000,
    maxRetries: 2,
    abortSignal: req.signal,
    providerOptions: {
      google: {
        thinkingConfig: {
          thinkingLevel: "low",
        },
      },
    },
    onError: ({ error }) => {
      console.error("Profile analysis stream error:", error);
    },
  });

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of result.textStream) {
          controller.enqueue(encoder.encode(chunk));
        }
      } catch (error) {
        console.error("Profile analysis stream failed:", error);

        if (!req.signal.aborted) {
          try {
            controller.enqueue(
              encoder.encode(SUMMARY_ERROR_SENTINEL),
            );
          } catch {
          }
        }
      } finally {
        try {
          controller.close();
        } catch {
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}