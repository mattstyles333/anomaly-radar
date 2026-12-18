import { useMemo } from "react";
import { useQueryState } from "nuqs";
import { useNavigate } from "@tanstack/react-router";
import type { AnomalyDataset, ProductItem } from "../data/types";
import { formatNumber } from "../lib/format";
import { itemParser } from "../lib/urlState";

interface TeamPageProps {
  dataset: AnomalyDataset;
}

export function TeamPage({ dataset }: TeamPageProps) {
  const navigate = useNavigate();
  const [, setItem] = useQueryState("item", itemParser);

  const productMap = useMemo(() => {
    const m = new Map<string, ProductItem>();
    for (const p of dataset.products) m.set(p.slug, p);
    return m;
  }, [dataset.products]);

  const humanBuilders = dataset.builders.filter((b) => !b.isOrg);

  return (
    <div className="animate-view-enter mx-auto max-w-[1380px] px-5 sm:px-8">
      <section className="border-b border-white/[0.12] pt-12 pb-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h1 className="anomaly-display text-4xl sm:text-6xl text-white">
            The builders.
          </h1>
          <p className="max-w-sm text-[13px] leading-relaxed text-white/48 md:text-right">
            {humanBuilders.length} founders, engineers, and designers shipping
            across Anomaly. Select any name to filter the index to their work.
          </p>
        </div>
      </section>

      {/* Unboxed 3-column monograph portrait directory */}
      <section className="grid grid-cols-1 gap-x-10 gap-y-12 py-12 md:grid-cols-2 lg:grid-cols-3">
        {humanBuilders.map((b, idx) => (
          <article
            key={b.handle}
            className="group flex flex-col justify-between border-t border-white/[0.1] pt-6"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={b.avatar}
                    alt={b.name}
                    loading={idx < 9 ? "eager" : "lazy"}
                    decoding={idx < 9 ? "sync" : "async"}
                    className="portrait-mono h-14 w-14 shrink-0 bg-[#141416] object-cover"
                  />
                  <div className="min-w-0">
                    <h2 className="anomaly-heading truncate text-xl text-white">
                      {b.name}
                    </h2>
                    <a
                      href={b.xUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono-tech text-xs text-white/45 transition-colors hover:text-white"
                    >
                      @{b.handle}
                    </a>
                  </div>
                </div>

                {b.followers && (
                  <span className="font-mono-tech text-[11px] text-white/35">
                    {formatNumber(b.followers)}
                  </span>
                )}
              </div>

              <p className="text-xs text-white/55">{b.role}</p>
              <p className="text-sm leading-relaxed text-white/68">{b.bio}</p>

              {b.productSlugs.length > 0 && (
                <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 pt-1 text-xs">
                  {b.productSlugs.slice(0, 8).map((slug) => {
                    const prod = productMap.get(slug);
                    return (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => setItem(slug)}
                        className="cursor-pointer border-b border-white/[0.16] pb-0.5 text-white/75 transition-colors hover:border-white hover:text-white"
                      >
                        {prod?.name || slug}
                      </button>
                    );
                  })}
                  {b.productSlugs.length > 8 && (
                    <button
                      type="button"
                      onClick={() =>
                        navigate({
                          to: "/",
                          search: { builder: b.handle },
                        })
                      }
                      className="cursor-pointer font-mono-tech text-[11px] text-white/40 transition-colors hover:text-white"
                    >
                      +{b.productSlugs.length - 8} more
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-3.5 text-xs text-white/40">
              <div className="flex items-center gap-4">
                <a
                  href={b.xUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  X
                </a>
                {b.githubUrl && (
                  <a
                    href={b.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    GitHub
                  </a>
                )}
                {b.postCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate({
                        to: "/feed",
                        search: { builder: b.handle },
                      })
                    }
                    className="cursor-pointer transition-colors hover:text-white"
                  >
                    {b.postCount} posts
                  </button>
                )}
              </div>

              {b.productSlugs.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    navigate({
                      to: "/",
                      search: { builder: b.handle },
                    })
                  }
                  className="cursor-pointer text-white/65 transition-colors hover:text-white"
                >
                  Filter index
                </button>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
