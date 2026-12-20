import fs from "node:fs";
import path from "node:path";
import type {
  AnomalyDataset,
  BuilderCredit,
  BuilderProfile,
  DispatchItem,
  MediaAssetItem,
  ProductCategory,
  ProductItem,
  ProductStatus,
  StackLayer,
  WorkerCatalog,
} from "../src/data/types";

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");

function assetExists(relPath: string | null | undefined): string | null {
  if (!relPath) return null;
  const clean = relPath.startsWith("/") ? relPath : `/${relPath}`;
  const full = path.join(PUBLIC, clean.slice(1));
  try {
    const st = fs.statSync(full);
    if (st.isFile() && st.size > 200) return clean;
  } catch {
    return null;
  }
  return null;
}

function readJson<T = any>(relPath: string): T {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), "utf8"));
}

const ghData = readJson<any>("research/github_and_sites.json");
const foundersData = readJson<any>("research/x_founders_core.json");
const labsData = readJson<any>("research/x_labs_builders.json");
const engData = readJson<any>("research/x_engineers.json");
const dec20Data = fs.existsSync(path.join(ROOT, "research/x_dec20_update.json"))
  ? readJson<any>("research/x_dec20_update.json")
  : { accounts: [] };

const GITHUB_TO_X: Record<string, string> = {
  thdxr: "thdxr",
  jayair: "jayair",
  fwang: "fanjie",
  adamdotdevin: "adamdotdev",
  iamdavidhill: "iamdavidhill",
  kitlangton: "kitlangton",
  R44VC0RP: "ryanvogel",
  kommander: "kmdrfx",
  jlongster: "jlongster",
  hearnadam: "adamhearn",
  gsimone: "Gsimone",
  "rekram1-node": "rekram11",
  Brendonovich: "brendonovich",
  Hona: "LukeParkerDev",
  neriousy: "Neriousy",
  simonklee: "simonklee",
  Tarquinen: "Tarquinen",
  nexxeln: "nexxeln",
  arvsrn: "arvsrn",
};

const X_TO_GITHUB: Record<string, string> = Object.fromEntries(
  Object.entries(GITHUB_TO_X).map(([gh, x]) => [x.toLowerCase(), gh]),
);

const CURATED_BUILDERS: Record<
  string,
  { name: string; role: string; githubLogin?: string; xHandleOverride?: string; isOrg?: boolean }
> = {
  anomalyco: { name: "Anomaly", role: "Parent Lab & Studio", isOrg: true },
  opencode: { name: "OpenCode", role: "Flagship Coding Agent", isOrg: true },
  thdxr: { name: "Dax Raad", role: "Co-founder · Core Systems & Infra", githubLogin: "thdxr" },
  jayair: { name: "Jay V", role: "Co-founder & CEO", githubLogin: "jayair" },
  fanjie: { name: "Frank Wang", role: "Co-founder · Inference & Cloud", githubLogin: "fwang" },
  adamdotdev: { name: "Adam Elmore", role: "Core Engineer · DevTools & TextJS", githubLogin: "adamdotdevin" },
  iamdavidhill: { name: "David Hill", role: "Head of Design · OpenMono & Brand", githubLogin: "iamdavidhill" },
  kitlangton: { name: "Kit Langton", role: "Systems & Language · Blood, Hex, Spaceman", githubLogin: "kitlangton" },
  ryanvogel: { name: "Ryan Vogel", role: "Native Apps & Labs · Nightmail, IsoCast, Crypt", githubLogin: "R44VC0RP" },
  kmdrfx: { name: "Sebastian Herrlinger", role: "Staff Software Chef · Darkline, Baku, OpenTUI", githubLogin: "kommander" },
  jlongster: { name: "James Long", role: "Runtime & Verification · Tear, Psychoscript, Grim", githubLogin: "jlongster" },
  LukeParkerDev: { name: "Luke Parker", role: "Native UI & Runtime · Rune, OpenCode Desktop, Strobe", githubLogin: "Hona" },
  rekram11: { name: "Aiden Cline", role: "Core Engineer · OpenCode, models.dev, Psychoscript", githubLogin: "rekram1-node" },
  brendonovich: { name: "Brendan Allan", role: "Software Engineer · OpenCode Desktop & Furiten", githubLogin: "Brendonovich" },
  Neriousy: { name: "Filip Hejmowski", role: "Software Developer · /goal, Extensions & Windows", githubLogin: "neriousy" },
  simonklee: { name: "Simon Klee", role: "TUI & Native CLI · OpenTUI, OpenCode Native", githubLogin: "simonklee" },
  adamhearn: { name: "Adam Hearn", role: "Systems & Effects · Wrath, Blood Compilers", githubLogin: "hearnadam" },
  Gsimone: { name: "gsimone", role: "Product Engineer · Blood GPU, Blood Motion, Parabox", githubLogin: "gsimone" },
  alan__rice: { name: "Alan Rice", role: "Software & Growth · OpenCode Go & Subscriptions" },
  Tarquinen: { name: "Dan Smolsky", role: "Mobile Engineer · OpenCode iOS, Android & DCP", githubLogin: "Tarquinen", xHandleOverride: "DanielSmolsky" },
  nexxeln: { name: "Shoubhit Dash", role: "Systems Engineer · Rift", githubLogin: "nexxeln" },
  arvsrn: { name: "Aarav", role: "Design Engineer · OpenCode TUI & Desktop, Tooey", githubLogin: "arvsrn" },
};

interface ProductOverride {
  name?: string;
  tagline?: string;
  description?: string;
  category: ProductCategory;
  status?: ProductStatus;
  featured?: boolean;
  heroImage?: string;
  logo?: string;
  wordmark?: string;
  gallery?: string[];
  video?: string;
  xUrl?: string;
  homepage?: string;
  highlights?: string[];
  stackLayer?: string;
  extraBuilders?: string[];
}

