import { cn } from "@/lib/utils";
import type { Summary } from "@/lib/summary";
import type { View } from "@/lib/view";

/**
 * The counts, as a band rather than a footnote.
 *
 * These numbers already existed, set at 11px under the table where they read as a
 * receipt. Promoting them costs one hairline and earns two things: they are legible at
 * a glance, and each one becomes the control for the filter it describes. A count you
 * can press is a way into the list; a count you cannot is decoration.
 *
 * Deliberately not cards. Four floating surfaces above a hairline-separated list would
 * introduce a second visual language on a screen that has exactly one, and the band
 * would then outweigh the people it is counting.
 *
 * Every number here comes from the whole roster, never the filtered view — see
 * `summarize`. A band that moved as you typed would look completely reasonable and be
 * wrong, which is why that split is a function signature and not a convention.
 */
export function SummaryBand({
  summary,
  view,
  onChange,
  disabled,
}: {
  summary: Summary;
  view: View;
  onChange: (next: View) => void;
  disabled?: boolean;
}) {
  const filtered = view.q.trim() !== "" || view.priority !== "all" || view.favorite;

  return (
    <div className="flex flex-wrap items-baseline gap-x-7 gap-y-3 border-b border-[var(--hairline)] px-5 py-4">
      <Stat
        value={summary.total}
        label={summary.total === 1 ? "person" : "people"}
        active={!filtered}
        disabled={disabled}
        // The total is the way back out, so it clears rather than applies.
        onClick={() => onChange({ ...view, q: "", priority: "all", favorite: false })}
      />
      <Stat
        value={summary.high}
        label="high"
        active={view.priority === "high"}
        disabled={disabled}
        onClick={() =>
          onChange({
            ...view,
            priority: view.priority === "high" ? "all" : "high",
          })
        }
      />
      <Stat
        value={summary.favorites}
        label="starred"
        active={view.favorite}
        disabled={disabled}
        onClick={() => onChange({ ...view, favorite: !view.favorite })}
      />

      {/* Shown only once a sync has actually happened. Someone who never runs the CLI
          should not carry a permanent zero for a feature they do not use. */}
      {summary.fromWiki > 0 && (
        <div className="flex items-baseline gap-2">
          <Stat value={summary.fromWiki} label="from your wiki" muted disabled />
          {summary.lastSynced && (
            <span className="text-[0.6875rem] text-[var(--ink-faint)]">
              synced {relativeTime(summary.lastSynced)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * One figure and its name.
 *
 * The number is serif at name-size so it sits in the same voice as the people below,
 * and the label is an eyebrow two steps quieter — the same two-step drop the rows use
 * between a name and its meta line, so the band reads as part of the list rather than
 * as chrome bolted above it.
 */
function Stat({
  value,
  label,
  active,
  muted,
  disabled,
  onClick,
}: {
  value: number;
  label: string;
  active?: boolean;
  /** A figure that reports rather than filters: no press, no hover promise. */
  muted?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span
        className={cn(
          "font-serif text-[1.0625rem] leading-none tracking-[-0.01em] tabular-nums",
          muted || value === 0 ? "text-[var(--ink-faint)]" : "text-[var(--ink)]",
        )}
      >
        {value}
      </span>
      <span className="eyebrow text-[var(--ink-faint)]">{label}</span>
    </>
  );

  if (muted) {
    return <span className="flex items-baseline gap-1.5">{body}</span>;
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex items-baseline gap-1.5 border-b-2 border-transparent pb-0.5",
        "transition-colors duration-[140ms] disabled:pointer-events-none disabled:opacity-50",
        // Only the inactive state gets a hover hint. `hover:border-*` is a class plus a
        // pseudo-class, so it outranks the plain `border-*` the active state uses and
        // would grey out the brass underline of the very stat you are pointing at.
        !active && "hover:border-[var(--hairline-strong)]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
        active && "border-[var(--brass)]",
      )}
    >
      {body}
    </button>
  );
}

/** "2 hours ago", without pulling in a date library for one line. */
function relativeTime(iso: string): string {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}
