import type { ProductItem, SignalEvent, SignalIndex, SignalMonth } from "../../src/data/types";
import { context, scoreSignal } from "./score";

interface Curation {
  eras: SignalEvent[];
  overrides: Record<string, Partial<Pick<SignalEvent, "tier" | "why" | "title">> & { hide?: boolean }>;
}

export function snapshot(events: SignalEvent[], products: ProductItem[], curation: Curation, generatedAt: string) {
  const unique = new Map([...events, ...curation.eras].map(e => [e.id, e]));
  const ids = new Intl.Collator("en", { numeric: true });
  const sorted = [...unique.values()].sort((a, b) =>
    (b.at ?? b.date).localeCompare(a.at ?? a.date) ||
    (a.source === "x" && b.source === "x" ? ids.compare(b.id, a.id) : ids.compare(a.id, b.id)));
  const ctx = context(products, sorted);
  const index: SignalIndex = { generatedAt, months: [], events: [] };
  const chunks = new Map<string, SignalMonth>();
  for (const event of sorted) {
    const { hide, ...changes } = curation.overrides[event.id] ?? {};
    if (hide) continue;
    const e = { ...event, tier: scoreSignal(event, ctx), ...changes };
    const month = e.date.slice(0, 7);
    if (!chunks.has(month)) {
      chunks.set(month, { month, events: [] });
      index.months.push({ month, counts: [0, 0, 0, 0] });
    }
    index.months.at(-1)!.counts[e.tier]++;
    (e.tier < 2 ? index : chunks.get(month)!).events.push(e);
  }
  return { index, chunks };
}
