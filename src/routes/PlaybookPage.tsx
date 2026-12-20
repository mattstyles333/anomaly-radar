import { usePlaybooks } from "../data/academyQuery";

export function PlaybookPage({ handle }: { handle?: string }) {
  const { data, isError } = usePlaybooks();
  const selected = data?.playbooks.find((book) => book.handle === handle);
  return (
    <div className="animate-view-enter mx-auto max-w-[1380px] px-5 sm:px-8">
      <section className="flex flex-col gap-4 border-b border-white/[0.12] pt-12 pb-8">
        <p className="anomaly-eyebrow text-white/70">Anomaly Academy</p>
        <h1 className="anomaly-heading text-4xl text-white sm:text-6xl">Playbook</h1>
        <p className="font-mono-tech text-sm text-white/70" role="status">
          {isError ? "Could not load Playbook." : data ? `${data.playbooks.length} playbooks` : "Loading…"}
        </p>
        {handle && data && (selected ? (
          <article>
            <h2 className="anomaly-heading text-xl text-white">{selected.name}</h2>
            <p>{selected.oneLine}</p>
          </article>
        ) : <p>No playbook for @{handle} yet.</p>)}
      </section>
    </div>
  );
}