const PRODUCT_META: Record<string, ProductOverride> = {
  opencode: {
    name: "OpenCode",
    tagline: "The open source coding agent for any model — Terminal, Native Desktop (Rune), Mobile & SDK.",
    category: "Flagship",
    status: "flagship",
    featured: true,
    heroImage: "/assets/products/opencode-desktop.webp",
    wordmark: "/assets/wordmarks/opencode.svg",
    logo: "/assets/logos/opencode.png",
    gallery: [
      "/assets/products/opencode-desktop.webp",
      "/assets/products/opencode-terminal.webp",
      "/assets/products/opencode-mobile.webp",
      "/assets/products/opencode-sdk.webp",
      "/assets/products/opencode-screenshot.png",
      "/assets/demos/opencode-desktop-dec17.jpg",
      "/assets/demos/opencode-264.jpg",
      "/assets/demos/opencode-automations.jpg",
      "/assets/demos/opencode-go.jpg",
    ],
    video: "/assets/videos/opencode-native-tui.mp4",
    xUrl: "https://x.com/opencode/status/2133552919609778442",
    stackLayer: "flagship",
    highlights: [
      "234k+ GitHub stars · 56T+ daily tokens · 500k+ OpenCode Go subscribers",
      "Dec 17 2026: Zero-Electron native Desktop rewrite built from scratch on Rune",
      "Supports 200+ LLM providers, Automations, MCP, Browse, Mobile & Video Gen",
    ],
  },
  darkline: {
    name: "Darkline",
    tagline: "100% free, open-source native PDF viewer & editor across macOS, Linux, Windows, Web & MCP.",
    category: "Native Apps",
    status: "new",
    featured: true,
    heroImage: "/assets/products/darkline.png",
    wordmark: "/assets/wordmarks/darkline.svg",
    logo: "/assets/logos/darkline.svg",
    gallery: ["/assets/products/darkline.png"],
    video: "/assets/videos/darkline-launch.mp4",
    xUrl: "https://x.com/anomalyco/status/2133918292561789087",
    stackLayer: "apps",
    highlights: [
      "Open-sourced Dec 18, 2026 — 'seeya adobe'",
      "Built in Rust by Sebastian Herrlinger (@kmdrfx) with 2,000+ commits",
      "Works natively on desktop, in the browser, and programmatically via MCP",
    ],
  },
  rune: {
    name: "Rune",
    tagline: "Anomaly's native Rust GPU/CPU UI framework (<100MB RAM, <5ms p99.5 frames) replacing Electron.",
    category: "Core Stack",
    status: "flagship",
    featured: true,
    heroImage: "/assets/products/rune.png",
    gallery: ["/assets/products/rune.png", "/assets/products/rune-session.png", "/assets/demos/rune-perf.jpg"],
    video: "/assets/videos/rune-updater.mp4",
    xUrl: "https://x.com/opencode/status/2126435418942181568",
    stackLayer: "ui",
    highlights: [
      "11.8k+ stars — powers native OpenCode Desktop, Graft, Hokum, Clip, and Darkline",
      "GPU & CPU renderers with sub-5ms frame times, web target, and instant rune-updater",
      "Lead architecture by Luke Parker (@LukeParkerDev) and Kit Langton (@kitlangton)",
    ],
  },
  blood: {
    name: "Blood",
    tagline: "Safe systems programming language with zero unsafe, typed algebraic effects, value semantics & self-hosting compiler.",
    category: "Systems & Blood",
    status: "new",
    featured: true,
    heroImage: "/assets/products/blood.png",
    logo: "/assets/logos/blood.svg",
    gallery: ["/assets/products/blood.png"],
    video: "/assets/videos/blood-motion-demo.mp4",
    xUrl: "https://x.com/kitlangton/status/2131452152216248737",
    stackLayer: "foundation",
    highlights: [
      "Created by Kit Langton — Anomaly's foundational next-gen systems language",
      "Content-addressed code in SQLite, zero-cost worktrees, semantic merging, WASM & WebGPU targets",
      "Already powering bpack, casket, thorn, Blood Motion, Blood Rune & bgrep/bdu/bfd CLI suite",
    ],
  },
  hex: {
    name: "Hex",
    tagline: "Free, local-first voice dictation for macOS, Windows & Linux — approaching 100,000 daily active users.",
    category: "Native Apps",
    status: "flagship",
    featured: true,
    heroImage: "/assets/products/hex-hero.webp",
    logo: "/assets/logos/hex.svg",
    gallery: ["/assets/products/hex-hero.webp", "/assets/products/hex.png", "/assets/products/hex-output.png"],
    video: "/assets/videos/hex-demo.mp4",
    xUrl: "https://x.com/anomalyco/status/2130768595273560560",
    stackLayer: "apps",
    highlights: [
      "11k+ stars · ~100k DAU · offline Whisper & Parakeet models",
      "Ships with tiny local non-LLM tagger cleanup model + annotate mode + full agent CLI/MCP",
      "Built by Kit Langton, Dax Raad, Ryan Vogel, and Filip Hejmowski (day-1 Windows)",
    ],
  },
  opentui: {
    name: "OpenTUI",
    tagline: "High-performance Zig + TypeScript library for building rich terminal user interfaces with C-ABI plugins.",
    category: "Core Stack",
    status: "flagship",
    featured: true,
    heroImage: "/assets/products/opentui.png",
    wordmark: "/assets/wordmarks/opentui.svg",
    logo: "/assets/logos/opentui.svg",
    gallery: ["/assets/products/opentui.png"],
    xUrl: "https://x.com/anomalyco",
    stackLayer: "ui",
    highlights: [
      "14.1k+ stars — listed in @anomalyco's official bio alongside OpenCode & Hex",
      "Powers OpenCode Terminal, inline Kitty video/PiP player, and OpenTUI games",
      "Led by Simon Klee (@simonklee) and Sebastian Herrlinger (@kmdrfx)",
    ],
  },
  baku: {
    name: "Baku",
    tagline: "Warm, headless Blender for AI agents with snapshots, rollback, native GPU fluid sim & Psychoscript API.",
    category: "Creative & Media",
    status: "new",
    featured: true,
    heroImage: "/assets/demos/baku-demo.jpg",
    wordmark: "/assets/wordmarks/baku.svg",
    logo: "/assets/logos/baku.svg",
    gallery: ["/assets/demos/baku-demo.jpg", "/assets/demos/baku-fluid.jpg", "/assets/demos/blood-motion-blender.jpg"],
    video: "/assets/videos/baku-launch.mp4",
    xUrl: "https://x.com/anomalyco/status/2131826451477320068",
    homepage: "https://anoma.ly/baku",
    stackLayer: "apps",
    highlights: [
      "Replaces Blender Python with fast JavaScript/Psychoscript via warm daemon + MCP",
      "v0.7.x adds native 3D GPU fluid simulation (148–563× faster than Manta) & P2P Cycles render farm",
      "Pairs with Blood Motion for 100% agent-produced 3D launch films",
    ],
  },
  tear: {
    name: "Tear",
    tagline: "Deterministic simulation & model-based testing engine that finds deep concurrency bugs automatically.",
    category: "Agent Tools",
    status: "new",
    featured: true,
    heroImage: "/assets/products/tear.png",
    logo: "/assets/logos/tear.svg",
    gallery: ["/assets/products/tear.png", "/assets/demos/tear-demo.jpg"],
    video: "/assets/videos/tear-launch.mp4",
    xUrl: "https://x.com/anomalyco/status/2131079724319506701",
    stackLayer: "verification",
    highlights: [
      "Open-sourced Dec 10, 2026 by James Long (@jlongster, creator of Prettier & Actual Budget)",
      "Verifies agent-written code without formal proofs via fault injection & statement reordering",
      "Includes MySQL protocol proxy for realistic database race-condition hunting",
    ],
  },
  psychoscript: {
    name: "Psychoscript",
    tagline: "Confined, pausable/resumable JavaScript bytecode runtime for agents calling schema-described tools.",
    category: "Core Stack",
    status: "new",
    featured: true,
    heroImage: "/assets/products/psychoscript.jpg",
    wordmark: "/assets/wordmarks/psychoscript.png",
    logo: "/assets/logos/psychoscript.svg",
    gallery: ["/assets/products/psychoscript.jpg", "/assets/products/psychoscript-tab.webp"],
    xUrl: "https://x.com/anomalyco/status/2125709129075274017",
    stackLayer: "runtime",
    highlights: [
      "Extracted from OpenCode codemode — zero WebAssembly, instant suspend/resume",
      "Rust VM rewrite powers Baku headless Blender scripting and native app automation",
      "Built by Aiden Cline (@rekram11), Sebastian (@kmdrfx), Luke Parker, Kit & James Long",
    ],
  },
  openmono: {
    name: "OpenMono",
    tagline: "Anomaly's open-source monospace typeface for code & terminals — 90 styles, code ligatures, SIL OFL 1.1.",
    category: "Creative & Media",
    status: "new",
    featured: true,
    heroImage: "/assets/products/openmono-cover.png",
    logo: "/assets/logos/openmono.png",
    gallery: ["/assets/products/openmono-cover.png", "/assets/products/openmono.png"],
    video: "/assets/videos/openmono-launch.mp4",
    xUrl: "https://x.com/anomalyco/status/2127905395503251521",
    stackLayer: "ui",
    highlights: [
      "Designed by David Hill (@iamdavidhill, Head of Design at Anomaly)",
      "90 styles across weights, widths, italics & ligatures — 100% free & open source",
      "Launched Dec 1, 2026 with promo film voiced by Kit Langton",
    ],
  },
  "models.dev": {
    name: "models.dev",
    tagline: "The open-source database of AI models — pricing, context windows, capabilities & provider specs.",
    category: "Core Stack",
    status: "flagship",
    heroImage: "/assets/products/models-dev.png",
    wordmark: "/assets/wordmarks/models.dev.svg",
    logo: "/assets/logos/models-dev.svg",
    gallery: ["/assets/products/models-dev.png"],
    stackLayer: "runtime",
    highlights: [
      "7.9k+ stars — powers model metadata across OpenCode and 200+ LLM providers",
      "Continuously updated via automated pipelines & Aiden Cline (@rekram11)",
    ],
  },
  sst: {
    name: "SST",
    tagline: "Build full-stack apps on your own cloud infrastructure — Anomaly's iconic IaC framework.",
    category: "Dev & Infra",
    status: "flagship",
    heroImage: "/assets/products/sst.png",
    wordmark: "/assets/wordmarks/sst.svg",
    logo: "/assets/logos/sst.svg",
    gallery: ["/assets/products/sst.png"],
    stackLayer: "infra",
    highlights: [
      "26.5k+ stars · v4.17.2 · where Dax, Jay, and Frank started before becoming Anomaly",
      "Deploy to AWS, Cloudflare, and more with type-safe resource linking",
    ],
  },
  openauth: {
    name: "OpenAuth",
    tagline: "Universal, standards-based OAuth/OIDC auth provider you deploy in your own infrastructure.",
    category: "Dev & Infra",
    status: "active",
    heroImage: "/assets/products/openauth.png",
    wordmark: "/assets/wordmarks/openauth.svg",
    logo: "/assets/logos/openauth.svg",
    gallery: ["/assets/products/openauth.png", "/assets/products/openauth-themes.png"],
    stackLayer: "infra",
    highlights: [
      "7.4k+ stars · self-hostable standards-compliant auth server by Dax Raad & Jay V",
    ],
  },
  browse: {
    name: "Browse",
    tagline: "Let AI agents use your real Chromium browser (tabs, logins, cookies) via MCP server & extension.",
    category: "Agent Tools",
    status: "active",
    heroImage: "/assets/products/browse.png",
    logo: "/assets/logos/browse.svg",
    gallery: ["/assets/products/browse.png", "/assets/products/browse-how.png"],
    stackLayer: "runtime",
    highlights: [
      "1.5k+ stars · built by Dax Raad, Ryan Vogel, and Aiden Cline",
      "Gives OpenCode direct access to your real logged-in browser sessions",
    ],
  },
  nightmail: {
    name: "Nightmail",
    tagline: "Email, finally fixed — multi-domain SMTP/IMAP platform with forwarded replies & BYO AWS.",
    category: "Native Apps",
    status: "active",
    heroImage: "/assets/products/nightmail-dashboard.png",
    wordmark: "/assets/wordmarks/nightmail.svg",
    logo: "/assets/logos/nightmail.svg",
    gallery: ["/assets/products/nightmail-dashboard.png", "/assets/products/nightmail-scene.webp", "/assets/products/nightmail.png"],
    stackLayer: "apps",
    highlights: [
      "4,766+ commits by Ryan Vogel (@ryanvogel) with Dax & Kit",
      "Pairs with Crypt (local-first client) and Hark (Apple Critical Alerts paging)",
    ],
  },
  isocast: {
    name: "IsoCast",
    tagline: "Free, open-source OBS alternative for Apple Silicon Macs — half the CPU, per-source ISO recording, CLI & MCP.",
    category: "Creative & Media",
    status: "new",
    heroImage: "/assets/products/isocast-app.png",
    logo: "/assets/logos/isocast.svg",
    gallery: ["/assets/products/isocast-app.png", "/assets/products/isocast.jpg"],
    stackLayer: "apps",
    highlights: [
      "Records every scene/source as its own isolated track (ISO) at ~50% of OBS CPU",
      "Written in Rust by Ryan Vogel (@ryanvogel) with full CLI & MCP automation",
    ],
  },
  spaceman: {
    name: "Spaceman",
    tagline: "macOS tiling window manager in Rust with stable logical windows across 3+ monitors and CLI control.",
    category: "Native Apps",
    status: "active",
    heroImage: "/assets/products/spaceman-intro.jpg",
    logo: "/assets/logos/spaceman.png",
    gallery: ["/assets/products/spaceman-intro.jpg", "/assets/products/spaceman.png"],
    stackLayer: "apps",
    highlights: [
      "825+ stars · built in Rust by Kit Langton (@kitlangton)",
      "Assign workspaces via CLI without losing window positions across displays",
    ],
  },
  hokum: {
    name: "Hokum",
    tagline: "Notifications for Linux Wayland that look like they belong in this decade — drawn natively with Rune.",
    category: "Native Apps",
    status: "new",
    heroImage: "/assets/products/hokum-settings.webp",
    logo: "/assets/logos/hokum.svg",
    gallery: ["/assets/products/hokum-settings.webp", "/assets/products/hokum.png"],
    stackLayer: "apps",
    highlights: [
      "Built in Rust + Rune by Dax Raad (@thdxr) for Linux Wayland desktops",
    ],
  },
  crypt: {
    name: "Crypt",
    tagline: "Local-first, agent-first mail client: a server on each machine, any app as a window onto it.",
    category: "Native Apps",
    status: "new",
    heroImage: "/assets/demos/crypt-demo.jpg",
    logo: "/assets/logos/crypt.svg",
    gallery: ["/assets/demos/crypt-demo.jpg"],
    homepage: "https://anoma.ly/crypt",
    stackLayer: "apps",
    highlights: [
      "Built by Ryan Vogel (@ryanvogel) — IMAP default for Gmail + automatic action notes",
      "Currently being rewritten in Blood + Rune for native speed",
    ],
  },
  strobe: {
    name: "Strobe",
    tagline: "Agent-native profiler that measures & explains performance across web pages, Electron, Bun/Node & any process.",
    category: "Agent Tools",
    status: "new",
    heroImage: "/assets/products/strobe.png",
    gallery: ["/assets/products/strobe.png"],
    stackLayer: "verification",
    highlights: [
      "933 commits by Luke Parker (@LukeParkerDev) — Rust CLI + MCP server",
    ],
  },
  textjs: {
    name: "TextJS",
    tagline: "A React framework for building interactive apps (even OpenCode & Doom!) inside the browser console.",
    category: "Labs & Arcade",
    status: "active",
    heroImage: "/assets/products/textjs-console.png",
    logo: "/assets/logos/textjs.svg",
    gallery: ["/assets/products/textjs-console.png", "/assets/products/textjs.png", "/assets/demos/devtools-opencode.jpg"],
    stackLayer: "apps",
    highlights: [
      "Built by Adam Elmore (@adamdotdev) — 1,042 commits",
      "Runs real React components, OpenCode, and even Doom inside Chrome DevTools console",
    ],
  },
  deadbolt: {
    name: "Deadbolt",
    tagline: "Rust security & encrypted local-first sync utility from the Anomaly Labs team.",
    category: "Systems & Blood",
    status: "active",
    heroImage: "/assets/products/deadbolt.png",
    gallery: ["/assets/products/deadbolt.png"],
    stackLayer: "foundation",
    highlights: ["979+ stars · built by Kit Langton, Ryan Vogel & Dax Raad"],
  },
  rift: {
    name: "Rift",
    tagline: "High-speed Rust systems utility from Shoubhit Dash (@nexxeln), Dax Raad & James Long.",
    category: "Systems & Blood",
    status: "active",
    stackLayer: "foundation",
    highlights: ["1,408+ stars · Rust systems tooling"],
  },
  opentunnel: {
    name: "OpenTunnel",
    tagline: "Fast, open-source Rust tunneling tool for exposing local services securely.",
    category: "Dev & Infra",
    status: "active",
    heroImage: "/assets/products/opentunnel.png",
    gallery: ["/assets/products/opentunnel.png"],
    homepage: "https://opentunnel.xyz",
    stackLayer: "infra",
    highlights: ["681+ stars · Rust local tunnel by Dax Raad & Kit Langton"],
  },
  "terminal-control": {
    name: "Terminal Control",
    tagline: "Let AI agents drive real interactive terminal sessions cleanly from Rust.",
    category: "Agent Tools",
    status: "active",
    heroImage: "/assets/products/terminal-control.png",
    gallery: ["/assets/products/terminal-control.png"],
    stackLayer: "runtime",
    highlights: ["446+ stars · by Kit Langton & James Long"],
  },
  grim: {
    name: "Grim",
    tagline: "'Don't think for yourself' — a place to think with your agents (markdown, shared FS, hosted git).",
    category: "Agent Tools",
    status: "new",
    heroImage: "/assets/products/grim.png",
    logo: "/assets/logos/grim.png",
    gallery: ["/assets/products/grim.png"],
    homepage: "https://grimnotes.app",
    stackLayer: "apps",
    highlights: ["482 commits by James Long (@jlongster)"],
  },
  wrath: {
    name: "Wrath",
    tagline: "Rust plugin-first home automation & orchestration platform where everything is a plugin.",
    category: "Systems & Blood",
    status: "new",
    heroImage: "/assets/products/wrath.png",
    gallery: ["/assets/products/wrath.png"],
    stackLayer: "apps",
    highlights: ["1,143 commits by Adam Hearn (@adamhearn)"],
  },
  clip: {
    name: "Clip",
    tagline: "Double-tap ⌃ to record your macOS screen, trim, crop and paste instantly — a native Rune app.",
    category: "Native Apps",
    status: "new",
    heroImage: "/assets/products/clip.png",
    gallery: ["/assets/products/clip.png", "/assets/products/clip-review.png"],
    stackLayer: "apps",
    highlights: ["Built with Rune in Rust by Ryan Vogel (@ryanvogel)"],
  },
  flicks: {
    name: "Flicks",
    tagline: "Lightweight Plex alternative in Rust — own your folders, merge any servers into one library, zero accounts.",
    category: "Native Apps",
    status: "new",
    heroImage: "/assets/products/flicks.png",
    gallery: ["/assets/products/flicks.png", "/assets/products/flicks-detail.png"],
    stackLayer: "apps",
    highlights: ["293 commits by Ryan Vogel (@ryanvogel) — nothing hosted, pure local media"],
  },
  graft: {
    name: "Graft",
    tagline: "GitHub Desktop rebuilt 1:1 in Rust with Rune.",
    category: "Native Apps",
    status: "new",
    stackLayer: "apps",
    highlights: ["Native Git GUI built on Rune by Ryan Vogel (@ryanvogel)"],
  },
  bellhop: {
    name: "Bellhop",
    tagline: "Realtime support sites where users report issues and AI agents investigate & answer them live.",
    category: "Agent Tools",
    status: "new",
    heroImage: "/assets/products/bellhop.png",
    logo: "/assets/logos/bellhop.svg",
    gallery: ["/assets/products/bellhop.png"],
    stackLayer: "apps",
    highlights: ["Live at blhp.app — built by Ryan Vogel (@ryanvogel)"],
  },
  phonecall: {
    name: "Phonecall",
    tagline: "Let your AI agent make real phone calls via Grok Voice + Twilio on Cloudflare with mid-call questions.",
    category: "Agent Tools",
    status: "new",
    heroImage: "/assets/products/phonecall.png",
    gallery: ["/assets/products/phonecall.png"],
    stackLayer: "runtime",
    highlights: ["CLI + MCP server for autonomous voice calls by Ryan Vogel"],
  },
  "opencode-mobile": {
    name: "OpenCode Mobile",
    tagline: "Native iOS & Android apps for approving and driving OpenCode sessions from your pocket.",
    category: "Flagship",
    status: "new",
    heroImage: "/assets/demos/opencode-mobile.jpg",
    logo: "/assets/logos/opencode.png",
    gallery: ["/assets/demos/opencode-mobile.jpg", "/assets/products/opencode-mobile.webp"],
    stackLayer: "flagship",
    highlights: ["Swift + Android + notification relay by Dan Smolsky, Ryan Vogel & Adam Hearn"],
  },
  "opencode-drive": {
    name: "OpenCode Drive",
    tagline: "Shared file & workspace sync layer for OpenCode sessions.",
    category: "Agent Tools",
    status: "active",
    stackLayer: "runtime",
    highlights: ["Built by Kit Langton & James Long"],
  },
  "opencode-console-cli": {
    name: "OpenCode Console CLI",
    tagline: "Connect Claude Code, Codex, Pi, DeepSeek Harness & Hermes Agent into one OpenCode Console workspace.",
    category: "Agent Tools",
    status: "new",
    stackLayer: "flagship",
    highlights: ["Universal multi-harness workspace connector by Adam Elmore & Dax Raad"],
  },
  "opencode-plugin-lane": {
    name: "OpenCode Plugin: Lane",
    tagline: "Copy-on-write git worktree isolation strategy for parallel OpenCode V2 agents.",
    category: "Agent Tools",
    status: "new",
    stackLayer: "runtime",
    highlights: ["Built by James Long (@jlongster)"],
  },
  "ghostty-web": {
    name: "Ghostty Web",
    tagline: "Ghostty terminal running in the browser with drop-in xterm.js API compatibility.",
    category: "Core Stack",
    status: "new",
    heroImage: "/assets/products/ghostty-web.gif",
    gallery: ["/assets/products/ghostty-web.gif"],
    stackLayer: "ui",
    highlights: ["Real Ghostty rendering in the web with xterm.js compatibility"],
  },
  "anomaly-rune-ui": {
    name: "Anomaly Rune UI",
    tagline: "Alpha shared Anomaly design system components and interactive showcase built natively on Rune.",
    category: "Core Stack",
    status: "new",
    stackLayer: "ui",
    highlights: ["Shared Rust/Rune UI kit by Kit Langton"],
  },
  thorn: {
    name: "Thorn",
    tagline: "A package manager and build system with JavaScript recipes, written in Blood.",
    category: "Systems & Blood",
    status: "new",
    stackLayer: "foundation",
    highlights: ["144 commits by Dax Raad — written in Anomaly's Blood language"],
  },
  bpack: {
    name: "bpack",
    tagline: "Build Linux OCI container images from Dockerfiles in Blood — without Docker, BuildKit or a daemon.",
    category: "Systems & Blood",
    status: "new",
    stackLayer: "foundation",
    highlights: ["Rootless single-binary Docker builder written in Blood by Dax Raad"],
  },
  casket: {
    name: "Casket",
    tagline: "Native build isolation for Linux and macOS, written in Blood.",
    category: "Systems & Blood",
    status: "new",
    stackLayer: "foundation",
    highlights: ["Sandboxed native build isolation written in Blood by Dax Raad"],
  },
  thermite: {
    name: "Thermite",
    tagline: "Infrastructure as code designed specifically for AI agents.",
    category: "Dev & Infra",
    status: "new",
    stackLayer: "infra",
    highlights: ["Agent-native IaC by Dax Raad"],
  },
  torpedo: {
    name: "Torpedo",
    tagline: "Connect securely to databases inside private VPCs with zero VPN setup.",
    category: "Dev & Infra",
    status: "active",
    stackLayer: "infra",
    highlights: ["116+ stars · Go VPC tunnel by Dax Raad"],
  },
  justice: {
    name: "Justice",
    tagline: "Paragraph justification engine and interactive typography playground.",
    category: "Creative & Media",
    status: "active",
    heroImage: "/assets/products/justice.png",
    logo: "/assets/logos/justice.svg",
    gallery: ["/assets/products/justice.png"],
    stackLayer: "ui",
    highlights: ["106+ stars · typographic layout engine by Kit Langton"],
  },
  knobs: {
    name: "Knobs",
    tagline: "Keyboard-first real-time tuning panels for React, Solid, DOM, and remote values.",
    category: "Creative & Media",
    status: "new",
    heroImage: "/assets/products/knobs.jpg",
    gallery: ["/assets/products/knobs.jpg"],
    stackLayer: "ui",
    highlights: ["794 commits by Kit Langton — instant parameter tweaking UI"],
  },
  radiant: {
    name: "Radiant",
    tagline: "Agent-native personal financial data hub with Plaid sync, non-destructive overlays, SQL & MCP.",
    category: "Agent Tools",
    status: "new",
    logo: "/assets/logos/radiant.svg",
    stackLayer: "apps",
    highlights: ["Plaid + SQL + MCP finance workspace by Dax Raad"],
  },
  furiten: {
    name: "Furiten",
    tagline: "Native Rust spaced-repetition flashcards app built for fast daily recall.",
    category: "Native Apps",
    status: "new",
    logo: "/assets/logos/furiten.svg",
    stackLayer: "apps",
    highlights: ["Built in Rust by Brendan Allan (@brendonovich)"],
  },
  jobmail: {
    name: "Jobmail",
    tagline: "File incoming job applications directly into Git via Cloudflare Email Routing + Workers.",
    category: "Dev & Infra",
    status: "new",
    heroImage: "/assets/products/jobmail.png",
    gallery: ["/assets/products/jobmail.png"],
    stackLayer: "infra",
    highlights: ["Commits emails & attachments straight to Git branches by Ryan Vogel"],
  },
  bank: {
    name: "Bank",
    tagline: "A tiny internal currency and ledger economy for your Slack workspace.",
    category: "Labs & Arcade",
    status: "experimental",
    heroImage: "/assets/products/bank.jpg",
    logo: "/assets/logos/bank-coin.png",
    gallery: ["/assets/products/bank.jpg"],
    homepage: "https://anoma.ly/labs/bank",
    stackLayer: "labs",
    highlights: ["Anomaly Labs Slack micro-economy by Dax Raad"],
  },
  fiend: {
    name: "Fiend",
    tagline: "Anomaly Labs experiment hosted at anoma.ly/labs/fiend.",
    category: "Labs & Arcade",
    status: "experimental",
    homepage: "https://anoma.ly/labs/fiend",
    stackLayer: "labs",
    highlights: ["Experimental Anomaly Labs drop by Dax Raad"],
  },
  blackout: {
    name: "BLACKOUT",
    tagline: "Top-down multiplayer stealth/office shooter in the browser — WebGPU, TypeScript & Cloudflare Durable Objects.",
    category: "Labs & Arcade",
    status: "experimental",
    featured: true,
    heroImage: "/assets/products/blackout.png",
    gallery: ["/assets/products/blackout.png", "/assets/products/blackout-env.png"],
    homepage: "https://anoma.ly/arcade/blackout/",
    stackLayer: "labs",
    highlights: ["Anomaly Arcade WebGPU multiplayer stealth game by Dax Raad"],
  },
};

