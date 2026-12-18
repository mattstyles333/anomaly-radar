import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Search } from "lucide-react";

interface NavbarProps {
  totalProducts: number;
  totalDispatches: number;
  onOpenCommand: () => void;
}

const NAV_LINKS = [
  { to: "/", label: "Index" },
  { to: "/feed", label: "Field log" },
  { to: "/team", label: "Builders" },
  { to: "/media", label: "Films" },
  { to: "/stack", label: "Stack" },
] as const;

export function Navbar({
  totalProducts,
  totalDispatches,
  onOpenCommand,
}: NavbarProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [progress, setProgress] = useState(0);
  const [scrollY, setScrollY] = useState(0);

  const isIndex = pathname === "/";
  const scrolled = scrollY > 16;
  // On Index, reveal the navbar wordmark only once the hero monolith scrolls away
  const showBrandMark = !isIndex || scrollY > 160;

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const y = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollY(y);
      setProgress(docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0);
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
        scrolled
          ? "border-white/[0.11] bg-black/92 backdrop-blur-md"
          : "border-white/[0.06] bg-black/95"
      }`}
    >
      <div className="mx-auto grid h-13 max-w-[1380px] grid-cols-[1fr_auto] items-center gap-4 px-5 sm:h-14 sm:grid-cols-[1fr_auto_1fr] sm:px-8">
        {/* Left: Standalone brush wordmark — zero redundant text, choreographed with hero scroll */}
        <div className="flex items-center">
          <Link
            to="/"
            aria-label="Anomaly Index Home"
            tabIndex={showBrandMark ? 0 : -1}
            className={`group inline-flex shrink-0 items-center no-underline transition-all duration-240 ease-out ${
              showBrandMark
                ? "translate-y-0 opacity-90 hover:opacity-100"
                : "pointer-events-none -translate-y-1 opacity-0"
            }`}
          >
            <img
              src="/assets/brand/anomaly-logo-flip.gif"
              alt="Anomaly"
              className="h-[22px] w-auto select-none"
            />
          </Link>
        </div>

        {/* Center: Quiet plain-text navigation */}
        <nav aria-label="Primary" className="hidden sm:flex items-center gap-7">
          {NAV_LINKS.map((item) => {
            const active =
              item.to === "/"
                ? pathname === "/"
                : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`py-1 text-[13px] transition-colors ${
                  active
                    ? "font-medium text-white"
                    : "text-white/42 hover:text-white/85"
                }`}
              >
                <span>{item.label}</span>
                {item.to === "/" && (
                  <span className="font-mono-tech ml-1.5 text-[10px] text-white/30">
                    {totalProducts}
                  </span>
                )}
                {item.to === "/feed" && (
                  <span className="font-mono-tech ml-1.5 text-[10px] text-white/30">
                    {totalDispatches}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Quick Command Palette trigger + quiet external links */}
        <div className="flex items-center justify-end gap-4 sm:gap-5 text-[12px] text-white/45">
          <button
            type="button"
            onClick={onOpenCommand}
            aria-label="Open command search (Command K)"
            className="group inline-flex cursor-pointer items-center gap-2 border border-white/[0.12] bg-white/[0.02] px-2.5 py-1 text-[11px] text-white/55 transition-colors hover:border-white/35 hover:bg-white/[0.06] hover:text-white"
          >
            <Search className="h-3 w-3 text-white/45 transition-colors group-hover:text-white/80" />
            <span className="hidden lg:inline">Jump</span>
            <kbd className="font-mono-tech text-[10px] text-white/38 group-hover:text-white/70">
              ⌘K
            </kbd>
          </button>

          <a
            href="https://x.com/anomalyco"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline transition-colors hover:text-white"
          >
            @anomalyco
          </a>
          <a
            href="https://anoma.ly"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-white"
          >
            anoma.ly
          </a>
        </div>
      </div>

      {/* Mobile horizontal plain-text nav */}
      <nav
        aria-label="Mobile Navigation"
        className="no-scrollbar flex sm:hidden overflow-x-auto border-t border-white/[0.06] px-5 gap-6"
      >
        {NAV_LINKS.map((item) => {
          const active =
            item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`relative shrink-0 py-2.5 text-[12px] transition-colors ${
                active ? "font-medium text-white" : "text-white/42"
              }`}
            >
              {item.label}
              {active && (
                <span className="absolute right-0 bottom-0 left-0 h-[1px] bg-white/75" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Whisper-thin achromatic scroll progress hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 left-0 h-[1px] bg-transparent"
      >
        <div
          className="h-full origin-left bg-white/35 transition-[transform] duration-100 ease-out will-change-transform"
          style={{
            transform: `scaleX(${progress})`,
            opacity: scrolled ? 1 : 0,
          }}
        />
      </div>
    </header>
  );
}
