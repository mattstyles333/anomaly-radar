import type { ProductItem, SignalEvent } from "../../../src/data/types";

export function repositories(products: ProductItem[]) {
  const repos = new Map<string, ProductItem>();
  for (const product of products) {
    const name = product.githubUrl?.match(/^https:\/\/github\.com\/anomalyco\/([^/]+)/)?.[1];
    if (name && name !== "opencode-beta" && (!repos.has(name) || name === product.slug))
      repos.set(name, product);
  }
  const sst = products.find(p => p.slug === "sst");
  if (!sst) throw new Error("Missing SST product");
  repos.set("sst", sst);
  if (!repos.has("ion")) repos.set("ion", sst);
  return repos;
}

export interface Repo {
  full_name: string;
  created_at: string;
  html_url: string;
}

export function githubRepos(repo: Repo, product: ProductItem): SignalEvent[] {
  return [{
    id: `repo:${repo.full_name}`, at: repo.created_at, date: repo.created_at.slice(0, 10),
    tier: 1, kind: "launch", status: "shipped", title: `${repo.full_name} repository created`,
    productSlug: product.slug, people: [], url: repo.html_url, source: "github-repo",
  }];
}