// Non-repo or special Anomaly projects discovered from anoma.ly & X mega-swarm!
const EXTRA_PRODUCTS: ProductItem[] = [
  {
    slug: "blood-motion",
    name: "Blood Motion",
    tagline: "Programmatic 3D motion-graphics & VFX video engine in Blood, paired with Blender + Baku for agent-made launch films.",
    description:
      "Built inside Anomaly on top of Blood & WebGPU, Blood Motion enables AI agents (and OpenCode) to choreograph 3D camera rigs, character IK, typography, and launch films programmatically alongside Baku.",
    category: "Creative & Media",
    status: "new",
    featured: true,
    stars: 0,
    forks: 0,
    language: "Blood",
    license: null,
    latestRelease: "Internal Preview",
    pushedAt: "2026-12-18T12:00:00Z",
    createdAt: "2026-12-05T00:00:00Z",
    homepage: "https://blood-lang.org",
    githubUrl: "https://github.com/anomalyco/blood",
    xUrl: "https://x.com/ryanvogel",
    builders: [
      { handle: "kitlangton", name: "Kit Langton" },
      { handle: "ryanvogel", name: "Ryan Vogel" },
      { handle: "Gsimone", name: "gsimone" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/demos/blood-motion.jpg"),
    gallery: [
      assetExists("/assets/demos/blood-motion.jpg"),
      assetExists("/assets/demos/blood-motion-blender.jpg"),
    ].filter(Boolean) as string[],
    video: assetExists("/assets/videos/blood-motion-demo.mp4"),
    highlights: [
      "Powers Anomaly's viral '100% made by opencode' 3D product launch videos",
      "Combines Blood GPU rendering, character IK, and Baku headless Blender",
    ],
    topics: ["blood", "vfx", "motion-graphics", "webgpu", "blender"],
    stackLayer: "apps",
  },
  {
    slug: "blood-cli-suite",
    name: "Blood CLI Suite (bgrep / bdu / bfd)",
    tagline: "Blazing-fast core CLI tools (bgrep, bdu, bfd, bawk, bjq) written in Blood to benchmark the self-hosting compiler.",
    description:
      "Kit Langton's real-world benchmark suite of Unix power tools written in Anomaly's Blood language, proving zero-unsafe systems performance and ergonomics.",
    category: "Systems & Blood",
    status: "new",
    stars: 0,
    forks: 0,
    language: "Blood",
    license: null,
    latestRelease: "v0.1",
    pushedAt: "2026-12-17T18:00:00Z",
    createdAt: "2026-12-11T00:00:00Z",
    homepage: "https://blood-lang.org/bgrep",
    githubUrl: "https://github.com/anomalyco/blood",
    xUrl: "https://x.com/kitlangton",
    builders: [{ handle: "kitlangton", name: "Kit Langton" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/products/blood.png"),
    gallery: [assetExists("/assets/products/blood.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Includes bgrep, bdu, bfd, bawk, and bjq",
      "Real-world systems showcase for Blood's value semantics and typed effects",
    ],
    topics: ["blood", "cli", "systems", "benchmarks"],
    stackLayer: "foundation",
  },
  {
    slug: "rebase",
    name: "Rebase",
    tagline: "Live trivia. Real prizes. Featured #01 on anoma.ly under Anomaly Entertainment.",
    description:
      "Anomaly's live interactive trivia game show experience — featured as the #01 showcase card on anoma.ly with full-bleed motion design.",
    category: "Labs & Arcade",
    status: "active",
    featured: true,
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: null,
    latestRelease: "Live",
    pushedAt: "2026-12-15T00:00:00Z",
    createdAt: "2026-09-01T00:00:00Z",
    homepage: "https://rebase.tv",
    githubUrl: null,
    xUrl: "https://x.com/anomalyco",
    builders: [{ handle: "anomalyco", name: "Anomaly" }],
    wordmark: null,
    logo: assetExists("/assets/logos/rebase.png"),
    heroImage: assetExists("/assets/products/rebase.png"),
    gallery: [assetExists("/assets/products/rebase.png")].filter(Boolean) as string[],
    video: assetExists("/assets/brand/rebase-title.mp4"),
    highlights: [
      "Featured card 01 / Entertainment on anoma.ly",
      "Live interactive broadcasts at app.rebase.tv",
    ],
    topics: ["entertainment", "live", "trivia"],
    stackLayer: "labs",
  },
  {
    slug: "antarctica",
    name: "Antarctica Challenge",
    tagline: "A bike challenge at the edge of the world — featured #02 / Adventure on anoma.ly.",
    description:
      "Anomaly's wild real-world adventure project: biking at the South Pole, complete with custom Anomaly cold-weather gear and a shipping-container Antarctica simulator.",
    category: "Labs & Arcade",
    status: "active",
    featured: true,
    stars: 0,
    forks: 0,
    language: "IRL",
    license: null,
    latestRelease: "In Progress",
    pushedAt: "2026-12-10T00:00:00Z",
    createdAt: "2026-10-01T00:00:00Z",
    homepage: "https://anoma.ly",
    githubUrl: null,
    xUrl: "https://x.com/anomalyco/status/2125679879102579100",
    builders: [{ handle: "anomalyco", name: "Anomaly" }],
    wordmark: null,
    logo: assetExists("/assets/brand/icon-512.png"),
    heroImage: assetExists("/assets/brand/og-image.png"),
    gallery: [],
    video: assetExists("/assets/brand/antarctica-title.m4v"),
    highlights: [
      "Featured card 02 / Adventure on anoma.ly",
      "Custom Anomaly expedition jacket & South Pole bike challenge",
    ],
    topics: ["adventure", "irl", "expedition"],
    stackLayer: "labs",
  },
  {
    slug: "parabox",
    name: "Parabox (blood-gpu)",
    tagline: "Recursive Sokoban puzzle game built in blood-gpu + WebGPU by gsimone.",
    description:
      "An interactive Sokoban / spatial puzzle prototype showcasing Anomaly's blood-gpu rendering pipeline and real-time biome/water shaders.",
    category: "Labs & Arcade",
    status: "experimental",
    stars: 0,
    forks: 0,
    language: "Blood",
    license: null,
    latestRelease: "Demo",
    pushedAt: "2026-12-17T00:00:00Z",
    createdAt: "2026-12-10T00:00:00Z",
    homepage: "https://github.com/gsimone",
    githubUrl: null,
    xUrl: "https://x.com/Gsimone",
    builders: [{ handle: "Gsimone", name: "gsimone" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/demos/parabox.jpg"),
    gallery: [assetExists("/assets/demos/parabox.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: ["Real-time blood-gpu game demo by @Gsimone"],
    topics: ["gamedev", "blood-gpu", "webgpu"],
    stackLayer: "labs",
  },
  {
    slug: "bon-voyage",
    name: "Bon Voyage",
    tagline: "Multiplayer travel game built by Sebastian Herrlinger (@kmdrfx) on the flight to the Anomaly offsite.",
    description:
      "A playful multiplayer web experience crafted mid-flight to Anomaly's company offsite and playable live at bonvoyage.game.",
    category: "Labs & Arcade",
    status: "experimental",
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: null,
    latestRelease: "Live",
    pushedAt: "2026-12-12T00:00:00Z",
    createdAt: "2026-12-01T00:00:00Z",
    homepage: "https://bonvoyage.game",
    githubUrl: null,
    xUrl: "https://x.com/kmdrfx",
    builders: [{ handle: "kmdrfx", name: "Sebastian Herrlinger" }],
    wordmark: null,
    logo: null,
    heroImage: null,
    gallery: [],
    video: null,
    highlights: ["Built on the plane to the Anomaly offsite by @kmdrfx"],
    topics: ["game", "multiplayer"],
    stackLayer: "labs",
  },
  // Newly discovered Anomaly team projects (Dec 20, 2026 X + GitHub + anoma.ly sweep)
  {
    slug: "bpsx",
    name: "bpsx",
    tagline: "Clean-room 32-bit PlayStation 1 emulator written in pure, zero-unsafe Blood — 117 KB gzipped WebAssembly + macOS.",
    description:
      "An MIT-licensed clean-room R3000A 32-bit disc console emulator written entirely in safe Blood with zero unsafe blocks and zero per-frame heap allocations. Ships an interactive 3D WebGL2 pop-open-lid console in the browser, an embeddable C11 library, a native macOS Metal/CoreAudio shell, and 3 built-in bare-metal 3D games (CRIMSON DROP, RED VECTOR, BLOOD VIGIL).",
    category: "Labs & Arcade",
    status: "new",
    featured: true,
    stars: 0,
    forks: 0,
    language: "Blood",
    license: "MIT",
    latestRelease: "Web + macOS",
    pushedAt: "2026-12-19T23:33:00Z",
    createdAt: "2026-12-19T00:00:00Z",
    homepage: "https://psx.kitlangton.com/",
    githubUrl: null,
    xUrl: "https://x.com/kitlangton/status/2134431989038272753",
    builders: [{ handle: "kitlangton", name: "Kit Langton" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/products/bpsx.jpg"),
    gallery: [assetExists("/assets/products/bpsx.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "~117 KB gzipped WASM compiled from pure zero-unsafe Blood with 0 per-frame heap allocations",
      "Passes 55,000/55,000 SingleStepTests/r3000 CPU tests and 1,150/1,150 GTE tests",
      "Ships 3 original bare-metal 3D executables (CRIMSON DROP, RED VECTOR, BLOOD VIGIL) plus native macOS Metal shell",
    ],
    topics: ["blood", "emulator", "psx", "wasm", "webgl2"],
    stackLayer: "labs",
  },
  {
    slug: "blood-boy",
    name: "Blood Boy (bgba)",
    tagline: "Clean-room 32-bit Game Boy Advance emulator written in pure safe Blood — 66 KB gzipped WebAssembly + macOS.",
    description:
      "A clean-room 32-bit handheld (GBA) emulator written in pure Blood with zero unsafe blocks, compiling to a 207 KB WASM module (66 KB gzipped) using 2.4 MiB RAM. Playable in the browser or as a native macOS app with arbitrary ROMs and 3 original built-in games (Zero RC, Blood Ball, Blood Ware).",
    category: "Labs & Arcade",
    status: "new",
    featured: true,
    stars: 0,
    forks: 0,
    language: "Blood",
    license: "MIT",
    latestRelease: "Web + macOS",
    pushedAt: "2026-12-19T08:00:00Z",
    createdAt: "2026-12-19T00:00:00Z",
    homepage: "https://gba.kitlangton.com/",
    githubUrl: null,
    xUrl: "https://x.com/kitlangton/status/2134204572772270321",
    builders: [{ handle: "kitlangton", name: "Kit Langton" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/products/blood-boy.jpg"),
    gallery: [assetExists("/assets/products/blood-boy.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "207 KB raw / 66 KB gzipped WebAssembly compiled from pure zero-unsafe Blood using 2.4 MiB RAM",
      "Ships as both interactive web handheld and native macOS app supporting arbitrary GBA ROMs",
      "Includes 3 original built-in games: Zero RC, Blood Ball, and Blood Ware",
    ],
    topics: ["blood", "emulator", "gba", "wasm"],
    stackLayer: "labs",
  },
  {
    slug: "anomaly-arcade",
    name: "Anomaly Arcade",
    tagline: "Multiplayer browser game portal at anoma.ly/arcade with shared accounts, friends, party lobbies & 8 games.",
    description:
      "Anomaly's browser gaming hub uniting shared player profiles, friend invites, and party lobbies across eight browser games: Blackout, Getaway (cops-and-robbers chase), Carrier (3D naval combat), Tank You Very Much (tank brawl), Battle Golf, Boom, Mechline (3D mech arena), and Sod Off.",
    category: "Labs & Arcade",
    status: "new",
    featured: true,
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: null,
    latestRelease: "Live",
    pushedAt: "2026-12-20T00:00:00Z",
    createdAt: "2026-11-15T00:00:00Z",
    homepage: "https://anoma.ly/arcade/",
    githubUrl: null,
    xUrl: "https://x.com/anomalyco",
    builders: [
      { handle: "anomalyco", name: "Anomaly" },
      { handle: "thdxr", name: "Dax Raad" },
    ],
    wordmark: null,
    logo: assetExists("/assets/brand/icon-512.png"),
    heroImage: assetExists("/assets/products/anomaly-arcade.webp"),
    gallery: [
      assetExists("/assets/products/anomaly-arcade.webp"),
      assetExists("/assets/products/anomaly-arcade-carrier.webp"),
      assetExists("/assets/products/anomaly-arcade-tank.jpg"),
    ].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Hosts 8 multiplayer browser games: Blackout, Getaway, Carrier, Tank You Very Much, Battle Golf, Boom, Mechline & Sod Off",
      "Shared Arcade accounts, friend search by @username, and party lobbies where friends follow the host",
      "Dogfoods Anomaly's own WebGPU pipelines and Knobs tuning panels live in the browser",
    ],
    topics: ["arcade", "webgpu", "multiplayer", "games"],
    stackLayer: "labs",
  },
  {
    slug: "opencode-console",
    name: "OpenCode Console & Go",
    tagline: "Anomaly's AI inference gateway (1Q+ tokens/mo), $10/mo flat-rate OpenCode Go subscriptions & enterprise SSO/SCIM.",
    description:
      "OpenCode Console is Anomaly's cloud platform for pay-as-you-go inference across 30+ providers, flat-rate OpenCode Go model subscriptions ($10/mo Go, $40/mo Go Plus, $20/seat Go Teams), and enterprise team governance with Okta/Entra/Google SSO, SCIM, budgets, and usage policies.",
    category: "Flagship",
    status: "flagship",
    featured: true,
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: null,
    latestRelease: "Live",
    pushedAt: "2026-12-20T10:00:00Z",
    createdAt: "2026-10-10T00:00:00Z",
    homepage: "https://opencode.ai/console",
    githubUrl: null,
    xUrl: "https://x.com/fanjie/status/2128576826515607970",
    builders: [
      { handle: "fanjie", name: "Frank Wang" },
      { handle: "thdxr", name: "Dax Raad" },
      { handle: "jayair", name: "Jay V" },
      { handle: "alan__rice", name: "Alan Rice" },
    ],
    wordmark: assetExists("/assets/wordmarks/opencode.svg"),
    logo: assetExists("/assets/logos/opencode.png"),
    heroImage: assetExists("/assets/demos/opencode-go.jpg"),
    gallery: [assetExists("/assets/demos/opencode-go.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Serves 1 quadrillion+ tokens/month across frontier and fast open-weight models",
      "OpenCode Go flat-rate subscriptions ($10/mo) surpassed 500,000+ subscribers with giftable passes",
      "Enterprise workspace controls with Okta/Entra/Google SSO, SCIM, reservations, and LiteLLM integration",
    ],
    topics: ["opencode", "inference", "go", "enterprise", "gateway"],
    stackLayer: "flagship",
  },
  {
    slug: "opencode-data",
    name: "OpenCode Data",
    tagline: "Public real-time AI model usage rankings, trillion-token volumes, cache ratios & cost analytics across OpenCode.",
    description:
      "OpenCode Data is Anomaly's public analytics dashboard tracking which AI models developers actually use inside OpenCode. Updated hourly, it publishes live model leaderboards, trillion-token volumes, session costs, cache ratios, market share, and regional breakdowns.",
    category: "Dev & Infra",
    status: "active",
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: null,
    latestRelease: "Live",
    pushedAt: "2026-12-20T09:00:00Z",
    createdAt: "2026-11-26T00:00:00Z",
    homepage: "https://opencode.ai/data",
    githubUrl: null,
    xUrl: "https://x.com/opencode/status/2127442480757080548",
    builders: [
      { handle: "opencode", name: "OpenCode" },
      { handle: "anomalyco", name: "Anomaly" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/opencode.png"),
    heroImage: assetExists("/assets/products/opencode-data.jpg"),
    gallery: [assetExists("/assets/products/opencode-data.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Tracks live developer LLM usage at trillion-token scale updated hourly",
      "Publishes open model leaderboards, cache hit ratios, token costs, and market share",
      "One of OpenCode's four official core platform surfaces on opencode.ai",
    ],
    topics: ["opencode", "analytics", "models", "leaderboard"],
    stackLayer: "infra",
  },
  {
    slug: "opencode-ai",
    name: "@opencode/ai",
    tagline: "Unified multi-provider AI SDK across 38 language & media providers in TypeScript and Rust, plus Vercel AI SDK provider.",
    description:
      "@opencode/ai (npm) and opencode-ai (Cargo) provide one unified API to invoke language and media models and run tool-calling agent loops across 38 providers, paired with @opencode/ai-sdk-provider for Vercel AI SDK with per-response cost metadata.",
    category: "Core Stack",
    status: "new",
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-12-09T15:59:53Z",
    createdAt: "2026-12-08T13:41:50Z",
    homepage: "https://opencode.ai/ai",
    githubUrl: "https://github.com/anomalyco/opencode-ai-sdk-provider",
    xUrl: null,
    builders: [
      { handle: "thdxr", name: "Dax Raad" },
      { handle: "opencode", name: "OpenCode" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/opencode.png"),
    heroImage: assetExists("/assets/products/opencode-sdk.webp"),
    gallery: [assetExists("/assets/products/opencode-sdk.webp")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Ships as both npm `@opencode/ai` and Cargo crate `opencode-ai` across 38 model providers",
      "Built-in `ai.loop()` agent runner with typed tools and media model support",
      "Companion `anomalyco/opencode-ai-sdk-provider` integrates OpenCode & Go directly with Vercel AI SDK",
    ],
    topics: ["opencode", "ai-sdk", "sdk", "typescript", "rust"],
    stackLayer: "runtime",
  },
  {
    slug: "opentui-index",
    name: "OpenTUI Package Index",
    tagline: "Official package directory and community registry powering opentui.com/packages.",
    description:
      "The official OpenTUI package index maintained under @anomalyco, cataloging terminal UI components, renderers, math/motion libraries, and plugins built on OpenTUI.",
    category: "Core Stack",
    status: "active",
    stars: 26,
    forks: 13,
    language: "MDX",
    license: null,
    latestRelease: null,
    pushedAt: "2026-12-20T02:23:09Z",
    createdAt: "2026-08-14T13:32:29Z",
    homepage: "https://opentui.com/packages",
    githubUrl: "https://github.com/anomalyco/opentui-index",
    xUrl: null,
    builders: [
      { handle: "anomalyco", name: "Anomaly" },
      { handle: "simonklee", name: "Simon Klee" },
    ],
    wordmark: assetExists("/assets/wordmarks/opentui.svg"),
    logo: assetExists("/assets/logos/opentui.svg"),
    heroImage: assetExists("/assets/products/opentui.png"),
    gallery: [assetExists("/assets/products/opentui.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Official @anomalyco registry powering opentui.com/packages",
      "Continuously updated with community and first-party OpenTUI components",
    ],
    topics: ["opentui", "registry", "tui"],
    stackLayer: "ui",
  },
  {
    slug: "blood-gpu",
    name: "blood-gpu",
    tagline: "Real-time WebGPU graphics & shader library written for Anomaly's Blood systems language.",
    description:
      "A real-time GPU rendering pipeline for Blood built by Gianmarco Simone (@Gsimone) and integrated into Blood Motion by Ryan Vogel (@ryanvogel), powering interactive games like Parabox and agent-rendered CGI launch films.",
    category: "Systems & Blood",
    status: "new",
    stars: 0,
    forks: 0,
    language: "Blood",
    license: null,
    latestRelease: "Internal Preview",
    pushedAt: "2026-12-17T00:00:00Z",
    createdAt: "2026-12-14T00:00:00Z",
    homepage: "https://blood-lang.org",
    githubUrl: null,
    xUrl: "https://x.com/ryanvogel/status/2132655630506680821",
    builders: [
      { handle: "Gsimone", name: "gsimone" },
      { handle: "ryanvogel", name: "Ryan Vogel" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/demos/parabox.jpg"),
    gallery: [assetExists("/assets/demos/parabox.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Real-time WebGPU rendering and custom shader support natively inside Blood",
      "Integrated into Blood Motion for VFX/launch videos and powers the Parabox puzzle demo",
    ],
    topics: ["blood", "webgpu", "graphics", "shaders"],
    stackLayer: "foundation",
  },
  {
    slug: "bpm",
    name: "bpm & blood-tools",
    tagline: "Safe-Blood interactive process manager (bpm) plus bcsv, bdiff, bsort, btoml & PATH switcher via anomalyco/homebrew-tap.",
    description:
      "Shipped as prebuilt binaries in Anomaly's official Homebrew tap, bpm provides an interactive terminal process manager you can sort, filter, navigate, and signal in pure safe Blood — alongside blood-tools (PATH-shim switcher), bcsv, bdiff, bsort, and btoml.",
    category: "Systems & Blood",
    status: "new",
    stars: 0,
    forks: 0,
    language: "Blood",
    license: "MIT",
    latestRelease: "v0.2.1",
    pushedAt: "2026-12-16T00:00:00Z",
    createdAt: "2026-12-16T00:00:00Z",
    homepage: "https://blood-lang.org",
    githubUrl: "https://github.com/anomalyco/homebrew-tap",
    xUrl: "https://x.com/kitlangton",
    builders: [
      { handle: "kitlangton", name: "Kit Langton" },
      { handle: "anomalyco", name: "Anomaly" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/products/blood.png"),
    gallery: [assetExists("/assets/products/blood.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "bpm v0.1.3: interactive safe-Blood process list for sorting, filtering, and signaling processes",
      "blood-tools v0.2.1 PATH-shim switcher plus bcsv, bdiff, bsort, and btoml drop-in Unix utilities",
      "Distributed directly via `brew install anomalyco/tap/...`",
    ],
    topics: ["blood", "cli", "homebrew", "systems"],
    stackLayer: "foundation",
  },
  {
    slug: "sceneify",
    name: "Sceneify",
    tagline: "Configure and control OBS Studio from type-safe, Effect-native TypeScript — with a CLI to export existing scenes.",
    description:
      "Built by Brendan Allan (@brendonovich), Sceneify lets developers declare OBS Studio scenes and sources in type-safe Effect-native TypeScript, sync configurations cleanly with OBS, control sources via typed runtime handles, and export existing OBS setups directly into code.",
    category: "Creative & Media",
    status: "new",
    stars: 95,
    forks: 4,
    language: "TypeScript",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-12-18T17:55:32Z",
    createdAt: "2021-09-11T16:34:34Z",
    homepage: "https://sceneify.brendonovich.dev",
    githubUrl: "https://github.com/Brendonovich/sceneify",
    xUrl: "https://x.com/brendonovich/status/2133985238867190082",
    builders: [{ handle: "brendonovich", name: "Brendan Allan" }],
    wordmark: null,
    logo: null,
    heroImage: assetExists("/assets/products/sceneify.jpg"),
    gallery: [assetExists("/assets/products/sceneify.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "95+ stars · rebuilt with a type-safe, Effect-native TypeScript API (Dec 18, 2026)",
      "Syncs declarative TS scene configs with OBS Studio and exposes live runtime handles",
      "Includes CLI to export existing OBS Studio scenes straight to TypeScript code",
    ],
    topics: ["obs", "typescript", "effect", "streaming"],
    stackLayer: "apps",
  },
  {
    slug: "sidetone",
    name: "Sidetone (formerly Hark)",
    tagline: "Free iPhone notifications, Apple Critical Alerts paging, agent approvals, Live Activities & mini apps via CLI + MCP.",
    description:
      "Built by Ryan Vogel (@ryanvogel), Sidetone (formerly Hark) gives developers and AI agents instant iPhone notifications, bypass-DND Apple Critical Alerts on-call paging, one-tap agent approvals, Lock Screen Live Activities, and private signed-in mini apps.",
    category: "Native Apps",
    status: "active",
    featured: true,
    stars: 262,
    forks: 30,
    language: "TypeScript",
    license: "MIT",
    latestRelease: "App Store",
    pushedAt: "2026-12-17T04:02:56Z",
    createdAt: "2026-07-23T22:45:56Z",
    homepage: "https://sidetone.page",
    githubUrl: "https://github.com/R44VC0RP/sidetone",
    xUrl: "https://x.com/ryanvogel/status/2129738632080625754",
    builders: [{ handle: "ryanvogel", name: "Ryan Vogel" }],
    wordmark: null,
    logo: null,
    heroImage: assetExists("/assets/products/sidetone.png"),
    gallery: [assetExists("/assets/products/sidetone.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "262+ stars · free iOS app (formerly Hark; hark.fyi redirects to sidetone.page)",
      "Supports Apple Critical Alerts on-call paging, Live Activities, and interactive agent approvals",
      "Ships with webhooks, CLI, and built-in MCP server for OpenCode & coding agents",
    ],
    topics: ["ios", "notifications", "on-call", "mcp", "ai-agents"],
    stackLayer: "apps",
  },
  {
    slug: "opencode-dynamic-context-pruning",
    name: "OpenCode DCP",
    tagline: "Dynamic context pruning plugin for OpenCode (4.6k+ stars) that cuts token burn automatically.",
    description:
      "Created by Dan Smolsky (@DanielSmolsky / Tarquinen), OpenCode Dynamic Context Pruning (DCP) intelligently manages and prunes stale tool outputs and conversation context inside OpenCode to dramatically reduce token usage and latency.",
    category: "Agent Tools",
    status: "active",
    featured: true,
    stars: 4619,
    forks: 297,
    language: "TypeScript",
    license: "AGPL-3.0",
    latestRelease: null,
    pushedAt: "2026-12-03T00:14:26Z",
    createdAt: "2025-11-20T01:51:43Z",
    homepage: "https://www.npmjs.com/package/@tarquinen/opencode-dcp",
    githubUrl: "https://github.com/Tarquinen/opencode-dynamic-context-pruning",
    xUrl: "https://x.com/DanielSmolsky",
    builders: [{ handle: "Tarquinen", name: "Dan Smolsky" }],
    wordmark: null,
    logo: assetExists("/assets/logos/opencode.png"),
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      "4,619+ GitHub stars — one of the most widely adopted OpenCode plugins in the ecosystem",
      "Automatically prunes redundant conversation history to lower token cost and keep context sharp",
    ],
    topics: ["opencode", "plugin", "context", "tokens"],
    stackLayer: "runtime",
  },
  {
    slug: "scrawl",
    name: "Scrawl",
    tagline: "Show a coding agent a problem: record screen, voice, and live drawing markup into one compact bundle.",
    description:
      "Built in Rust by Kit Langton (@kitlangton), Scrawl lets you draw directly on your screen while speaking and recording, packaging annotated frames and transcript into a compact agent-ready bundle for OpenCode or any coding agent.",
    category: "Agent Tools",
    status: "active",
    featured: true,
    stars: 1053,
    forks: 109,
    language: "Rust",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-12-12T03:12:59Z",
    createdAt: "2026-10-14T23:21:44Z",
    homepage: "https://scrawl.kitlangton.com",
    githubUrl: "https://github.com/kitlangton/scrawl",
    xUrl: "https://x.com/kitlangton",
    builders: [{ handle: "kitlangton", name: "Kit Langton" }],
    wordmark: null,
    logo: null,
    heroImage: assetExists("/assets/products/scrawl.png"),
    gallery: [assetExists("/assets/products/scrawl.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "1,053+ GitHub stars · native Rust macOS app for visually explaining bugs to coding agents",
      "Combines screen recording, live freehand markup, and voice into a single agent prompt bundle",
    ],
    topics: ["rust", "macos", "opencode", "screen-recording", "ai-agents"],
    stackLayer: "apps",
  },
  {
    slug: "skulk",
    name: "Skulk",
    tagline: "Your agent sleeps. The event wakes it — durable timers and event triggers for OpenCode sessions.",
    description:
      "Built by Kit Langton (@kitlangton), Skulk schedules durable launchd-backed timers and event triggers that automatically wake up paused OpenCode sessions when a condition or deadline fires.",
    category: "Agent Tools",
    status: "active",
    stars: 31,
    forks: 3,
    language: "TypeScript",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-10-13T23:39:31Z",
    createdAt: "2026-10-11T04:16:30Z",
    homepage: "https://skulk.kitlangton.com",
    githubUrl: "https://github.com/kitlangton/skulk",
    xUrl: "https://x.com/kitlangton",
    builders: [{ handle: "kitlangton", name: "Kit Langton" }],
    wordmark: null,
    logo: null,
    heroImage: assetExists("/assets/products/skulk.png"),
    gallery: [assetExists("/assets/products/skulk.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Durable OS-level timers and event triggers that resume OpenCode sessions automatically",
      "Designed for long-running async workflows without polling loops",
    ],
    topics: ["opencode", "agents", "cli", "launchd"],
    stackLayer: "runtime",
  },
  {
    slug: "rune-recipes",
    name: "rune.recipes (Howl, Glam & Ronin)",
    tagline: "Open-source Rune native app monorepo, live WebGPU showcase & signed macOS apps (Howl, Glam, Ronin).",
    description:
      "Created by Ryan Vogel (@ryanvogel), rune.recipes showcases real-world native Rust desktop apps built with Anomaly's Rune framework — shipping full source, WebGPU browser demos, and signed/notarized macOS releases for Howl, Glam, and Ronin.",
    category: "Native Apps",
    status: "new",
    stars: 16,
    forks: 2,
    language: "Rust",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-12-05T16:07:29Z",
    createdAt: "2026-12-04T16:06:28Z",
    homepage: "https://rune.recipes",
    githubUrl: "https://github.com/R44VC0RP/rune.recipes",
    xUrl: "https://x.com/ryanvogel",
    builders: [{ handle: "ryanvogel", name: "Ryan Vogel" }],
    wordmark: null,
    logo: null,
    heroImage: assetExists("/assets/products/rune-recipes.png"),
    gallery: [assetExists("/assets/products/rune-recipes.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Ships three open-source Rune native apps: Howl, Glam, and Ronin",
      "Demonstrates both WebGPU browser builds and signed/notarized macOS distribution for Rune",
    ],
    topics: ["rune", "rust", "macos", "webgpu"],
    stackLayer: "ui",
  },
  {
    slug: "splice",
    name: "Splice",
    tagline: "Local video editor for humans and coding agents: edit via CLI, review on a shared timeline, render with Metal + fframes.",
    description:
      "Built by Ryan Vogel (@ryanvogel), Splice bridges human video editing and agent automation — letting coding agents cut and assemble edits via CLI while humans review and tweak on a live local timeline rendered with Metal and fframes.",
    category: "Creative & Media",
    status: "new",
    stars: 10,
    forks: 0,
    language: "TypeScript",
    license: null,
    latestRelease: null,
    pushedAt: "2026-12-12T14:54:39Z",
    createdAt: "2026-12-12T14:44:14Z",
    homepage: null,
    githubUrl: "https://github.com/R44VC0RP/splice",
    xUrl: "https://x.com/ryanvogel",
    builders: [{ handle: "ryanvogel", name: "Ryan Vogel" }],
    wordmark: null,
    logo: null,
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      "Agent-editable timeline via CLI paired with a shared visual review interface",
      "Hardware-accelerated local rendering via Metal and fframes",
    ],
    topics: ["video", "metal", "agents", "cli"],
    stackLayer: "apps",
  },
  {
    slug: "dashsplat",
    name: "DashSplat",
    tagline: "Turn Tesla 6-camera dashcam footage into a drivable 3D Gaussian splat world with a 1 cm road atlas.",
    description:
      "Built by Ryan Vogel (@ryanvogel), DashSplat reconstructs multi-camera vehicle dashcam footage into an orbitable, drivable 3D Gaussian splat environment complete with a 1 cm road atlas, tracked vehicles, and diffusion-repaired chase camera views.",
    category: "Labs & Arcade",
    status: "active",
    stars: 459,
    forks: 77,
    language: "Python",
    license: "Apache-2.0",
    latestRelease: null,
    pushedAt: "2026-11-22T21:13:32Z",
    createdAt: "2026-11-22T21:13:18Z",
    homepage: null,
    githubUrl: "https://github.com/R44VC0RP/dashsplat",
    xUrl: "https://x.com/ryanvogel",
    builders: [{ handle: "ryanvogel", name: "Ryan Vogel" }],
    wordmark: null,
    logo: null,
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      "459+ GitHub stars · converts 6-camera Tesla dashcam clips into interactive 3D Gaussian splats",
      "Generates a 1 cm precision road atlas, tracked vehicle trajectories, and repaired chase views",
    ],
    topics: ["gaussian-splatting", "3d", "computer-vision", "dashcam"],
    stackLayer: "labs",
  },
  {
    slug: "opencode-boxes",
    name: "opencode-boxes",
    tagline: "OpenCode plugin & Rune desktop panel to lease fleets of worker boxes to agents with worktree GC.",
    description:
      "Built by James Long (@jlongster), opencode-boxes lets OpenCode agents pick, claim, and release remote worker boxes with load monitoring, automatic worktree garbage collection, and a native Rune desktop panel.",
    category: "Agent Tools",
    status: "new",
    stars: 3,
    forks: 0,
    language: "TypeScript",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-12-14T16:02:41Z",
    createdAt: "2026-12-14T15:13:00Z",
    homepage: null,
    githubUrl: "https://github.com/jlongster/opencode-boxes",
    xUrl: "https://x.com/jlongster",
    builders: [{ handle: "jlongster", name: "James Long" }],
    wordmark: null,
    logo: null,
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      "Leases fleets of remote worker machines to parallel OpenCode agents with automatic worktree GC",
      "Includes a native Rune desktop side panel for monitoring active claims and box load",
    ],
    topics: ["opencode", "plugin", "rune", "distributed"],
    stackLayer: "runtime",
  },
  {
    slug: "five-cleanroom",
    name: "Five",
    tagline: "Clean-room, black-box-measured Prophet-5-style polyphonic synthesizer in Rust with Rune UI & MCP server.",
    description:
      "Built by James Long (@jlongster), Five is a clean-room polyphonic analog-modeled synthesizer written in Rust, featuring a native Rune GPU interface and an MCP server so AI agents can design patches and play notes programmatically.",
    category: "Creative & Media",
    status: "new",
    stars: 1,
    forks: 0,
    language: "Rust",
    license: null,
    latestRelease: null,
    pushedAt: "2026-12-08T19:21:49Z",
    createdAt: "2026-12-08T19:21:41Z",
    homepage: null,
    githubUrl: "https://github.com/jlongster/five-cleanroom",
    xUrl: "https://x.com/jlongster",
    builders: [{ handle: "jlongster", name: "James Long" }],
    wordmark: null,
    logo: null,
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      "Black-box-measured Prophet-5-inspired DSP engine written cleanly in Rust",
      "Pairs a native Rune desktop UI with an MCP server for agent-driven sound design",
    ],
    topics: ["synth", "audio", "rust", "rune", "mcp"],
    stackLayer: "apps",
  },
  {
    slug: "openeval",
    name: "OpenEval",
    tagline: "Typed prompt-and-judge SDK, CLI, and visual evidence viewer for AI agent evaluations.",
    description:
      "Created by Luke Parker (@LukeParkerDev), OpenEval provides a strongly-typed TypeScript SDK, CLI runner, and visual evidence viewer for systematically grading coding agents and LLM workflows.",
    category: "Agent Tools",
    status: "active",
    stars: 79,
    forks: 1,
    language: "TypeScript",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-10-05T01:21:33Z",
    createdAt: "2026-09-11T10:03:31Z",
    homepage: "https://openev.al",
    githubUrl: "https://github.com/Hona/openeval",
    xUrl: "https://x.com/LukeParkerDev",
    builders: [{ handle: "LukeParkerDev", name: "Luke Parker" }],
    wordmark: null,
    logo: null,
    heroImage: assetExists("/assets/products/openeval.png"),
    gallery: [assetExists("/assets/products/openeval.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "79+ stars · typed prompt-and-judge eval harness with CLI and interactive evidence viewer",
      "Built by Rune & OpenCode Desktop architect Luke Parker (@LukeParkerDev)",
    ],
    topics: ["evals", "agents", "typescript", "testing"],
    stackLayer: "runtime",
  },
  {
    slug: "opencode-native-preview",
    name: "OpenCode Native CLI",
    tagline: "Native Rust terminal client preview builds for OpenCode with instant startup and tiny memory footprint.",
    description:
      "Preview distribution of Simon Klee's (@simonklee) 1:1 native Rust CLI/TUI rewrite for OpenCode — delivering instant startup times and minimal RAM usage alongside OpenTUI.",
    category: "Native Apps",
    status: "active",
    stars: 116,
    forks: 5,
    language: "Rust",
    license: null,
    latestRelease: "Preview",
    pushedAt: "2026-12-07T11:15:48Z",
    createdAt: "2026-11-12T08:50:58Z",
    homepage: null,
    githubUrl: "https://github.com/simonklee/opencode-native-preview",
    xUrl: "https://x.com/simonklee",
    builders: [{ handle: "simonklee", name: "Simon Klee" }],
    wordmark: null,
    logo: assetExists("/assets/logos/opencode.png"),
    heroImage: assetExists("/assets/products/opencode-terminal.webp"),
    gallery: [assetExists("/assets/products/opencode-terminal.webp")].filter(Boolean) as string[],
    video: assetExists("/assets/videos/opencode-native-tui.mp4"),
    highlights: [
      "116+ stars · native Rust OpenCode CLI/TUI preview builds by OpenTUI lead @simonklee",
      "Instant startup and fraction-of-the-memory runtime compared to JS CLI builds",
    ],
    topics: ["opencode", "rust", "tui", "cli"],
    stackLayer: "flagship",
  },
  {
    slug: "tooey",
    name: "Tooey",
    tagline: "Multiplayer terminal UI (TUI) design tool built while designing OpenCode.",
    description:
      "Built by Anomaly design engineer Aarav (@arvsrn) while designing OpenCode's terminal interface, Tooey is a browser-based collaborative design canvas tailored specifically for crafting terminal layouts, box-drawing UIs, and ANSI color systems.",
    category: "Creative & Media",
    status: "active",
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: null,
    latestRelease: "Live",
    pushedAt: "2026-11-15T00:00:00Z",
    createdAt: "2026-08-25T00:00:00Z",
    homepage: "https://tooey.design",
    githubUrl: null,
    xUrl: "https://x.com/arvsrn",
    builders: [{ handle: "arvsrn", name: "Aarav" }],
    wordmark: null,
    logo: null,
    heroImage: assetExists("/assets/products/tooey.png"),
    gallery: [assetExists("/assets/products/tooey.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Collaborative multiplayer canvas purpose-built for terminal UI design",
      "Created inside Anomaly while crafting OpenCode's TUI design language",
    ],
    topics: ["tui", "design", "multiplayer", "opencode"],
    stackLayer: "ui",
  },
  {
    slug: "agent-canvas",
    name: "agent-canvas",
    tagline: "Shared WebGPU image canvas and MCP server where AI agents post visuals and humans leave pin comments.",
    description:
      "Built by Aarav (@arvsrn), agent-canvas pairs a fast WebGPU infinite canvas with an MCP server so coding and design agents can place rendered visuals on a shared board and iterate directly on human pin/area annotations.",
    category: "Agent Tools",
    status: "new",
    stars: 1,
    forks: 0,
    language: "TypeScript",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-12-02T11:31:08Z",
    createdAt: "2026-11-27T14:35:20Z",
    homepage: null,
    githubUrl: "https://github.com/arvsrn/agent-canvas",
    xUrl: "https://x.com/arvsrn",
    builders: [{ handle: "arvsrn", name: "Aarav" }],
    wordmark: null,
    logo: null,
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      "WebGPU visual feedback canvas with built-in MCP server for agent-human design loops",
      "Supports direct pin and region comments fed straight back into agent sessions",
    ],
    topics: ["webgpu", "mcp", "design", "agents"],
    stackLayer: "runtime",
  },
  {
    slug: "dev-stack",
    name: "dev-stack",
    tagline: "macOS menu bar manager and CLI for dev servers across every project and agent worktree.",
    description:
      "Built in Swift by Aarav (@arvsrn), dev-stack consolidates local dev servers across all projects and parallel agent git worktrees into one macOS menu bar item — agents run `dev-stack up` and idle servers stop automatically when no longer needed.",
    category: "Dev & Infra",
    status: "new",
    stars: 0,
    forks: 0,
    language: "Swift",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-12-08T16:09:10Z",
    createdAt: "2026-12-08T15:53:03Z",
    homepage: null,
    githubUrl: "https://github.com/arvsrn/dev-stack",
    xUrl: "https://x.com/arvsrn",
    builders: [{ handle: "arvsrn", name: "Aarav" }],
    wordmark: null,
    logo: null,
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      "Native Swift macOS menu bar app + CLI for multi-worktree agent development",
      "Automatically stops idle dev servers once agents and browsers finish with them",
    ],
    topics: ["macos", "swift", "worktrees", "devtools"],
    stackLayer: "infra",
  },
  {
    slug: "ramka-rune",
    name: "ramka-rune",
    tagline: "Native Rust/Rune GPU UI port of the Ramka lightbox with morph, swipe, zoom & pull-to-dismiss.",
    description:
      "Built by Gianmarco Simone (@Gsimone), ramka-rune brings fluid spring-animated image lightbox interactions (morph transitions, swipe, pinch zoom, pull-to-dismiss) natively to Anomaly's GPU-accelerated Rune UI framework.",
    category: "Core Stack",
    status: "new",
    stars: 0,
    forks: 0,
    language: "Rust",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-12-05T07:47:03Z",
    createdAt: "2026-12-04T15:56:51Z",
    homepage: null,
    githubUrl: "https://github.com/gsimone/ramka-rune",
    xUrl: "https://x.com/Gsimone",
    builders: [{ handle: "Gsimone", name: "gsimone" }],
    wordmark: null,
    logo: null,
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      "Fluid GPU-rendered lightbox primitives (morph, swipe, zoom, pull-to-dismiss) for Rune",
      "Demonstrates high-craft gesture motion inside Anomaly's Rust UI stack",
    ],
    topics: ["rune", "rust", "ui", "lightbox"],
    stackLayer: "ui",
  },
  {
    slug: "opencode-github-panel",
    name: "opencode-github-panel",
    tagline: "Git & GitHub side panel for OpenCode Desktop with commit graph, PR reviews, CI, issues & agent approval queue.",
    description:
      "Built by Filip Hejmowski (@Neriousy), opencode-github-panel embeds a full GitLens-style Git and GitHub workspace inside OpenCode Desktop — complete with branch graphs, PR review threads, CI status, issue triage, and an approval queue for agent actions.",
    category: "Agent Tools",
    status: "active",
    stars: 27,
    forks: 5,
    language: "TypeScript",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-12-14T07:09:16Z",
    createdAt: "2026-10-28T16:12:13Z",
    homepage: null,
    githubUrl: "https://github.com/neriousy/opencode-github-panel",
    xUrl: "https://x.com/Neriousy",
    builders: [{ handle: "Neriousy", name: "Filip Hejmowski" }],
    wordmark: null,
    logo: assetExists("/assets/logos/opencode.png"),
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      "27+ stars · brings Git graphs, PR reviews, CI logs, and issue triage into OpenCode Desktop",
      "Includes a built-in agent tool approval queue for safe GitHub automation",
    ],
    topics: ["opencode", "github", "git", "plugin", "code-review"],
    stackLayer: "flagship",
  },
  {
    slug: "opencode-browser",
    name: "opencode-browser",
    tagline: "Embedded Chromium browser workspace rendered directly inside OpenCode TUI & OpenTUI.",
    description:
      "Built by Filip Hejmowski (@Neriousy), opencode-browser (with opentui-browser) embeds a live interactive Chromium browser directly inside terminal sessions powered by OpenTUI and OpenCode.",
    category: "Agent Tools",
    status: "active",
    stars: 30,
    forks: 0,
    language: "TypeScript",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-08-01T18:21:38Z",
    createdAt: "2026-07-31T19:20:42Z",
    homepage: null,
    githubUrl: "https://github.com/neriousy/opencode-browser",
    xUrl: "https://x.com/Neriousy",
    builders: [{ handle: "Neriousy", name: "Filip Hejmowski" }],
    wordmark: null,
    logo: assetExists("/assets/logos/opentui.svg"),
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      "30+ stars · renders an interactive Chromium browser directly inside OpenCode TUI & OpenTUI",
      "Enables terminal-native web inspection alongside coding agent sessions",
    ],
    topics: ["opencode", "opentui", "browser", "tui"],
    stackLayer: "runtime",
  },
];

// Build ProductItem list from github_and_sites.json for all curated slugs
const ghBySlug = new Map<string, any>();
for (const p of ghData.products || []) {
  ghBySlug.set(p.slug, p);
}

const products: ProductItem[] = [];
for (const [slug, meta] of Object.entries(PRODUCT_META)) {
  const gh = ghBySlug.get(slug);
  if (!gh) continue;

  const humanContribs: BuilderCredit[] = [];
  const seenHandles = new Set<string>();

  for (const c of gh.human_contributors_top5 || gh.contributors_top3 || []) {
    if (!c || c.type === "Bot" || String(c.login).includes("[bot]")) continue;
    const mappedHandle = GITHUB_TO_X[c.login] || c.twitter_username || c.login;
    const key = mappedHandle.toLowerCase();
    if (seenHandles.has(key)) continue;
    seenHandles.add(key);
    const curated = CURATED_BUILDERS[mappedHandle];
    humanContribs.push({
      handle: curated ? mappedHandle : mappedHandle,
      name: curated?.name || c.name || c.login,
      commits: c.contributions,
    });
    if (humanContribs.length >= 4) break;
  }

  for (const extra of meta.extraBuilders || []) {
    if (!seenHandles.has(extra.toLowerCase())) {
      seenHandles.add(extra.toLowerCase());
      humanContribs.push({
        handle: extra,
        name: CURATED_BUILDERS[extra]?.name || extra,
      });
    }
  }

  const ghLocalLogo = gh.local_assets?.logo || gh.local_assets?.icon || null;
  const ghLocalHero = gh.local_assets?.og || gh.local_assets?.hero || gh.local_assets?.screenshot || null;

  const wordmark =
    assetExists(meta.wordmark) ||
    assetExists(`/assets/wordmarks/${slug}.svg`) ||
    assetExists(`/assets/wordmarks/${slug}.png`);
  const logo = assetExists(meta.logo) || assetExists(ghLocalLogo) || assetExists(`/assets/logos/${slug}.svg`) || assetExists(`/assets/logos/${slug}.png`);
  const heroImage =
    assetExists(meta.heroImage) ||
    assetExists(ghLocalHero) ||
    assetExists(`/assets/products/${slug}.png`) ||
    assetExists(`/assets/products/${slug}.jpg`) ||
    assetExists(`/assets/products/${slug}.webp`) ||
    assetExists(`/assets/products/${slug}.gif`);

  const gallerySet = new Set<string>();
  if (heroImage) gallerySet.add(heroImage);
  for (const g of meta.gallery || []) {
    const ok = assetExists(g);
    if (ok) gallerySet.add(ok);
  }
  for (const val of Object.values(gh.local_assets || {})) {
    if (typeof val === "string" && val.includes("/products/")) {
      const ok = assetExists(val);
      if (ok) gallerySet.add(ok);
    }
  }

  const video = assetExists(meta.video);
  const homepage = meta.homepage || (gh.homepage && gh.homepage !== "-" ? (gh.homepage.startsWith("http") ? gh.homepage : `https://${gh.homepage}`) : null);

  let status: ProductStatus = meta.status || "active";
  if (gh.archived) status = "archived";

  const cleanDesc =
    meta.description ||
    gh.description ||
    meta.tagline ||
    `${meta.name || slug} by Anomaly.`;

  products.push({
    slug,
    name: meta.name || slug,
    tagline: meta.tagline || cleanDesc,
    description: cleanDesc,
    category: meta.category,
    status,
    featured: Boolean(meta.featured),
    stars: gh.stars || 0,
    forks: gh.forks_count || 0,
    language: gh.language || "Rust",
    license: gh.license || null,
    latestRelease: gh.latest_release?.tag_name || null,
    pushedAt: gh.pushed_at || gh.updated_at || "2026-12-18T00:00:00Z",
    createdAt: gh.created_at || "2026-01-01T00:00:00Z",
    homepage,
    githubUrl: gh.html_url || null,
    xUrl: meta.xUrl || null,
    builders: humanContribs,
    wordmark,
    logo,
    heroImage,
    gallery: Array.from(gallerySet),
    video,
    highlights: meta.highlights || [],
    topics: gh.topics || [],
    stackLayer: meta.stackLayer,
  });
}

for (const extra of EXTRA_PRODUCTS) {
  if (!products.some((p) => p.slug === extra.slug)) {
    products.push(extra);
  }
}

// Sort products: featured & stars & recency weighted cleanly (default order is flagship + high signal)
products.sort((a, b) => {
  if (a.slug === "opencode") return -1;
  if (b.slug === "opencode") return 1;
  if (a.featured && !b.featured) return -1;
  if (!a.featured && b.featured) return 1;
  return b.stars - a.stars;
});

// Helper to match product slug from dispatch text/productName
const SLUG_KEYWORDS: Array<[string, RegExp]> = [
  ["darkline", /\bdarkline\b/i],
  ["baku", /\bbaku\b/i],
  ["bpsx", /\bbpsx\b|psx\.kitlangton/i],
  ["blood-boy", /\b(blood\s*boy|bgba)\b|gba\.kitlangton/i],
  ["blood-gpu", /\bblood[\s-]?gpu\b/i],
  ["bpm", /\b(bpm|blood-tools|bcsv|bdiff|bsort|btoml)\b/i],
  ["blood-motion", /\bblood[\s-]?motion\b/i],
  ["blood-cli-suite", /\b(bgrep|bdu|bfd|bawk|bjq)\b/i],
  ["blood", /\bblood\b/i],
  ["sceneify", /\bsceneify\b/i],
  ["sidetone", /\b(sidetone|hark)\b/i],
  ["scrawl", /\bscrawl\b/i],
  ["skulk", /\bskulk\b/i],
  ["rune-recipes", /\brune\.recipes\b/i],
  ["splice", /\bsplice\b/i],
  ["dashsplat", /\bdashsplat\b/i],
  ["opencode-boxes", /\bopencode-boxes\b/i],
  ["five-cleanroom", /\bfive-cleanroom\b/i],
  ["openeval", /\bopeneval\b/i],
  ["tooey", /\btooey\b/i],
  ["anomaly-arcade", /\b(anomaly arcade|getaway|tank you very much|mechline|battle golf)\b/i],
  ["opencode-data", /\bopencode\.ai\/data\b|\bopencode data\b/i],
  ["opencode-console", /\bopencode\s+(console|go|api)\b/i],
  ["opencode-ai", /@opencode\/ai|opencode-ai-sdk-provider/i],
  ["tear", /\btear\b/i],
  ["psychoscript", /\b(psychoscript|normalscript|codemode)\b/i],
  ["openmono", /\bopenmono\b/i],
  ["nightmail", /\bnightmail\b/i],
  ["isocast", /\bisocast\b/i],
  ["spaceman", /\bspaceman\b/i],
  ["hokum", /\bhokum\b/i],
  ["crypt", /\bcrypt\b/i],
  ["strobe", /\bstrobe\b/i],
  ["textjs", /\b(textjs|devtools)\b/i],
  ["deadbolt", /\bdeadbolt\b/i],
  ["wrath", /\bwrath\b/i],
  ["grim", /\bgrim\b/i],
  ["clip", /\bclip\b/i],
  ["flicks", /\bflicks\b/i],
  ["graft", /\bgraft\b/i],
  ["bellhop", /\bbellhop\b/i],
  ["phonecall", /\bphonecall\b/i],
  ["furiten", /\bfuriten\b/i],
  ["knobs", /\bknobs\b/i],
  ["justice", /\bjustice\b/i],
  ["blackout", /\bblackout\b/i],
  ["parabox", /\bparabox\b/i],
  ["bon-voyage", /\bbon\s*voyage\b/i],
  ["rebase", /\brebase\b/i],
  ["antarctica", /\b(antarctica|south pole)\b/i],
  ["opentui", /\bopentui\b/i],
  ["rune", /\b(rune|rune-updater)\b/i],
  ["hex", /\bhex\b/i],
  ["browse", /\bbrowse\b/i],
  ["models.dev", /\bmodels\.dev\b/i],
  ["openauth", /\bopenauth\b/i],
  ["sst", /\bsst\b/i],
  ["opencode-mobile", /\bopencode\s+(mobile|ios|android)\b/i],
  ["opencode", /\bopencode\b/i],
];

function inferProductSlug(productName: string, summary: string): string | null {
  const hay = `${productName} ${summary}`;
  for (const [slug, rx] of SLUG_KEYWORDS) {
    if (rx.test(hay)) return slug;
  }
  return null;
}

const productBySlug = new Map(products.map((p) => [p.slug, p]));

// Collect ALL X accounts & dispatches across the X worker JSONs
const allXAccounts: any[] = [
  ...(dec20Data.accounts || []),
  ...(foundersData.accounts || []),
  ...(labsData.accounts || []),
  ...(engData.accounts || []),
];

const xAccountByHandle = new Map<string, any>();
for (const a of allXAccounts) {
  const h = String(a.handle || "").replace(/^@/, "");
  if (h) xAccountByHandle.set(h.toLowerCase(), a);
}

const dispatches: DispatchItem[] = [];
const seenTweetUrls = new Set<string>();

function addDispatch(item: Omit<DispatchItem, "id">) {
  const key = (item.tweetUrl || `${item.builderHandle}:${item.date}:${item.summary.slice(0, 40)}`).toLowerCase();
  if (seenTweetUrls.has(key)) return;
  seenTweetUrls.add(key);
  dispatches.push({
    ...item,
    id: `disp-${dispatches.length + 1}`,
  });
}

// Add key @anomalyco official dispatches we directly verified via Aside MCP
const OFFICIAL_ANOMALY_DISPATCHES: Array<{
  date: string;
  productSlug: string | null;
  productName: string;
  summary: string;
  tweetUrl: string;
  mediaType: "video" | "image" | "none";
  thumbnail?: string;
  video?: string;
}> = [
  {
    date: "2026-12-18",
    productSlug: "darkline",
    productName: "Darkline",
    summary: "darkline is now open source — a 100% free native PDF viewer and editor working across macOS, Linux, Windows, Web & MCP. Seeya Adobe.",
    tweetUrl: "https://x.com/anomalyco/status/2133918292561789087",
    mediaType: "video",
    thumbnail: "/assets/products/darkline.png",
    video: "/assets/videos/darkline-launch.mp4",
  },
  {
    date: "2026-12-17",
    productSlug: "opencode",
    productName: "OpenCode Desktop (Rune)",
    summary: "No more Electron! OpenCode Desktop has been rewritten from scratch in Rust on Rune to be 100% native across macOS, Windows, and Linux.",
    tweetUrl: "https://x.com/anomalyco/status/2133566358075904294",
    mediaType: "video",
    thumbnail: "/assets/demos/opencode-desktop-dec17.jpg",
    video: "/assets/videos/opencode-rune-clip.mp4",
  },
  {
    date: "2026-12-17",
    productSlug: "opencode",
    productName: "GPT-6.3 Astra Moon Landing Enhancement",
    summary: "Used GPT-6.3 Astra inside Anomaly tooling to enhance original Apollo moon landing footage and extract astronaut audio conversations.",
    tweetUrl: "https://x.com/anomalyco/status/2133674329522991115",
    mediaType: "video",
    thumbnail: "/assets/brand/og-image.png",
  },
  {
    date: "2026-12-14",
    productSlug: "baku",
    productName: "Baku v0.6.1 / v0.7",
    summary: "Baku on Windows + multi-agent production niceties, native GPU fluid simulation, and cross-OS P2P Cycles render farms.",
    tweetUrl: "https://x.com/anomalyco/status/2132539204752347305",
    mediaType: "video",
    thumbnail: "/assets/demos/baku-fluid.jpg",
    video: "/assets/videos/baku-launch.mp4",
  },
  {
    date: "2026-12-12",
    productSlug: "baku",
    productName: "Baku",
    summary: "Meet Baku — warm, headless Blender for AI agents with snapshots, exact rollback, and Psychoscript bpy API (no Python).",
    tweetUrl: "https://x.com/anomalyco/status/2131826451477320068",
    mediaType: "video",
    thumbnail: "/assets/demos/baku-demo.jpg",
    video: "/assets/videos/baku-launch.mp4",
  },
  {
    date: "2026-12-11",
    productSlug: "blood",
    productName: "Blood",
    summary: "First blood — Kit Langton unveils Blood, Anomaly's zero-unsafe systems language with algebraic effects & self-hosting compiler.",
    tweetUrl: "https://x.com/anomalyco/status/2131452152216248737",
    mediaType: "video",
    thumbnail: "/assets/products/blood.png",
    video: "/assets/videos/blood-motion-demo.mp4",
  },
  {
    date: "2026-12-11",
    productSlug: "opencode",
    productName: "OpenCode Go Gifting",
    summary: "You can now gift OpenCode Go subscriptions ($10/mo for $100+ inference value) directly to other builders.",
    tweetUrl: "https://x.com/anomalyco/status/2131442553320853782",
    mediaType: "video",
    thumbnail: "/assets/demos/opencode-go.jpg",
  },
  {
    date: "2026-12-10",
    productSlug: "tear",
    productName: "Tear",
    summary: "Tear is now open source — runs your program in deterministic simulated environments under fault injection to catch concurrency bugs.",
    tweetUrl: "https://x.com/anomalyco/status/2131079724319506701",
    mediaType: "video",
    thumbnail: "/assets/demos/tear-demo.jpg",
    video: "/assets/videos/tear-launch.mp4",
  },
  {
    date: "2026-12-09",
    productSlug: "hex",
    productName: "Hex 100K DAU",
    summary: "Hex local voice dictation hits 100,000 daily active users and ships a tiny built-in local autocorrect cleanup model.",
    tweetUrl: "https://x.com/anomalyco/status/2130768595273560560",
    mediaType: "image",
    thumbnail: "/assets/products/hex-hero.webp",
  },
  {
    date: "2026-12-01",
    productSlug: "openmono",
    productName: "OpenMono",
    summary: "O P E N M O N O — Anomaly releases its open-source 90-style monospace font family for code and terminals under SIL OFL 1.1.",
    tweetUrl: "https://x.com/anomalyco/status/2127905395503251521",
    mediaType: "video",
    thumbnail: "/assets/products/openmono-cover.png",
    video: "/assets/videos/openmono-launch.mp4",
  },
];

for (const d of OFFICIAL_ANOMALY_DISPATCHES) {
  addDispatch({
    date: d.date,
    builderHandle: "anomalyco",
    builderName: "Anomaly",
    builderAvatar: assetExists("/assets/avatars/anomalyco.jpg") || "/assets/brand/icon-512.png",
    productSlug: d.productSlug,
    productName: d.productName,
    summary: d.summary,
    tweetUrl: d.tweetUrl,
    externalLinks: [],
    mediaType: d.mediaType,
    thumbnail: assetExists(d.thumbnail),
    video: assetExists(d.video),
  });
}

// Parse all posts/products from the 3 X worker JSONs
for (const acct of allXAccounts) {
  const rawHandle = String(acct.handle || "").replace(/^@/, "");
  if (!rawHandle) continue;
  const curated = CURATED_BUILDERS[rawHandle] || CURATED_BUILDERS[Object.keys(CURATED_BUILDERS).find((k) => k.toLowerCase() === rawHandle.toLowerCase()) || ""];
  const canonicalHandle = Object.keys(CURATED_BUILDERS).find((k) => k.toLowerCase() === rawHandle.toLowerCase()) || rawHandle;
  const avatar = assetExists(`/assets/avatars/${canonicalHandle}.jpg`) || assetExists(`/assets/avatars/${rawHandle}.jpg`) || "/assets/brand/icon-512.png";
  const entries = acct.posts || acct.products || [];

  for (const e of entries) {
    const summary = String(e.summary || "").trim();
    if (!summary || summary.length < 12) continue;
    const productName = String(e.productName || "Anomaly Update").trim();
    const date = String(e.date || "2026-12-01").slice(0, 10);
    const tweetUrl = String(e.tweetUrl || `https://x.com/${canonicalHandle}`);
    const slug = inferProductSlug(productName, summary);
    const prod = slug ? productBySlug.get(slug) : null;

    const mediaType: "video" | "image" | "none" =
      e.mediaType === "video" || prod?.video
        ? "video"
        : e.mediaType === "image" || prod?.heroImage
          ? "image"
          : "none";

    addDispatch({
      date,
      builderHandle: canonicalHandle,
      builderName: curated?.name || acct.realName || acct.displayName || canonicalHandle,
      builderAvatar: avatar,
      productSlug: slug,
      productName,
      summary,
      tweetUrl,
      externalLinks: Array.isArray(e.externalLinks) ? e.externalLinks.filter((u: any) => typeof u === "string" && u.startsWith("http")) : [],
      mediaType,
      thumbnail: prod?.heroImage || null,
      video: e.mediaType === "video" ? prod?.video || null : null,
    });
  }
}

// Sort dispatches newest-first
dispatches.sort((a, b) => b.date.localeCompare(a.date));

// Build Builders Roster
const builders: BuilderProfile[] = [];
for (const [handle, info] of Object.entries(CURATED_BUILDERS)) {
  const xAcct = xAccountByHandle.get(handle.toLowerCase());
  const ghLogin = info.githubLogin || X_TO_GITHUB[handle.toLowerCase()] || null;
  const ghProfile = ghLogin ? ghData.contributor_profiles?.[ghLogin] : null;
  const avatar = assetExists(`/assets/avatars/${handle}.jpg`) || "/assets/brand/icon-512.png";

  const ownedProducts = products
    .filter((p) => p.builders.some((b) => b.handle.toLowerCase() === handle.toLowerCase()))
    .map((p) => p.slug);

  const postCount = dispatches.filter((d) => d.builderHandle.toLowerCase() === handle.toLowerCase()).length;

  let followers: number | null = null;
  if (xAcct?.followerCount != null) {
    const raw = String(xAcct.followerCount).trim();
    const firstMatch = raw.match(/([\d,.]+)\s*([kKmM])?/);
    if (firstMatch) {
      let num = Number(firstMatch[1].replace(/,/g, ""));
      const suffix = (firstMatch[2] || "").toLowerCase();
      if (suffix === "k") num *= 1000;
      else if (suffix === "m") num *= 1000000;
      if (!Number.isNaN(num) && num > 0) followers = Math.round(num);
    }
  }
  if (handle === "anomalyco") followers = 28667;
  if (handle === "opencode") followers = 258000;

  builders.push({
    handle,
    githubLogin: ghLogin,
    name: info.name,
    role: info.role,
    bio: xAcct?.bio || ghProfile?.bio || info.role,
    avatar,
    followers,
    website: xAcct?.website || ghProfile?.blog || null,
    location: xAcct?.location || null,
    xUrl: `https://x.com/${info.xHandleOverride || handle}`,
    githubUrl: ghLogin ? `https://github.com/${ghLogin}` : handle === "anomalyco" ? "https://github.com/anomalyco" : null,
    productSlugs: ownedProducts,
    postCount,
    isOrg: info.isOrg,
  });
}

// Build Media Vault
const mediaVault: MediaAssetItem[] = [];
const seenSrc = new Set<string>();

function addMedia(item: Omit<MediaAssetItem, "id">) {
  if (!assetExists(item.src) || seenSrc.has(item.src)) return;
  seenSrc.add(item.src);
  mediaVault.push({ ...item, id: `media-${mediaVault.length + 1}` });
}

// 1. Videos first!
const VIDEO_ITEMS: Array<{ title: string; subtitle: string; productSlug: string; src: string; poster: string }> = [
  {
    title: "Darkline Open Source Launch",
    subtitle: "Free native PDF viewer & editor across macOS, Linux, Windows, Web & MCP · Dec 18, 2026",
    productSlug: "darkline",
    src: "/assets/videos/darkline-launch.mp4",
    poster: "/assets/products/darkline.png",
  },
  {
    title: "Baku — Headless Blender for Agents",
    subtitle: "Warm daemon, Psychoscript bpy API, GPU fluid sim & snapshots · Dec 12, 2026",
    productSlug: "baku",
    src: "/assets/videos/baku-launch.mp4",
    poster: "/assets/demos/baku-demo.jpg",
  },
  {
    title: "Blood Motion — 3D / VFX Engine",
    subtitle: "100% agent-choreographed 3D launch film pipeline in Blood + Blender",
    productSlug: "blood-motion",
    src: "/assets/videos/blood-motion-demo.mp4",
    poster: "/assets/demos/blood-motion.jpg",
  },
  {
    title: "Tear — Deterministic Simulation Testing",
    subtitle: "Model-based fault-injection verification for agent-written systems · Dec 10, 2026",
    productSlug: "tear",
    src: "/assets/videos/tear-launch.mp4",
    poster: "/assets/demos/tear-demo.jpg",
  },
  {
    title: "OpenMono — 90-Style Monospace Typeface",
    subtitle: "Open-source font family designed by David Hill, voiced by Kit Langton · Dec 1, 2026",
    productSlug: "openmono",
    src: "/assets/videos/openmono-launch.mp4",
    poster: "/assets/products/openmono-cover.png",
  },
  {
    title: "OpenCode Native Terminal (Rust TUI)",
    subtitle: "1:1 Rust CLI/TUI port & OpenTUI performance showcase by Simon Klee (@simonklee)",
    productSlug: "opencode",
    src: "/assets/videos/opencode-native-tui.mp4",
    poster: "/assets/products/opencode-terminal.webp",
  },
  {
    title: "Rune Instant Updater — Zero-Electron Desktop",
    subtitle: "Sub-second native Rune update & GPU/CPU renderer demo by Luke Parker (@LukeParkerDev)",
    productSlug: "rune",
    src: "/assets/videos/rune-updater.mp4",
    poster: "/assets/products/rune.png",
  },
  {
    title: "Hex — Local Voice Dictation",
    subtitle: "Offline dictation hitting 100k DAU across macOS, Windows & Linux",
    productSlug: "hex",
    src: "/assets/videos/hex-demo.mp4",
    poster: "/assets/products/hex-hero.webp",
  },
  {
    title: "OpenCode Rune — Native Desktop Clip",
    subtitle: "Native Rust GPU renderer clip by Luke Parker (@LukeParkerDev)",
    productSlug: "rune",
    src: "/assets/videos/opencode-rune-clip.mp4",
    poster: "/assets/demos/rune-perf.jpg",
  },
  {
    title: "Rebase — Official anoma.ly Title Loop",
    subtitle: "01 / Entertainment · Live trivia. Real prizes.",
    productSlug: "rebase",
    src: "/assets/brand/rebase-title.mp4",
    poster: "/assets/products/rebase.png",
  },
  {
    title: "Antarctica — Official anoma.ly Title Loop",
    subtitle: "02 / Adventure · A bike challenge at the edge of the world.",
    productSlug: "antarctica",
    src: "/assets/brand/antarctica-title.m4v",
    poster: "/assets/brand/og-image.png",
  },
];

for (const v of VIDEO_ITEMS) {
  addMedia({
    title: v.title,
    subtitle: v.subtitle,
    productSlug: v.productSlug,
    kind: "video",
    src: v.src,
    poster: assetExists(v.poster),
    url: productBySlug.get(v.productSlug)?.xUrl || productBySlug.get(v.productSlug)?.homepage || null,
  });
}

// 2. Brand marks
addMedia({
  title: "Anomaly Flip Wordmark (Official GIF)",
  subtitle: "Primary animated identity from anoma.ly",
  productSlug: null,
  kind: "brand",
  src: "/assets/brand/anomaly-logo-flip.gif",
  url: "https://anoma.ly",
});
addMedia({
  title: "OpenCode Dark Wordmark",
  subtitle: "Official vector wordmark from opencode.ai",
  productSlug: "opencode",
  kind: "brand",
  src: "/assets/brand/opencode-wordmark-dark.svg",
  url: "https://opencode.ai",
});

// 3. Product screenshots & animated demos
for (const p of products) {
  for (const img of p.gallery) {
    addMedia({
      title: p.name,
      subtitle: p.tagline,
      productSlug: p.slug,
      kind: "screenshot",
      src: img,
      url: p.homepage || p.githubUrl,
    });
  }
}

// 4. Product SVG/PNG Logos
for (const p of products) {
  if (p.logo) {
    addMedia({
      title: `${p.name} Mark`,
      subtitle: `${p.category} · ${p.language}`,
      productSlug: p.slug,
      kind: "logo",
      src: p.logo,
      url: p.homepage || p.githubUrl,
    });
  }
}

// The Anomaly Vertical Stack (derived directly from Jay's tweet & repo architecture!)
const stackLayers: StackLayer[] = [
  {
    id: "flagship",
    index: "01",
    name: "Flagship Coding Platform",
    subtitle: "OpenCode · Console & Go · Desktop (Rune) · Native CLI · Mobile · GitHub Panel",
    description:
      "The center of gravity: 234k+ star open-source coding agent driving 1Q+ monthly tokens across native desktop, terminal, mobile, OpenCode Go subscriptions, and multi-harness Console.",
    productSlugs: ["opencode", "opencode-console", "opencode-mobile", "opencode-native-preview", "opencode-console-cli", "opencode-github-panel", "opencode-drive", "opencode-plugin-lane"],
  },
  {
    id: "apps",
    index: "02",
    name: "Native Apps & Agent-First Software",
    subtitle: "Darkline · Hex · Baku · Nightmail · Crypt · Sidetone · IsoCast · Scrawl · Sceneify · Splice · Five",
    description:
      "Why Anomaly feels impossible to keep up with: once they built Rune, Blood, and Psychoscript, their team started replacing legacy bloated desktop software (Adobe PDF, OBS, Plex, GitHub Desktop, Email, Dictation, Paging, Blender scripting) at warp speed.",
    productSlugs: ["darkline", "hex", "baku", "blood-motion", "nightmail", "crypt", "sidetone", "isocast", "scrawl", "sceneify", "splice", "five-cleanroom", "spaceman", "hokum", "clip", "flicks", "graft", "grim", "bellhop", "radiant", "furiten"],
  },
  {
    id: "ui",
    index: "03",
    name: "UI, Terminal & Typography Engines",
    subtitle: "Rune · OpenTUI · OpenMono · rune.recipes · ramka-rune · Tooey · Ghostty Web · Knobs",
    description:
      "Zero-Electron native rendering across GPU, CPU, terminal, and web — paired with Anomaly's own 90-style monospace typeface OpenMono and collaborative TUI design tooling.",
    productSlugs: ["rune", "opentui", "opentui-index", "openmono", "rune-recipes", "ramka-rune", "tooey", "ghostty-web", "anomaly-rune-ui", "knobs", "justice"],
  },
  {
    id: "runtime",
    index: "04",
    name: "Agent Runtimes, Tools & Verification",
    subtitle: "Psychoscript · Tear · @opencode/ai · DCP · Browse · models.dev · OpenEval · Strobe · Skulk",
    description:
      "How Anomaly makes agents reliable in the real world: resumable sandboxed JS (Psychoscript), deterministic fault-injection testing (Tear), dynamic context pruning (DCP), unified 38-provider SDK (@opencode/ai), evals (OpenEval), and real-browser MCP (Browse).",
    productSlugs: ["psychoscript", "tear", "opencode-ai", "opencode-dynamic-context-pruning", "browse", "models.dev", "openeval", "strobe", "skulk", "opencode-boxes", "agent-canvas", "opencode-browser", "terminal-control", "phonecall"],
  },
  {
    id: "foundation",
    index: "05",
    name: "Blood Language & Systems Foundation",
    subtitle: "Blood · blood-gpu · Blood CLI · bpm · bpack · Casket · Thorn · Deadbolt · Rift · Wrath",
    description:
      "Anomaly's boldest vertical bet: a safe, zero-unsafe systems programming language with typed algebraic effects & a self-hosting compiler — already powering GPU rendering (blood-gpu), process & CLI tools (bpm, bgrep), rootless Docker builds (bpack), sandboxing (Casket), and package management (Thorn).",
    productSlugs: ["blood", "blood-gpu", "blood-cli-suite", "bpm", "bpack", "casket", "thorn", "deadbolt", "rift", "wrath"],
  },
  {
    id: "infra",
    index: "06",
    name: "Cloud, Analytics & Labs / Arcade",
    subtitle: "SST · OpenAuth · OpenCode Data · Anomaly Arcade · bpsx · Blood Boy · DashSplat · Rebase",
    description:
      "From SST, OpenAuth, and live trillion-token analytics (OpenCode Data) to wild Labs & Arcade bets like pure-Blood PS1/GBA emulators (bpsx, Blood Boy), Anomaly Arcade's 8 multiplayer games, DashSplat 3D worlds, and biking Antarctica.",
    productSlugs: ["sst", "openauth", "opencode-data", "dev-stack", "opentunnel", "thermite", "torpedo", "jobmail", "anomaly-arcade", "bpsx", "blood-boy", "blackout", "dashsplat", "rebase", "antarctica", "textjs", "parabox", "bank", "fiend", "bon-voyage"],
  },
];

// Count total local assets
function countFiles(dir: string): number {
  let n = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) n += countFiles(p);
    else if (fs.statSync(p).size > 200) n++;
  }
  return n;
}

const totalStars = (ghData.all_repos_index || []).reduce((acc: number, r: any) => acc + (r.stars || 0), 0);

const dataset: AnomalyDataset = {
  generatedAt: new Date().toISOString(),
  asOfDate:
    typeof ghData.generated_at === "string"
      ? ghData.generated_at.slice(0, 10)
      : "2026-12-18",
  stats: {
    totalOrgRepos: (ghData.all_repos_index || []).length || 110,
    indexedProducts: products.length,
    totalStars,
    buildersCount: builders.filter((b) => !b.isOrg).length,
    dispatchesCount: dispatches.length,
    localAssetsCount: countFiles(path.join(PUBLIC, "assets")),
    videosCount: mediaVault.filter((m) => m.kind === "video").length,
  },
  products,
  builders,
  dispatches,
  mediaVault,
  stackLayers,
};

fs.mkdirSync(path.join(ROOT, "src/data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "src/data/generated.json"), JSON.stringify(dataset, null, 2));

const workerCatalog: WorkerCatalog = {
  generatedAt: dataset.generatedAt,
  asOfDate: dataset.asOfDate,
  stats: dataset.stats,
  products: dataset.products.map((p) => ({
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    category: p.category,
    status: p.status,
    stars: p.stars,
    forks: p.forks,
    language: p.language,
    latestRelease: p.latestRelease,
    pushedAt: p.pushedAt,
    githubUrl: p.githubUrl,
    homepage: p.homepage,
    heroImage: p.heroImage,
    logo: p.logo,
    builders: p.builders.map((b) => ({ handle: b.handle, name: b.name })),
    stackLayer: p.stackLayer,
  })),
  builders: dataset.builders.map((b) => ({
    handle: b.handle,
    githubLogin: b.githubLogin,
    name: b.name,
    role: b.role,
    bio: b.bio,
    avatar: b.avatar,
    productSlugs: b.productSlugs,
    isOrg: b.isOrg,
  })),
};

fs.writeFileSync(
  path.join(ROOT, "src/data/workerCatalog.json"),
  JSON.stringify(workerCatalog),
);
console.log("Compiled dataset:", dataset.stats);
