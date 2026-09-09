import { useEffect, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import {
  THEME_CHOICES,
  THEME_LABELS,
  applyChoice,
  loadChoice,
  watchSystem,
  type ThemeChoice,
} from "@/lib/theme";

const ICONS: Record<ThemeChoice, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

/**
 * Three states, not two.
 *
 * A two-way switch cannot express "follow my machine", which is the state most people
 * actually want and the one this app shipped with. Making it an explicit third option
 * means choosing System is a decision that persists, rather than the absence of one.
 *
 * Built on the same dropdown as the sort control, so the page has one menu idiom rather
 * than two, and set in the same quiet ink as the rest of the header chrome: the theme is
 * a preference you set once, not something competing with the people on screen.
 */
export function ThemeToggle() {
  const [choice, setChoice] = useState<ThemeChoice>(() => loadChoice());

  // The class is already correct at this point, set pre-paint by index.html. This
  // re-applies on change and, while the choice is "system", follows the OS live: without
  // it, picking System and then switching appearance leaves the page stale, which looks
  // exactly like the bug the theme work fixed.
  useEffect(() => {
    applyChoice(choice);
    if (choice !== "system") return;
    return watchSystem(() => applyChoice("system"));
  }, [choice]);

  const Icon = ICONS[choice];

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={`Theme: ${THEME_LABELS[choice]}`}
        className="rounded-md p-1.5 text-[var(--ink-soft)] transition-colors hover:bg-[var(--sunken)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        <Icon className="size-4" aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-40 rounded-[10px] border border-[var(--hairline)] bg-[var(--popover)] p-1 shadow-[var(--shadow-overlay)]"
        >
          {THEME_CHOICES.map((option) => {
            const OptionIcon = ICONS[option];
            return (
              <DropdownMenu.Item
                key={option}
                onSelect={() => setChoice(option)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[0.8125rem] text-[var(--ink)] outline-none data-[highlighted]:bg-[var(--sunken)]"
              >
                <OptionIcon className="size-3.5 text-[var(--ink-faint)]" aria-hidden="true" />
                <span className="flex-1">{THEME_LABELS[option]}</span>
                {choice === option && (
                  <Check className="size-3.5 text-[var(--bay)]" aria-hidden="true" />
                )}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
