import type { ProductItem, SignalEvent } from "../../../src/data/types";
import type { Repo } from "./githubRepos";
import { clip } from "../text";

export interface Release {
  tag_name: string;
  published_at: string | null;
  draft: boolean;
  prerelease: boolean;
  html_url: string;
  author: { login: string } | null;
  body: string | null;
}

const noise = /^(?:chore(?:\([^)]*\))?!?:|(?:build\()?deps\b|bump\b|(?:update|upgrade)[ds]? (?:@|dependencies|deps\b|version\b|\S+ (?:from |to )v?\d)|version bump|v?\d+\.\d+\.\d+$)|\b(?:dependabot|renovate)\[bot\]/i;

const genericSections = new Set([
  "whats changed", "changes", "changelog", "improvements", "enhancements", "features",
  "new features", "fixes", "bug fixes", "bugfixes", "performance", "other", "misc",
  "miscellaneous", "chores", "maintenance", "dependencies", "documentation", "docs",
  "breaking changes", "new contributors", "full changelog", "contributors", "highlights",
  "notes", "release notes", "summary", "install", "installation", "downloads", "assets",
]);

function sectionName(text: string) {
  return text.toLowerCase().replace(/:[\w+-]+:/g, " ").replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function children(parent: SignalEvent, body: string, repo: Repo, handles: Map<string, string>) {
  const events: SignalEvent[] = [];
  let section = "";
  let skipContributors = false;
  let position = 0;
  function emit(raw: string, heading: boolean) {
    // Count even folded lines: curation references the original Markdown positions.
    position++;
    const refs = new Set<string>();
    const people = new Set<string>();
    const text = raw
      .replace(/<\/?(?:a|img|video|source|details|summary|p|div|br|span|picture|kbd|code|strong|em|b|i|table|td|tr)\b[^>]*>/gi, "")
      .replace(/https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+/g, url => {
        refs.add(url);
        return "";
      })
      .replace(/^(?:#\d+\s+)?[\da-f]{7,40}\b:?\s*(?:Thanks @[\w-]+!\s*)?(?:-\s*)?/i, "")
      .replace(/\s+in\s*$/, "")
      .replace(/\(\s*[, ]*\)/g, "")
      .replace(/\s+/g, " ").trim();
    if (heading) {
      section = text;
      const name = sectionName(text);
      skipContributors = name === "new contributors" || name === "contributors";
      if (genericSections.has(name)) return "";
    } else if (skipContributors) return "";
    if (/^full changelog(?:\s*:|$|\s+https?:)/i.test(text)) return "";
    // Earlier numbers may refer to issues; GitHub appends the merge PR last.
    const trailing = text.match(/\(#(\d+)\)$/);
    if (!refs.size && trailing) refs.add(`${repo.html_url}/pull/${trailing[1]}`);
    if (!text || noise.test(text) || /^(@[\w-]+\[bot\]:?|Release packages by @github-actions\[bot\]|Merge branch .*)$/i.test(text)) return "";
    for (const [, login] of text.matchAll(/@([\w-]+)/g)) {
      const handle = handles.get(login.toLowerCase());
      if (handle) people.add(handle);
    }
    const label = heading ? text : `${text} ${section}`;
    events.push({
      ...parent, id: `${parent.id}#${position}`, parentId: parent.id,
      tier: heading ? 2 : 3,
      kind: /\bfix(?:es|ed)?\b/i.test(label) ? "fix" : /\b(?:feat|features?|added)\b/i.test(label) ? "feature" : "improvement",
      title: clip(text, 90), summary: text.length > 90 ? clip(text, 280) : undefined,
      people: people.size ? [...people] : parent.people,
      refs: refs.size ? [...refs] : undefined,
    });
    return "";
  }
  Bun.markdown.render(body, {
    heading: text => emit(text, true),
    listItem: text => emit(text, false),
    image: () => "",
    link: (text, { href }) => href?.includes("/pull/") ? `${text} ${href}` : text,
  });
  return events;
}

export function githubReleases(repo: Repo, product: ProductItem, releases: Release[], handles: Map<string, string>): SignalEvent[] {
  return releases.flatMap(release => {
    const at = release.published_at;
    if (release.draft || !at) return [];
    const login = handles.get(release.author?.login.toLowerCase() ?? "");
    const name = repo.full_name === "anomalyco/ion" ? "Ion" : product.name;
    const parent: SignalEvent = {
      id: `release:${repo.full_name}@${release.tag_name}`, at, date: at.slice(0, 10),
      tier: 2, kind: "release", status: release.prerelease ? "beta" : "shipped",
      title: clip(`${name} ${release.tag_name}`, 90), productSlug: product.slug,
      people: login ? [login] : [], url: release.html_url, source: "github-release",
    };
    return [parent, ...children(parent, release.body ?? "", repo, handles)];
  });
}
