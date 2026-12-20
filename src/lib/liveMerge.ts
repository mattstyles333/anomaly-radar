import type {
  AnomalyDataset,
  DispatchItem,
  LiveRepoSnapshot,
  LiveSnapshot,
  ProductItem,
} from "../data/types";

const RECENT_PUSH_WINDOW_MS = 1000 * 60 * 60 * 36; // 36 hours

export function isLaterIso(
  candidate: string | null | undefined,
  current: string | null | undefined,
): boolean {
  if (!candidate) return false;
  if (!current) return true;
  const aMs = Date.parse(candidate);
  const bMs = Date.parse(current);
  if (!Number.isNaN(aMs) && !Number.isNaN(bMs)) {
    return aMs > bMs;
  }
  return candidate > current;
}

function normalizeTweetUrl(url: string): string {
  return url.trim().toLowerCase().replace(/\/+$/, "");
}

function extractStatusId(url: string): string | null {
  const m = url.match(/\/status\/(\d+)/i);
  return m?.[1] ?? null;
}

function extractRepoKey(p: ProductItem): string | null {
  if (p.githubUrl) {
    const m = p.githubUrl.match(/github\.com\/[^/]+\/([^/#?]+)/i);
    if (m?.[1]) return m[1].toLowerCase();
  }
  return p.slug.toLowerCase();
}

function liveRepoToProduct(repo: LiveRepoSnapshot): ProductItem {
  return {
    slug: repo.name.toLowerCase(),
    name: repo.name,
    tagline:
      repo.description ||
      `Newly discovered public repository under @${repo.owner}.`,
    description:
      repo.description ||
      `Automatically detected public repository from github.com/${repo.fullName}.`,
    category: "Labs & Arcade",
    status: "new",
    stars: repo.stars,
    forks: repo.forks,
    language: repo.language || "Code",
    license: null,
    latestRelease: repo.latestRelease || null,
    pushedAt: repo.pushedAt,
    createdAt: repo.createdAt || repo.pushedAt,
    homepage: repo.homepage || null,
    githubUrl: repo.htmlUrl,
    xUrl: null,
    builders: [{ handle: "anomalyco", name: "Anomaly" }],
    wordmark: null,
    logo: null,
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      `Auto-detected from @${repo.owner} via Anomaly Academy live sync.`,
    ],
    topics: repo.topics || [],
    stackLayer: "infra",
    live: {
      starDelta: repo.stars,
      forkDelta: repo.forks,
      hasNewRelease: Boolean(repo.latestRelease),
      liveRelease: repo.latestRelease || null,
      recentlyPushed: true,
      isNewlyDiscovered: true,
    },
  };
}

export interface MergedDatasetResult {
  dataset: AnomalyDataset;
  liveChangeCount: number;
}

export function mergeLiveSnapshot(
  baseline: AnomalyDataset,
  live: LiveSnapshot | null | undefined,
): MergedDatasetResult {
  if (!live || !live.repos) {
    return { dataset: baseline, liveChangeCount: 0 };
  }

  const syncedMs = Date.parse(live.syncedAt) || Date.now();
  let liveChangeCount = 0;

  const baselineSlugs = new Set(
    baseline.products.map((p) => p.slug.toLowerCase()),
  );
  const claimedFallbackRepoKeys = new Set<string>();
  const existingSlugs = new Set<string>();
  const mergedProducts: ProductItem[] = baseline.products.map((p) => {
    const slugLower = p.slug.toLowerCase();
    existingSlugs.add(slugLower);
    const bySlug = live.repos[slugLower];
    const repoKey = extractRepoKey(p);
    let liveRepo = bySlug;
    if (
      !liveRepo &&
      repoKey &&
      repoKey !== slugLower &&
      !baselineSlugs.has(repoKey) &&
      !claimedFallbackRepoKeys.has(repoKey)
    ) {
      liveRepo = live.repos[repoKey];
      if (liveRepo) {
        claimedFallbackRepoKeys.add(repoKey);
      }
    }
    if (!liveRepo) return p;

    const starDelta = Math.max(0, liveRepo.stars - p.stars);
    const forkDelta = Math.max(0, liveRepo.forks - p.forks);
    const nextRelease = liveRepo.latestRelease || p.latestRelease;
    const hasNewRelease = Boolean(
      liveRepo.latestRelease &&
        liveRepo.latestRelease !== p.latestRelease,
    );
    const hasNewerPush = isLaterIso(liveRepo.pushedAt, p.pushedAt);
    const nextPushedAt = hasNewerPush ? liveRepo.pushedAt : p.pushedAt;
    const pushedDiff = syncedMs - Date.parse(nextPushedAt);
    const recentlyPushed =
      hasNewerPush ||
      (!Number.isNaN(pushedDiff) &&
        pushedDiff >= 0 &&
        pushedDiff <= RECENT_PUSH_WINDOW_MS);

    if (starDelta > 0 || hasNewRelease || hasNewerPush) {
      liveChangeCount++;
    }

    return {
      ...p,
      stars: Math.max(p.stars, liveRepo.stars),
      forks: Math.max(p.forks, liveRepo.forks),
      latestRelease: nextRelease,
      pushedAt: nextPushedAt,
      live: {
        starDelta,
        forkDelta,
        hasNewRelease,
        liveRelease: nextRelease,
        recentlyPushed,
      },
    };
  });

  // Append newly discovered @anomalyco repos not yet in baseline
  for (const nr of live.newRepos || []) {
    const slug = nr.name.toLowerCase();
    if (existingSlugs.has(slug)) continue;
    existingSlugs.add(slug);
    mergedProducts.push(liveRepoToProduct(nr));
    liveChangeCount++;
  }

  // Merge any freshly fetched X posts into dispatches without duplicates (case-insensitive URL + status ID)
  const existingUrls = new Set(
    baseline.dispatches.map((d) => normalizeTweetUrl(d.tweetUrl)),
  );
  const existingStatusIds = new Set<string>();
  for (const d of baseline.dispatches) {
    const sid = extractStatusId(d.tweetUrl);
    if (sid) existingStatusIds.add(sid);
  }

  const extraDispatches: DispatchItem[] = [];
  for (const xp of live.xPosts || []) {
    const normalizedUrl = normalizeTweetUrl(xp.url);
    const statusId = extractStatusId(xp.url) || xp.id;
    if (
      existingUrls.has(normalizedUrl) ||
      (statusId && existingStatusIds.has(statusId))
    ) {
      continue;
    }
    existingUrls.add(normalizedUrl);
    if (statusId) existingStatusIds.add(statusId);
    const builder = baseline.builders.find(
      (b) => b.handle.toLowerCase() === xp.handle.toLowerCase(),
    );
    extraDispatches.push({
      id: `live-x-${xp.id}`,
      date: xp.createdAt.slice(0, 10),
      builderHandle: xp.handle,
      builderName: builder?.name || `@${xp.handle}`,
      builderAvatar: builder?.avatar || "/assets/avatars/anomalyco.jpg",
      productSlug: null,
      productName: "Live X Dispatch",
      summary: xp.text,
      tweetUrl: xp.url,
      externalLinks: [],
      mediaType: "none",
      thumbnail: null,
      video: null,
    });
  }

  const dispatches =
    extraDispatches.length > 0
      ? [...extraDispatches, ...baseline.dispatches].sort((a, b) =>
          b.date > a.date ? 1 : b.date < a.date ? -1 : 0,
        )
      : baseline.dispatches;

  const totalStars = Math.max(
    baseline.stats.totalStars,
    mergedProducts.reduce((acc, p) => acc + p.stars, 0),
  );

  return {
    dataset: {
      ...baseline,
      stats: {
        ...baseline.stats,
        indexedProducts: mergedProducts.length,
        totalStars,
        dispatchesCount: dispatches.length,
      },
      products: mergedProducts,
      dispatches,
    },
    liveChangeCount,
  };
}
