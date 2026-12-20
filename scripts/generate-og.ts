import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import type { WorkerCatalog } from "../src/data/types";
import {
  renderBuilderOgSvg,
  renderPageOgSvg,
  renderProductOgSvg,
  type PageCardInput,
} from "../worker/ogCardSvg";

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");
const OG_ROOT = path.join(PUBLIC, "og");
const CATALOG_PATH = path.join(ROOT, "src/data/workerCatalog.json");

const SYSTEM_FONT_CANDIDATES = [
  "/usr/share/fonts/opentype/urw-base35/NimbusSans-Regular.otf",
  "/usr/share/fonts/opentype/urw-base35/NimbusSans-Bold.otf",
  "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
  "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
  "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
  "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
];

const AVAILABLE_FONTS = SYSTEM_FONT_CANDIDATES.filter((p) => fs.existsSync(p));

function sniffMime(buf: Buffer, ext: string): string | null {
  if (buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return "image/png";
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return ext === ".png"
    ? "image/png"
    : ext === ".webp"
      ? "image/webp"
      : ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : null;
}

function loadImageAsDataUri(relPath: string | null | undefined): string | undefined {
  if (!relPath) return undefined;
  const clean = relPath.startsWith("/") ? relPath.slice(1) : relPath;
  const full = path.join(PUBLIC, clean);
  if (!fs.existsSync(full)) return undefined;
  const buf = fs.readFileSync(full);
  const mime = sniffMime(buf, path.extname(full).toLowerCase());
  if (!mime) return undefined;
  return `data:${mime};base64,${buf.toString("base64")}`;
}

function renderSvgToPng(svg: string): Buffer {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: 1200 },
    font: {
      fontFiles: AVAILABLE_FONTS,
      loadSystemFonts: AVAILABLE_FONTS.length === 0,
      defaultFontFamily: "Liberation Sans",
    },
  });
  return resvg.render().asPng();
}

function main() {
  const catalog = JSON.parse(
    fs.readFileSync(CATALOG_PATH, "utf8"),
  ) as WorkerCatalog;

  fs.mkdirSync(path.join(OG_ROOT, "product"), { recursive: true });
  fs.mkdirSync(path.join(OG_ROOT, "builder"), { recursive: true });
  fs.mkdirSync(path.join(OG_ROOT, "page"), { recursive: true });

  // Cache builder avatars as base64 data URIs
  const builderAvatars: Record<string, string> = {};
  for (const b of catalog.builders) {
    const uri = loadImageAsDataUri(b.avatar);
    if (uri) builderAvatars[b.handle.toLowerCase()] = uri;
  }

  const productNameBySlug = new Map(
    catalog.products.map((p) => [p.slug, p.name]),
  );

  let count = 0;
  let totalBytes = 0;

  // 1. Page OG cards
  const pages: Array<PageCardInput["page"]> = [
    "index",
    "graph",
    "signal",
    "playbook",
    "feed",
    "team",
    "media",
    "stack",
  ];
  for (const page of pages) {
    const svg = renderPageOgSvg({ page, catalog });
    const png = renderSvgToPng(svg);
    fs.writeFileSync(path.join(OG_ROOT, "page", `${page}.png`), png);
    count++;
    totalBytes += png.byteLength;
  }

  // 2. Product OG cards (all indexed products)
  for (const product of catalog.products) {
    const svg = renderProductOgSvg({ product, builderAvatars });
    const png = renderSvgToPng(svg);
    fs.writeFileSync(
      path.join(OG_ROOT, "product", `${product.slug}.png`),
      png,
    );
    count++;
    totalBytes += png.byteLength;
  }

  // 3. Builder OG cards (human builders)
  for (const builder of catalog.builders) {
    if (builder.isOrg) continue;
    const productNames = builder.productSlugs.map(
      (s) => productNameBySlug.get(s) || s,
    );
    const svg = renderBuilderOgSvg({
      builder,
      productNames,
      avatarDataUri: builderAvatars[builder.handle.toLowerCase()],
    });
    const png = renderSvgToPng(svg);
    fs.writeFileSync(
      path.join(OG_ROOT, "builder", `${builder.handle.toLowerCase()}.png`),
      png,
    );
    count++;
    totalBytes += png.byteLength;
  }

  console.log(
    `Generated ${count} OG PNG cards (${(totalBytes / 1024 / 1024).toFixed(2)} MB total) using ${AVAILABLE_FONTS.length} fonts.`,
  );
}

main();
