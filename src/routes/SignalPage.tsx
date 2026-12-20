import { useSignalIndex } from "../data/academyQuery";

export function SignalPage() {
  const { data, isError } = useSignalIndex();
  return (
    <div className="animate-view-enter mx-auto max-w-[1380px] px-5 sm:px-8">
      <section className="flex flex-col gap-4 border-b border-white/[0.12] pt-12 pb-8">
        <p className="anomaly-eyebrow text-white/70">Anomaly Academy</p>
        <h1 className="anomaly-heading text-4xl text-white sm:text-6xl">Signal</h1>
        <p className="font-mono-tech text-sm text-white/70" role="status">
          {isError ? "Could not load Signal." : data ? `${data.events.length} events` : "Loading…"}
        </p>
      </section>
    </div>
  );
}
