import { describe, expect, it } from "vitest";
import {
  THEME_CHOICES,
  THEME_STORAGE_KEY,
  readChoice,
  resolveTheme,
  type ThemeChoice,
} from "../src/lib/theme.js";

describe("resolveTheme", () => {
  it("follows the system when the choice is system", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("overrides the system when the choice is explicit", () => {
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
  });

  it("treats a missing choice as system, so a first visit follows the OS", () => {
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme(null, false)).toBe("light");
  });

  /**
   * localStorage is attacker-adjacent only in the sense that anything can write to it,
   * including an older version of this app. An unrecognised value must not resolve to a
   * blank theme or throw on load; it falls back to following the system.
   */
  it.each(["Dark", "", "auto", "true", "{}", "null"])(
    "falls back to system on the unrecognised stored value %o",
    (stored) => {
      expect(resolveTheme(stored as ThemeChoice, true)).toBe("dark");
      expect(resolveTheme(stored as ThemeChoice, false)).toBe("light");
    },
  );
});

describe("readChoice", () => {
  it("returns the three valid choices unchanged", () => {
    for (const choice of THEME_CHOICES) expect(readChoice(choice)).toBe(choice);
  });

  it("normalises anything else to system", () => {
    expect(readChoice(null)).toBe("system");
    expect(readChoice("nonsense")).toBe("system");
  });

  it("names the key the pre-paint script in index.html also reads", () => {
    // These two implementations of the same rule have to agree; see theme.ts.
    expect(THEME_STORAGE_KEY).toBe("strada-theme");
  });
});
