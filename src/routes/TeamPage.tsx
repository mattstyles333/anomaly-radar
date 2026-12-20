import { useEffect, useMemo, useRef, useState } from "react";
import { parseAsString, useQueryState } from "nuqs";
import { Link, useNavigate } from "@tanstack/react-router";
import { usePlaybooks, useTeamStats } from "../data/academyQuery";
import type { AnomalyDataset, BuilderStats, ProductItem } from "../data/types";
import { formatNumber } from "../lib/format";
import { useProductNav } from "../lib/productNavContext";

const month = new Intl.DateTimeFormat("en-US", {
  month: "short", year: "numeric", timeZone: "UTC",
});

function Activity({ stats }: { stats?: BuilderStats }) {
  if (!stats) return <div className="min-h-14" />;
  if (!stats.githubLogin) return <p className="font-mono-tech text-xs">No public GitHub</p>;

  const weeks = stats.weeklyMergedPrs;
  const peak = Math.max(1, ...weeks);
  const y = (count: number) => 22 - 20 * count / peak;
  const points = weeks.map((count, i) => `${2 + 116 * i / (weeks.length - 1)},${y(count)}`);
  return (
    <div className="font-mono-tech space-y-2 text-xs text-(--ink-secondary)">
      <div className="flex flex-wrap items-center gap-x-4 leading-6">
        <span>{stats.mergedPrs90d.toLocaleString("en-US")} {stats.mergedPrs90d === 1 ? "PR" : "PRs"} · 90d</span>
        <span>{stats.productsLed} {stats.productsLed === 1 ? "product" : "products"}</span>
        {stats.firstContributionAt && stats.firstContributionUrl && (
          <a href={stats.firstContributionUrl} className="underline decoration-white/30 underline-offset-4 hover:text-white">
            First PR {month.format(new Date(stats.firstContributionAt))}
          </a>
        )}
      </div>
      <svg width="120" height="24" role="img" aria-label="merged PRs, 26 weeks">
        <polyline points={points.join(" ")} fill="none" stroke="currentColor" />
        <circle cx="118" cy={y(weeks.at(-1) ?? 0)} r="2" fill="currentColor" />
      </svg>
    </div>
  );
}

const components = ["prs", "products", "reach"] as const;
const shades = { prs: "bg-(--ink)", products: "bg-(--ink-secondary)", reach: "bg-(--ink-muted)" };

interface TeamPageProps {
  dataset: AnomalyDataset;
}

