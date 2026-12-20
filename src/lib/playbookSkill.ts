import type { BuilderProfile, Playbook } from "../data/types";

export function formatRule(rule: string) {
  return rule.replace(/^When\s+([^,]+),\s*/i, "WHEN $1 → ");
}

export function toSkillMarkdown(p: Playbook, builder?: BuilderProfile, origin = SITE_ORIGIN): string {
  const name = builder?.name ?? p.name;
  const description = `How ${name} builds software: ${p.oneLine}`;
  const lines = [
    "---", `name: ${p.handle.toLowerCase()}-playbook`, `description: ${JSON.stringify(description)}`, "---",
    "", `# How ${name} builds software`, "", p.oneLine, "", "## Principles",
  ];
  for (const [i, principle] of p.principles.entries()) {
    lines.push("", `### ${i + 1}. ${principle.claim}`);
    if (principle.quote) lines.push("", principle.quote.replace(/^/gm, "> "));
    if (principle.whenThen) lines.push("", formatRule(principle.whenThen));
    lines.push("", "Sources:");
    for (const source of principle.sources) {
      lines.push(`- [${source.title.replace(/[[\]]/g, "\\$&")}](<${source.url}>)${source.date ? ` · ${source.date}` : ""}`);
    }
  }
  if (p.antiPatterns.length) lines.push("", "## Doesn't do", "", ...p.antiPatterns.map(item => `- ${item}`));
  if (p.tryThis) lines.push("", "## Try this", "", p.tryThis);
  const path = p.handle === "anomaly" ? "/playbook" : `/playbook/${p.handle}`;
  lines.push("", "---", "", `[Playbook](${origin}${path}) · unofficial, sourced from public posts`, "");
  return lines.join("\n");
}
import { SITE_ORIGIN } from "../site";
