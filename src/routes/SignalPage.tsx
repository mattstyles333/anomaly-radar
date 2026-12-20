import { useEffect, useMemo, useState } from "react";
import { useAnchorScroll } from "../components/signal/zoom";
import { Coming } from "../components/signal/Coming";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { useSignalIndex } from "../data/academyQuery";
import { useAnomalyDataset } from "../data/anomalyQuery";
import { Controls } from "../components/signal/Controls";
import { MonthList, TimelineMonth } from "../components/signal/Timeline";
import { catalog, matcher, monthName, number, type Month } from "../components/signal/model";

const parsers = {
  depth: parseAsInteger.withDefault(1),
  product: parseAsString.withDefault(""),
  who: parseAsString.withDefault(""),
  q: parseAsString.withDefault(""),
};

function useVisibleMonths(months: Month[]) {
  const [visible, setVisible] = useState<Month[]>([]);
  useEffect(() => {
    const ids = new Set<string>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) ids.add(entry.target.id);
        else ids.delete(entry.target.id);
      }
      setVisible(months.filter(m => ids.has(m.month)));
    }, { rootMargin: "-200px 0px 0px" });
    document.querySelectorAll("[data-month]").forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [months]);
  return visible;
}

export function SignalPage() {
  const { dataset } = useAnomalyDataset();
  const data = useMemo(() => catalog(dataset), [dataset]);
  const { data: index, isError, refetch } = useSignalIndex();
  const [{ depth: raw, product, who, q }, update] = useQueryStates(parsers);
  const depth = raw >= 0 && raw <= 3 ? raw : 1;
  const { change, pinned } = useAnchorScroll(depth, update);
  const matches = useMemo(() => matcher({ product, who, q }, data), [product, who, q, data]);
  const filter = [product, who, q.trim()].filter(Boolean).join(" · ");
  const timeline = useMemo(() => (index?.months ?? []).map(month => ({
    month, events: index!.events.filter(e => e.date.startsWith(month.month) && matches(e)),
  })).filter(({ month, events }) => events.some(e => e.tier <= depth) ||
    (depth >= 2 && month.counts.slice(2, depth + 1).some(Boolean))), [index, matches, depth]);
  const months = useMemo(() => timeline.map(t => t.month), [timeline]);
  const visible = useVisibleMonths(months);
  const range = visible.length > 1 ? `${monthName(visible[visible.length - 1].month)} – ${monthName(visible[0].month)}`
    : visible.length ? monthName(visible[0].month) : "";
  const counts = [0, 1, 2, 3].map(i => visible.reduce((sum, m) => sum + m.counts[i], 0));
  const empty = useMemo(() => <div className="space-x-4 wrap-anywhere">
    <p>{filter ? `Nothing at this depth for “${filter}”.` : "Nothing at this depth."}</p>
    {depth < 3 && <button className="min-h-11 underline" onClick={() => change(depth + 1)}>Go deeper</button>}
    {filter && <button className="min-h-11 underline" onClick={() => void update({ product: "", who: "", q: "" })}>Clear filters</button>}
  </div>, [filter, change, depth, update]);
  const total = index?.months.reduce((sum, m) => m.counts.reduce((s, n) => s + n, sum), 0);
  return <div data-zoom className="mx-auto max-w-[1380px] touch-pan-x touch-pan-y px-5 sm:px-8">
    <header className="grid gap-3 py-8">
      <div className="anomaly-eyebrow">Signal{total ? ` · ${number(total)} changes · ${data.products.size} products · since ${index?.months.at(-1)?.month.slice(0, 4)}` : ""}</div>
      <h1 className="anomaly-display text-4xl text-balance sm:text-6xl">What changed that matters.</h1>
      <p className="text-sm text-(--ink-secondary)">Every Anomaly launch, release and tease, sorted into four depths. Start with the highlights; go deeper when you want the detail.</p>
    </header>
    <Controls depth={depth} change={change} filters={{ product, who, q }} update={update} data={data} counts={counts} range={range} />
    <div className="grid gap-4 py-8 lg:grid-cols-[168px_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[168px_minmax(0,1fr)_280px]">
      <MonthList months={months} visible={visible} depth={depth} />
      <Coming events={index?.events} matches={matches} data={data} />
      <div className="min-w-0 lg:col-start-2 xl:row-start-1">
        {isError ? <p role="alert">Couldn't load the Signal index. <button className="min-h-11 underline" onClick={() => void refetch()}>Retry</button></p>
          : !index ? <p role="status">Loading Signal…</p>
          : !timeline.length ? empty
          : timeline.map(({ month, events }) => <TimelineMonth key={month.month} month={month} index={events}
              pinned={month.month === pinned} data={data} matches={matches} depth={depth} empty={empty} />)}
      </div>
    </div>
    {index && <p className="font-mono-tech border-t border-(--rule) py-8 text-xs text-(--ink-secondary)">
      Sources: GitHub releases, the opencode.ai changelog and posts on X. Updated {new Date(index.generatedAt).toLocaleString("en-GB", {
        day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC",
      })} UTC. Unofficial.
    </p>}
  </div>;
}
