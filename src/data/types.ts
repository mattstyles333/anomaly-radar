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
