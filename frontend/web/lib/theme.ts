export const DEFAULT_THEME = "emerald"

export type ThemeName =
  | "emerald"
  | "blue"
  | "violet"
  | "amber"
  | "rose"
  | "slate"

export interface ThemeOption {
  value: ThemeName
  label: string
  /** Swatch color used in the picker, kept in sync with globals.css. */
  swatch: string
  description: string
}

export const THEMES: ThemeOption[] = [
  {
    value: "emerald",
    label: "Emerald",
    swatch: "#16a34a",
    description: "Default fresh green",
  },
  {
    value: "blue",
    label: "Blue",
    swatch: "#2563eb",
    description: "Calm and professional",
  },
  {
    value: "violet",
    label: "Violet",
    swatch: "#7c3aed",
    description: "Creative and modern",
  },
  {
    value: "amber",
    label: "Amber",
    swatch: "#d97706",
    description: "Warm and friendly",
  },
  {
    value: "rose",
    label: "Rose",
    swatch: "#e11d48",
    description: "Bold and energetic",
  },
  {
    value: "slate",
    label: "Slate",
    swatch: "#334155",
    description: "Minimal and neutral",
  },
]

export function isThemeName(value: unknown): value is ThemeName {
  return THEMES.some((theme) => theme.value === value)
}

export function resolveTheme(value: unknown): ThemeName {
  return isThemeName(value) ? value : DEFAULT_THEME
}

/** Reads the theme currently rendered on <html>. */
export function getAppliedTheme(): ThemeName {
  if (typeof document === "undefined") return DEFAULT_THEME

  return resolveTheme(document.documentElement.dataset.theme)
}

/** Applies a theme to <html> immediately, without persisting it. */
export function applyTheme(theme: ThemeName) {
  if (typeof document === "undefined") return

  if (theme === DEFAULT_THEME) {
    document.documentElement.removeAttribute("data-theme")
  } else {
    document.documentElement.setAttribute("data-theme", theme)
  }
}
