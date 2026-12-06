import type { User, Repo } from "@/lib/types";

type LooseUser = {
  login?: string;
  name?: string | null;
  bio?: string | null;
  followers?: number;
  created_at?: string;
};

type LooseRepo = {
  name?: string;
  description?: string | null;
  language?: string | null;
  stargazers_count?: number;
  fork?: boolean;
  archived?: boolean;
  pushed_at?: string | null;
};
 
const DAY_MS = 24 * 60 * 60 * 1000;

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function clip(text: string, max: number) {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 3).trimEnd()}...` : flat;
}

function agoText(timestamp: number) {
  const days = Math.max(0, Math.floor((Date.now() - timestamp) / DAY_MS));
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 60) return `${days} days ago`;
  if (days < 730) return `${Math.round(days / 30)} months ago`;
  return `${Math.round(days / 365)} years ago`;
}

function pushedAt(repo: LooseRepo) {
  return (repo.pushed_at ? Date.parse(repo.pushed_at) : 0) || 0;
}

export function buildFallbackSummary(user: User, repos: Repo[]): string {
  const u = user as unknown as LooseUser;
  const all = repos as unknown as LooseRepo[];

  const original = all.filter((r) => !r.fork);
  const forks = all.length - original.length;
  const archived = all.filter((r) => r.archived).length;
  const focus = original.length > 0 ? original : all; 

  const name = u.name?.trim() || u.login || "This developer";
  const handle = u.login ? ` (@${u.login})` : "";

  let intro = `${name}${handle} has ${plural(all.length, "public repository", "public repositories")} on GitHub`;
  const created = u.created_at ? Date.parse(u.created_at) : NaN;
  if (Number.isFinite(created)) {
    const years = Math.floor((Date.now() - created) / (365.25 * DAY_MS));
    intro +=
      years >= 1
        ? ` and has been a member for about ${plural(years, "year", "years")}`
        : " and joined less than a year ago";
  }

  const sentences = [`${intro}.`];

  const parts = [plural(original.length, "original project", "original projects")];
  if (forks > 0) parts.push(plural(forks, "fork", "forks"));
  if (archived > 0) parts.push(`${archived} archived`);
  sentences.push(`That includes ${parts.join(", ")}.`);

  const totalStars = original.reduce((sum, r) => sum + (r.stargazers_count ?? 0), 0);
  if (totalStars > 0) {
    sentences.push(`Their original projects have earned ${plural(totalStars, "star", "stars")} in total.`);
  }
  if (typeof u.followers === "number") {
    sentences.push(`They have ${plural(u.followers, "follower", "followers")}.`);
  }
  if (u.bio?.trim()) {
    sentences.push(`Their bio reads: "${clip(u.bio, 160)}"`);
  }

  const counts = new Map<string, number>();
  for (const r of focus) {
    if (r.language) counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
  }
  const topLanguages = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([language, n]) => `${language} (${plural(n, "repo", "repos")})`);

  const languageText =
    topLanguages.length > 0
      ? `Most-used languages: ${topLanguages.join(", ")}.`
      : "No primary language is listed on these repositories.";

  const standout = [...focus]
    .sort(
      (a, b) =>
        (b.stargazers_count ?? 0) - (a.stargazers_count ?? 0) ||
        pushedAt(b) - pushedAt(a),
    )
    .slice(0, 3)
    .map((r) => {
      const stars = r.stargazers_count ?? 0;
      const bits = [stars > 0 ? `${stars} stars` : "", r.language ?? ""]
        .filter(Boolean)
        .join(", ");
      const description = r.description ? ` - ${clip(r.description, 110)}` : "";
      return `- **${r.name ?? "Unnamed repository"}**${bits ? ` (${bits})` : ""}${description}`;
    });

  const pushes = all.map(pushedAt).filter((t) => t > 0);
  const lastPush = pushes.length > 0 ? Math.max(...pushes) : 0;
  const recent = pushes.filter((t) => Date.now() - t < 90 * DAY_MS).length;
  const activityText =
    lastPush > 0
      ? `Latest push: ${agoText(lastPush)}. ${plural(recent, "repository was", "repositories were")} updated in the last 90 days.`
      : "";

  return [
    "## Overview",
    sentences.join(" "),
    "## Tech stack",
    languageText,
    ...(standout.length > 0 ? ["## Standout repositories", standout.join("\n")] : []),
    ...(activityText ? ["## Activity", activityText] : []),
    "---",
    "*This is a quick summary built directly from public GitHub data. The full AI-written analysis is temporarily unavailable - please try again in a few minutes.*",
  ].join("\n\n");
}