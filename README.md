# Anomaly Index (`anomaly-radar`)

An independent, dark-deep field archive tracking everything shipped across **Anomaly (`@anomalyco`)**, **OpenCode**, and their builders — live at **[anomaly.minpeter.com](https://anomaly.minpeter.com)**.

> **Unofficial archive.** `anomaly.minpeter.com` is an independent personal project and is not affiliated with, associated with, endorsed by, or sponsored by Anomaly or OpenCode. All product names, logos, films, and trademarks belong to their respective owners.

## What's Inside (v1.1)

- **Static Baseline + Live Delta Overlay** via Cloudflare Worker (`worker/index.ts`) + Cron Trigger (`0 */6 * * *`) + KV (`LIVE_KV`) + Edge Cache API serving `/api/live` with conditional GitHub ETag caching and graceful best-effort X detection
- **57+ indexed releases** across Flagship, Core Stack, Native Apps, Systems & Blood, Agent Tools, Creative & Media, Dev & Infra, and Labs & Arcade (plus automatic detection of newly published `@anomalyco` repos)
- **Interactive Constellation Graph (`/graph`)** visualizing all 19 builders × 57+ releases across 6 architectural layers with 60fps Canvas rendering, Constellation & Stack Orbit modes, hover isolation, drag/zoom/pan, and instant drawer inspection
- **Supercharged `⌘K` Command Palette & Global Keyboard Navigation**:
  - Searches Releases, Builders, Navigation, and **all 170 Field Dispatches**
  - Facet shorthand filters (`by:thdxr`, `cat:flagship`, `status:shipped`, `lang:rust`, `has:video`, `is:live`)
  - Global shortcuts: `j`/`k` + `Enter`, `g i`/`g f`/`g t`/`g m`/`g s`/`g g`, `/`, and `?` cheatsheet modal
- **Dynamic Shareable OG Cards & Meta Injection**:
  - `HTMLRewriter` injects route/query-aware `og:*` & `twitter:*` meta tags for `/`, `/?product=<slug>`, `/p/<slug>`, `/team?builder=<handle>`, `/graph`, `/feed`, `/stack`
  - Pre-rendered dark-deep PNG OG cards (`/og/product/:slug.png`, `/og/builder/:handle.png`, `/og/page/:page.png`) + live-aware dynamic SVG cards (`/og/product/:slug.svg`)

## Stack

- **React 19** + **TypeScript** + **Vite 7** + **Tailwind CSS v4**
- **TanStack Router / Query / Table** + **nuqs**
- **Cloudflare Workers + Static Assets + Cron + KV** (`cloudflare.config.ts`, `@cloudflare/vite-plugin`, deployed via `cf deploy`)

## Local Development

```bash
bun install
cf dev
```

## Sync, Test, Build & Deploy

```bash
# Refresh GitHub snapshot, recompile catalog & regenerate OG PNGs
bun run sync

# Run unit tests
bun test

# Typecheck & build client + Worker bundle
bun run build

# Deploy to anomaly.minpeter.com
cf deploy
```