export function TeamPage({ dataset }: TeamPageProps) {
  const navigate = useNavigate();
  const { isOverlayOpen, openProduct } = useProductNav();
  const [focusedBuilder, setFocusedBuilder] = useQueryState(
    "builder",
    parseAsString,
  );
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const [activeHandle, setActiveHandle] = useState<string | null>(
    focusedBuilder || null,
  );

  const productMap = useMemo(() => {
    const m = new Map<string, ProductItem>();
    for (const p of dataset.products) m.set(p.slug, p);
    return m;
  }, [dataset.products]);

  const { data: team, isError } = useTeamStats();
  const { data: books } = usePlaybooks();
  const byHandle = useMemo(
    () => new Map(team?.builders.map((s) => [s.handle, s])),
    [team],
  );
  const humanBuilders = useMemo(
    () => dataset.builders.filter((b) => !b.isOrg).sort((a, b) =>
      (byHandle.get(a.handle)?.rank ?? Infinity) - (byHandle.get(b.handle)?.rank ?? Infinity)
    ),
    [dataset.builders, byHandle],
  );

  // Scroll to deep-linked ?builder=<handle>
  useEffect(() => {
    if (!focusedBuilder) return;
    const match = humanBuilders.find(
      (b) => b.handle.toLowerCase() === focusedBuilder.toLowerCase(),
    );
    if (match) {
      setActiveHandle(match.handle);
      requestAnimationFrame(() => {
        cardRefs.current.get(match.handle.toLowerCase())?.scrollIntoView({
          block: "center",
          behavior: "smooth",
        });
      });
    }
  }, [focusedBuilder, humanBuilders]);

  // j/k + Enter navigation across builder cards
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isOverlayOpen) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (humanBuilders.length === 0) return;

      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        const idx = humanBuilders.findIndex(
          (b) => b.handle.toLowerCase() === activeHandle?.toLowerCase(),
        );
        const next = humanBuilders[(idx + 1) % humanBuilders.length];
        if (next) {
          setActiveHandle(next.handle);
          cardRefs.current
            .get(next.handle.toLowerCase())
            ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      } else if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = humanBuilders.findIndex(
          (b) => b.handle.toLowerCase() === activeHandle?.toLowerCase(),
        );
        const prev =
          humanBuilders[idx <= 0 ? humanBuilders.length - 1 : idx - 1];
        if (prev) {
          setActiveHandle(prev.handle);
          cardRefs.current
            .get(prev.handle.toLowerCase())
            ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      } else if (e.key === "Enter" && activeHandle) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === "A" || activeTag === "BUTTON" || activeTag === "SUMMARY") return;
        e.preventDefault();
        navigate({ to: "/", search: { builder: activeHandle } });
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [humanBuilders, activeHandle, isOverlayOpen, navigate]);

  return (
    <div className="animate-view-enter mx-auto max-w-[1380px] px-5 sm:px-8">
      <section className="border-b border-white/[0.12] pt-12 pb-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h1 className="anomaly-display text-balance text-4xl sm:text-6xl text-white">
            The builders, ranked by what they ship.
          </h1>
          <div className="max-w-sm space-y-2 text-[13px] leading-relaxed text-white/48 md:text-right">
            <p>
              Ranked by a formula: merged pull requests in the last 90 days,
              products they lead, and reach on X. The formula and every number are below.
            </p>
            {focusedBuilder && (
              <button
                type="button"
                onClick={() => {
                  setFocusedBuilder(null);
                  setActiveHandle(null);
                }}
                className="cursor-pointer font-mono-tech text-[11px] text-white/60 underline decoration-white/30 underline-offset-4 hover:text-white"
              >
                Clear highlight (@{focusedBuilder})
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="min-h-12 text-sm text-(--ink-secondary)">
        {isError ? <p className="font-mono-tech py-4 text-xs">Rank data unavailable.</p> : team && (
          <details className="open:bg-(--surface-plate)">
            <summary className="cursor-pointer py-3.5 hover:text-white">How the rank works</summary>
            <div className="font-mono-tech space-y-4 px-3 pb-4 text-xs">
              <p className="max-w-prose leading-relaxed">{team.formula}</p>
              <table className="w-full max-w-3xl text-left">
                <thead>
                  <tr>
                    <th className="pr-2">#</th>
                    <th>Name</th>
                    <th className="w-1/2 py-2 text-left">
                      {components.map((key, i) => (
                        <span key={key} className="inline-block whitespace-nowrap">
                          {i > 0 && " · "}<span className={`inline-block h-2 w-2 ${shades[key]}`} /> {i ? key : "PRs"}
                        </span>
                      ))}
                    </th>
                    <th className="text-right">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {humanBuilders.map(({ name, handle }) => {
                    const s = byHandle.get(handle);
                    return s && (
                      <tr key={handle} className="border-t border-(--rule)">
                        <td className="pr-2">{s.rank}</td>
                        <th scope="row" className="py-1 pr-2 font-normal text-(--ink)">{name}</th>
                        <td>
                          <div className="flex h-1.5">
                            {components.map((key) => (
                              <span key={key} className={shades[key]} style={{ width: `${100 * s.breakdown[key]}%` }}>
                                <span className="sr-only">{key}: {s.breakdown[key].toFixed(3)}</span>
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="text-right">{s.score.toFixed(3)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </div>

      {/* Unboxed 3-column monograph portrait directory */}
      <section className="grid grid-cols-1 gap-x-10 gap-y-12 py-12 md:grid-cols-2 lg:grid-cols-3">
        {humanBuilders.map((b, idx) => {
          const stats = byHandle.get(b.handle);
          const book = books?.playbooks.find((p) => p.handle === b.handle);
          const isHighlighted =
            activeHandle !== null &&
            activeHandle.toLowerCase() === b.handle.toLowerCase();
          return (
            <article
              key={b.handle}
              ref={(el) => {
                const k = b.handle.toLowerCase();
                if (el) cardRefs.current.set(k, el);
                else cardRefs.current.delete(k);
              }}
              className={`group flex flex-col justify-between border-t pt-6 transition-colors ${
                isHighlighted
                  ? "border-white/75 bg-white/[0.03] px-4 pb-4 -mx-4"
                  : "border-white/[0.1]"
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <span className={`font-mono-tech w-[2ch] shrink-0 text-[28px] leading-none sm:text-[40px] ${stats && stats.rank <= 3 ? "text-(--ink)" : "text-(--ink-faint)"}`}>
                      {stats?.rank}
                    </span>
                    <img
                      width="56"
                      height="56"
                      src={b.avatar}
                      alt={b.name}
                      loading={idx < 9 ? "eager" : "lazy"}
                      decoding={idx < 9 ? "sync" : "async"}
                      className="portrait-mono h-14 w-14 shrink-0 bg-[#141416] object-cover"
                    />
                    <div className="min-w-0">
                      <h2 className="anomaly-heading text-xl text-white">
                        {b.name}
                      </h2>
                      <a
                        href={b.xUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono-tech break-all text-xs text-white/45 transition-colors hover:text-white"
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

                <Activity stats={stats} />
                <p className="text-xs text-white/55">{b.role}</p>
                {b.bio && b.bio.trim().toLowerCase() !== b.role.trim().toLowerCase() && (
                  <p className="text-sm leading-relaxed text-white/68">{b.bio}</p>
                )}

                {b.productSlugs.length > 0 && (
                  <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 pt-1 text-xs">
                    {b.productSlugs.slice(0, 8).map((slug) => {
                      const prod = productMap.get(slug);
                      return (
                        <button
                          key={slug}
                          type="button"
                          onClick={() => openProduct(slug)}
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

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3.5 text-xs text-white/40">
                <div className="flex flex-wrap items-center gap-4">
                  {book && (
                    <Link to="/playbook/$handle" params={{ handle: book.handle }}
                      className="inline-flex min-h-6 items-center text-(--ink) hover:underline">
                      Playbook →
                    </Link>
                  )}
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
          );
        })}
      </section>
    </div>
  );
}
