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
import { generateAiSummary, type SummaryResult } from "@/lib/generateAiSummary";
import { buildFallbackSummary } from "@/lib/fallbackSummary";
 
export const maxDuration = 120;

const LOGIN_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const MAX_BODY_CHARS = 10_000;
const SUMMARY_TTL_SECONDS =
  process.env.NODE_ENV === "development" ? 60 : 60 * 60 * 24;

const SUMMARY_CACHE_VERSION = "v1";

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
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms}ms`)), ms);
  });

  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 20;

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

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

const inFlight = new Map<string, Promise<SummaryResult>>();

function getAiSummary(
  login: string,
  user: User,
  repos: Repo[],
): Promise<SummaryResult> {
  const running = inFlight.get(login);
  if (running) return running;

  const cached = unstable_cache(
    () =>
      generateAiSummary({
        system: SYSTEM_PROMPT,
        prompt: buildPrompt(buildProfileContext(user, repos)),
      }),
    ["profile-ai-summary", SUMMARY_CACHE_VERSION, login],
    { revalidate: SUMMARY_TTL_SECONDS },
  );

  const promise = cached().finally(() => inFlight.delete(login));
  inFlight.set(login, promise);
  return promise;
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

  const raw = await req.text().catch(() => "");
  if (raw.length > MAX_BODY_CHARS) {
    return jsonError(413, "Request body too large.");
  }

  let body: unknown = null;
  try {
    body = JSON.parse(raw);
  } catch {
  }

  const loginInput = (body as { login?: unknown } | null)?.login;
  if (typeof loginInput !== "string" || !LOGIN_RE.test(loginInput)) {
    return jsonError(400, "Invalid GitHub username.");
  }

  const login = loginInput.toLowerCase();
  let user: User | null;
  let repos: Repo[];

  try {
    user = await withTimeout(getCachedUser(login), 15_000);

    repos = user ? await withTimeout(getCachedRepos(login), 20_000) : [];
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

  let text: string;
  let source: string;

  try {
    const result = await getAiSummary(login, user, repos);
    text = result.text;
    source = result.model;
  } catch (error) {
    console.error(
      "[summary] every AI model failed, sending the built-in summary:",
      error,
    );
    text = buildFallbackSummary(user, repos);
    source = "fallback";
  }

  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Summary-Source": source,
    },
  });
}