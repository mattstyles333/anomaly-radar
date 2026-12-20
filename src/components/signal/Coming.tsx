import { useState } from "react";
import type { SignalEvent } from "../../data/types";
import type { Catalog } from "./model";
import { BuilderLink } from "./BuilderLink";

export function Coming({ events, matches, data }: {
  events?: SignalEvent[];
  matches: (event: SignalEvent) => boolean;
  data: Catalog;
}) {
  const [open, setOpen] = useState(false);
  const items = events?.filter(e => (e.status === "teased" || e.status === "beta") && matches(e))
    .sort((a,b) => (b.at ?? b.date).localeCompare(a.at ?? a.date)) ?? [];
  return <aside aria-label="Coming soon" className="min-w-0 self-start lg:col-start-2 xl:sticky xl:top-56 xl:col-start-3 xl:row-start-1 xl:max-h-[calc(100vh-15rem)] xl:overflow-y-auto">
    <h2 className="anomaly-eyebrow hidden pb-4 xl:block">Coming · previews & betas ({items.length})</h2>
    <button aria-expanded={open} onClick={() => setOpen(!open)} className="font-mono-tech flex min-h-11 w-full items-center justify-between border-y border-(--rule) text-sm xl:hidden">
      Coming soon · {items.length}<span aria-hidden>{open ? "−" : "+"}</span>
    </button>
    <div className={open ? "" : "hidden xl:block"}>
      {!items.length && events && <p className="py-4 text-sm text-(--ink-secondary)">No previews match these filters.</p>}
      {items.map(e => {
        const product = data.products.get(e.productSlug ?? "");
        const mark = product?.wordmark || product?.logo;
        const handle = e.people[0];
        return <div key={e.id} className="ledger-row grid gap-2 border-t border-(--rule) py-3 text-sm">
          <span className="font-mono-tech flex items-center gap-2 text-xs text-(--ink-secondary)">
            {mark ? <img width="80" height="16" className="h-4 w-20 object-contain object-left grayscale" src={mark} alt={product.name} />
              : product?.name ?? e.productSlug}
            <time className="ml-auto">{e.date}</time>
            {handle && <BuilderLink handle={handle} data={data} />}
          </span>
          <a href={e.url} target="_blank" rel="noreferrer" title={e.title}
            className="line-clamp-2 text-(--ink-secondary) hover:text-white hover:underline">{e.title} ↗</a>
        </div>;
      })}
    </div>
  </aside>;
}
