import fs from "node:fs";
import path from "node:path";
import dataset from "../src/data/generated.json";
import type { Playbook, PlaybookSet } from "../src/data/types";

const directory = "research/academy/playbooks";
const handles = new Set(["anomaly", ...dataset.builders.map((builder) => builder.handle)]);
const seen = new Set<string>();

function readPlaybook(file: string): Playbook {
  function invalid(field: string, reason: string): never {
    console.error(`${file}: ${field}: ${reason}`);
    process.exit(1);
  }

  function text(field: string, value: unknown, limit = Infinity) {
    if (typeof value !== "string" || !value.trim()) invalid(field, "expected non-empty text");
    if ([...value].length > limit) invalid(field, `maximum ${limit} characters`);
  }

  let book: Playbook;
  try {
    book = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    invalid("JSON", String(error));
  }
  if (!handles.has(book?.handle)) invalid("handle", "unknown builder");
  if (seen.has(book.handle)) invalid("handle", "duplicate playbook");
  seen.add(book.handle);
  text("name", book.name);
  text("oneLine", book.oneLine);
  text("updatedAt", book.updatedAt);
  if (book.tryThis !== null) text("tryThis", book.tryThis);
  if (!Array.isArray(book.antiPatterns)) invalid("antiPatterns", "expected an array");
  book.antiPatterns.forEach((item, i) => text(`antiPatterns[${i}]`, item));
  if (!Array.isArray(book.principles)) invalid("principles", "expected an array");
  const ids = new Set<string>();
  for (const [i, principle] of book.principles.entries()) {
    const field = `principles[${i}]`;
    text(`${field}.id`, principle?.id);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(principle.id) || ids.has(principle.id)) {
      invalid(`${field}.id`, "expected a unique kebab-case id");
    }
    ids.add(principle.id);
    text(`${field}.claim`, principle.claim, 110);
    if (principle.quote !== null) text(`${field}.quote`, principle.quote, 280);
    if (principle.whenThen !== null) text(`${field}.whenThen`, principle.whenThen, 160);
    if (!["shipping", "quality", "design", "team", "product", "tools", "agents", "other"].includes(principle.topic)) {
      invalid(`${field}.topic`, "unknown topic");
    }
    if (!Array.isArray(principle.sources) || !principle.sources.length) {
      invalid(`${field}.sources`, "expected at least one HTTPS source");
    }
    for (const [j, source] of principle.sources.entries()) {
      const key = `${field}.sources[${j}]`;
      text(`${key}.url`, source?.url);
      if (!URL.canParse(source.url) || new URL(source.url).protocol !== "https:") {
        invalid(`${key}.url`, "expected an HTTPS URL");
      }
      text(`${key}.title`, source.title);
      if (source.date !== null) text(`${key}.date`, source.date);
      if (!["x", "blog", "talk", "github", "podcast", "docs", "other"].includes(source.kind)) {
        invalid(`${key}.kind`, "unknown source kind");
      }
    }
  }
  return book;
}

const files = fs.existsSync(directory) ? fs.readdirSync(directory).filter((f) => f.endsWith(".json")).sort() : [];
const output: PlaybookSet = {
  generatedAt: new Date().toISOString(),
  playbooks: files.map((file) => readPlaybook(path.join(directory, file))),
};
fs.mkdirSync("public/academy", { recursive: true });
fs.writeFileSync("public/academy/playbooks.json", JSON.stringify(output));
