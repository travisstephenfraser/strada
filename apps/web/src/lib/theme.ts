/**
 * Which palette is showing, and who decided.
 *
 * The tokens live in exactly one block in index.css, `:root.dark`. A class rather than a
 * media query, because a manual override has to be able to beat the system and CSS gives
 * no way to write one token list that serves both without stating it twice. So the
 * resolution happens here instead, and the CSS stays single-source.
 *
 * DUPLICATION, DELIBERATE AND NARROW: index.html carries a tiny pre-paint copy of
 * `resolveTheme`, because the class has to be on <html> before the first paint or every
 * load flashes the wrong theme, and a module import is far too late for that. The same
 * reasoning as the Zod schema and the CHECK constraints: two statements of one rule, and
 * they must change together. The truth table below is the specification; the test
 * asserting THEME_STORAGE_KEY is what catches the two drifting apart on the key at
 * least.
 */

export const THEME_CHOICES = ["light", "dark", "system"] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];
export type Theme = "light" | "dark";

/** Read by this module and, in miniature, by the pre-paint script in index.html. */
export const THEME_STORAGE_KEY = "strada-theme";

export const THEME_LABELS: Record<ThemeChoice, string> = {
  light: "Light",
  dark: "Dark",
  system: "System",
};

/** Anything unrecognised means system, so a stale or hand-edited value cannot brick the page. */
export function readChoice(stored: string | null): ThemeChoice {
  return THEME_CHOICES.includes(stored as ThemeChoice)
    ? (stored as ThemeChoice)
    : "system";
}

/**
 * The whole rule: an explicit choice wins, anything else follows the system.
 *
 * Pure, and takes the system preference as an argument rather than calling matchMedia,
 * so the truth table is testable without a DOM.
 */
export function resolveTheme(
  stored: string | null,
  systemPrefersDark: boolean,
): Theme {
  const choice = readChoice(stored);
  if (choice === "light" || choice === "dark") return choice;
  return systemPrefersDark ? "dark" : "light";
}

const DARK_QUERY = "(prefers-color-scheme: dark)";

function systemPrefersDark(): boolean {
  return typeof window !== "undefined" && window.matchMedia(DARK_QUERY).matches;
}

/** Every storage access is guarded: Safari in private mode throws on both read and write. */
export function loadChoice(): ThemeChoice {
  try {
    return readChoice(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

export function applyChoice(choice: ThemeChoice): Theme {
  const theme = resolveTheme(choice, systemPrefersDark());
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    // "system" is stored rather than cleared, so it is a decision and not an absence.
    localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // A theme that cannot be remembered still has to work for this session.
  }
  return theme;
}

/**
 * Keep following the system while the choice is "system".
 *
 * Without this, picking System and then changing the OS appearance leaves the page on
 * whatever it resolved to at load, which looks exactly like the bug this feature fixes.
 */
export function watchSystem(onChange: () => void): () => void {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
