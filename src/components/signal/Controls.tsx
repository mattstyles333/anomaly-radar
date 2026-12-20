import { useEffect, useRef, useState } from "react";
import { useProductNav } from "../../lib/productNavContext";
import { labels, number, type Catalog, type Filters } from "./model";

const hints = ["Turning points in the company", "What a weekly reader needs", "Features worth knowing", "Every change we could find"];
interface Props {
  depth: number;
  change: (depth: number) => void;
  filters: Filters;
  update: (values: Partial<Filters>) => void;
  data: Catalog;
  counts: number[];
  range: string;
}

export function Controls({ depth, change, filters, update, data, counts, range }: Props) {
  const sheet = useRef<HTMLDialogElement>(null);
  const desktop = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState<number>();
  const { isOverlayOpen } = useProductNav();
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (isOverlayOpen || sheet.current?.open || e.altKey || e.metaKey || e.ctrlKey ||
        (e.target as HTMLElement).closest?.("input,select,textarea,[contenteditable=true]")) return;
      if (e.key === "/") {
        e.preventDefault();
        if (!desktop.current?.offsetWidth) sheet.current?.showModal();
        (sheet.current?.open ? sheet : desktop).current?.querySelector("input")?.focus();
      } else if (/^[0-3]$/.test(e.key)) change(Number(e.key));
      else if (e.key === "[" || e.key === "]") change(depth + (e.key === "[" ? -1 : 1));
      else if (e.key === "j" || e.key === "k") {
        const links = Array.from(document.querySelectorAll<HTMLAnchorElement>("[data-signal]"));
        const current = links.indexOf(document.activeElement as HTMLAnchorElement);
        const firstDay = current < 0 && Array.from(document.querySelectorAll("[data-day]"))
          .find(day => day.getBoundingClientRect().bottom > 200);
        const next = current < 0 ? firstDay && Array.from(firstDay.querySelectorAll<HTMLAnchorElement>("[data-signal]"))
          .find(link => link.getBoundingClientRect().bottom > 200)
          : links[current + (e.key === "j" ? 1 : -1)];
        if (next) {
          next.focus({ preventScroll: true });
          next.scrollIntoView({ block: "nearest", behavior: "instant" });
        }
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [depth, change, isOverlayOpen]);

  const fields = <>
    <select aria-label="Product" className="h-11 max-w-full bg-(--surface-plate) md:max-w-44" value={filters.product}
      onChange={e => update({ product: e.target.value })}>
      <option value="">All products</option>
      {[...data.products.values()].sort((a,b) => a.name.localeCompare(b.name)).map(p => <option key={p.slug} value={p.slug}>{p.name}</option>)}
    </select>
    <select aria-label="Person" className="h-11 max-w-full bg-(--surface-plate) md:max-w-40" value={filters.who}
      onChange={e => update({ who: e.target.value })}>
      <option value="">Everyone</option>
      {[...data.people.keys()].sort().map(h => <option key={h} value={h}>@{h}</option>)}
    </select>
    <input type="search" aria-label="Filter by words, product or person" value={filters.q}
      onChange={e => update({ q: e.target.value })} placeholder="Filter by words, product or person"
      className="h-11 min-w-0 border-b border-(--rule) md:flex-1" />
  </>;
  return <div className="font-mono-tech sticky top-[92px] z-20 border-y border-(--rule) bg-(--surface-plate) text-xs sm:top-[57px]">
    <div className="grid grid-cols-4 divide-x divide-(--rule)" role="group" aria-label="Depth">
      {labels.map((label, i) => <button key={label} title={hints[i]} aria-pressed={i === depth}
        onMouseEnter={() => setHint(i)} onMouseLeave={() => setHint(undefined)}
        onFocus={() => setHint(i)} onBlur={() => setHint(undefined)}
        onClick={() => change(i)}
        className="flex h-14 min-w-0 flex-col items-center justify-center uppercase hover:underline aria-pressed:bg-white aria-pressed:text-black lg:flex-row lg:gap-4">
        <span className="flex flex-col text-[11px] sm:flex-row sm:gap-2 sm:text-xs sm:tracking-wider"><span>0{i}</span>{label}</span>
        <span className="text-xl max-[420px]:sr-only">{number(counts[i] ?? 0)}</span>
      </button>)}
    </div>
    <div className="flex min-h-11 items-center justify-between gap-2 border-t border-(--rule) px-3 text-[11px] text-(--ink-secondary) md:min-h-6">
      <span>{hints[hint ?? depth]}</span>
      {range && <span className="hidden min-[420px]:block">Totals for {range}</span>}
      <span className="hidden md:block">[ ] depth · j/k move · / search</span>
      <button className="h-11 min-w-11 underline md:hidden" onClick={() => sheet.current?.showModal()}>Filter{Object.values(filters).some(Boolean) && " •"}</button>
    </div>
    <div ref={desktop} className="hidden min-h-11 items-center gap-6 px-3 md:flex">{fields}</div>
    <dialog ref={sheet} aria-label="Filter Signal" className="fixed inset-x-0 top-auto bottom-0 w-full max-w-full bg-(--surface-plate) p-5 text-white backdrop:bg-black/75">
      <div className="grid gap-3 text-sm">{fields}
        <button className="h-11 underline" onClick={() => sheet.current?.close()}>Done</button>
      </div>
    </dialog>
  </div>;
}
