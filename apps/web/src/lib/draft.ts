import type { Contact, Priority } from "@strada/shared";

/**
 * What the edit dialog holds while you type.
 *
 * Extracted from the dialog so it can be tested without a DOM, because it carries one
 * guarantee worth asserting: the dialog submits the WHOLE contact rather than a diff,
 * so any operator-owned field it does not render a control for still has to make the
 * round trip. `favorite` is the first such field — the star lives on the row, not in
 * this dialog — and if the draft dropped it, `contactInputSchema` would helpfully
 * supply its `false` default and every note edit would un-star the person.
 *
 * Text fields are strings rather than `string | null` because an <input> has no null.
 * The schema turns "" back into absent on the way out.
 */
export interface Draft {
  name: string;
  company: string;
  role: string;
  met_where: string;
  notes: string;
  priority: Priority;
  favorite: boolean;
}

export const EMPTY_DRAFT: Draft = {
  name: "",
  company: "",
  role: "",
  met_where: "",
  notes: "",
  priority: "medium",
  favorite: false,
};

export function draftFrom(contact: Contact | null): Draft {
  if (!contact) return EMPTY_DRAFT;
  return {
    name: contact.name,
    company: contact.company ?? "",
    role: contact.role ?? "",
    met_where: contact.met_where ?? "",
    notes: contact.notes ?? "",
    priority: contact.priority,
    favorite: contact.favorite,
  };
}
