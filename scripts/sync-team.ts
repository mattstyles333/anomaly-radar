import { createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import type { BuilderStats, TeamStats } from "../src/data/types";
import catalog from "../src/data/generated.json";

const day = 86_400_000;
const windowDays = 90;
const generatedAt = new Date().toISOString();
const today = generatedAt.slice(0, 10);
const end = Date.parse(today) + day;
const start = end - 182 * day;
const date = (time: number) => new Date(time).toISOString().slice(0, 10);
const cache = `research/academy/.cache/team/${today}`;
mkdirSync(cache, { recursive: true });

// One shared search budget across REST and GraphQL. Cache a day's snapshot
// so a failed sync can resume without spending the same requests again.
let nextSearch = 0;
async function search<T>(...args: string[]): Promise<T> {
  const key = createHash("sha256").update(JSON.stringify(args)).digest("hex");
  const file = Bun.file(`${cache}/${key}.json`);
  if (await file.exists()) return file.json();
  await Bun.sleep(Math.max(0, nextSearch - Date.now()));
  nextSearch = Date.now() + 2050;
  const result = Bun.spawnSync(["gh", "api", ...args], { maxBuffer: 8_000_000 });
  const raw = result.stdout.toString();
  if (result.exitCode !== 0 && !raw.includes("The listed users cannot be searched")) {
    throw new Error(result.stderr.toString());
  }
  const data = JSON.parse(raw);
  if ((data.errors && !args[0].startsWith("search/issues")) || data.incomplete_results) {
    throw new Error(`Incomplete search: ${args}`);
  }
  await Bun.write(file, raw);
  return data;
}

interface Page {
  issueCount: number;
  nodes: { url: string; mergedAt: string }[];
  pageInfo: { hasNextPage: boolean; endCursor: string };
}

async function activity(login: string) {
  const author = `is:pr org:anomalyco author:${login} is:public`;
  const merged = `${author} is:merged`;
  const times = new Map<string, number>();
  let allTime: number | null = null;

  const weeklyMergedPrs = Array<number>(26).fill(0);
  let mergedPrs90d = 0;
  const cutoff = end - windowDays * day;
  // Even one day can exceed GitHub's 1,000-hit limit. Use exact issueCount
  // when the whole range belongs to one week and one side of the cutoff.
  async function collect(from: number, to: number): Promise<void> {
    const filter = `${merged} merged:${date(from)}..${date(to - day)}`;
    let cursor: string | null = null;
    const before = times.size;
    let count: number;
    do {
      const query: string = `{
        ${allTime === null ? `total: search(query:"${merged}", type:ISSUE) { issueCount }` : ""}
        search(query:"${filter}", type:ISSUE, first:100, after:${JSON.stringify(cursor)}) {
          issueCount nodes { ... on PullRequest { url mergedAt } }
          pageInfo { hasNextPage endCursor }
        }
      }`;
      const { data } = await search<{ data: { total?: { issueCount: number }; search: Page } }>(
        "graphql", "-f", `query=${query}`,
      );
      if (data.total) allTime = data.total.issueCount;
      const page = data.search;
      count = page.issueCount;
      if (count > 1000) {
        const week = Math.floor((from - start) / (7 * day));
        const boundary = start + (week + 1) * 7 * day;
        const mid = to - from > 7 * day
          ? from + Math.floor((to - from) / (2 * day)) * day
          : from < cutoff ? Math.min(boundary, cutoff) : boundary;
        if (mid >= to) {
          weeklyMergedPrs[week] += count;
          if (from >= cutoff) mergedPrs90d += count;
          return;
        }
        await collect(from, mid);
        await collect(mid, to);
        return;
      }
      for (const pr of page.nodes) times.set(pr.url, Date.parse(pr.mergedAt));
      cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
    } while (cursor);
    if (times.size - before !== count) throw new Error(`Incomplete pagination: ${filter}`);
  }
  await collect(start, end);
  const { items } = await search<{ items?: { created_at: string; html_url: string }[] }>(
    `search/issues?q=${encodeURIComponent(author)}&sort=created&order=asc&per_page=1`,
  );
  let first = items?.[0];
  // REST rejects some visible accounts (e.g. usrnk1); check all PRs via GraphQL.
  if (!items) {
    const query = `{ search(query:"${author} sort:created-asc", type:ISSUE, first:1) {
      nodes { ... on PullRequest { created_at:createdAt html_url:url } }
    } }`;
    const { data } = await search<{ data: { search: { nodes: (typeof first)[] } } }>(
      "graphql", "-f", `query=${query}`,
    );
    first = data.search.nodes[0];
  }
  if (!first && allTime) throw new Error(`Missing first PR for ${login}`);
  for (const time of times.values()) {
    const week = Math.floor((time - start) / (7 * day));
    if (!(week >= 0 && week < 26)) throw new Error(`Invalid merge date for ${login}`);
    weeklyMergedPrs[week]++;
    if (time >= cutoff) mergedPrs90d++;
  }
  return {
    firstContributionAt: first?.created_at ?? null,
    firstContributionUrl: first?.html_url ?? null,
    mergedPrsAllTime: allTime, mergedPrs90d, weeklyMergedPrs,
  };
}

const builders: BuilderStats[] = [];
const names = new Map<string, string>();
for (const builder of catalog.builders) {
  if (builder.isOrg) continue;
  const { handle, githubLogin, followers, name } = builder;
  names.set(handle, name);
  console.log(handle);
  builders.push({
    handle, githubLogin, followers,
    productsLed: catalog.products.filter(p => p.builders[0]?.handle === handle).length,
    firstContributionAt: null, firstContributionUrl: null, mergedPrsAllTime: null,
    mergedPrs90d: 0, weeklyMergedPrs: Array(26).fill(0),
    ...(githubLogin ? await activity(githubLogin) : {}),
    score: 0, rank: 0, breakdown: { prs: 0, products: 0, reach: 0 },
  });
}

const maxPrs = Math.max(...builders.map(b => b.mergedPrs90d));
const maxProducts = Math.max(...builders.map(b => b.productsLed));
const maxFollowers = Math.max(...builders.map(b => b.followers ?? 0));
for (const b of builders) {
  const prs = 0.5 * Math.log1p(b.mergedPrs90d) / (Math.log1p(maxPrs) || 1);
  const products = 0.25 * b.productsLed / (maxProducts || 1);
  const reach = 0.25 * Math.log1p(b.followers ?? 0) / (Math.log1p(maxFollowers) || 1);
  b.breakdown = { prs, products, reach };
  b.score = prs + products + reach;
}
builders.sort((a, b) => b.score - a.score || names.get(a.handle)!.localeCompare(names.get(b.handle)!, "en"));
builders.forEach((b, i) => b.rank = i + 1);
const team: TeamStats = {
  generatedAt, builders, windowDays,
  formula: "0.5 × log1p(prs90) / log1p(max prs90) + 0.25 × productsLed / max productsLed + 0.25 × log1p(followers) / log1p(max followers). prs90 counts public anomalyco PRs merged in 90 UTC days including today. productsLed counts first billing in Radar’s product builder lists. Followers are from X. Each maximum is across builders. Missing values and terms with a zero maximum count as zero. Highest score first; ties by name.",
};
await Bun.write("public/academy/team.json", JSON.stringify(team, null, 2) + "\n");
console.table(builders.slice(0, 10).map(b => ({ handle: b.handle, score: b.score, ...b.breakdown })));
