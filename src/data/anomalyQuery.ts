import { useQuery } from "@tanstack/react-query";
import rawDataset from "./generated.json";
import type { AnomalyDataset, ProductItem } from "./types";

const staticDataset = rawDataset as AnomalyDataset;

interface GithubRepoLite {
  name: string;
  stargazers_count: number;
  forks_count: number;
  pushed_at: string;
}

async function fetchLiveGithubRepos(): Promise<Record<string, GithubRepoLite>> {
  const res = await fetch(
    "https://api.github.com/orgs/anomalyco/repos?per_page=100&sort=pushed",
    {
      headers: {
        Accept: "application/vnd.github+json",
      },
    },
  );
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status}`);
  }
  const list = (await res.json()) as GithubRepoLite[];
  const map: Record<string, GithubRepoLite> = {};
  for (const r of list) {
    map[r.name.toLowerCase()] = r;
  }
  return map;
}

export function useAnomalyDataset() {
  const liveQuery = useQuery({
    queryKey: ["anomalyco-github-live"],
    queryFn: fetchLiveGithubRepos,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
    retry: 0,
    refetchOnWindowFocus: false,
  });

  const liveMap = liveQuery.data;

  const products: ProductItem[] = liveMap
    ? staticDataset.products.map((p) => {
        const live = liveMap[p.slug.toLowerCase()];
        if (!live) return p;
        return {
          ...p,
          stars: Math.max(p.stars, live.stargazers_count),
          forks: Math.max(p.forks, live.forks_count),
          pushedAt: live.pushed_at > p.pushedAt ? live.pushed_at : p.pushedAt,
        };
      })
    : staticDataset.products;

  const totalStars = liveMap
    ? Math.max(
        staticDataset.stats.totalStars,
        products.reduce((acc, p) => acc + p.stars, 0),
      )
    : staticDataset.stats.totalStars;

  const dataset: AnomalyDataset = {
    ...staticDataset,
    stats: {
      ...staticDataset.stats,
      totalStars,
    },
    products,
  };

  return {
    dataset,
    isLiveSynced: Boolean(liveMap),
    isSyncing: liveQuery.isFetching,
  };
}
