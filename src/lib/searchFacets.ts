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
        by = valLower.replace(/^@/, "");
        tokens.push({ key: "by", value: by });
        continue;
      }
      if (key === "cat" || key === "category") {
        catRaw = valLower;
        cat = resolveCategory(valLower);
        tokens.push({ key: "cat", value: cat || val });
        continue;
      }
      if (key === "status" || key === "is") {
        if (valLower === "live" || valLower === "updated") {
          isLive = true;
          tokens.push({ key: "is", value: "live" });
          continue;
        }
        status = valLower;
        tokens.push({ key: "status", value: valLower });
        continue;
      }
      if (key === "lang" || key === "language") {
        lang = valLower;
        tokens.push({ key: "lang", value: valLower });
        continue;
      }
      if (key === "has" && (valLower === "video" || valLower === "film")) {
        hasVideo = true;
        tokens.push({ key: "has", value: "video" });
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

  if (parsed.lang) {
    const l = p.language.toLowerCase();
    const q = parsed.lang === "ts" ? "typescript" : parsed.lang === "js" ? "javascript" : parsed.lang;
    if (!l.includes(q)) return false;
  }

  if (parsed.hasVideo && !p.video) return false;

  if (parsed.isLive) {
    const live = p.live;
    if (
      !live ||
      (!live.hasNewRelease &&
        !live.recentlyPushed &&
        !live.isNewlyDiscovered &&
        live.starDelta <= 0)
    ) {
      return false;
    }
  }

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
    for (const word of parsed.text.split(/\s+/)) {
      if (word && !hay.includes(word)) return false;
    }
  }

  return true;
}

export function matchesDispatchFacets(
  d: DispatchItem,
  parsed: ParsedSearchQuery,
): boolean {
  // If product-only category/lang/live filters are set with no free text, skip dispatches
  if (parsed.catRaw || parsed.lang || parsed.isLive) return false;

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
