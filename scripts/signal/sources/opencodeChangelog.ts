import type { SignalEvent } from "../../../src/data/types";
import { clip } from "../text";

const base = "https://opencode.ai/changelog";

function text(raw: string) {
  return Bun.markdown.render(raw, {
    image: () => "",
    link: (label, { href }) => href?.includes("/pull/") ? "" : label,
  }).replace(/\(\s*[, ]*\)/g, "").replace(/\s+/g, " ").trim();
}

function details(raw: string) {
  const refs = [...new Set(raw.match(/https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+/g))];
  return { summary: clip(text(raw), 280) || undefined, refs: refs.length ? refs : undefined };
}

function parse(pages: string[]) {
  const events: SignalEvent[] = [];
  const covered = new Set<string>();
  for (const page of pages) {
    const entries = page.split(/^### /m).slice(1);
    if (!entries.length) throw new Error("Empty OpenCode changelog page");
    for (const entry of entries) {
      const header = entry.match(/^\[(.+)\]\((https:\/\/opencode\.ai\/changelog\/(v[\d.]+))\)\s+(\d{4}-\d\d-\d\d) · (.+)$/m);
      if (!header) throw new Error(`Unknown changelog header: ${entry.slice(0, 100)}`);
      const [, headline, url, version, date, versions] = header;
      for (const tag of versions.split(", ")) covered.add(tag);
      const body = entry.slice(header[0].length).split(/^Released in /m)[0].trim();
      const [intro, ...sections] = body.split(/^#### /m);
      const parentId = `oc:${version}#h`;
      const common = { date, url, source: "opencode-changelog", productSlug: "opencode", status: "shipped", people: [] } satisfies Partial<SignalEvent>;
      events.push({
        ...common, id: parentId, tier: 1, kind: "release",
        title: clip(text(headline), 90), ...details(intro.split("\n\n")[0]),
      });
      let feature = 0;
      let bullet = 0;
      for (const section of sections) {
        const [heading, ...lines] = section.trim().split("\n");
        if (heading !== "Improvements" && heading !== "Fixes") {
          events.push({
            ...common, parentId, id: `oc:${version}#f${++feature}`, tier: 2, kind: "feature",
            title: clip(text(heading), 90), ...details(lines.filter(line => !line.startsWith("- ")).join("\n")),
          });
        }
        for (const line of lines) {
          if (!line.startsWith("- ")) continue;
          const info = details(line.slice(2));
          if (!info.summary) continue;
          events.push({
            ...common, parentId, id: `oc:${version}#b${++bullet}`, tier: 3,
            kind: heading === "Fixes" ? "fix" : "improvement",
            title: clip(info.summary.split(/[,;]\s|(?<=\.)\s/)[0], 90), ...info,
          });
        }
      }
    }
  }
  return { events, covered };
}

export async function opencodeChangelog(cache: string, refresh: boolean) {
  async function read(suffix: string) {
    const file = Bun.file(`${cache}/changelog${encodeURIComponent(suffix)}`);
    if (!refresh && await file.exists()) return file.text();
    const response = await fetch(base + suffix);
    if (!response.ok) throw new Error(`${base}${suffix}: ${response.status}`);
    const raw = await response.text();
    await Bun.write(file, raw);
    return raw;
  }

  // The paginated Markdown includes PR links omitted from RSS, even for recent entries.
  const [rss, first] = await Promise.all([read(".xml"), read(".md")]);
  const count = Number(first.match(/^1 \/ (\d+)/m)?.[1]);
  if (!count) throw new Error("Missing OpenCode changelog pagination");
  const pages = [first];
  for (let i = 2; i <= count; i += 4) {
    const batch = Array.from({ length: Math.min(4, count - i + 1) }, (_, n) => read(`.md?page=${i + n}`));
    pages.push(...await Promise.all(batch));
  }
  const result = parse(pages);
  const recent = [...rss.matchAll(/<link>https:\/\/opencode\.ai\/changelog\/(v[\d.]+)<\/link>/g)];
  if (!recent.length || recent.some(([, tag]) => !result.covered.has(tag)))
    throw new Error("OpenCode archive and RSS out of sync; retry with --refresh");
  return result;
}
