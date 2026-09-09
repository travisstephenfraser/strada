import { describe, expect, it } from "vitest";
import type { Contact } from "@strada/shared";
import { summarize } from "../src/lib/summary.js";
import { DEFAULT_VIEW, applyView } from "../src/lib/view.js";

function contact(over: Partial<Contact> = {}): Contact {
  return {
    id: Math.random().toString(36).slice(2),
    user_id: "u-1",
    name: "Sample Person",
    company: null,
    role: null,
    met_where: null,
    bio: null,
    notes: null,
    priority: "medium",
    favorite: false,
    created_at: "2026-09-01T00:00:00Z",
    updated_at: "2026-09-01T00:00:00Z",
    wiki_slug: null,
    wiki_synced_at: null,
    ...over,
  };
}

/** Twelve people with deliberately DIFFERENT counts per class, so a band that reads
 *  the wrong array cannot coincidentally produce the right numbers. */
const roster: Contact[] = [
  contact({ id: "a", name: "Ana", priority: "high", favorite: true }),
  contact({ id: "b", name: "Ben", priority: "high", favorite: false }),
  contact({ id: "c", name: "Cal", priority: "high", favorite: false }),
  contact({ id: "d", name: "Dee", priority: "medium", favorite: true }),
  contact({ id: "e", name: "Eli", priority: "medium", favorite: false }),
  contact({
    id: "f",
    name: "Fay",
    priority: "low",
    favorite: false,
    wiki_slug: "fay",
    wiki_synced_at: "2026-09-05T10:00:00Z",
  }),
  contact({
    id: "g",
    name: "Gus",
    priority: "low",
    favorite: false,
    wiki_slug: "gus",
    wiki_synced_at: "2026-09-07T09:00:00Z",
  }),
];

describe("summarize counts each class independently", () => {
  const s = summarize(roster, roster);

  it("counts everyone", () => {
    expect(s.total).toBe(7);
  });

  it("counts high priority", () => {
    expect(s.high).toBe(3);
  });

  it("counts favorites", () => {
    expect(s.favorites).toBe(2);
  });

  it("counts wiki-linked people", () => {
    expect(s.fromWiki).toBe(2);
  });

  it("reports the most recent sync, not the first", () => {
    expect(s.lastSynced).toBe("2026-09-07T09:00:00Z");
  });

  it("reports no sync time when nothing came from the wiki", () => {
    const handMade = [contact({ id: "x" }), contact({ id: "y" })];
    expect(summarize(handMade, handMade).lastSynced).toBeUndefined();
  });

  /**
   * Degeneracy check, per the measurement-sanity rule. Four unrelated classes tying on
   * a roster built to make them differ means the band is counting one array over and
   * over — the signature of it having been handed the filtered list.
   */
  it("does not tie its classes together", () => {
    const classes = [s.total, s.high, s.favorites, s.fromWiki];
    expect(new Set(classes).size).toBeGreaterThan(1);
  });
});

/**
 * The bug this whole file exists to catch: the band counting `visible` instead of
 * `contacts`, so the totals shift as you filter. It looks entirely plausible on screen.
 */
describe("the band counts the roster, not the filtered view", () => {
  const filtered = applyView(roster, { ...DEFAULT_VIEW, favorite: true });

  it("keeps every total fixed while a filter is active", () => {
    const s = summarize(roster, filtered);
    expect(s.total).toBe(7);
    expect(s.high).toBe(3);
    expect(s.favorites).toBe(2);
    expect(s.fromWiki).toBe(2);
  });

  it("reports the filtered count separately, and only there", () => {
    const s = summarize(roster, filtered);
    expect(s.shown).toBe(2);
    expect(s.shown).toBeLessThan(s.total);
  });

  /**
   * Known-answer anchor: a descent must not read as a climb. Narrowing the view can
   * only ever lower `shown`, and must never move `total`.
   */
  it("lowers shown but never total as the view narrows", () => {
    const wide = summarize(roster, applyView(roster, DEFAULT_VIEW));
    const narrow = summarize(roster, filtered);
    expect(narrow.shown).toBeLessThan(wide.shown);
    expect(narrow.total).toBe(wide.total);
  });

  it("refuses a visible list that is not drawn from the roster", () => {
    // Catches the argument-order swap and a stale array left over from a previous load.
    const stranger = [contact({ id: "not-in-roster" })];
    expect(() => summarize(roster, stranger)).toThrow(/not drawn from/i);
  });
});
