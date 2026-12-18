import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Play, Search, X } from "lucide-react";
import { ProductBrandTitle } from "./ProductBrandTitle";
import type { AnomalyDataset, BuilderProfile, ProductItem } from "../data/types";
import { formatNumber } from "../lib/format";

interface CommandPaletteProps {
  open: boolean;
  dataset: AnomalyDataset;
  onSelectProduct: (slug: string) => void;
  onClose: () => void;
}

type ResultItem =
  | { kind: "product"; product: ProductItem }
  | { kind: "builder"; builder: BuilderProfile }
  | { kind: "route"; to: "/" | "/feed" | "/team" | "/media" | "/stack"; label: string; hint: string };

const ROUTES: Array<Extract<ResultItem, { kind: "route" }>> = [
  { kind: "route", to: "/", label: "Index", hint: "All 57 releases & sticky cinema plate" },
  { kind: "route", to: "/feed", label: "Field log", hint: "170 release dispatches from X" },
  { kind: "route", to: "/team", label: "Builders", hint: "19 founders, engineers & designers" },
  { kind: "route", to: "/media", label: "Films & stills", hint: "11 launch films, stills & marks" },
  { kind: "route", to: "/stack", label: "The Anomaly stack", hint: "Blood → Rune → OpenTUI → OpenCode" },
];

export function CommandPalette({
  open,
  dataset,
  onSelectProduct,
  onClose,
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setQuery("");
      setCursor(0);
      const raf = requestAnimationFrame(() => {
        setVisible(true);
        inputRef.current?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }
    setVisible(false);
    const t = window.setTimeout(() => setMounted(false), 180);
    return () => window.clearTimeout(t);
  }, [open]);

  const humanBuilders = useMemo(
    () => dataset.builders.filter((b) => !b.isOrg),
    [dataset.builders],
  );

  const results = useMemo<ResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const out: ResultItem[] = [];

    const matchedProducts = q
      ? dataset.products
          .filter((p) =>
            `${p.name} ${p.slug} ${p.tagline} ${p.category} ${p.language} ${p.builders.map((b) => `${b.name} ${b.handle}`).join(" ")}`
              .toLowerCase()
              .includes(q),
          )
          .slice(0, 10)
      : dataset.products.slice(0, 8);

    for (const p of matchedProducts) out.push({ kind: "product", product: p });

    const matchedBuilders = q
      ? humanBuilders
          .filter((b) =>
            `${b.name} ${b.handle} ${b.role} ${b.bio}`.toLowerCase().includes(q),
          )
          .slice(0, 5)
      : humanBuilders.slice(0, 4);

    for (const b of matchedBuilders) out.push({ kind: "builder", builder: b });

    const matchedRoutes = q
      ? ROUTES.filter((r) =>
          `${r.label} ${r.hint}`.toLowerCase().includes(q),
        )
      : ROUTES;

    for (const r of matchedRoutes) out.push(r);

    return out;
  }, [query, dataset.products, humanBuilders]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  useEffect(() => {
    itemRefs.current[cursor]?.scrollIntoView({ block: "nearest" });
  }, [cursor]);

  const execute = (item: ResultItem) => {
    onClose();
    if (item.kind === "product") {
      onSelectProduct(item.product.slug);
    } else if (item.kind === "builder") {
      navigate({ to: "/", search: { builder: item.builder.handle } });
    } else {
      navigate({ to: item.to });
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setCursor((c) => (results.length ? (c + 1) % results.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setCursor((c) =>
          results.length ? (c - 1 + results.length) % results.length : 0,
        );
      } else if (e.key === "Enter" && results[cursor]) {
        e.preventDefault();
        execute(results[cursor]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, results, cursor]);

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[13vh] transition-all duration-180 ease-out ${
        visible ? "bg-black/75 backdrop-blur-sm opacity-100" : "pointer-events-none bg-black/0 opacity-0"
      }`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command search"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl overflow-hidden border border-white/[0.15] bg-[#08080a] shadow-2xl transition-all duration-180 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          visible ? "translate-y-0 scale-100 opacity-100" : "-translate-y-2 scale-[0.98] opacity-0"
        }`}
      >
        {/* Search header */}
        <div className="flex items-center gap-3 border-b border-white/[0.1] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-white/40" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, builders, films, or jump to page..."
            className="w-full bg-transparent text-sm text-white placeholder:text-white/35 focus-visible:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear"
              className="cursor-pointer p-1 text-white/40 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline font-mono-tech border border-white/[0.12] px-1.5 py-0.5 text-[10px] text-white/38">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[58vh] overflow-y-auto py-2">
          {results.length === 0 ? (
            <div className="px-4 py-12 text-center text-xs text-white/40">
              No matching products, builders, or views.
            </div>
          ) : (
            results.map((item, idx) => {
              const active = idx === cursor;
              const prevKind = idx > 0 ? results[idx - 1].kind : null;
              const showGroupLabel = prevKind !== item.kind;
              const groupLabel =
                item.kind === "product"
                  ? "Releases"
                  : item.kind === "builder"
                    ? "Builders"
                    : "Navigation";

              return (
                <div key={item.kind === "product" ? `p-${item.product.slug}` : item.kind === "builder" ? `b-${item.builder.handle}` : `r-${item.to}`}>
                  {showGroupLabel && (
                    <div className="px-4 pt-2.5 pb-1.5 anomaly-eyebrow text-[10px] text-white/35">
                      {groupLabel}
                    </div>
                  )}
                  <button
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    onMouseEnter={() => setCursor(idx)}
                    onClick={() => execute(item)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                      active ? "bg-white/[0.08] text-white" : "text-white/70 hover:bg-white/[0.04]"
                    }`}
                  >
                    {item.kind === "product" ? (
                      <>
                        <div className="flex min-w-0 items-center gap-3">
                          <ProductBrandTitle
                            product={item.product}
                            size="sm"
                            active={active}
                            eager
                          />
                          {item.product.video && (
                            <Play className="h-2.5 w-2.5 shrink-0 fill-current text-white/38" />
                          )}
                          <span className="hidden sm:inline truncate text-xs text-white/40">
                            {item.product.tagline}
                          </span>
                        </div>
                        <span className="font-mono-tech shrink-0 text-[11px] text-white/38">
                          {item.product.stars > 0
                            ? formatNumber(item.product.stars)
                            : item.product.category}
                        </span>
                      </>
                    ) : item.kind === "builder" ? (
                      <>
                        <div className="flex min-w-0 items-center gap-3">
                          <img
                            src={item.builder.avatar}
                            alt={item.builder.name}
                            className="h-6 w-6 shrink-0 rounded-full bg-white/10 object-cover"
                          />
                          <div className="min-w-0">
                            <span className="text-sm text-white/90">
                              {item.builder.name}
                            </span>
                            <span className="ml-2 font-mono-tech text-[11px] text-white/38">
                              @{item.builder.handle}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono-tech shrink-0 text-[11px] text-white/38">
                          {item.builder.productSlugs.length} works
                        </span>
                      </>
                    ) : (
                      <>
                        <div className="min-w-0">
                          <span className="text-sm text-white/90">
                            {item.label}
                          </span>
                          <span className="ml-2.5 text-xs text-white/40">
                            {item.hint}
                          </span>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white/35" />
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer keyboard hints */}
        <div className="hidden sm:flex items-center justify-between border-t border-white/[0.08] px-4 py-2 font-mono-tech text-[10px] text-white/32">
          <span>↑↓ navigate · ↵ open</span>
          <span>⌘K anywhere</span>
        </div>
      </div>
    </div>
  );
}
