# Anomaly Index (`anomaly-radar`)

An independent, dark-deep field archive tracking everything shipped across **Anomaly (`@anomalyco`)**, **OpenCode**, and their builders — live at **[anomaly.minpeter.com](https://anomaly.minpeter.com)**.

> **Unofficial archive.** `anomaly.minpeter.com` is an independent personal project and is not affiliated with, associated with, endorsed by, or sponsored by Anomaly or OpenCode. All product names, logos, films, and trademarks belong to their respective owners.

## What's Inside

- **57 indexed releases** across Flagship, Core Stack, Native Apps, Systems & Blood, Agent Tools, Creative & Media, Dev & Infra, and Labs & Arcade
- **19 builders** with commit attribution, X profiles, and per-builder filtering
- **170 field dispatches** chronologically grouped with media previews
- **11 launch films, 60+ stills, and official product wordmarks/marks** served locally via Cloudflare Workers Static Assets
- **6-layer Anomaly Stack decoder** (`OpenTUI · Rune · Psychoscript · Blood → OpenCode → Native Apps`)

## Features

- Unboxed typographic **Night Ledger** + sticky **Cinema Preview Plate** with multi-frame gallery scrubbing, scroll-sync, and inline `Space`-to-play launch films
- Global **`⌘K` Command Palette** searching products, builders, and views
- Shareable URL state via **`nuqs`** + **`@tanstack/react-router`** + **`@tanstack/react-table`** + **`@tanstack/react-query`**
- Responsive **Desktop / Tablet (2-column sticky)** and **Mobile (swipeable drawer + horizontal category rail)** layouts

## Stack

- **React 19** + **TypeScript** + **Vite 7** + **Tailwind CSS v4**
- **TanStack Router / Query / Table** + **nuqs**
- **Cloudflare Workers Static Assets** (`cloudflare.config.ts`, deployed via `cf deploy dist`)

## Local Development

```bash
bun install
bun run dev
```

## Build & Deploy

```bash
bun run build
cf deploy dist
```

Recompile `src/data/generated.json` from `research/`:

```bash
bun run scripts/compile-data.ts
```
