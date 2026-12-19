import type {
  DispatchItem,
  ProductCategory,
  ProductItem,
} from "../data/types";
import { CATEGORIES } from "./format";

export interface ParsedSearchQuery {
  raw: string;
  text: string;
  by: string | null;
  cat: ProductCategory | null;
  catRaw: string | null;
  status: string | null;
  lang: string | null;
  hasVideo: boolean;
  isLive: boolean;
  tokens: Array<{ key: string; value: string }>;
}

const CATEGORY_ALIASES: Record<string, ProductCategory> = {
  flagship: "Flagship",
  core: "Core Stack",
  "core-stack": "Core Stack",
  stack: "Core Stack",
  native: "Native Apps",
  "native-apps": "Native Apps",
  apps: "Native Apps",
  agent: "Agent Tools",
  "agent-tools": "Agent Tools",
  agents: "Agent Tools",
  tools: "Agent Tools",
  blood: "Systems & Blood",
  systems: "Systems & Blood",
  "systems-blood": "Systems & Blood",
  dev: "Dev & Infra",
  infra: "Dev & Infra",
  "dev-infra": "Dev & Infra",
  creative: "Creative & Media",
  media: "Creative & Media",
  labs: "Labs & Arcade",
  arcade: "Labs & Arcade",
};

function resolveCategory(raw: string): ProductCategory | null {
  const clean = raw.trim().toLowerCase();
  if (!clean) return null;
  if (CATEGORY_ALIASES[clean]) return CATEGORY_ALIASES[clean];
  const exact = CATEGORIES.find((c) => c.toLowerCase() === clean);
  if (exact) return exact;
  return (
    CATEGORIES.find((c) => c.toLowerCase().includes(clean)) || null
  );
}

function upsertToken(
  tokens: Array<{ key: string; value: string }>,
  key: string,
  value: string,
) {
  const idx = tokens.findIndex((t) => t.key === key);
  if (idx >= 0) {
    tokens[idx] = { key, value };
  } else {
    tokens.push({ key, value });
  }
}

export function parseSearchFacets(input: string): ParsedSearchQuery {
  const parts = input.trim().split(/\s+/).filter(Boolean);
  let by: string | null = null;
  let cat: ProductCategory | null = null;
  let catRaw: string | null = null;
  let status: string | null = null;
  let lang: string | null = null;
  let hasVideo = false;
  let isLive = false;
  const tokens: Array<{ key: string; value: string }> = [];
  const freeTerms: string[] = [];

  for (const part of parts) {
    const colonIdx = part.indexOf(":");
    if (colonIdx > 0 && colonIdx < part.length - 1) {
      const key = part.slice(0, colonIdx).toLowerCase();
      const val = part.slice(colonIdx + 1);
      const valLower = val.toLowerCase();

      if (key === "by" || key === "builder" || key === "author") {
        const cleaned = valLower.replace(/^@+/, "");
        if (!cleaned) continue;
        by = cleaned;
        upsertToken(tokens, "by", by);
        continue;
      }
      if (key === "cat" || key === "category") {
        catRaw = valLower;
        cat = resolveCategory(valLower);
        upsertToken(tokens, "cat", cat || val);
        continue;
      }
      if (key === "status" || key === "is") {
        if (valLower === "live" || valLower === "updated") {
          isLive = true;
          upsertToken(tokens, "is", "live");
          continue;
        }
        status = valLower;
        upsertToken(tokens, "status", valLower);
        continue;
      }
      if (key === "lang" || key === "language") {
        lang = valLower;
        upsertToken(tokens, "lang", valLower);
        continue;
      }
      if (key === "has" && (valLower === "video" || valLower === "film")) {
        hasVideo = true;
        upsertToken(tokens, "has", "video");
        continue;
      }
    }
    freeTerms.push(part);
  }

  return {
    raw: input,
    text: freeTerms.join(" ").toLowerCase(),
    by,
    cat,
    catRaw,
    status,
    lang,
    hasVideo,
    isLive,
    tokens,
  };
}

