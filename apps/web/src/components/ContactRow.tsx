import { useState } from "react";
import { Star } from "lucide-react";
import type { Contact } from "@strada/shared";
import { cn } from "@/lib/utils";
import { SPINE_HEIGHT } from "@/lib/priority";
import { Button } from "@/components/ui/button";

/**
 * One person.
 *
 * Rows are hairline-separated articles, not cards and not table rows: twelve people is
 * a list, not tabular data, and giving each a card would put twelve floating surfaces
 * around the twelve most important pieces of text on the screen — their names.
 *
 * Actions stay hidden until hover, focus, or expansion, which is what keeps a short
 * list from reading as a toolbar farm.
 */
export function ContactRow({
  contact,
  onEdit,
  onRemove,
  onToggleFavorite,
  ghost = false,
}: {
  contact: Contact;
  onEdit?: (contact: Contact) => void;
  onRemove?: (contact: Contact) => void;
  onToggleFavorite?: (contact: Contact) => void;
  /** Phantom row for the empty state. Never real data. */
  ghost?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const meta = [contact.company, contact.role, contact.met_where]
    .filter(Boolean)
    .join(" · ");

  const body = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1/2 left-0 w-[3px] -translate-y-1/2 rounded-full bg-[var(--brass)]",
          "transition-[width] duration-[140ms]",
          !ghost && "group-hover:w-[4px]",
          ghost && "opacity-35",
        )}
        style={{ height: SPINE_HEIGHT[contact.priority] }}
      />
      {/*
        The ghost's star is a static mark, not the button below: a phantom row is
        aria-hidden decoration and must not be reachable. It exists so the empty state
        teaches the star the way it already teaches the three spine lengths, and so the
        gutter every row reserves is occupied rather than reading as a hanging indent.
      */}
      {ghost && contact.favorite && (
        <Star
          className="absolute top-3.5 left-5 size-4 fill-[var(--ghost)] text-[var(--ghost)] opacity-60"
          aria-hidden="true"
        />
      )}
      <div className="flex items-baseline justify-between gap-3 pl-9">
        <span
          className={cn(
            "truncate font-serif text-[1.0625rem] leading-tight tracking-[-0.005em]",
            ghost ? "text-[var(--ghost)]" : "text-[var(--ink)]",
          )}
        >
          {contact.name}
        </span>
        <span className="flex shrink-0 items-baseline gap-2">
          {/* A quiet mark, not a badge: whether a row came from the wiki is useful to
              know and never more important than the person's name. */}
          {!ghost && contact.wiki_slug && (
            <span
              title={`From your wiki: ${contact.wiki_slug}`}
              aria-label="from your wiki"
              className="text-[0.625rem] text-[var(--brass-ink)] opacity-70"
            >
              ◆
            </span>
          )}
          {/* Actions occupy this corner once the row is hovered or open, so the
              priority label yields to them rather than being overprinted by them. */}
          <span
            className={cn(
              "eyebrow transition-opacity duration-[140ms]",
              ghost ? "text-[var(--ghost)]" : "text-[var(--ink-faint)]",
              !ghost && "group-hover:opacity-0 group-focus-within:opacity-0",
              !ghost && open && "opacity-0",
            )}
          >
            {contact.priority}
          </span>
        </span>
      </div>
      {meta && (
        <p
          className={cn(
            "pl-9 text-[0.8125rem] leading-relaxed",
            ghost ? "text-[var(--ghost)]" : "text-[var(--ink-soft)]",
          )}
        >
          {meta}
        </p>
      )}
    </>
  );

  if (ghost) {
    return (
      <article
        aria-hidden="true"
        className="pointer-events-none relative border-b border-[var(--hairline)] px-5 py-3.5 select-none last:border-b-0"
      >
        {body}
      </article>
    );
  }

  return (
    <article className="group relative border-b border-[var(--hairline)] last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full cursor-pointer px-5 py-3.5 text-left transition-colors duration-[140ms] hover:bg-[var(--sunken)] focus-visible:bg-[var(--sunken)] focus-visible:outline-none"
      >
        {body}
      </button>

      {/*
        The star is STATE, not an action, so it breaks the hover rule the other two
        controls follow: a set star stays lit at rest, because whether someone is
        starred is information you read off the list rather than a thing you do to it.
        An unset star appears on hover or focus, which keeps a list of twelve people
        from becoming a column of twelve empty outlines.

        It sits in the left gutter rather than the action corner because that corner is
        occupied by Edit and Remove on hover — putting a control there that you can only
        see when it is covered would be worse than not having it.
      */}
      {onToggleFavorite && (
        <button
          type="button"
          aria-pressed={contact.favorite}
          aria-label={
            contact.favorite
              ? `Unstar ${contact.name}`
              : `Star ${contact.name}`
          }
          onClick={() => onToggleFavorite(contact)}
          className={cn(
            // 44x44 of tappable area around a 16px mark. The padding is what makes the
            // target, and top/left are offset to keep the star drawn exactly where it
            // was: p-3.5 + size-4 puts its centre back at (30, 24). At the old p-0.5
            // the target was 20x20, under even WCAG 2.2's 24px minimum, on a screen
            // whose whole point is being usable with a thumb.
            "absolute top-0.5 left-2 rounded p-3.5 transition-opacity duration-[140ms]",
            "focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
            // `open` is not decoration here, it is the touch path. A phone has no
            // hover, so without it an unset star is invisible and unreachable and
            // nobody can star anyone on a phone at all. Tapping the row reveals it,
            // exactly as it reveals Edit and Remove below.
            contact.favorite || open
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
          )}
        >
          <Star
            className={cn(
              "size-4 transition-colors duration-[140ms]",
              contact.favorite
                ? "fill-[var(--brass)] text-[var(--brass)]"
                : "text-[var(--ink-faint)] hover:text-[var(--brass)]",
            )}
            aria-hidden="true"
          />
        </button>
      )}

      {/* Actions appear on hover for a pointer, and on expand for everyone else. */}
      <div
        className={cn(
          "absolute top-3 right-5 flex items-center gap-1",
          "opacity-0 transition-opacity duration-[140ms]",
          "group-hover:opacity-100 group-focus-within:opacity-100",
          open && "opacity-100",
        )}
      >
        <Button variant="ghost" size="sm" onClick={() => onEdit?.(contact)}>
          Edit
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onRemove?.(contact)}>
          Remove
        </Button>
      </div>

      {/*
        The panel is recessed, not white.
        Sharing --plate with the row above it made the expanded detail bleed into the
        list: nothing marked where one person's record ended and the next row began.
        --sunken is the token the rows already use for hover, so the expanded state
        reads as the same surface pressed in rather than as a new colour, and it holds
        in dark mode where --sunken sits below --plate too.
      */}
      {open && (
        <div className="grid gap-3 border-t border-[var(--hairline)] bg-[var(--sunken)] px-5 pt-3.5 pb-4 pl-14">
          {/* The wiki's account of the person, above the operator's own. Set in the
              same faint ink as the meta line, because it is reference material: it
              cannot be edited here, and it is refreshed wholesale by the next sync. */}
          {contact.bio && (
            <div className="max-w-[60ch]">
              <p className="eyebrow mb-1 text-[var(--ink-faint)]">
                from your wiki
              </p>
              <p className="text-[0.875rem] leading-relaxed text-[var(--ink-faint)]">
                {contact.bio}
              </p>
            </div>
          )}

          <div className="max-w-[60ch]">
            {contact.bio && (
              <p className="eyebrow mb-1 text-[var(--ink-faint)]">your notes</p>
            )}
            {contact.notes ? (
              <p className="text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-[var(--ink-soft)]">
                {contact.notes}
              </p>
            ) : (
              <p className="text-[0.8125rem] text-[var(--ink-faint)]">
                No notes yet.
              </p>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
