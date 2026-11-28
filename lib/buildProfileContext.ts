import type { User, Repo, ProfileContext } from "@/lib/types";

const DAY_MS = 1000 * 60 * 60 * 24;

function topN(items: (string | null | undefined)[], n: number): string[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (!item) continue;
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([key]) => key);
}

const time = (iso: string | null | undefined) => Date.parse(iso ?? "") || 0;

export function buildProfileContext(user: User, repos: Repo[]): ProfileContext {
  const now = Date.now();
  const originals = repos.filter((r) => !r.fork);
  const lastPush = repos.reduce((max, r) => Math.max(max, time(r.pushed_at)), 0);

  return {
    login: user.login,
    name: user.name,
    type: user.type,
    bio: user.bio?.slice(0, 200) ?? null,
    followers: user.followers,
    location: user.location,
    company: user.company,
    blog: user.blog,
    accountAgeYears: +((now - time(user.created_at)) / (DAY_MS * 365)).toFixed(1),
    repoCounts: {
      original: originals.length,
      forks: repos.length - originals.length,
      archived: repos.filter((r) => r.archived).length,
    },
    // originals only, so forks don't skew the picture
    topLanguages: topN(originals.map((r) => r.language), 5),
    topTopics: topN(originals.flatMap((r) => r.topics ?? []), 8),
    daysSinceLastPush: lastPush ? Math.floor((now - lastPush) / DAY_MS) : null,
    topRepos: [...originals]
      .sort(
        (a, b) =>
          b.stargazers_count - a.stargazers_count ||
          time(b.pushed_at) - time(a.pushed_at),
      )
      .slice(0, 5)
      .map((r) => ({
        name: r.name,
        description: r.description?.slice(0, 160) ?? null,
        stars: r.stargazers_count,
        language: r.language,
      })),
  };
}