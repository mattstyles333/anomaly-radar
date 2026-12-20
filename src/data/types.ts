export type ProductCategory =
  | "Flagship"
  | "Core Stack"
  | "Native Apps"
  | "Agent Tools"
  | "Systems & Blood"
  | "Dev & Infra"
  | "Creative & Media"
  | "Labs & Arcade";

export type ProductStatus = "flagship" | "new" | "active" | "experimental" | "archived";

export interface BuilderCredit {
  handle: string;
  name: string;
  commits?: number;
}

export interface ProductItem {
  why?: string;
  steal?: string;
  academyRank?: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: ProductCategory;
  status: ProductStatus;
  featured?: boolean;
  stars: number;
  forks: number;
  language: string;
  license: string | null;
  latestRelease: string | null;
  pushedAt: string;
  createdAt: string;
  homepage: string | null;
  githubUrl: string | null;
  xUrl: string | null;
  builders: BuilderCredit[];
  wordmark: string | null;
  logo: string | null;
  heroImage: string | null;
  gallery: string[];
  video: string | null;
  highlights: string[];
  topics: string[];
  stackLayer?: string;
  live?: ProductLiveOverlay;
}

export interface ProductLiveOverlay {
  starDelta: number;
  forkDelta: number;
  hasNewRelease: boolean;
  liveRelease?: string | null;
  recentlyPushed: boolean;
  isNewlyDiscovered?: boolean;
  latestCommitMessage?: string | null;
  latestCommitAt?: string | null;
}

export interface LiveRepoSnapshot {
  fullName: string;
  name: string;
  owner: string;
  stars: number;
  forks: number;
  pushedAt: string;
  createdAt?: string;
  description?: string | null;
  language?: string | null;
  homepage?: string | null;
  htmlUrl: string;
  latestRelease?: string | null;
  latestReleaseAt?: string | null;
  topics?: string[];
  archived?: boolean;
}

export interface LiveXPost {
  id: string;
  handle: string;
  text: string;
  url: string;
  createdAt: string;
}

export interface LiveSourceStatus {
  state: "ok" | "cached" | "degraded" | "skipped";
  checkedAt: string;
  note?: string;
  rateLimitRemaining?: number | null;
}

export interface LiveSnapshot {
  version: 1;
  syncedAt: string;
  baselineGeneratedAt: string;
  repos: Record<string, LiveRepoSnapshot>;
  newRepos: LiveRepoSnapshot[];
  xPosts: LiveXPost[];
  builderActivity: Record<
    string,
    {
      login: string;
      latestPushAt: string | null;
      latestRepo: string | null;
      recentPushCount: number;
    }
  >;
  sources: {
    github: LiveSourceStatus;
    x: LiveSourceStatus;
  };
}

export interface WorkerCatalogProduct {
  slug: string;
  name: string;
  tagline: string;
  category: ProductCategory;
  status: ProductStatus;
  stars: number;
  forks: number;
  language: string;
  latestRelease: string | null;
  pushedAt: string;
  githubUrl: string | null;
  homepage: string | null;
  heroImage: string | null;
  logo: string | null;
  builders: Array<{ handle: string; name: string }>;
  stackLayer?: string;
}

export interface WorkerCatalogBuilder {
  handle: string;
  githubLogin: string | null;
  name: string;
  role: string;
  bio: string;
  avatar: string;
  productSlugs: string[];
  isOrg?: boolean;
}

export interface WorkerCatalog {
  generatedAt: string;
  asOfDate: string;
  stats: AnomalyDataset["stats"];
  products: WorkerCatalogProduct[];
  builders: WorkerCatalogBuilder[];
}

export interface BuilderProfile {
  handle: string;
  githubLogin: string | null;
  name: string;
  role: string;
  bio: string;
  avatar: string;
  followers: number | null;
  website: string | null;
  location: string | null;
  xUrl: string;
  githubUrl: string | null;
  productSlugs: string[];
  postCount: number;
  isOrg?: boolean;
}

export interface DispatchItem {
  id: string;
  date: string;
  builderHandle: string;
  builderName: string;
  builderAvatar: string;
  productSlug: string | null;
  productName: string;
  summary: string;
  tweetUrl: string;
  externalLinks: string[];
  mediaType: "video" | "image" | "none";
  thumbnail: string | null;
  video: string | null;
}

