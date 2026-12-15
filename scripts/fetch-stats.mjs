// Pulls Mahmoud's real numbers from the GitHub API into stats.json.
//
//   node scripts/fetch-stats.mjs
//
// Works unauthenticated, but a token raises the rate limit a lot. In GitHub
// Actions the workflow passes GITHUB_TOKEN in. Nothing is written to stats.json
// unless every number came back, so a failed run leaves the last good file.

import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(readFileSync(join(ROOT, "config.json"), "utf8"));
const LOGIN = config.handle;
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";

const headers = { Accept: "application/vnd.github+json", "User-Agent": "profile-readme" };
if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;

async function api(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${path} -> ${res.status} ${res.statusText}`);
  return res.json();
}

// GitHub only serves the contribution calendar as HTML, so read it from there.
async function contributions() {
  const res = await fetch(`https://github.com/users/${LOGIN}/contributions`, {
    headers: { "User-Agent": "profile-readme" },
  });
  if (!res.ok) throw new Error(`contributions -> ${res.status}`);
  const html = await res.text();

  const tips = new Map();
  for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g)) {
    tips.set(m[1], m[2].replace(/<[^>]+>/g, "").trim());
  }

  const days = [];
  for (const m of html.matchAll(/<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="([^"]+)"[^>]*data-level="(\d)"/g)) {
    const [, date, id] = m;
    const tip = tips.get(id) || "";
    const count = /^(No|\d+)\s+contribution/.exec(tip);
    const n = !count || count[1] === "No" ? 0 : Number(count[1]);
    days.push({ date, n });
  }
  if (!days.length) throw new Error("contribution calendar came back empty");

  days.sort((a, b) => a.date.localeCompare(b.date));
  const total = days.reduce((s, d) => s + d.n, 0);
  const active = days.filter((d) => d.n > 0).length;

  let best = 0, run = 0, bestEnd = null;
  for (const d of days) {
    if (d.n > 0) {
      run++;
      if (run > best) { best = run; bestEnd = d.date; }
    } else run = 0;
  }
  let streakRange = "";
  if (bestEnd) {
    const end = new Date(bestEnd + "T00:00:00Z");
    const start = new Date(end.getTime() - (best - 1) * 86400000);
    const fmt = (dt) => `${dt.getUTCDate()} ${dt.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}`;
    streakRange = best === 1 ? fmt(end) : `${fmt(start)}-${fmt(end)}`;
  }

  return { total, active, longest: best, streakRange, first: days[0]?.date, last: days[days.length - 1]?.date };
}

async function main() {
  const user = await api(`/users/${LOGIN}`);
  const commits = await api(`/search/commits?q=author:${LOGIN}&per_page=1`);
  const prs = await api(`/search/issues?q=author:${LOGIN}+type:pr&per_page=1`);
  const repos = await api(`/users/${LOGIN}/repos?per_page=100&sort=pushed`);
  const contrib = await contributions();

  const languages = {};
  for (const repo of repos) {
    if (repo.fork) continue;
    const langs = await api(`/repos/${LOGIN}/${repo.name}/languages`);
    for (const [name, bytes] of Object.entries(langs)) {
      languages[name] = (languages[name] || 0) + bytes;
    }
  }

  const stats = {
    generated_at: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
    account: LOGIN,
    commits: commits.total_count,
    pull_requests: prs.total_count,
    public_repos: user.public_repos,
    contributions: contrib.total,
    active_days: contrib.active,
    longest_streak: contrib.longest,
    longest_streak_range: contrib.streakRange,
    followers: user.followers,
    stars: repos.reduce((s, r) => s + r.stargazers_count, 0),
    account_since: new Date(user.created_at).toLocaleString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }),
    languages,
  };

  writeFileSync(join(ROOT, "stats.json"), JSON.stringify(stats, null, 2) + "\n");
  console.log(
    `${stats.commits} commits, ${stats.public_repos} repos, ${stats.pull_requests} PRs, ` +
      `${stats.contributions} contributions, ${Object.keys(languages).length} languages`
  );
}

main().catch((err) => {
  console.error("fetch-stats failed:", err.message);
  process.exit(1);
});
