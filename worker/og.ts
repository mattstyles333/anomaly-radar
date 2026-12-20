import type {
  LiveSnapshot,
  WorkerCatalogBuilder,
  WorkerCatalogProduct,
} from "../src/data/types";
import { workerCatalog } from "./live";
import {
  renderBuilderOgSvg,
  renderPageOgSvg,
  renderProductOgSvg,
  type PageCardInput,
} from "./ogCardSvg";

import { SITE_ORIGIN } from "../src/site";

export interface ResolvedOgMeta {
  title: string;
  description: string;
  image: string;
  url: string;
  type: "website" | "article";
}

function safeDecodeURIComponent(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

function findProduct(slug: string | null | undefined): WorkerCatalogProduct | null {
  if (!slug) return null;
  const clean = slug.trim().toLowerCase();
  return (
    workerCatalog.products.find((p) => p.slug.toLowerCase() === clean) || null
  );
}

function findProductWithLive(
  slug: string | null | undefined,
  live?: LiveSnapshot | null,
): WorkerCatalogProduct | null {
  const staticMatch = findProduct(slug);
  if (staticMatch) return staticMatch;
  if (!slug || !live?.newRepos?.length) return null;
  const clean = slug.trim().toLowerCase();
  const liveNew = live.newRepos.find((r) => r.name.toLowerCase() === clean);
  if (!liveNew) return null;
  return {
    slug: liveNew.name.toLowerCase(),
    name: liveNew.name,
    tagline:
      liveNew.description ||
      `Newly discovered public repository under @${liveNew.owner}.`,
    category: "Labs & Arcade",
    status: "new",
    stars: liveNew.stars,
    forks: liveNew.forks,
    language: liveNew.language || "Code",
    latestRelease: liveNew.latestRelease || null,
    pushedAt: liveNew.pushedAt,
    githubUrl: liveNew.htmlUrl,
    homepage: liveNew.homepage || null,
    heroImage: null,
    logo: null,
    builders: [{ handle: "anomalyco", name: "Anomaly" }],
  };
}

function findBuilder(handle: string | null | undefined): WorkerCatalogBuilder | null {
  if (!handle) return null;
  const clean = handle.trim().replace(/^@/, "").toLowerCase();
  return (
    workerCatalog.builders.find(
      (b) => !b.isOrg && b.handle.toLowerCase() === clean,
    ) || null
  );
}

function formatStarsCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function cleanSingleLine(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

function cleanReleaseTag(tag: string | null | undefined): string | null {
  if (!tag) return null;
  const stripped = tag.replace(/-[0-9a-f]{7,40}$/i, "");
  if (/^ios-beta$/i.test(stripped)) return "iOS Beta";
  if (stripped.includes("/")) {
    const parts = stripped.split("/");
    return parts[parts.length - 1];
  }
  return stripped;
}

export function resolveOgMeta(
  url: URL,
  live?: LiveSnapshot | null,
): ResolvedOgMeta {
  const path = url.pathname.replace(/\/+$/, "") || "/";

  // 1. Product via /p/<slug>, /?product=<slug>, or /?item=<slug>
  const pathProductMatch = path.match(/^\/p\/([^/]+)$/i);
  const queryProductSlug =
    url.searchParams.get("product") || url.searchParams.get("item");
  const productSlug = pathProductMatch?.[1]
    ? safeDecodeURIComponent(pathProductMatch[1])
    : queryProductSlug;

  const product = findProductWithLive(productSlug, live);
  if (product) {
    const liveRepo = live?.repos?.[product.slug.toLowerCase()];
    const stars = Math.max(product.stars, liveRepo?.stars ?? 0);
    const release = cleanReleaseTag(
      liveRepo?.latestRelease || product.latestRelease,
    );
    const extras = [
      product.category,
      stars > 0 ? `${formatStarsCompact(stars)} stars` : null,
      release ? release : null,
      product.builders.length > 0
        ? `by ${product.builders.slice(0, 2).map((b) => `@${b.handle}`).join(", ")}`
        : null,
    ]
      .filter(Boolean)
      .join(" · ");

    return {
      title: `${product.name} — Anomaly Academy`,
      description: cleanSingleLine(
        `${product.tagline}${extras ? ` (${extras})` : ""}`,
      ),
      image: `${SITE_ORIGIN}/og/product/${encodeURIComponent(product.slug)}.png`,
      url: `${SITE_ORIGIN}/p/${encodeURIComponent(product.slug)}`,
      type: "article",
    };
  }

  // 2. Builder via /team?builder=<handle> (or /?builder=<handle>)
  const builderParam = url.searchParams.get("builder");
  if ((path === "/team" || path === "/") && builderParam && builderParam !== "all") {
    const builder = findBuilder(builderParam);
    if (builder) {
      return {
        title: `${builder.name} (@${builder.handle}) — Anomaly Academy`,
        description: cleanSingleLine(
          `${builder.role} · ${builder.productSlugs.length} indexed works across Anomaly. ${builder.bio}`,
        ).slice(0, 220),
        image: `${SITE_ORIGIN}/og/builder/${encodeURIComponent(builder.handle.toLowerCase())}.png`,
        url: `${SITE_ORIGIN}/team?builder=${encodeURIComponent(builder.handle)}`,
        type: "article",
      };
    }
  }

  // 3. Dedicated pages
  const pageMap: Record<
    string,
    { page: PageCardInput["page"]; title: string; description: string }
  > = {
    "/graph": {
      page: "graph",
      title: "Constellation Graph — Anomaly Academy",
      description: `Interactive builder × project constellation exploring ${workerCatalog.stats.buildersCount} builders across ${workerCatalog.stats.indexedProducts} Anomaly releases.`,
    },
    "/signal": {
      page: "signal",
      title: "Signal — Anomaly Academy",
      description: "What changed that matters, across every Anomaly product",
    },
    "/playbook": {
      page: "playbook",
      title: "Playbook — Anomaly Academy",
      description: "How Anomaly's builders think, in their own words",
    },
    "/feed": {
      page: "feed",
      title: "Field Log — Anomaly Academy",
      description: `${workerCatalog.stats.dispatchesCount} chronological release dispatches, launch films, and engineering notes from @anomalyco and its builders.`,
    },
    "/team": {
      page: "team",
      title: "Builders — Anomaly Academy",
      description: `Directory of ${workerCatalog.stats.buildersCount} founders, systems engineers, and designers shipping across Anomaly and OpenCode.`,
    },
    "/media": {
      page: "media",
      title: "Films & Stills — Anomaly Academy",
      description: `${workerCatalog.stats.videosCount} launch films and ${workerCatalog.stats.localAssetsCount} curated visual assets from Anomaly.`,
    },
    "/stack": {
      page: "stack",
      title: "The Anomaly Stack — Anomaly Academy",
      description:
        "Blood, Psychoscript, Tear, Rune, OpenTUI, OpenMono, and OpenCode — one vertical stack replacing legacy software.",
    },
  };

  const matchedPage = pageMap[path.startsWith("/playbook/") ? "/playbook" : path];
  if (matchedPage) {
    return {
      title: matchedPage.title,
      description: matchedPage.description,
      image: `${SITE_ORIGIN}/og/page/${matchedPage.page}.png`,
      url: `${SITE_ORIGIN}${path}`,
      type: "website",
    };
  }

  // 4. Default Index
  return {
    title: "Anomaly Academy — Everything @anomalyco is Shipping",
    description: `Live field index of ${workerCatalog.stats.indexedProducts} products, ${workerCatalog.stats.buildersCount} builders, and ${workerCatalog.stats.dispatchesCount} dispatches shipped by Anomaly (@anomalyco).`,
    image: `${SITE_ORIGIN}/og/page/index.png`,
    url: `${SITE_ORIGIN}/`,
    type: "website",
  };
}

export function rewriteHtmlWithOg(
  response: Response,
  meta: ResolvedOgMeta,
): Response {
  const rewriter = new HTMLRewriter()
    .on("title", {
      element(el) {
        el.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute("content", meta.title);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[property="og:image"]', {
      element(el) {
        el.setAttribute("content", meta.image);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute("content", meta.url);
      },
    })
    .on('meta[property="og:type"]', {
      element(el) {
        el.setAttribute("content", meta.type);
      },
    })
    .on('meta[name="twitter:card"]', {
      element(el) {
        el.setAttribute("content", "summary_large_image");
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute("content", meta.title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[name="twitter:image"]', {
      element(el) {
        el.setAttribute("content", meta.image);
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute("href", meta.url);
      },
    });

  const rewritten = rewriter.transform(response);
  const headers = new Headers(rewritten.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=120, stale-while-revalidate=600");
  return new Response(rewritten.body, {
    status: 200,
    headers,
  });
}

export function renderDynamicOgSvgForPath(
  pathname: string,
  live?: LiveSnapshot | null,
): string | null {
  const productMatch = pathname.match(/^\/og\/product\/([^/]+)\.svg$/i);
  if (productMatch?.[1]) {
    const slug = safeDecodeURIComponent(productMatch[1]);
    if (!slug) return null;
    const product = findProductWithLive(slug, live);
    if (product) {
      const liveRepo = live?.repos?.[product.slug.toLowerCase()];
      return renderProductOgSvg({
        product,
        liveStars: liveRepo?.stars,
        liveRelease: liveRepo?.latestRelease,
      });
    }
    return null;
  }

  const builderMatch = pathname.match(/^\/og\/builder\/([^/]+)\.svg$/i);
  if (builderMatch?.[1]) {
    const handle = safeDecodeURIComponent(builderMatch[1]);
    if (!handle) return null;
    const builder = findBuilder(handle);
    if (!builder) return null;
    const productNames = builder.productSlugs
      .map((s) => findProduct(s)?.name || s)
      .filter(Boolean);
    return renderBuilderOgSvg({ builder, productNames });
  }

  const pageMatch = pathname.match(
    /^\/og\/page\/(index|graph|signal|playbook|feed|team|media|stack)\.svg$/i,
  );
  if (pageMatch?.[1]) {
    return renderPageOgSvg({
      page: pageMatch[1].toLowerCase() as PageCardInput["page"],
      catalog: workerCatalog,
    });
  }

  return null;
}