export type NormalizedStatusFilter =
  | "new"
  | "flagship"
  | "active"
  | "experimental"
  | "shipped"
  | "archived";

export function normalizeStatusFilter(
  raw: string | null | undefined,
): NormalizedStatusFilter | null {
  const s = raw?.trim().toLowerCase();
  if (!s || s === "all") return null;
  if (s === "dec26" || s === "drop" || s === "new") return "new";
  if (s === "labs" || s === "exp" || s === "experimental") {
    return "experimental";
  }
  if (
    s === "flagship" ||
    s === "active" ||
    s === "shipped" ||
    s === "archived"
  ) {
    return s;
  }
  return null;
}

export function matchesLanguageFacet(
  productLanguage: string,
  filterLang: string,
): boolean {
  const l = productLanguage.toLowerCase();
  const raw = filterLang.trim().toLowerCase();
  const q =
    raw === "ts" ? "typescript" : raw === "js" ? "javascript" : raw;
  return l.includes(q);
}

export function isProductLive(p: ProductItem): boolean {
  const live = p.live;
  return Boolean(
    live &&
      (live.hasNewRelease ||
        live.recentlyPushed ||
        live.isNewlyDiscovered ||
        live.starDelta > 0),
  );
}

export function matchesFreeTextWords(haystack: string, query: string): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;
  for (const word of trimmed.split(/\s+/)) {
    if (word && !haystack.includes(word)) return false;
  }
  return true;
}

export function matchesStatusFacet(
  productStatus: ProductItem["status"],
  filterStatus: string,
): boolean {
  const s = filterStatus.toLowerCase();
  if (s === "shipped") {
    return (
      productStatus === "flagship" ||
      productStatus === "new" ||
      productStatus === "active"
    );
  }
  if (s === "labs" || s === "exp") {
    return productStatus === "experimental";
  }
  if (s === "dec26" || s === "drop") {
    return productStatus === "new";
  }
  return productStatus === s;
}

export function matchesProductFacets(
  p: ProductItem,
  parsed: ParsedSearchQuery,
): boolean {
  if (parsed.by) {
    const hit = p.builders.some(
      (b) =>
        b.handle.toLowerCase().includes(parsed.by!) ||
        b.name.toLowerCase().includes(parsed.by!),
    );
    if (!hit) return false;
  }

  if (parsed.cat) {
    if (p.category !== parsed.cat) return false;
  } else if (parsed.catRaw) {
    if (!p.category.toLowerCase().includes(parsed.catRaw)) return false;
  }

  if (parsed.status && !matchesStatusFacet(p.status, parsed.status)) {
    return false;
  }

  if (parsed.lang && !matchesLanguageFacet(p.language, parsed.lang)) {
    return false;
  }

  if (parsed.hasVideo && !p.video) return false;

  if (parsed.isLive && !isProductLive(p)) return false;

  if (parsed.text) {
    const hay = [
      p.name,
      p.slug,
      p.tagline,
      p.description,
      p.category,
      p.language,
      ...p.topics,
      ...p.builders.map((b) => `${b.name} ${b.handle}`),
    ]
      .join(" ")
      .toLowerCase();
    if (!matchesFreeTextWords(hay, parsed.text)) return false;
  }

  return true;
}

export function matchesDispatchFacets(
  d: DispatchItem,
  parsed: ParsedSearchQuery,
): boolean {
  // Product-only filters (category, lang, status, live) exclude dispatches
  if (parsed.catRaw || parsed.lang || parsed.isLive || parsed.status) {
    return false;
  }

  if (parsed.by) {
    const hit =
      d.builderHandle.toLowerCase().includes(parsed.by) ||
      d.builderName.toLowerCase().includes(parsed.by);
    if (!hit) return false;
  }

  if (parsed.hasVideo && d.mediaType !== "video") return false;

  if (parsed.text) {
    const hay =
      `${d.productName} ${d.summary} ${d.builderHandle} ${d.builderName} ${d.date}`.toLowerCase();
    for (const word of parsed.text.split(/\s+/)) {
      if (word && !hay.includes(word)) return false;
    }
  }

  return true;
}
