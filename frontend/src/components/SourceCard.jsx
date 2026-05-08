export default function SourceCard({ source, index }) {
  return (
    <article className="rounded-lg border border-ink/10 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-ink">[{index + 1}] {source.filename}</h3>
          <p className="text-xs font-medium uppercase tracking-wide text-ocean">{source.modality}</p>
        </div>
        <span className="rounded-md bg-mint/15 px-2 py-1 text-xs font-bold text-ocean">
          Score {source.score.toFixed(2)}
        </span>
      </div>
      <p className="text-sm leading-6 text-ink/72">{source.text}</p>
    </article>
  );
}
