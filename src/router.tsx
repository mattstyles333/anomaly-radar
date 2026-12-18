import { useEffect, useMemo, useState } from "react";
import { ArrowUp } from "lucide-react";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
} from "@tanstack/react-router";
import { NuqsAdapter } from "nuqs/adapters/tanstack-router";
import { useQueryState } from "nuqs";
import { CommandPalette } from "./components/CommandPalette";
import { Footer } from "./components/Footer";
import { Navbar } from "./components/Navbar";
import { ProductDrawer } from "./components/ProductDrawer";
import { useAnomalyDataset } from "./data/anomalyQuery";
import type { BuilderProfile } from "./data/types";
import { itemParser } from "./lib/urlState";
import { FeedPage } from "./routes/FeedPage";
import { IndexPage } from "./routes/IndexPage";
import { MediaPage } from "./routes/MediaPage";
import { StackPage } from "./routes/StackPage";
import { TeamPage } from "./routes/TeamPage";

function RootShell() {
  const { dataset } = useAnomalyDataset();
  const [selectedSlug, setSelectedSlug] = useQueryState("item", itemParser);

  const builderMap = useMemo(() => {
    const map = new Map<string, BuilderProfile>();
    for (const b of dataset.builders) {
      map.set(b.handle.toLowerCase(), b);
    }
    return map;
  }, [dataset.builders]);

  const selectedProduct = useMemo(() => {
    if (!selectedSlug) return null;
    return dataset.products.find((p) => p.slug === selectedSlug) || null;
  }, [dataset.products, selectedSlug]);

  const [showTop, setShowTop] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 720);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Global Cmd+K / Ctrl+K Command Palette shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      <Navbar
        totalProducts={dataset.stats.indexedProducts}
        totalDispatches={dataset.stats.dispatchesCount}
        onOpenCommand={() => setCommandOpen(true)}
      />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Back to top"
        className={`fixed right-5 bottom-5 z-30 flex h-9 w-9 cursor-pointer items-center justify-center border border-white/[0.16] bg-black/85 text-white/65 backdrop-blur-md transition-all duration-200 hover:border-white/50 hover:text-white sm:right-7 sm:bottom-7 ${
          showTop && !selectedProduct && !commandOpen
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-2 opacity-0"
        }`}
      >
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <CommandPalette
        open={commandOpen}
        dataset={dataset}
        onSelectProduct={(slug) => setSelectedSlug(slug)}
        onClose={() => setCommandOpen(false)}
      />
      <ProductDrawer
        product={selectedProduct}
        allProducts={dataset.products}
        builderMap={builderMap}
        dispatches={dataset.dispatches}
        onSelectSlug={(slug) => setSelectedSlug(slug)}
        onClose={() => setSelectedSlug(null)}
      />
    </div>
  );
}

function RootLayout() {
  return (
    <NuqsAdapter>
      <RootShell />
    </NuqsAdapter>
  );
}

function IndexRouteComponent() {
  const { dataset } = useAnomalyDataset();
  const builderMap = useMemo(() => {
    const map = new Map<string, BuilderProfile>();
    for (const b of dataset.builders) map.set(b.handle.toLowerCase(), b);
    return map;
  }, [dataset.builders]);
  return <IndexPage dataset={dataset} builderMap={builderMap} />;
}

function FeedRouteComponent() {
  const { dataset } = useAnomalyDataset();
  return <FeedPage dataset={dataset} />;
}

function TeamRouteComponent() {
  const { dataset } = useAnomalyDataset();
  return <TeamPage dataset={dataset} />;
}

function MediaRouteComponent() {
  const { dataset } = useAnomalyDataset();
  return <MediaPage dataset={dataset} />;
}

function StackRouteComponent() {
  const { dataset } = useAnomalyDataset();
  return <StackPage dataset={dataset} />;
}

const rootRoute = createRootRoute({
  component: RootLayout,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: IndexRouteComponent,
});

const feedRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/feed",
  component: FeedRouteComponent,
});

const teamRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/team",
  component: TeamRouteComponent,
});

const mediaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/media",
  component: MediaRouteComponent,
});

const stackRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stack",
  component: StackRouteComponent,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  feedRoute,
  teamRoute,
  mediaRoute,
  stackRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
