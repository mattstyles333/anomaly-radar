import { afterEach, describe, expect, test } from "bun:test";
import rawDataset from "../src/data/generated.json";
import type { AnomalyDataset, LiveSnapshot, ProductItem } from "../src/data/types";
import { buildConstellationGraph } from "../src/lib/graphModel";
import { isLaterIso, mergeLiveSnapshot } from "../src/lib/liveMerge";
import { safeDecodeURIComponent } from "../src/lib/productNavContext";
import {
  isProductLive,
  matchesDispatchFacets,
  matchesFreeTextWords,
  matchesLanguageFacet,
  matchesProductFacets,
  matchesStatusFacet,
  normalizeStatusFilter,
  parseSearchFacets,
} from "../src/lib/searchFacets";
import workerEntry, { isHtmlPageRequest } from "../worker/index";
import { getLiveSnapshot, runLiveSync } from "../worker/live";
import { renderDynamicOgSvgForPath, resolveOgMeta } from "../worker/og";

const dataset = rawDataset as AnomalyDataset;
const originalFetch = globalThis.fetch;
const originalCaches = (globalThis as { caches?: unknown }).caches;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalCaches === undefined) {
    delete (globalThis as { caches?: unknown }).caches;
  } else {
    (globalThis as { caches?: unknown }).caches = originalCaches;
  }
});

