import { streamText } from "ai";
import { google } from "@ai-sdk/google";
import type { User, Repo } from "@/lib/types";
import {
  fetchUser,
  fetchAllRepos,
  getUserUrl,
  getRepoUrl,
} from "@/lib/getQueryParams";
import { buildProfileContext } from "@/lib/buildProfileContext";
import { SYSTEM_PROMPT, buildPrompt } from "@/lib/profilePrompt";

export const maxDuration = 30; 

const LOGIN_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const login = body?.login;

  if (typeof login !== "string" || !LOGIN_RE.test(login)) {
    return Response.json({ error: "Invalid GitHub username." }, { status: 400 });
  }

  let user: User | null;
  let repos: Repo[];
  try {
    user = await fetchUser({ userUrl: getUserUrl({ query: login }) });
    repos = user ? await fetchAllRepos({ reposUrl: getRepoUrl({ query: login }) }) : [];
  } catch (error) {
    console.error("GitHub fetch failed:", error);
    return Response.json(
      { error: "Couldn't load GitHub data. Please try again shortly." },
      { status: 502 },
    );
  }

  if (!user) {
    return Response.json({ error: `No GitHub user found for "${login}".` }, { status: 404 });
  }
  if (repos.length === 0) {
    return Response.json(
      { error: "This user has no public repositories to analyze." },
      { status: 422 },
    );
  }

  const result = streamText({
    model: google("gemini-3.8-flash"),
    system: SYSTEM_PROMPT,
    prompt: buildPrompt(buildProfileContext(user, repos)),
    temperature: 0.5,
    maxOutputTokens: 1500,
    abortSignal: req.signal,
    providerOptions: {
      // check which values your installed SDK version accepts
      google: { thinkingConfig: { thinkingLevel: "low" } },
    },
    onError: ({ error }) => console.error("Profile analysis stream error:", error),
  });

  return result.toTextStreamResponse();
}