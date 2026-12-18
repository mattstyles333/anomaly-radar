import type { CSSProperties } from "react";
import type { ProductItem } from "../data/types";

interface WordmarkOptic {
  sm: number;
  md: number;
  lg: number;
  dy?: number;
}

/**
 * Per-wordmark optical cap-height calibration (in px) measured against
 * 25px (md) / 36px (lg) / 15px (sm) Helvetica Neue display copy so every
 * brand mark shares identical visual weight and baseline poise.
 */
const WORDMARK_OPTICS: Record<string, WordmarkOptic> = {
  opencode: { sm: 12, md: 20, lg: 28, dy: 0.5 },
  darkline: { sm: 13, md: 21, lg: 30, dy: 0 },
  baku: { sm: 22, md: 35, lg: 48, dy: -1 },
  psychoscript: { sm: 24, md: 38, lg: 50, dy: -1.5 },
  opentui: { sm: 12, md: 20, lg: 28, dy: 0.5 },
  "models.dev": { sm: 11, md: 18, lg: 25, dy: 0.5 },
  openauth: { sm: 12, md: 19, lg: 26, dy: 0.5 },
  nightmail: { sm: 12, md: 21, lg: 28, dy: 0 },
  sst: { sm: 15, md: 24, lg: 34, dy: -0.5 },
};

/**
 * Icons that already ship with their own rounded square/squircle container
 * (so we mount them full-bleed inside the unified icon slot with p-0).
 * Bare glyphs (radiant, crypt, openmono, bank, antarctica) receive
 * 3px internal breathing room inside a matching #0d0d10 squircle slot.
 */
const FULL_BLEED_SQUIRCLE_SLUGS = new Set([
  "hex",
  "blood",
  "blood-motion",
  "blood-cli-suite",
  "parabox",
  "tear",
  "isocast",
  "hokum",
  "furiten",
  "justice",
  "bellhop",
  "browse",
  "grim",
  "rebase",
  "spaceman",
  "opencode-mobile",
]);

interface ProductBrandTitleProps {
  product: Pick<ProductItem, "slug" | "name" | "wordmark" | "logo">;
  size?: "sm" | "md" | "lg";
  active?: boolean;
  eager?: boolean;
}

export function ProductBrandTitle({
  product,
  size = "md",
  active = true,
  eager = false,
}: ProductBrandTitleProps) {
  const opacityClass = active
    ? "opacity-100"
    : "opacity-82 group-hover:opacity-100";

  // Fixed optical slot height (overflow-visible) keeps title -> tagline spacing
  // identical across all 57 items even for tall arched/mascot wordmarks.
  const slotHeightClass =
    size === "lg"
      ? "h-[42px]"
      : size === "sm"
        ? "h-[22px]"
        : "h-[32px]";

  // Tier 1: Official horizontal wordmark SVG/PNG with per-slug optical calibration
  if (product.wordmark) {
    const optic = WORDMARK_OPTICS[product.slug] || { sm: 13, md: 21, lg: 30, dy: 0 };
    const pxHeight = optic[size];
    const maxW = size === "lg" ? 280 : size === "sm" ? 150 : 210;
    const style: CSSProperties = {
      height: `${pxHeight}px`,
      maxWidth: `${maxW}px`,
      transform: optic.dy ? `translateY(${optic.dy}px)` : undefined,
    };

    return (
      <span className={`inline-flex ${slotHeightClass} items-center`}>
        <img
          src={product.wordmark}
          alt={product.name}
          loading={eager ? "eager" : "lazy"}
          decoding={eager ? "sync" : "async"}
          style={style}
          className={`w-auto object-contain object-left transition-opacity duration-150 ${opacityClass}`}
        />
        <span className="sr-only">{product.name}</span>
      </span>
    );
  }

  // Tier 2: Unified icon squircle slot + optically aligned display typography
  const textClass =
    size === "lg"
      ? "anomaly-display text-[32px] sm:text-[38px] leading-none"
      : size === "sm"
        ? "text-[15px] font-medium tracking-[-0.015em] leading-none"
        : "anomaly-heading text-[23px] sm:text-[25px] leading-none";

  const boxSizeClass =
    size === "lg"
      ? "h-8 w-8 rounded-[7px]"
      : size === "sm"
        ? "h-[18px] w-[18px] rounded-[4px]"
        : "h-6 w-6 rounded-[6px]";

  const gapClass =
    size === "lg" ? "gap-3" : size === "sm" ? "gap-2" : "gap-2.5";

  if (product.logo) {
    const isFullBleed = FULL_BLEED_SQUIRCLE_SLUGS.has(product.slug);
    const padClass = isFullBleed
      ? "p-0"
      : size === "sm"
        ? "p-[2px]"
        : "p-[3px]";

    return (
      <span className={`inline-flex ${slotHeightClass} items-center ${gapClass}`}>
        <span
          className={`inline-flex ${boxSizeClass} ${padClass} shrink-0 items-center justify-center overflow-hidden bg-[#0d0d10] ring-1 ring-white/[0.11] transition-opacity duration-150 ${opacityClass}`}
        >
          <img
            src={product.logo}
            alt=""
            loading={eager ? "eager" : "lazy"}
            decoding={eager ? "sync" : "async"}
            className={`h-full w-full ${isFullBleed ? "object-cover" : "object-contain"}`}
          />
        </span>
        <span
          className={`${textClass} transition-colors ${
            active ? "text-white" : "text-white/80 group-hover:text-white"
          }`}
        >
          {product.name}
        </span>
      </span>
    );
  }

  // Tier 3: Pure editorial typography inside identical vertical optical slot
  return (
    <span className={`inline-flex ${slotHeightClass} items-center`}>
      <span
        className={`${textClass} transition-colors ${
          active ? "text-white" : "text-white/80 group-hover:text-white"
        }`}
      >
        {product.name}
      </span>
    </span>
  );
}