export interface MediaAssetItem {
  id: string;
  title: string;
  subtitle: string;
  productSlug: string | null;
  kind: "video" | "screenshot" | "logo" | "brand";
  src: string;
  poster?: string | null;
  url?: string | null;
}

export interface StackLayer {
  id: string;
  index: string;
  name: string;
  subtitle: string;
  description: string;
  productSlugs: string[];
}

export interface AnomalyDataset {
  generatedAt: string;
  asOfDate: string;
  stats: {
    totalOrgRepos: number;
    indexedProducts: number;
    totalStars: number;
    buildersCount: number;
    dispatchesCount: number;
    localAssetsCount: number;
    videosCount: number;
  };
  products: ProductItem[];
  builders: BuilderProfile[];
  dispatches: DispatchItem[];
  mediaVault: MediaAssetItem[];
  stackLayers: StackLayer[];
}

export type SignalTier = 0 | 1 | 2 | 3; // 0 era · 1 highlight · 2 notable · 3 everything
export type SignalKind = "era" | "launch" | "release" | "feature" | "improvement" | "fix" | "teaser" | "post";
export interface SignalEvent {
  id: string;                 // stable: "repo:anomalyco/blood", "release:anomalyco/opencode@v2.6.6", "release:…@v2.6.6#3", "oc:v2.6.6#h", "oc:v2.6.6#f2", "oc:v2.6.6#b17", "x:<statusId>", "era:<slug>"
  date: string;               // YYYY-MM-DD (UTC)
  at?: string;                // full ISO when known
  tier: SignalTier;
  kind: SignalKind;
  status: "shipped" | "teased" | "beta";
  title: string;              // plain text, ≤ 90 chars
  summary?: string;           // plain text, ≤ 280 chars
  why?: string;               // curated, ≤ 140 chars (T0/T1)
  productSlug: string | null; // ProductItem.slug
  people: string[];           // BuilderProfile.handle values
  url: string;                // primary source
  refs?: string[];            // extra links (PRs)
  source: "github-repo" | "github-release" | "opencode-changelog" | "x" | "curated";
  parentId?: string;          // T2/T3 child → its release/headline event id
}
export interface SignalIndex { generatedAt: string; months: Array<{ month: string; counts: [number, number, number, number] }>; events: SignalEvent[] } // events: tiers 0-1, newest first
export interface SignalMonth { month: string; events: SignalEvent[] }   // tiers 2-3 of one month, newest first
export interface BuilderStats {
  handle: string; githubLogin: string | null;
  firstContributionAt: string | null; firstContributionUrl: string | null;
  mergedPrs90d: number; mergedPrsAllTime: number | null;
  weeklyMergedPrs: number[];  // 26 weeks, oldest → newest
  productsLed: number; followers: number | null;
  score: number; rank: number;
  breakdown: { prs: number; products: number; reach: number }; // weighted parts, sum = score
}
export interface TeamStats { generatedAt: string; formula: string; windowDays: number; builders: BuilderStats[] }
export interface PlaybookSource { url: string; title: string; date: string | null; kind: "x" | "blog" | "talk" | "github" | "podcast" | "docs" | "other" }
export interface PlaybookPrinciple {
  id: string;                 // kebab, unique within the playbook
  claim: string;              // one line, our words, ≤ 110 chars
  quote: string | null;       // their exact words, ≤ 280 chars
  topic: "shipping" | "quality" | "design" | "team" | "product" | "tools" | "agents" | "other";
  whenThen: string | null;    // "When <situation>, <do this>." ≤ 160 chars
  sources: PlaybookSource[];  // ≥ 1
}
export interface Playbook { handle: string /* BuilderProfile.handle or "anomaly" */; name: string; oneLine: string; principles: PlaybookPrinciple[]; antiPatterns: string[]; tryThis: string | null; updatedAt: string }
export interface PlaybookSet { generatedAt: string; playbooks: Playbook[] }
// ProductItem gains: why?: string (≤ 160); steal?: string (≤ 160); academyRank?: number
export interface ProductAcademyExtra { why: string; steal: string; academyRank: number; rankReason: string }
// research/academy/products.json: Record<slug, ProductAcademyExtra>
export interface CuratedBuilderExtra { handle: string; name: string; role: string; githubLogin: string | null; bio: string | null; website: string | null; location: string | null; sources: string[] }
// research/academy/builders.json: CuratedBuilderExtra[]
