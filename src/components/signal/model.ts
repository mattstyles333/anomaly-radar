import type { AnomalyDataset, SignalEvent, SignalIndex } from "../../data/types";

export type Month = SignalIndex["months"][number];
export type Filters = { product: string; who: string; q: string };
export const labels = ["Eras", "Highlights", "Notable", "Everything"];
export const number = (n: number) => n.toLocaleString("en-US");
export const monthName = (month: string) => new Date(month + "-01").toLocaleDateString("en-GB", {
  month: "long", year: "numeric", timeZone: "UTC",
});

export function catalog(dataset: AnomalyDataset) {
  return {
    products: new Map(dataset.products.map(p => [p.slug, p])),
    people: new Map(dataset.builders.map(p => [p.handle, p])),
  };
}
export type Catalog = ReturnType<typeof catalog>;

export function matcher({ product, who, q }: Filters, data: Catalog) {
  const term = q.trim().toLowerCase();
  return (e: SignalEvent) => {
    if (product && product !== e.productSlug) return false;
    if (who && !e.people.includes(who)) return false;
    return !term || [e.title, e.summary, e.why, e.productSlug, data.products.get(e.productSlug ?? "")?.name,
      ...e.people.flatMap(h => [h, data.people.get(h)?.name])].join(" ").toLowerCase().includes(term);
  };
}

export function group(events: SignalEvent[], depth: number) {
  const days = new Map<string, SignalEvent[]>();
  for (const event of events) {
    if (event.tier > depth) continue;
    if (!days.has(event.date)) days.set(event.date, []);
    days.get(event.date)!.push(event);
  }
  return [...days].sort(([a], [b]) => b.localeCompare(a)).map(([date, rows]) => {
    const ids = new Set(rows.map(e => e.id));
    const children = new Map<string, SignalEvent[]>();
    const roots = rows.filter(e => {
      if (!e.parentId || !ids.has(e.parentId)) return true;
      if (!children.has(e.parentId)) children.set(e.parentId, []);
      children.get(e.parentId)!.push(e);
      return false;
    });
    const flatten = (event: SignalEvent, level = 0): { event: SignalEvent; level: number }[] =>
      [{ event, level }, ...(children.get(event.id) ?? []).flatMap(child => flatten(child, level + 1))];
    roots.sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));
    return { date, lines: roots.flatMap(e => flatten(e)), dense: rows.filter(e => e.tier === 3).length };
  });
}
