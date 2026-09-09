import { describe, expect, it } from "vitest";
import type { Contact } from "@strada/shared";
import {
  DEFAULT_VIEW,
  applyView,
  queryFor,
  readView,
  type View,
} from "../src/lib/view.js";

function contact(over: Partial<Contact> = {}): Contact {
  return {
    id: "c-1",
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

const view = (over: Partial<View> = {}): View => ({ ...DEFAULT_VIEW, ...over });

describe("the favorites filter", () => {
  const people = [
    contact({ id: "a", name: "Ana", favorite: true }),
    contact({ id: "b", name: "Ben", favorite: false }),
    contact({ id: "c", name: "Cal", favorite: true }),
  ];

  it("shows everyone when the filter is off", () => {
    expect(applyView(people, view()).map((c) => c.id)).toEqual(["a", "b", "c"]);
  });

  it("shows only starred people when the filter is on", () => {
    expect(applyView(people, view({ favorite: true })).map((c) => c.id)).toEqual([
      "a",
      "c",
    ]);
  });

  it("combines with search rather than replacing it", () => {
    const out = applyView(people, view({ favorite: true, q: "ana" }));
    expect(out.map((c) => c.id)).toEqual(["a"]);
  });

  it("combines with the priority filter", () => {
    const mixed = [
      contact({ id: "a", name: "Ana", favorite: true, priority: "high" }),
      contact({ id: "b", name: "Ben", favorite: true, priority: "low" }),
    ];
    const out = applyView(mixed, view({ favorite: true, priority: "high" }));
    expect(out.map((c) => c.id)).toEqual(["a"]);
  });
});

describe("the view round-trips through the URL", () => {
  it("reads the favorites filter back off a query string", () => {
    expect(readView("?fav=1").favorite).toBe(true);
  });

  it("defaults the favorites filter to off", () => {
    expect(readView("").favorite).toBe(false);
    expect(readView("?sort=recent").favorite).toBe(false);
  });

  it("writes nothing for a default view, so a clean URL stays clean", () => {
    expect(queryFor(DEFAULT_VIEW)).toBe("");
  });

  it("writes the favorites filter only when it is on", () => {
    expect(queryFor(view({ favorite: true }))).toBe("fav=1");
    expect(queryFor(view({ favorite: false }))).toBe("");
  });

  it.each([
    view({ favorite: true }),
    view({ favorite: true, q: "rosa", priority: "high", sort: "recent" }),
    view({ q: "  padded  ", favorite: true }),
  ])("survives a write/read round trip: %o", (original) => {
    const restored = readView(`?${queryFor(original)}`);
    expect(restored.favorite).toBe(original.favorite);
    expect(restored.priority).toBe(original.priority);
    expect(restored.sort).toBe(original.sort);
    expect(restored.q).toBe(original.q.trim());
  });
});
