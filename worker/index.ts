import {
  buildBaselineSnapshot,
  getLiveSnapshot,
  readCachedRecord,
  readCachedSnapshot,
  runLiveSync,
  workerCatalog,
  type WorkerEnv,
} from "./live";
import {
  renderDynamicOgSvgForPath,
  resolveOgMeta,
  rewriteHtmlWithOg,
} from "./og";

const LIVE_EDGE_CACHE_TTL = 300; // 5 minutes at Cloudflare edge

export function isHtmlPageRequest(request: Request, pathname: string): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/og/") ||
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/chunks/")
  ) {
    return false;
  }
  // Product deep-links (e.g. /p/models.dev) are always SPA HTML pages even when slugs contain dots
  if (pathname.startsWith("/p/")) {
    return true;
  }
  // Skip requests for explicit static file extensions
  if (/\.[a-z0-9]{2,6}$/i.test(pathname) && !pathname.endsWith(".html")) {
    return false;
  }
  return true;
}

async function handleApiLive(
  request: Request,
  env: WorkerEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  const url = new URL(request.url);
  const forceRefresh = url.searchParams.get("refresh") === "1";

  // Edge Cache API lookup (skip when refresh=1)
  const cache = caches.default;
  const cacheKey = new Request(`${url.origin}/api/live`, { method: "GET" });

  if (!forceRefresh) {
    try {
      const cached = await cache.match(cacheKey);
      if (cached) {
        const hitHeaders = new Headers(cached.headers);
        hitHeaders.set("X-Anomaly-Cache", "EDGE-HIT");
        return new Response(cached.body, {
          status: cached.status,
          headers: hitHeaders,
        });
      }
    } catch {
      // Cache API may not be available in some test runners; fall through cleanly.
    }
  }

  let snapshot;
  let cacheState: "HIT" | "MISS" | "STALE" = "MISS";
  let usedErrorFallback = false;
  try {
    const result = await getLiveSnapshot(env, ctx, forceRefresh);
    snapshot = result.snapshot;
    cacheState = result.cacheState;
  } catch {
    snapshot = buildBaselineSnapshot();
    cacheState = "STALE";
    usedErrorFallback = true;
  }

  const isEdgeCacheable =
    !usedErrorFallback && snapshot.sources?.github?.state !== "degraded";

  const response = new Response(JSON.stringify(snapshot), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": isEdgeCacheable
        ? `public, max-age=${LIVE_EDGE_CACHE_TTL}, stale-while-revalidate=1800`
        : "no-store",
      "Access-Control-Allow-Origin": "*",
      "X-Anomaly-Cache": `KV-${cacheState}`,
    },
  });

  // Update Edge Cache on both normal reads and successful manual ?refresh=1
  // so subsequent normal /api/live requests immediately see refreshed data.
  if (isEdgeCacheable) {
    try {
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
    } catch {
      // Non-fatal
    }
  }

  return response;
}

async function handleOgRequest(
  request: Request,
  url: URL,
  env: WorkerEnv,
): Promise<Response> {
  const pathname = url.pathname;

  // Dynamic SVG endpoint (live stars + release aware)
  if (pathname.endsWith(".svg")) {
    const live = await readCachedSnapshot(env);
    const svg = renderDynamicOgSvgForPath(pathname, live);
    if (!svg) {
      return new Response("OG card not found", { status: 404 });
    }
    return new Response(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=1800, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // Pre-rendered PNG served from Static Assets, with safe PNG fallback for brand-new slugs
  if (pathname.endsWith(".png")) {
    const assetRes = await env.ASSETS.fetch(request);
    const contentType = assetRes.headers.get("content-type") || "";
    if (assetRes.ok && contentType.includes("image/png")) {
      const headers = new Headers(assetRes.headers);
      headers.set("Content-Type", "image/png");
      headers.set(
        "Cache-Control",
        "public, max-age=86400, stale-while-revalidate=604800",
      );
      headers.set("X-Content-Type-Options", "nosniff");
      return new Response(assetRes.body, { status: 200, headers });
    }

    // Fallback to pre-rendered index PNG so social crawlers never receive HTML
    const fallbackReq = new Request(new URL("/og/page/index.png", url.origin), {
      method: "GET",
    });
    const fallbackRes = await env.ASSETS.fetch(fallbackReq);
    if (
      fallbackRes.ok &&
      (fallbackRes.headers.get("content-type") || "").includes("image/png")
    ) {
      const headers = new Headers(fallbackRes.headers);
      headers.set("Content-Type", "image/png");
      headers.set("Cache-Control", "public, max-age=3600");
      return new Response(fallbackRes.body, { status: 200, headers });
    }
  }

  return new Response("Not found", { status: 404 });
}

export default {
  async fetch(request, env, ctx) {
    const response = await this.route(request, env, ctx);
    const result = new Response(response.body, response);
    result.headers.set("X-Robots-Tag", "noindex, nofollow");
    return result;
  },

  async route(
    request: Request,
    env: WorkerEnv,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === "/api/live") {
      return handleApiLive(request, env, ctx);
    }

    if (pathname === "/api/health") {
      const live = await readCachedSnapshot(env);
      return Response.json(
        {
          ok: true,
          service: "anomaly-academy",
          version: env.VERSION,
          baselineProducts: workerCatalog.stats.indexedProducts,
          baselineGeneratedAt: workerCatalog.generatedAt,
          liveSyncedAt: live?.syncedAt || null,
          sources: live?.sources || null,
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        },
      );
    }

    if (pathname.startsWith("/og/")) {
      return handleOgRequest(request, url, env);
    }

    if (isHtmlPageRequest(request, pathname)) {
      const indexRequest = new Request(new URL("/index.html", url.origin), {
        method: "GET",
        headers: request.headers,
      });
      const assetRes = await env.ASSETS.fetch(indexRequest);
      if (!assetRes.ok) {
        return assetRes;
      }
      const live = await readCachedSnapshot(env);
      const meta = resolveOgMeta(url, live);
      return rewriteHtmlWithOg(assetRes, meta);
    }

    return env.ASSETS.fetch(request);
  },

  async scheduled(
    _controller: ScheduledController,
    env: WorkerEnv,
    ctx: ExecutionContext,
  ): Promise<void> {
    ctx.waitUntil(
      (async () => {
        const prev = await readCachedRecord(env);
        await runLiveSync(env, prev?.snapshot ?? null, prev?.etags ?? null);
      })(),
    );
  },
} satisfies ExportedHandler<WorkerEnv> & { route: ExportedHandlerFetchHandler<WorkerEnv> };
