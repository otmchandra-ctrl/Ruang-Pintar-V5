export type ThemeMode = "light" | "dark" | "auto";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "rp-theme";

/**
 * Resolves effective light/dark theme at a given local device hour (0-23).
 * Auto schedule: 06:00-17:59 is light ("Mode Siang"), 18:00-05:59 is dark ("Mode Malam").
 */
export function resolveThemeAtHour(
  mode: ThemeMode,
  hour: number,
  isLandingPage = false
): ResolvedTheme {
  if (isLandingPage) return "light";
  if (mode === "light") return "light";
  if (mode === "dark") return "dark";
  return hour >= 18 || hour < 6 ? "dark" : "light";
}

/**
 * Computes auto theme based on the user's current local device clock.
 */
export function getAutoThemeForDate(now: Date = new Date()): ResolvedTheme {
  return resolveThemeAtHour("auto", now.getHours(), false);
}

/**
 * Returns CSS color-scheme directive.
 * Using "only light" explicitly prevents Android/Chrome Force Dark from inverting Mode Siang.
 */
export function getColorSchemeDirective(resolved: ResolvedTheme): "only light" | "dark" {
  return resolved === "dark" ? "dark" : "only light";
}
