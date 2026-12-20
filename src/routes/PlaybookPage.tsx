import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AudioLines, BookOpen, Copy, Download, FileText, Github, Link2, Mic, Twitter } from "lucide-react";
import { usePlaybooks, useTeamStats } from "../data/academyQuery";
import { useAnomalyDataset } from "../data/anomalyQuery";
import type { BuilderProfile, Playbook, PlaybookPrinciple } from "../data/types";
import { formatRule, toSkillMarkdown } from "../lib/playbookSkill";
import { useProductNav } from "../lib/productNavContext";

const icons = { x: Twitter, blog: FileText, docs: BookOpen, talk: Mic, podcast: AudioLines, github: Github, other: Link2 };
const quietLink = "inline-flex min-h-11 items-center text-white/70 hover:text-white hover:underline";
const control = "inline-flex min-h-11 items-center justify-center gap-2 px-4 font-mono-tech text-sm cursor-pointer active:opacity-70";

function download(markdown: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
  a.download = "SKILL.md";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function Principle({ item, number }: { item: PlaybookPrinciple; number: number }) {
  return (
    <>
      <div className="flex items-baseline gap-4 md:block">
        <span className="font-mono-tech text-xl text-white/70 lg:text-2xl">{String(number).padStart(2, "0")}</span>
        <p className="anomaly-eyebrow text-white/60 md:mt-2">{item.topic}</p>
      </div>
      <h2 className="anomaly-heading text-2xl lg:text-3xl">{item.claim}</h2>
      <div className="flex min-w-0 flex-col gap-4 md:col-start-2 lg:col-start-3">
        {item.whenThen && <p className="leading-relaxed">{formatRule(item.whenThen)}</p>}
        {item.quote && (
          <details>
            <summary className="cursor-pointer py-3 text-sm text-white/70 hover:text-white">Original quote</summary>
            <blockquote className="border-l border-white/60 pl-4 font-mono-tech text-sm leading-relaxed whitespace-pre-line text-white/70">
              {item.quote}
            </blockquote>
          </details>
        )}
        <div className="flex flex-wrap gap-2">
          {item.sources.map(source => {
            const Icon = icons[source.kind];
            return (
              <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer"
                className="inline-flex min-h-11 max-w-full items-center gap-2 border border-white/20 px-3 py-2 font-mono-tech text-xs text-white/70 hover:border-white/60 hover:text-white lg:min-h-8">
                <Icon size={14} className="shrink-0" aria-label={source.kind} />
                <span>{source.title}{source.date && <> · <time>{source.date}</time></>} ↗</span>
              </a>
            );
          })}
        </div>
      </div>
    </>
  );
}

function Manual({ book, builder }: { book: Playbook; builder?: BuilderProfile }) {
  const [topic, setTopic] = useState("all");
  const [active, setActive] = useState(-1);
  const [copyLabel, setCopyLabel] = useState("Copy");
  const list = useRef<HTMLOListElement>(null);
  const { isOverlayOpen } = useProductNav();
  const team = book.handle === "anomaly";
  const topics = [...new Set(book.principles.map(p => p.topic))];
  const visible = book.principles.filter(p => topic === "all" || p.topic === topic);
  const markdown = toSkillMarkdown(book, builder, window.location.origin);

  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopyLabel("Copied");
    } catch {
      setCopyLabel("Copy failed");
    }
  }

  useEffect(() => {
    if (copyLabel === "Copy") return;
    const timer = setTimeout(() => setCopyLabel("Copy"), 2500);
    return () => clearTimeout(timer);
  }, [copyLabel]);

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (isOverlayOpen || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('[role="dialog"]')) return;
      if (e.target instanceof HTMLElement && e.target.closest("input,textarea,select,[contenteditable]")) return;
      if (e.key === "d" && !e.repeat) download(markdown);
      const rows = list.current?.children;
      if (!rows?.length) return;
      if (e.key === "Enter" && active >= 0 && !document.activeElement?.closest("button,a")) {
        rows[active]?.querySelector("a")?.click();
      }
      if (e.key !== "j" && e.key !== "k") return;
      const next = Math.max(0, Math.min(rows.length - 1, active + (e.key === "j" ? 1 : -1)));
      setActive(next);
      const row = rows[next] as HTMLElement;
      row.focus({ preventScroll: true });
      row.scrollIntoView({ block: "center" });
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [active, markdown, isOverlayOpen]);

  return (
    <article>
      <header className="grid items-end gap-6 pb-8 lg:grid-cols-[1fr_auto]">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-4">
            {builder && <img className="portrait-mono size-16 shrink-0 rounded-full sm:size-24" src={builder.avatar} alt="" />}
            <div>
              <h1 className="anomaly-display text-4xl sm:text-6xl">{team ? "How Anomaly builds" : book.name}</h1>
              {builder && <p className="mt-2 text-sm text-white/70">{builder.role}</p>}
            </div>
          </div>
          <p className="max-w-3xl text-sm text-(--ink-secondary)">{book.oneLine}</p>
          {builder && (
            <div className="flex flex-wrap gap-x-6 font-mono-tech text-sm">
              <a className={quietLink} href={builder.xUrl}>X @{builder.handle} ↗</a>
              {builder.githubUrl && <a className={quietLink} href={builder.githubUrl}>GitHub ↗</a>}
              <Link className={quietLink} to="/team" search={{ builder: builder.handle }}>Team →</Link>
              <Link className={quietLink} to="/signal" search={{ who: builder.handle }}>Signal →</Link>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={`${control} bg-white text-black hover:bg-white/80`} onClick={() => download(markdown)}>
            <Download size={16} /> Download SKILL.md
          </button>
          <button className={`${control} border border-white/20 hover:border-white/60`} onClick={copy} aria-live="polite">
            <Copy size={16} /> {copyLabel}
          </button>
        </div>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-white/20 py-2 font-mono-tech text-xs">
        <div className="flex flex-wrap gap-2">
          {["all", ...topics].map(t => (
            <button key={t} aria-pressed={topic === t} className="min-h-11 cursor-pointer px-3 capitalize text-white/70 hover:text-white aria-pressed:bg-white/10 aria-pressed:text-white aria-pressed:underline lg:min-h-8"
              onClick={() => { setTopic(t); setActive(-1); }}>
              {t === "all" ? `All (${book.principles.length})` : t}
            </button>
          ))}
        </div>
        <span className="hidden text-white/60 lg:inline">j/k move · Enter source · d download</span>
      </div>
      <ol ref={list}>
        {visible.map((p, i) => (
          <li key={p.id} tabIndex={-1} data-active={active === i}
            className="ledger-row grid gap-4 py-8 focus:px-4 md:grid-cols-[6rem_1fr] lg:grid-cols-[6rem_4fr_5fr] lg:gap-12">
            <Principle item={p} number={book.principles.indexOf(p) + 1} />
          </li>
        ))}
      </ol>
      <div className="grid gap-6 py-8 md:grid-cols-2">
        {!!book.antiPatterns.length && (
          <section className="py-4">
            <h2 className="anomaly-heading text-2xl">Doesn’t do</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-white/80">
              {book.antiPatterns.map(item => <li key={item}>{item}</li>)}
            </ul>
          </section>
        )}
        {book.tryThis && (
          <section className="bg-white/5 p-6">
            <h2 className="anomaly-heading text-2xl">Try this</h2>
            <p className="mt-4 leading-relaxed">{book.tryThis}</p>
          </section>
        )}
      </div>
    </article>
  );
}

export function PlaybookPage({ handle }: { handle?: string }) {
  const { dataset } = useAnomalyDataset();
  const { data, isError, refetch } = usePlaybooks();
  const { data: team } = useTeamStats();
  const profiles = new Map(dataset.builders.map(b => [b.handle.toLowerCase(), b]));
  const order = new Map(dataset.builders.map((b, i) => [b.handle.toLowerCase(), i]));
  const ranks = new Map(team?.builders.map(b => [b.handle.toLowerCase(), b.rank]));
  const position = (p: Playbook) => ranks.get(p.handle.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
  const fallback = (p: Playbook) => order.get(p.handle.toLowerCase()) ?? dataset.builders.length;
  const books = data?.playbooks ?? [];
  const selected = books.find(p => p.handle.toLowerCase() === (handle?.toLowerCase() ?? "anomaly"));
  const builders = books.filter(p => p.handle !== "anomaly")
    .sort((a, b) => position(a) - position(b) || fallback(a) - fallback(b));
  const index = builders.findIndex(p => p === selected);
  const directory = !handle || selected?.handle === "anomaly";

  return (
    <div aria-busy={!data && !isError} className="animate-view-enter mx-auto max-w-[1380px] px-5 pt-8 pb-12 text-white [overflow-wrap:anywhere] aria-busy:min-h-screen sm:px-8">
      <div className="anomaly-eyebrow mb-3 flex items-center gap-6">
        {directory ? <>Playbook {builders.length > 0 && <a className={quietLink} href="#builders">{builders.length} builders ↓</a>}</>
          : <Link className={quietLink} to="/playbook">← All playbooks</Link>}
      </div>
      {selected ? <Manual key={selected.handle} book={selected} builder={profiles.get(selected.handle.toLowerCase())} />
        : <h1 role="status" className="anomaly-heading text-2xl">
          {isError ? <>Could not load playbooks. <button className={quietLink} onClick={() => refetch()}>Retry</button></>
            : !data ? "Loading playbooks…" : handle ? `No playbook for @${handle} yet.` : builders.length ? "How Anomaly builds" : "No playbooks yet."}
        </h1>}
      {directory && builders.length > 0 && (
        <section id="builders" className="scroll-mt-24 border-t border-white/20 pt-8">
          <h2 className="anomaly-heading mb-6 text-4xl">Builder playbooks</h2>
          <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
            {builders.map(book => {
              const b = profiles.get(book.handle.toLowerCase());
              return (
                <Link key={book.handle} to="/playbook/$handle" params={{ handle: book.handle }}
                  className="ledger-row flex flex-col gap-4 py-6">
                  <div className="flex items-center gap-4">
                    {b && <img className="portrait-mono size-12 rounded-full" src={b.avatar} alt="" />}
                    <div>
                      <h3 className="anomaly-heading text-xl">{book.name}</h3>
                      <p className="text-sm text-white/70">{b?.role}</p>
                    </div>
                  </div>
                  <p>{book.oneLine}</p>
                  <span className="anomaly-eyebrow mt-auto text-white/70">{book.principles.length} principles →</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
      {index >= 0 && builders.length > 1 && (
        <nav aria-label="Builder playbooks" className="flex justify-between gap-4 border-t border-white/20 py-4">
          {[-1, 1].map(step => {
            const book = builders[(index + step + builders.length) % builders.length];
            return <Link key={step} className={quietLink} to="/playbook/$handle" params={{ handle: book.handle }}>
              {step < 0 ? `← ${book.name}` : `${book.name} →`}
            </Link>;
          })}
        </nav>
      )}
    </div>
  );
}
