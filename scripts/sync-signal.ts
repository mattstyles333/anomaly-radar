import { mkdir, readdir, unlink } from "node:fs/promises";
import type { AnomalyDataset } from "../src/data/types";
import { githubRepos, repositories, type Repo } from "./signal/sources/githubRepos";
import { githubReleases, type Release } from "./signal/sources/githubReleases";
import { xDispatches } from "./signal/sources/xDispatches";
import { opencodeChangelog } from "./signal/sources/opencodeChangelog";
import { snapshot } from "./signal/write";

const dataset: AnomalyDataset = await Bun.file("src/data/generated.json").json();
const cache = "research/academy/.cache/signal";
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
await mkdir(cache, { recursive: true });

// Reuse a complete snapshot offline. Pass --refresh to fetch current pages.
async function github<T>(path: string): Promise<T> {
  const file = Bun.file(`${cache}/${encodeURIComponent(path)}.json`);
  if (!process.argv.includes("--refresh") && await file.exists()) return file.json();
  if (!token) throw new Error("Set GITHUB_TOKEN or GH_TOKEN to populate the Signal cache");
  const response = await fetch(`https://api.github.com/repos/anomalyco/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(`${path}: GitHub ${response.status} (remaining: ${response.headers.get("x-ratelimit-remaining")})`);
  const data = await response.json();
  await Bun.write(file, JSON.stringify(data));
  return data;
}

async function collect(name: string) {
  const repo = await github<Repo>(name);
  const releases: Release[] = [];
  for (let page = 1; ; page++) {
    const rows = await github<Release[]>(`${name}/releases?per_page=100&page=${page}`);
    releases.push(...rows);
    if (rows.length < 100) break;
  }
  return { repo, releases };
}

const products = repositories(dataset.products);
const queue = products.keys();
const inputs = new Map<string, Awaited<ReturnType<typeof collect>>>();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (const name of queue) inputs.set(name, await collect(name));
}));

const handles = new Map<string, string>();
for (const builder of dataset.builders)
  if (builder.githubLogin) handles.set(builder.githubLogin.toLowerCase(), builder.handle);
const { events, covered } = await opencodeChangelog(cache, process.argv.includes("--refresh"));
events.push(...xDispatches(dataset.dispatches));
for (const [name, product] of products) {
  const { repo, releases } = inputs.get(name)!;
  const remaining = name === "opencode" ? releases.filter(r => !covered.has(r.tag_name)) : releases;
  events.push(...githubRepos(repo, product), ...githubReleases(repo, product, remaining, handles));
}
const curation = await Bun.file("research/academy/curation.json").json();
const { index, chunks } = snapshot(events, dataset.products, curation, dataset.generatedAt);
const dir = "public/academy/signal";
await mkdir(dir, { recursive: true });
for (const [month, chunk] of chunks) await Bun.write(`${dir}/${month}.json`, JSON.stringify(chunk));
await Bun.write(`${dir}/index.json`, JSON.stringify(index));
for (const file of await readdir(dir))
  if (/^\d{4}-\d{2}\.json$/.test(file) && !chunks.has(file.slice(0, 7))) await unlink(`${dir}/${file}`);

console.log("Month   T0 T1 T2 T3");
for (const { month, counts } of index.months) console.log(month, ...counts);
