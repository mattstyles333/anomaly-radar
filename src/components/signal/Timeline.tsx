import { memo, useEffect, useMemo, useRef, useState } from "react";
import { useSignalMonth } from "../../data/academyQuery";
import type { SignalEvent } from "../../data/types";
import { Day } from "./Day";
import { group, labels, monthName, number, type Catalog, type Month } from "./model";

export function MonthList({ months, active }: { months: Month[]; active?: string }) {
  return <nav aria-label="Months" className="font-mono-tech sticky top-56 hidden max-h-[calc(100vh-15rem)] self-start overflow-y-auto text-xs lg:block">
    {months.map(({ month, counts }) => <button key={month} aria-current={month === active ? "date" : undefined}
      onClick={() => document.getElementById(month)?.scrollIntoView({ behavior: "instant" })}
      className="flex min-h-8 w-full items-center gap-3 text-(--ink-secondary) hover:text-white aria-current:font-bold aria-current:text-white">
      {month}
      <span className="flex w-16 gap-0.5" aria-hidden>
        {counts.map((n, i) => <span key={i} className="h-1 min-w-px bg-current" style={{ flexGrow: Math.log1p(n), opacity: n ? 1 : 0.15 }} />)}
      </span>
    </button>)}
  </nav>;
}

interface Props {
  month: Month;
  depth: number;
  index: SignalEvent[];
  data: Catalog;
  matches: (e: SignalEvent) => boolean;
  empty: React.ReactNode;
}

export const TimelineMonth = memo(function TimelineMonth({ month: { month, counts }, index, depth, data, matches, empty }: Props) {
  const container = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const deep = depth >= 2 && counts[2] + counts[3] > 0;
  const query = useSignalMonth(deep && near ? month : null);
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
  return <section ref={container} id={month} data-month={month} className="scroll-mt-52 pb-12"
    style={deep && (!near || query.isLoading) ? { height: estimate } : undefined}>
    <header className="mb-4 border-b border-(--rule) pb-4">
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
