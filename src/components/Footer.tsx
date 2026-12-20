import { SITE_HOST } from "../site";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.1] bg-black">
      <div className="mx-auto max-w-[1380px] space-y-8 px-5 py-12 sm:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3">
            <img
              src="/assets/brand/anomaly-logo-flip.gif"
              alt="Anomaly"
              className="h-6 w-auto opacity-75 select-none"
            />
            <p className="max-w-md text-xs leading-relaxed text-white/45">
              An independent field archive at{" "}
              <span className="font-mono-tech text-white/65">
                {SITE_HOST}
              </span>{" "}
              tracking releases, films, and builders across Anomaly and
              OpenCode.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 md:items-end">
            <a
              href="https://opencode.ai"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2.5 text-white/40 transition-colors hover:text-white/75"
            >
              <span className="anomaly-eyebrow text-[10px]">Creators of</span>
              <img
                src="/assets/brand/opencode-wordmark-dark.svg"
                alt="OpenCode"
                className="h-3.5 w-auto opacity-55 transition-opacity group-hover:opacity-95"
              />
            </a>
            <div className="flex items-center gap-5 text-xs text-white/40">
              <a
                href="https://anoma.ly"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-white"
              >
                anoma.ly
              </a>
              <a
                href="https://x.com/anomalyco"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-white"
              >
                @anomalyco
              </a>
              <a
                href="https://github.com/anomalyco"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-white"
              >
                GitHub
              </a>
            </div>
          </div>
        </div>

        {/* Unofficial / non-affiliation disclaimer */}
        <div className="flex flex-col gap-2 border-t border-white/[0.08] pt-5 text-[11px] leading-relaxed text-white/34 md:flex-row md:items-center md:justify-between">
          <p className="max-w-3xl">
            <span className="font-mono-tech uppercase tracking-[0.08em] text-white/50">
              Unofficial archive
            </span>{" "}
            —{" "}
            <span className="font-mono-tech text-white/45">
              {SITE_HOST}
            </span>{" "}
            is an independent, personal project and is not affiliated with,
            associated with, endorsed by, or sponsored by Anomaly or OpenCode.
            All product names, logos, films, and trademarks belong to their
            respective owners. Built on Anomaly Index by minpeter (
            <a className="underline" href="https://github.com/minpeter/anomaly-radar">
              github.com/minpeter/anomaly-radar
            </a>).
          </p>
        </div>
      </div>
    </footer>
  );
}
