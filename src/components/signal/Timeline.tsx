import { memo, useEffect, useMemo, useRef, useState } from "react";
import { useSignalMonth } from "../../data/academyQuery";
import type { SignalEvent } from "../../data/types";
import { Day } from "./Day";
import { group, labels, monthName, number, type Catalog, type Month } from "./model";

export function MonthList({ months, visible, depth }: { months: Month[]; visible: Month[]; depth: number }) {
  const rail = useRef<HTMLElement>(null);
  const drag = useRef<{ start: number; y: number; height: number; current: number } | null>(null);
  const totals = months.map(m => m.counts.slice(0, depth + 1).reduce((a,b) => a + b, 0));
  const max = Math.max(1, ...totals);
  useEffect(() => {
    const nav = rail.current!;
    const current = nav.querySelector<HTMLElement>("[aria-current]");
    if (!current || drag.current) return;
    if (current.offsetTop < nav.scrollTop) nav.scrollTop = current.offsetTop;
    else if (current.offsetTop + current.offsetHeight > nav.scrollTop + nav.clientHeight)
      nav.scrollTop = current.offsetTop + current.offsetHeight - nav.clientHeight;
  }, [visible]);
  function jump(month: string) {
    document.getElementById(month)?.scrollIntoView({ behavior: "instant" });
  }
  return <nav ref={rail} aria-label="Months"
    onPointerMove={e => {
      const state = drag.current;
      if (!state) return;
      const i = state.start + Math.round((e.clientY - state.y) / state.height);
      if (months[i] && i !== state.current) {
        state.current = i;
        jump(months[i].month);
      }
    }}
    onLostPointerCapture={() => drag.current = null}
    className="font-mono-tech sticky top-56 hidden max-h-[calc(100vh-15rem)] self-start overflow-y-auto text-xs lg:row-span-2 lg:block">
    {months.map(({ month }, i) => <button key={month} data-jump={month} aria-current={visible.includes(months[i]) ? "date" : undefined}
      title={`${number(totals[i])} changes`}
      onPointerDown={e => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { start: i, current: i, y: e.clientY, height: e.currentTarget.offsetHeight };
      }}
      onClick={e => { if (!e.detail || e.currentTarget.contains(document.elementFromPoint(e.clientX, e.clientY))) jump(month); }}
      className="flex min-h-8 w-full touch-none select-none items-center gap-3 border-l-2 border-transparent pl-2 text-(--ink-secondary) hover:text-white aria-[current=date]:border-white aria-[current=date]:bg-(--surface-plate) aria-[current=date]:font-bold aria-[current=date]:text-white">
      {month}
      <span className="w-16 bg-(--rule)" aria-hidden>
        <span className="block h-1 min-w-px bg-current" style={{ width: `${100 * totals[i] / max}%` }} />
      </span>
    </button>)}
  </nav>;
}

interface Props {
  pinned: boolean;
  month: Month;
  depth: number;
  index: SignalEvent[];
  data: Catalog;
  matches: (e: SignalEvent) => boolean;
  empty: React.ReactNode;
}

export const TimelineMonth = memo(function TimelineMonth({ month: { month, counts }, index, depth, data, matches, empty, pinned }: Props) {
  const container = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (pinned) setNear(true);
  }, [pinned]);
  const deep = depth >= 2 && counts[2] + counts[3] > 0;
  const query = useSignalMonth(deep && (near || pinned) ? month : null);
  const height = useRef({ depth, matches, value: 0 });
  useEffect(() => {
    if (!deep) return;
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "900px" });
    observer.observe(container.current!);
    return () => observer.disconnect();
  }, [deep]);
  useEffect(() => {
    if (!query.data) return;
    const observer = new ResizeObserver(([entry]) => {
      height.current = { depth, matches, value: entry.borderBoxSize[0].blockSize };
    });
    observer.observe(container.current!);
    return () => observer.disconnect();
  }, [depth, matches, query.data]);
  const days = useMemo(() => group([...index, ...(query.data?.events.filter(matches) ?? [])], depth),
    [index, query.data, depth, matches]);
  const name = monthName(month);
  const previous = height.current;
  const estimate = previous.depth === depth && previous.matches === matches && previous.value
    || Math.max(480, counts[2] * 32 + (depth === 3 ? Math.min(counts[3], 1240) * 24 : 0));
  return <section ref={container} id={month} data-month={month} className={`scroll-mt-52 pb-12 ${pinned ? "[&>[data-day]]:[content-visibility:visible]" : ""}`}
    style={deep && ((!near && !pinned) || query.isLoading) ? { height: estimate } : undefined}>
    <header style={{ viewTransitionName: `month-${month}` }} className="mb-4 min-h-24 border-b border-(--rule) pb-4">
      <h2 className="anomaly-display text-[28px] sm:text-[40px]">{name}</h2>
      <p className="font-mono-tech mt-2 text-xs leading-5 text-balance text-(--ink-secondary)">
        {counts.map((n, i) => `${number(n)} ${n === 1 && i < 2 ? labels[i].slice(0, -1) : labels[i]}`.toLowerCase()).join(" · ")}
      </p>
    </header>
    {deep && !query.data ? query.isError
      ? <p role="alert">Couldn't load {name}. <button className="min-h-11 underline" onClick={() => void query.refetch()}>Retry</button></p>
      : near && <div role="status" className="font-mono-tech text-xs">Loading {name}…
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="my-4 h-8 bg-(--surface-plate) motion-safe:animate-pulse" />)}
      </div>
      : days.length ? days.map(day => <Day key={day.date} day={day} data={data} />) : empty}
  </section>;
});
