export const APPEARANCE_KEY = "appearance";
export const APPEARANCE_VERSION = 3;

export type ThemePreference = "light" | "dark";
export type ReadingScript = "hiragana" | "katakana";
export type ReadingStyle = "compact" | "comfortable" | "large";
export type ReadingGap = "tight" | "balanced" | "airy";
export type TooltipPlacement = "near-word" | "bottom-left" | "bottom-right";

interface ReadingStyleMetrics {
  fontSize: string;
  fontWeight: string;
  paddingInline: string;
  borderRadius: string;
}

export const READING_STYLE_PRESETS: Record<ReadingStyle, ReadingStyleMetrics> = {
  compact: {
    fontSize: "0.55em",
    fontWeight: "500",
    paddingInline: "0.14em",
    borderRadius: "2px",
  },
  comfortable: {
    fontSize: "0.62em",
    fontWeight: "600",
    paddingInline: "0.22em",
    borderRadius: "3px",
  },
  large: {
    fontSize: "0.72em",
    fontWeight: "700",
    paddingInline: "0.30em",
    borderRadius: "4px",
  },
};

export const READING_GAP_PRESETS: Record<ReadingGap, string> = {
  tight: "0.4em",
  balanced: "0.6em",
  airy: "0.85em",
};

export interface AppearanceSettings {
  theme: ThemePreference;
  lightColor: string;
  darkColor: string;
  readingScript: ReadingScript;
  readingStyle: ReadingStyle;
  readingGap: ReadingGap;
  hoverOnly: boolean;
  showIndividualKanji: boolean;
  tooltipPlacement: TooltipPlacement;
}

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: "light",
  lightColor: "#0052a3",
  darkColor: "#9ccaff",
  readingScript: "hiragana",
  readingStyle: "comfortable",
  readingGap: "balanced",
  hoverOnly: true,
  showIndividualKanji: true,
  tooltipPlacement: "near-word",
};

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark";
}

export function isValidThemeColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR.test(value);
}

export function isReadingScript(value: unknown): value is ReadingScript {
  return value === "hiragana" || value === "katakana";
}

export function isReadingStyle(value: unknown): value is ReadingStyle {
  return value === "compact" || value === "comfortable" || value === "large";
}

export function isReadingGap(value: unknown): value is ReadingGap {
  return value === "tight" || value === "balanced" || value === "airy";
}

export function isHoverOnly(value: unknown): value is boolean {
  return typeof value === "boolean";
}

export function isShowIndividualKanji(value: unknown): value is boolean {
  return typeof value === "boolean";
}

export function isTooltipPlacement(value: unknown): value is TooltipPlacement {
  return value === "near-word" || value === "bottom-left" || value === "bottom-right";
}

export function parseAppearance(value: unknown): AppearanceSettings {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ...DEFAULT_APPEARANCE };
  }
  const stored = value as Record<string, unknown>;
  const versioned = typeof stored.version === "number" && stored.version >= 2;
  const theme = stored.theme === "auto" ? "light" : stored.theme;
  return {
    theme: isThemePreference(theme) ? theme : DEFAULT_APPEARANCE.theme,
    lightColor: isValidThemeColor(stored.lightColor)
      ? stored.lightColor
      : DEFAULT_APPEARANCE.lightColor,
    darkColor: isValidThemeColor(stored.darkColor)
      ? stored.darkColor
      : DEFAULT_APPEARANCE.darkColor,
    readingScript: isReadingScript(stored.readingScript)
      ? stored.readingScript
      : DEFAULT_APPEARANCE.readingScript,
    readingStyle: isReadingStyle(stored.readingStyle)
      ? stored.readingStyle
      : DEFAULT_APPEARANCE.readingStyle,
    readingGap: isReadingGap(stored.readingGap) ? stored.readingGap : DEFAULT_APPEARANCE.readingGap,
    hoverOnly:
      versioned && isHoverOnly(stored.hoverOnly) ? stored.hoverOnly : DEFAULT_APPEARANCE.hoverOnly,
    showIndividualKanji: isShowIndividualKanji(stored.showIndividualKanji)
      ? stored.showIndividualKanji
      : DEFAULT_APPEARANCE.showIndividualKanji,
    tooltipPlacement: isTooltipPlacement(stored.tooltipPlacement)
      ? stored.tooltipPlacement
      : DEFAULT_APPEARANCE.tooltipPlacement,
  };
}

export function resolveFuriganaColor(appearance: AppearanceSettings): string {
  return appearance.theme === "dark" ? appearance.darkColor : appearance.lightColor;
}

export function resolveFuriganaBackground(appearance: AppearanceSettings): string {
  return appearance.theme === "dark" ? "#000" : "#fff";
}

export function toColorInputValue(color: string): string {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(color)) {
    const [r, g, b] = color.slice(1).split("");
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return toColorInputValue(DEFAULT_APPEARANCE.lightColor);
}
