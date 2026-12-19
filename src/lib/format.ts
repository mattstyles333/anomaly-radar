import type { ProductCategory, ProductStatus } from "../data/types";

export const CATEGORIES: ProductCategory[] = [
  "Flagship",
  "Core Stack",
  "Native Apps",
  "Agent Tools",
  "Systems & Blood",
  "Dev & Infra",
  "Creative & Media",
  "Labs & Arcade",
];

export function formatNumber(n: number | null | undefined): string {
  if (!n || n <= 0) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString("en-US");
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "2-digit",
  });
}

export function formatStatusLabel(status: ProductStatus): string {
  switch (status) {
    case "flagship":
      return "FLAGSHIP";
    case "new":
      return "DEC '26 DROP";
    case "active":
      return "ACTIVE";
    case "experimental":
      return "LABS";
    case "archived":
      return "ARCHIVED";
  }
}

export function indexPad(i: number): string {
  return String(i + 1).padStart(2, "0");
}

export function formatReleaseTag(tag: string | null | undefined): string | null {
  if (!tag) return null;
  // Strip raw CI commit hash suffixes like ios-beta-c5c7ec94f3b7
  const stripped = tag.replace(/-[0-9a-f]{7,40}$/i, "");
  if (/^ios-beta$/i.test(stripped)) return "iOS Beta";
  if (stripped.includes("/")) {
    const parts = stripped.split("/");
    return parts[parts.length - 1];
  }
  return stripped;
}

export function formatRelativeAge(
  iso: string | null | undefined,
  nowMs = Date.now(),
): string {
  if (!iso) return "";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 48) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
