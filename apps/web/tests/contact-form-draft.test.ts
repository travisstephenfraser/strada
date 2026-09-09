import { describe, expect, it } from "vitest";
import { contactInputSchema, type Contact } from "@strada/shared";
import { EMPTY_DRAFT, draftFrom } from "../src/lib/draft.js";

function contact(over: Partial<Contact> = {}): Contact {
  return {
    id: "c-1",
    user_id: "u-1",
    name: "Rosa Delgado",
    company: "Meridian",
    role: "Design lead",
    met_where: "Berkeley mixer",
    bio: null,
    notes: "Owes me a coffee.",
    priority: "high",
    favorite: false,
    created_at: "2026-09-01T00:00:00Z",
    updated_at: "2026-09-01T00:00:00Z",
    wiki_slug: null,
    wiki_synced_at: null,
    ...over,
  };
}

/**
 * The edit dialog submits the WHOLE contact, not a diff, and it shows no star control —
 * the star lives on the row. So every operator-owned field the dialog does not render
 * still has to survive a trip through it.
 *
 * Without this, `contactInputSchema` supplies its `favorite: false` default on every
 * save and an ordinary note edit quietly un-stars the person. It is the same class of
 * bug the `.partial()` default trap causes on the patch schema, arriving through the
 * form instead.
 */
describe("the edit dialog preserves fields it does not show", () => {
  it("carries an existing star into the draft", () => {
    expect(draftFrom(contact({ favorite: true })).favorite).toBe(true);
  });

  it("carries the absence of one too", () => {
    expect(draftFrom(contact({ favorite: false })).favorite).toBe(false);
  });

  it("starts a new contact unstarred", () => {
    expect(EMPTY_DRAFT.favorite).toBe(false);
    expect(draftFrom(null).favorite).toBe(false);
  });

  it("submits a starred contact still starred after an unrelated edit", () => {
    const draft = { ...draftFrom(contact({ favorite: true })), notes: "New note." };
    const parsed = contactInputSchema.safeParse(draft);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.favorite).toBe(true);
      expect(parsed.data.notes).toBe("New note.");
    }
  });

  it("keeps priority through the same path, the field this bug would hit next", () => {
    const parsed = contactInputSchema.safeParse(draftFrom(contact({ priority: "low" })));
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.priority).toBe("low");
  });
});