function createMemoryKv() {
  const store = new Map<string, string>();
  const kv = {
    async get(key: string, type?: string) {
      const raw = store.get(key);
      if (raw === undefined) return null;
      return type === "json" ? JSON.parse(raw) : raw;
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
    async delete(key: string) {
      store.delete(key);
    },
    _store: store,
  };
  return kv as unknown as KVNamespace & { _store: Map<string, string> };
}

function createMemoryEdgeCache() {
  const store = new Map<string, Response>();
  const cache = {
    async match(req: Request | string) {
      const key = typeof req === "string" ? req : req.url;
      const hit = store.get(key);
      return hit ? hit.clone() : undefined;
    },
    async put(req: Request | string, res: Response) {
      const key = typeof req === "string" ? req : req.url;
      store.set(key, res.clone());
    },
    async delete(req: Request | string) {
      const key = typeof req === "string" ? req : req.url;
      return store.delete(key);
    },
    _store: store,
  };
  return cache;
}

describe("Worker routing & OG regressions (#1, #3, #6)", () => {
  test("#1: isHtmlPageRequest routes dotted product deep-links like /p/models.dev as HTML", () => {
    const get = (path: string) =>
      new Request(`https://anomaly.minpeter.com${path}`, { method: "GET" });
    expect(isHtmlPageRequest(get("/p/models.dev"), "/p/models.dev")).toBe(true);
    expect(isHtmlPageRequest(get("/p/opencode"), "/p/opencode")).toBe(true);
    expect(
      isHtmlPageRequest(
        get("/assets/brand/icon-512.png"),
        "/assets/brand/icon-512.png",
      ),
    ).toBe(false);
    expect(isHtmlPageRequest(get("/api/live"), "/api/live")).toBe(false);
    expect(
      isHtmlPageRequest(
        get("/og/product/models.dev.svg"),
        "/og/product/models.dev.svg",
      ),
    ).toBe(false);
    expect(isHtmlPageRequest(get("/favicon.ico"), "/favicon.ico")).toBe(false);
  });

  test("#3: malformed percent-encoding never throws URIError in OG meta, OG SVG, or client decoder", () => {
    const meta = resolveOgMeta(
      new URL("https://anomaly.minpeter.com/p/%E0%A4%A"),
    );
    expect(meta.title).toContain("ANOMALY");

    const svg = renderDynamicOgSvgForPath("/og/product/%E0%A4%A.svg");
    expect(svg).toBeNull();

    const builderSvg = renderDynamicOgSvgForPath("/og/builder/%E0%A4%A.svg");
    expect(builderSvg).toBeNull();

    expect(safeDecodeURIComponent("%E0%A4%A")).toBeNull();
    expect(safeDecodeURIComponent("models.dev")).toBe("models.dev");
  });

  test("#6: resolveOgMeta and renderDynamicOgSvgForPath both recognize live-discovered newRepos", () => {
    const mockLive: LiveSnapshot = {
      version: 1,
      syncedAt: "2026-12-19T12:00:00.000Z",
      baselineGeneratedAt: dataset.generatedAt,
      repos: {},
      newRepos: [
        {
          fullName: "anomalyco/phantom-probe",
          name: "phantom-probe",
          owner: "anomalyco",
          stars: 88,
          forks: 4,
          pushedAt: "2026-12-19T11:00:00.000Z",
          description: "Zero-overhead live profiler",
          language: "Rust",
          htmlUrl: "https://github.com/anomalyco/phantom-probe",
        },
      ],
      xPosts: [],
      builderActivity: {},
      sources: {
        github: { state: "ok", checkedAt: "2026-12-19T12:00:00.000Z" },
        x: { state: "skipped", checkedAt: "2026-12-19T12:00:00.000Z" },
      },
    };

    const meta = resolveOgMeta(
      new URL("https://anomaly.minpeter.com/p/phantom-probe"),
      mockLive,
    );
    expect(meta.title).toContain("phantom-probe");
    expect(meta.image).toBe(
      "https://anomaly.minpeter.com/og/product/phantom-probe.png",
    );

    const svg = renderDynamicOgSvgForPath(
      "/og/product/phantom-probe.svg",
      mockLive,
    );
    expect(svg).toBeTruthy();
    expect(svg).toContain("phantom-probe");
  });
});

describe("Worker KV concurrency, Edge Cache & degraded/archived sync regressions (#2, #4, #5)", () => {
  test("#2: stale concurrent sync getting 304 never regresses fresher KV snapshot", async () => {
    const kv = createMemoryKv();
    const env = {
      ASSETS: { fetch: async () => new Response("ok") } as unknown as Fetcher,
      LIVE_KV: kv,
    };

    const v1Snapshot: LiveSnapshot = {
      version: 1,
      syncedAt: "2026-12-19T00:00:00.000Z",
      baselineGeneratedAt: dataset.generatedAt,
      repos: {
        opencode: {
          fullName: "anomalyco/opencode",
          name: "opencode",
          owner: "anomalyco",
          stars: 100000,
          forks: 5000,
          pushedAt: "2026-12-19T00:00:00.000Z",
          htmlUrl: "https://github.com/anomalyco/opencode",
          latestRelease: "v1.0.0",
        },
      },
      newRepos: [],
      xPosts: [],
      builderActivity: {},
      sources: {
        github: { state: "ok", checkedAt: "2026-12-19T00:00:00.000Z" },
        x: { state: "skipped", checkedAt: "2026-12-19T00:00:00.000Z" },
      },
    };

    // Simulate Worker A already committed v2 (123456 stars) to KV
    const v2Snapshot: LiveSnapshot = {
      ...v1Snapshot,
      syncedAt: "2026-12-19T06:00:00.000Z",
      repos: {
        opencode: {
          ...v1Snapshot.repos.opencode,
          stars: 123456,
          latestRelease: "v2.0.0",
        },
      },
    };
    await kv.put(
      "live:snapshot:v1",
      JSON.stringify({
        version: 2,
        snapshot: v2Snapshot,
        etags: { "org:anomalyco": '"v2"' },
      }),
    );

    // Worker B had stale v1Snapshot in memory and receives 304 Not Modified from GitHub
    globalThis.fetch = (async () =>
      new Response(null, { status: 304 })) as typeof fetch;

    const committed = await runLiveSync(env, v1Snapshot, {
      "org:anomalyco": '"v2"',
    });
    expect(committed.repos.opencode.stars).toBe(123456);
    expect(committed.repos.opencode.latestRelease).toBe("v2.0.0");

    const stored = (await kv.get("live:snapshot:v1", "json")) as {
      snapshot: LiveSnapshot;
    };
    expect(stored.snapshot.repos.opencode.stars).toBe(123456);
  });

  test("#5a: cold-start degraded snapshot is NOT pinned in KV for 6 hours", async () => {
    const kv = createMemoryKv();
    const env = {
      ASSETS: { fetch: async () => new Response("ok") } as unknown as Fetcher,
      LIVE_KV: kv,
    };

    // Upstream fails on cold start
    globalThis.fetch = (async () =>
      new Response("upstream down", { status: 500 })) as typeof fetch;

    const first = await getLiveSnapshot(env, undefined, false);
    expect(first.snapshot.sources.github.state).toBe("degraded");
    // Must not have persisted degraded cold-start snapshot into KV
    expect(kv._store.size).toBe(0);

    // Upstream recovers immediately on next request
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/orgs/anomalyco/repos")) {
        return new Response(
          JSON.stringify([
            {
              name: "opencode",
              full_name: "anomalyco/opencode",
              owner: { login: "anomalyco" },
              stargazers_count: 150000,
              forks_count: 12000,
              pushed_at: "2026-12-19T12:00:00Z",
              created_at: "2025-01-01T00:00:00Z",
              description: "OpenCode",
              language: "TypeScript",
              homepage: "https://opencode.ai",
              html_url: "https://github.com/anomalyco/opencode",
              topics: [],
              archived: false,
              fork: false,
              private: false,
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("", { status: 404 });
    }) as typeof fetch;

    const second = await getLiveSnapshot(env, undefined, false);
    expect(second.snapshot.sources.github.state).toBe("ok");
    expect(second.snapshot.repos.opencode.stars).toBe(150000);
  });

  test("#5b: archived auto-discovered repo is pruned from live.newRepos on next sync", async () => {
    const kv = createMemoryKv();
    const env = {
      ASSETS: { fetch: async () => new Response("ok") } as unknown as Fetcher,
      LIVE_KV: kv,
    };

    const prevSnapshot: LiveSnapshot = {
      version: 1,
      syncedAt: "2026-12-19T00:00:00.000Z",
      baselineGeneratedAt: dataset.generatedAt,
      repos: {},
      newRepos: [
        {
          fullName: "anomalyco/temp-experiment",
          name: "temp-experiment",
          owner: "anomalyco",
          stars: 12,
          forks: 1,
          pushedAt: "2026-12-18T00:00:00Z",
          htmlUrl: "https://github.com/anomalyco/temp-experiment",
        },
      ],
      xPosts: [],
      builderActivity: {},
      sources: {
        github: { state: "ok", checkedAt: "2026-12-19T00:00:00.000Z" },
        x: { state: "skipped", checkedAt: "2026-12-19T00:00:00.000Z" },
      },
    };

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/orgs/anomalyco/repos")) {
        return new Response(
          JSON.stringify([
            {
              name: "temp-experiment",
              full_name: "anomalyco/temp-experiment",
              owner: { login: "anomalyco" },
              stargazers_count: 12,
              forks_count: 1,
              pushed_at: "2026-12-19T00:00:00Z",
              created_at: "2026-12-18T00:00:00Z",
              description: "Archived now",
              language: "TypeScript",
              homepage: null,
              html_url: "https://github.com/anomalyco/temp-experiment",
              topics: [],
              archived: true,
              fork: false,
              private: false,
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("", { status: 404 });
    }) as typeof fetch;

    const next = await runLiveSync(env, prevSnapshot, {});
    expect(
      next.newRepos.some((r) => r.name === "temp-experiment"),
    ).toBe(false);
  });

  test("#4: ?refresh=1 updates Edge Cache so subsequent GET /api/live serves fresh data", async () => {
    const kv = createMemoryKv();
    const edgeCache = createMemoryEdgeCache();
    (globalThis as { caches?: unknown }).caches = { default: edgeCache };

    // Seed KV with a 10-minute-old snapshot (fresh in KV < 6h, past 5m manual cooldown)
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const v1Snapshot: LiveSnapshot = {
      version: 1,
      syncedAt: tenMinAgo,
      baselineGeneratedAt: dataset.generatedAt,
      repos: {
        opencode: {
          fullName: "anomalyco/opencode",
          name: "opencode",
          owner: "anomalyco",
          stars: 111111,
          forks: 5000,
          pushedAt: tenMinAgo,
          htmlUrl: "https://github.com/anomalyco/opencode",
          latestRelease: "v1.1.1",
        },
      },
      newRepos: [],
      xPosts: [],
      builderActivity: {},
      sources: {
        github: { state: "ok", checkedAt: tenMinAgo },
        x: { state: "skipped", checkedAt: tenMinAgo },
      },
    };
    await kv.put(
      "live:snapshot:v1",
      JSON.stringify({ version: 2, snapshot: v1Snapshot, etags: {} }),
    );

    const env = {
      ASSETS: { fetch: async () => new Response("ok") } as unknown as Fetcher,
      LIVE_KV: kv,
    };
    const pending: Promise<unknown>[] = [];
    const ctx = {
      waitUntil: (p: Promise<unknown>) => {
        pending.push(p);
      },
      passThroughOnException: () => {},
    } as unknown as ExecutionContext;

    // 1. Normal read populates Edge Cache with v1 (111111)
    const r1 = await workerEntry.fetch(
      new Request("https://anomaly.minpeter.com/api/live"),
      env,
      ctx,
    );
    await Promise.all(pending.splice(0));
    const body1 = (await r1.json()) as LiveSnapshot;
    expect(body1.repos.opencode.stars).toBe(111111);

    // 2. Manual refresh fetches v2 (222222) from upstream and refreshes Edge Cache
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/orgs/anomalyco/repos")) {
        return new Response(
          JSON.stringify([
            {
              name: "opencode",
              full_name: "anomalyco/opencode",
              owner: { login: "anomalyco" },
              stargazers_count: 222222,
              forks_count: 6000,
              pushed_at: new Date().toISOString(),
              created_at: "2025-01-01T00:00:00Z",
              description: "OpenCode",
              language: "TypeScript",
              homepage: "https://opencode.ai",
              html_url: "https://github.com/anomalyco/opencode",
              topics: [],
              archived: false,
              fork: false,
              private: false,
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("", { status: 404 });
    }) as typeof fetch;

    const r2 = await workerEntry.fetch(
      new Request("https://anomaly.minpeter.com/api/live?refresh=1"),
      env,
      ctx,
    );
    await Promise.all(pending.splice(0));
    const body2 = (await r2.json()) as LiveSnapshot;
    expect(body2.repos.opencode.stars).toBe(222222);

    // 3. Subsequent normal GET /api/live hits Edge Cache and MUST see v2 (222222), not stale v1
    const r3 = await workerEntry.fetch(
      new Request("https://anomaly.minpeter.com/api/live"),
      env,
      ctx,
    );
    expect(r3.headers.get("X-Anomaly-Cache")).toBe("EDGE-HIT");
    const body3 = (await r3.json()) as LiveSnapshot;
    expect(body3.repos.opencode.stars).toBe(222222);
  });
});

describe("Live merge regressions (#7, #8, #9)", () => {
  test("#7: shared githubUrl products (blood-motion, blood-cli-suite) do not double-count blood stars", () => {
    const blood = dataset.products.find((p) => p.slug === "blood")!;
    const motion = dataset.products.find((p) => p.slug === "blood-motion")!;
    const cli = dataset.products.find((p) => p.slug === "blood-cli-suite")!;
    expect(motion.stars).toBe(0);
    expect(cli.stars).toBe(0);

    const mockLive: LiveSnapshot = {
      version: 1,
      syncedAt: "2026-12-19T12:00:00.000Z",
      baselineGeneratedAt: dataset.generatedAt,
      repos: {
        blood: {
          fullName: "anomalyco/blood",
          name: "blood",
          owner: "anomalyco",
          stars: blood.stars + 500,
          forks: blood.forks + 10,
          pushedAt: "2026-12-19T10:00:00.000Z",
          htmlUrl: "https://github.com/anomalyco/blood",
          latestRelease: "v0.9.9",
        },
      },
      newRepos: [],
      xPosts: [],
      builderActivity: {},
      sources: {
        github: { state: "ok", checkedAt: "2026-12-19T12:00:00.000Z" },
        x: { state: "skipped", checkedAt: "2026-12-19T12:00:00.000Z" },
      },
    };

    const beforeSum = dataset.products.reduce((acc, p) => acc + p.stars, 0);
    const { dataset: merged, liveChangeCount } = mergeLiveSnapshot(
      dataset,
      mockLive,
    );
    const afterSum = merged.products.reduce((acc, p) => acc + p.stars, 0);
    expect(merged.products.find((p) => p.slug === "blood")!.stars).toBe(
      blood.stars + 500,
    );
    expect(merged.products.find((p) => p.slug === "blood-motion")!.stars).toBe(
      0,
    );
    expect(
      merged.products.find((p) => p.slug === "blood-cli-suite")!.stars,
    ).toBe(0);
    expect(afterSum).toBe(beforeSum + 500);
    expect(liveChangeCount).toBe(1);
  });

  test("#8: X posts deduplicate case-insensitively and preserve newest-first chronological sort", () => {
    const existingDispatch = dataset.dispatches[0];
    const upperCaseDupUrl = existingDispatch.tweetUrl.replace(
      existingDispatch.builderHandle,
      existingDispatch.builderHandle.toUpperCase(),
    );

    const mockLive: LiveSnapshot = {
      version: 1,
      syncedAt: "2026-12-19T12:00:00.000Z",
      baselineGeneratedAt: dataset.generatedAt,
      repos: {},
      newRepos: [],
      xPosts: [
        {
          id: "dup-case",
          handle: existingDispatch.builderHandle.toUpperCase(),
          text: "Case-different duplicate",
          url: upperCaseDupUrl,
          createdAt: "2026-12-19T00:00:00.000Z",
        },
        {
          id: "old-post-1",
          handle: "thdxr",
          text: "Historical post from 2025",
          url: "https://x.com/thdxr/status/1234500001",
          createdAt: "2025-01-15T10:00:00.000Z",
        },
      ],
      builderActivity: {},
      sources: {
        github: { state: "cached", checkedAt: "2026-12-19T12:00:00.000Z" },
        x: { state: "ok", checkedAt: "2026-12-19T12:00:00.000Z" },
      },
    };

    const { dataset: merged } = mergeLiveSnapshot(dataset, mockLive);
    expect(merged.dispatches.length).toBe(dataset.dispatches.length + 1);
    // Must remain sorted newest-first
    for (let i = 1; i < merged.dispatches.length; i++) {
      expect(merged.dispatches[i - 1].date >= merged.dispatches[i].date).toBe(
        true,
      );
    }
    expect(merged.dispatches[0].id).not.toBe("live-x-old-post-1");
  });

  test("#9: sub-second ISO timestamp (.500Z vs Z) compares chronologically, not by ASCII", () => {
    expect(
      isLaterIso("2026-12-18T12:00:00.500Z", "2026-12-18T12:00:00Z"),
    ).toBe(true);
    expect(
      isLaterIso("2026-12-18T12:00:00.000Z", "2026-12-18T12:00:00Z"),
    ).toBe(false);

    const opencode = dataset.products.find((p) => p.slug === "opencode")!;
    const subsecondLater = opencode.pushedAt.replace(/Z$/, ".500Z");
    const mockLive: LiveSnapshot = {
      version: 1,
      syncedAt: "2026-12-25T00:00:00.000Z",
      baselineGeneratedAt: dataset.generatedAt,
      repos: {
        opencode: {
          fullName: "anomalyco/opencode",
          name: "opencode",
          owner: "anomalyco",
          stars: opencode.stars,
          forks: opencode.forks,
          pushedAt: subsecondLater,
          htmlUrl: "https://github.com/anomalyco/opencode",
          latestRelease: opencode.latestRelease || undefined,
        },
      },
      newRepos: [],
      xPosts: [],
      builderActivity: {},
      sources: {
        github: { state: "ok", checkedAt: "2026-12-25T00:00:00.000Z" },
        x: { state: "skipped", checkedAt: "2026-12-25T00:00:00.000Z" },
      },
    };
    const { dataset: merged } = mergeLiveSnapshot(dataset, mockLive);
    expect(merged.products.find((p) => p.slug === "opencode")!.pushedAt).toBe(
      subsecondLater,
    );
  });
});

describe("Constellation Graph model regressions (#11)", () => {
  const sampleProduct = (slug: string, stackLayer?: string): ProductItem => ({
    slug,
    name: slug,
    tagline: slug,
    description: slug,
    category: "Labs & Arcade",
    status: "active",
    stars: 10,
    forks: 1,
    language: "Rust",
    license: null,
    latestRelease: null,
    pushedAt: "2026-12-18T00:00:00Z",
    createdAt: "2026-01-01T00:00:00Z",
    homepage: null,
    githubUrl: null,
    xUrl: null,
    builders: [{ handle: "thdxr", name: "Dax" }],
    wordmark: null,
    logo: null,
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [],
    topics: [],
    stackLayer,
  });

  test("#11a: products with unlisted fallback stackLayer are never dropped from graph nodes", () => {
    const custom: AnomalyDataset = {
      ...dataset,
      products: [
        sampleProduct("p-flag", "flagship"),
        sampleProduct("p-labs", "labs"),
      ],
      stackLayers: [
        {
          id: "flagship",
          index: "01",
          name: "Flagship",
          subtitle: "",
          description: "",
          productSlugs: ["p-flag"],
        },
      ],
    };
    const graph = buildConstellationGraph(custom);
    const productNodes = graph.nodes.filter((n) => n.kind === "product");
    expect(productNodes.length).toBe(2);
    expect(productNodes.map((n) => n.id).sort()).toEqual([
      "p:p-flag",
      "p:p-labs",
    ]);
  });

  test("#11b: skewed 6-layer orbit rings always fit within 2π without sector overlap", () => {
    const skewed: AnomalyDataset = {
      ...dataset,
      products: [
        sampleProduct("p1", "flagship"),
        sampleProduct("p2", "flagship"),
        sampleProduct("p3", "flagship"),
      ],
      stackLayers: [
        { id: "flagship", index: "01", name: "L1", subtitle: "", description: "", productSlugs: ["p1", "p2", "p3"] },
        { id: "apps", index: "02", name: "L2", subtitle: "", description: "", productSlugs: [] },
        { id: "ui", index: "03", name: "L3", subtitle: "", description: "", productSlugs: [] },
        { id: "runtime", index: "04", name: "L4", subtitle: "", description: "", productSlugs: [] },
        { id: "foundation", index: "05", name: "L5", subtitle: "", description: "", productSlugs: [] },
        { id: "infra", index: "06", name: "L6", subtitle: "", description: "", productSlugs: [] },
      ],
    };
    const graph = buildConstellationGraph(skewed);
    const totalSweep =
      graph.stackRings[graph.stackRings.length - 1].endAngle -
      graph.stackRings[0].startAngle;
    expect(totalSweep).toBeLessThanOrEqual(Math.PI * 2 + 1e-9);
    for (let i = 1; i < graph.stackRings.length; i++) {
      expect(graph.stackRings[i].startAngle).toBeGreaterThan(
        graph.stackRings[i - 1].endAngle,
      );
    }
  });
});

describe("Search facets & palette parity regressions (#12, #13)", () => {
  test("#13a: duplicate facet keys keep only the effective last token and by:@ emits nothing", () => {
    const dup = parseSearchFacets("by:thdxr by:kmdrfx");
    expect(dup.by).toBe("kmdrfx");
    expect(dup.tokens).toEqual([{ key: "by", value: "kmdrfx" }]);

    const emptyBy = parseSearchFacets("by:@");
    expect(emptyBy.by).toBeNull();
    expect(emptyBy.tokens).toEqual([]);
  });

  test("#13b: product-only status: facet excludes dispatches", () => {
    const parsed = parseSearchFacets("status:flagship opencode");
    const matched = dataset.dispatches.filter((d) =>
      matchesDispatchFacets(d, parsed),
    );
    expect(matched.length).toBe(0);
  });

  test("#12: IndexPage helper predicates match CommandPalette facet evaluation across lang, status, is:live, and words", () => {
    expect(normalizeStatusFilter("shipped")).toBe("shipped");
    expect(normalizeStatusFilter("dec26")).toBe("new");
    expect(normalizeStatusFilter("labs")).toBe("experimental");
    expect(matchesLanguageFacet("TypeScript", "ts")).toBe(true);
    expect(matchesLanguageFacet("Rust / Rune", "rust")).toBe(true);
    expect(matchesStatusFacet("flagship", "shipped")).toBe(true);
    expect(matchesStatusFacet("experimental", "shipped")).toBe(false);
    expect(matchesFreeTextWords("opencode coding agent", "agent opencode")).toBe(
      true,
    );

    const sample = dataset.products[0];
    expect(
      isProductLive({
        ...sample,
        live: { starDelta: 3, forkDelta: 0, hasNewRelease: false, recentlyPushed: false },
      }),
    ).toBe(true);
    expect(isProductLive({ ...sample, live: undefined })).toBe(false);

    // End-to-end parity check on real dataset for lang:rust and status:shipped
    const parsedLang = parseSearchFacets("lang:rust");
    const paletteRust = dataset.products
      .filter((p) => matchesProductFacets(p, parsedLang))
      .map((p) => p.slug);
    const indexRust = dataset.products
      .filter((p) => matchesLanguageFacet(p.language, parsedLang.lang!))
      .map((p) => p.slug);
    expect(indexRust).toEqual(paletteRust);

    const parsedStatus = parseSearchFacets("status:shipped");
    const paletteShipped = dataset.products
      .filter((p) => matchesProductFacets(p, parsedStatus))
      .map((p) => p.slug);
    const indexShipped = dataset.products
      .filter((p) =>
        matchesStatusFacet(p.status, normalizeStatusFilter(parsedStatus.status)!),
      )
      .map((p) => p.slug);
    expect(indexShipped).toEqual(paletteShipped);
  });
});
