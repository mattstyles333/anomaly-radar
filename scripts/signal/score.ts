import type { ProductItem, SignalEvent, SignalTier } from "../../src/data/types";

interface Context {
  core: Set<string>;
  first: Set<string>;
  weeklyMinor: Set<string>;
}

export function context(products: ProductItem[], events: SignalEvent[]): Context {
  const core = new Set(products.filter(p => ["Flagship", "Core Stack"].includes(p.category)).map(p => p.slug));
  const earliest = new Map<string, SignalEvent>();
  const weekly = new Map<string, SignalEvent>();
  for (const event of events) {
    if (event.kind !== "release" || !event.productSlug) continue;
    const previous = earliest.get(event.productSlug);
    if (!previous || (event.at ?? event.date) < (previous.at ?? previous.date))
      earliest.set(event.productSlug, event);
    // Pre-1.0 projects can cut several minors a day. Keep the week's
    // newest in highlights; every intervening release stays at zoom 2.
    if (event.status === "shipped" && /@v?0\.\d+\.0$/.test(event.id)) {
      const week = Math.floor((Date.parse(event.date) / 86400000 + 3) / 7);
      const key = `${event.productSlug}:${week}`;
      const latest = weekly.get(key);
      if (!latest || (event.at ?? event.date) > (latest.at ?? latest.date)) weekly.set(key, event);
    }
  }
  return {
    core,
    first: new Set([...earliest.values()].map(e => e.id)),
    weeklyMinor: new Set([...weekly.values()].map(e => e.id)),
  };
}

export function scoreSignal(e: SignalEvent, ctx: Context): SignalTier {
  const core = ctx.core.has(e.productSlug ?? "");
  if (e.kind === "era") return 0;
  if (e.source === "github-repo") return core ? 0 : 1;
  if (e.source === "x") return e.kind === "post" ? 2 : 1;
  if (e.source === "opencode-changelog" || e.kind !== "release") return e.tier;
  if (core && e.status === "shipped") {
    if (/@v?[1-9]\d*\.0\.0$/.test(e.id)) return 0;
    if (/@v?[1-9]\d*\.\d+\.0$/.test(e.id) || ctx.weeklyMinor.has(e.id)) return 1;
  }
  return ctx.first.has(e.id) ? 1 : 2;
}
