import { useState } from "react";
import type { SignalEvent } from "../../data/types";
import type { Catalog, group } from "./model";
import { BuilderLink } from "./BuilderLink";

function Highlight({ event, data, date }: { event: SignalEvent; data: Catalog; date: string }) {
  const p = data.products.get(event.productSlug ?? "");
  const image = p?.wordmark || p?.logo;
  const [failed, setFailed] = useState(false);
  return <div className="grid items-center gap-2 py-4 sm:grid-cols-[88px_96px_minmax(0,1fr)_auto]">
    <time className="font-mono-tech text-[11px] uppercase text-(--ink-secondary) sm:text-xs">{date}</time>
    {image && !failed
      ? <img loading="lazy" width="96" height="20" src={image} alt={p.name} onError={() => setFailed(true)}
          className="h-5 w-24 object-contain object-left grayscale" />
      : <span className="font-mono-tech text-xs uppercase">{p?.name ?? event.productSlug}</span>}
    <div className="min-w-0">
      <a data-signal={event.id} data-parent={event.parentId} href={event.url} target="_blank" rel="noreferrer"
        className="block scroll-mt-64 text-[17px] after:absolute after:inset-0 hover:underline">
        <span className="line-clamp-2">{event.title.endsWith("…") && event.source === "opencode-changelog"
          ? `OpenCode ${event.url.split("/").at(-1)} release notes` : event.title}</span>
      </a>
      <div className="line-clamp-2 text-sm text-(--ink-secondary)">{event.why || event.summary}</div>
    </div>
    <div className="flex items-center justify-end gap-3">
      {event.status !== "shipped" && <span className="font-mono-tech rounded-full border border-(--rule) px-2 text-[10px] uppercase">{event.status}</span>}
      <div className="flex flex-wrap">
        {event.people.map(h => <BuilderLink key={h} handle={h} data={data} />)}
      </div>
    </div>
  </div>;
}

export function Day({ day, data }: { day: ReturnType<typeof group>[number]; data: Catalog }) {
  const [expanded, setExpanded] = useState(false);
  const date = new Date(day.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  let dense = 0;
  return <section data-day={day.date} aria-label={day.date}
    className="border-b border-(--rule) [content-visibility:auto] [contain-intrinsic-size:auto_160px]">
    {day.lines[0].event.tier > 1 && <time className="font-mono-tech block py-2 text-xs uppercase">{date}</time>}
    {day.lines.map(({ event: e, level }) => {
      if (e.tier === 3 && ++dense > 40 && !expanded) return null;
      if (e.tier === 1) return <div key={e.id} className="ledger-row wrap-anywhere">
        <Highlight event={e} data={data} date={date} />
      </div>;
      return <a key={e.id} data-signal={e.id} data-parent={e.parentId} href={e.url} target="_blank" rel="noreferrer" title={e.title}
        className={`ledger-row block scroll-mt-64 wrap-anywhere focus:bg-(--surface-plate) ${level ? "ml-6 border-l border-(--rule-subtle) pl-3" : ""}`}>
        {e.tier === 0 ? <div className="border-y border-(--rule) bg-(--surface-plate) p-8">
          <div className="anomaly-eyebrow">Era · {date} {day.date.slice(0, 4)}</div>
          <div className="anomaly-heading mt-2 text-[22px] sm:text-[28px]">{e.title}</div>
          {e.why && <p className="mt-2 text-(--ink-secondary)">{e.why}</p>}
        </div>
          : e.tier === 2 ? <div className="flex min-h-11 items-center gap-3 py-1 text-sm text-(--ink-secondary) sm:min-h-8">
            {e.productSlug && <span className="font-mono-tech text-[11px] uppercase">{e.productSlug}</span>}{e.title}
          </div> : <div className="font-mono-tech flex min-h-11 items-center gap-2 text-[12.5px] text-(--ink-secondary) sm:min-h-6">
            <span className="truncate">{e.title}</span>
            {!!e.refs?.length && <span className="shrink-0">· {e.refs.length} PR{e.refs.length > 1 && "s"}</span>}
          </div>}
      </a>;
    })}
    {!expanded && day.dense > 40 && <button className="min-h-11 text-sm underline" onClick={() => setExpanded(true)}>
      Show {day.dense - 40} more
    </button>}
  </section>;
}
