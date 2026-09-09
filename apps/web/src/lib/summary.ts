import type { Contact } from "@strada/shared";

/**
 * The numbers the summary band renders.
 *
 * Split from the band component on purpose. Counts are the kind of intermediate nobody
 * reads closely: they look plausible whatever they say, so a wrong one survives for
 * months. Pulling them into a pure function is what makes them assertable.
 */
export interface Summary {
  /** Everyone the operator has, regardless of the current view. */
  total: number;
  high: number;
  favorites: number;
  fromWiki: number;
  /** How many rows the current view leaves on screen. The ONLY view-dependent number. */
  shown: number;
  /** Most recent sync across every wiki-linked row. Absent when none came from a wiki. */
  lastSynced?: string;
}

/**
 * Count the roster, and count the view, and keep the two straight.
 *
 * `all` is every contact loaded; `visible` is what the current filters leave. Every
 * class count comes from `all`, so the band holds still while you filter — the failure
 * this signature exists to prevent is counting `visible` for everything, which makes
 * the totals drift as you type and reads as entirely reasonable on screen.
 *
 * The subset check below catches the argument-order swap and a stale `visible` left
 * over from an earlier load. It does NOT catch `summarize(visible, visible)`, where
 * both arguments are the same wrong array — nothing at this level can, since that call
 * is internally consistent. That case is covered a level up, by the test asserting the
 * counts hold still across a filter change.
 */
export function summarize(all: Contact[], visible: Contact[]): Summary {
  const ids = new Set(all.map((c) => c.id));
  const stranger = visible.find((c) => !ids.has(c.id));
  if (stranger) {
    throw new Error(
      `summarize: visible row ${stranger.id} is not drawn from the roster it is being counted against.`,
    );
  }

  const syncTimes = all
    .map((c) => c.wiki_synced_at)
    .filter((t): t is string => Boolean(t))
    .toSorted();

  return {
    total: all.length,
    high: all.filter((c) => c.priority === "high").length,
    favorites: all.filter((c) => c.favorite).length,
    fromWiki: all.filter((c) => c.wiki_slug).length,
    shown: visible.length,
    lastSynced: syncTimes.at(-1),
  };
}
