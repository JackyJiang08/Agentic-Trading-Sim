import type { QuoteMeta } from "../types";

export function staleness(meta: QuoteMeta): string {
  const s = meta.staleness_seconds;
  if (s < 90) return `${Math.round(s)}s`;
  if (s < 5400) return `${(s / 60).toFixed(1)} min`;
  return `${(s / 3600).toFixed(1)} h`;
}

/** The permanent honesty marker: every market number wears one of these. */
export function DelayedBadge({ meta, stale }: { meta: QuoteMeta; stale?: boolean }) {
  return (
    <span className={`chip ${stale ? "bad" : ""}`} title={meta.data_timestamp ?? ""}>
      DELAYED · {meta.source} · {staleness(meta)} old{stale ? " · STALE" : ""}
    </span>
  );
}

export function Banner({ positioning }: { positioning: string }) {
  return <div className="banner warn honesty">{positioning}</div>;
}
