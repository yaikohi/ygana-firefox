import { describe, expect, it } from "vitest";
import {
  APPEARANCE_VERSION,
  DEFAULT_APPEARANCE,
  READING_GAP_PRESETS,
  READING_STYLE_PRESETS,
  isHoverOnly,
  isReadingGap,
  isReadingScript,
  isReadingStyle,
  isShowIndividualKanji,
  isThemePreference,
  isTooltipPlacement,
  isValidThemeColor,
  parseAppearance,
  resolveFuriganaBackground,
  resolveFuriganaColor,
  toColorInputValue,
} from "../../src/core/appearance";

describe("appearance settings", () => {
  it("uses light theme, comfortable readings, and default colors when nothing is stored", () => {
    expect(parseAppearance(undefined)).toEqual({
      theme: "light",
      lightColor: "#0052a3",
      darkColor: "#9ccaff",
      readingScript: "hiragana",
      readingStyle: "comfortable",
      readingGap: "balanced" as const,
      hoverOnly: true,
      showIndividualKanji: true,
      tooltipPlacement: "near-word",
    });
    expect(DEFAULT_APPEARANCE).toEqual({
      theme: "light",
      lightColor: "#0052a3",
      darkColor: "#9ccaff",
      readingScript: "hiragana",
      readingStyle: "comfortable",
      readingGap: "balanced" as const,
      hoverOnly: true,
      showIndividualKanji: true,
      tooltipPlacement: "near-word",
    });
  });

  it("parses valid stored settings", () => {
    expect(
      parseAppearance({
        theme: "dark",
        lightColor: "#123456",
        darkColor: "#ABCDEF",
        readingScript: "katakana",
        readingStyle: "large",
        readingGap: "balanced",
        hoverOnly: true,
        showIndividualKanji: false,
      }),
    ).toEqual({
      theme: "dark",
      lightColor: "#123456",
      darkColor: "#ABCDEF",
      readingScript: "katakana",
      readingStyle: "large",
      readingGap: "balanced" as const,
      hoverOnly: true,
      showIndividualKanji: false,
      tooltipPlacement: "near-word",
    });
    expect(parseAppearance({ theme: "light", lightColor: "#abc", darkColor: "#def" })).toEqual({
      theme: "light",
      lightColor: "#abc",
      darkColor: "#def",
      readingScript: "hiragana",
      readingStyle: "comfortable",
      readingGap: "balanced" as const,
      hoverOnly: true,
      showIndividualKanji: true,
      tooltipPlacement: "near-word",
    });
  });

  it("falls back per field for missing or invalid stored values", () => {
    expect(
      parseAppearance({
        theme: "neon",
        lightColor: "#123456",
        darkColor: "#abcdef",
        readingScript: "romaji",
        readingStyle: "giant",
        readingGap: "balanced",
        hoverOnly: "yes",
        showIndividualKanji: "no",
      }),
    ).toEqual({
      theme: "light",
      lightColor: "#123456",
      darkColor: "#abcdef",
      readingScript: "hiragana",
      readingStyle: "comfortable",
      readingGap: "balanced" as const,
      hoverOnly: true,
      showIndividualKanji: true,
      tooltipPlacement: "near-word",
    });
    expect(parseAppearance({ theme: "dark", lightColor: "red", darkColor: "#12345" })).toEqual({
      theme: "dark",
      lightColor: "#0052a3",
      darkColor: "#9ccaff",
      readingScript: "hiragana",
      readingStyle: "comfortable",
      readingGap: "balanced" as const,
      hoverOnly: true,
      showIndividualKanji: true,
      tooltipPlacement: "near-word",
    });
    expect(parseAppearance({ theme: 42, lightColor: 123, darkColor: null })).toEqual({
      theme: "light",
      lightColor: "#0052a3",
      darkColor: "#9ccaff",
      readingScript: "hiragana",
      readingStyle: "comfortable",
      readingGap: "balanced" as const,
      hoverOnly: true,
      showIndividualKanji: true,
      tooltipPlacement: "near-word",
    });
    expect(parseAppearance("bad")).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance(["bad"])).toEqual(DEFAULT_APPEARANCE);
  });

  it("accepts light and dark themes only and migrates legacy auto to light", () => {
    expect(isThemePreference("light")).toBe(true);
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("auto")).toBe(false);
    expect(isThemePreference(undefined)).toBe(false);
    expect(parseAppearance({ theme: "auto" }).theme).toBe("light");
  });

  it("accepts only hiragana and katakana reading scripts", () => {
    expect(isReadingScript("hiragana")).toBe(true);
    expect(isReadingScript("katakana")).toBe(true);
    expect(isReadingScript("romaji")).toBe(false);
    expect(isReadingScript(undefined)).toBe(false);
  });

  it("accepts compact, comfortable, and large reading styles only", () => {
    expect(isReadingStyle("compact")).toBe(true);
    expect(isReadingStyle("comfortable")).toBe(true);
    expect(isReadingStyle("large")).toBe(true);
    expect(isReadingStyle("giant")).toBe(false);
    expect(isReadingStyle(undefined)).toBe(false);
    expect(parseAppearance({ readingStyle: "compact" }).readingStyle).toBe("compact");
    expect(parseAppearance({ readingStyle: "large" }).readingStyle).toBe("large");
    expect(parseAppearance({ readingStyle: "giant" }).readingStyle).toBe("comfortable");
    expect(
      parseAppearance({
        version: APPEARANCE_VERSION,
        readingStyle: "compact",
        readingGap: "balanced",
        hoverOnly: false,
      }),
    ).toMatchObject({ readingStyle: "compact", hoverOnly: false });
  });

  it("accepts tight, balanced, and airy furigana gaps only", () => {
    expect(isReadingGap("tight")).toBe(true);
    expect(isReadingGap("balanced")).toBe(true);
    expect(isReadingGap("airy")).toBe(true);
    expect(isReadingGap("giant")).toBe(false);
    expect(isReadingGap(undefined)).toBe(false);
    expect(parseAppearance({ readingGap: "airy" }).readingGap).toBe("airy");
    expect(parseAppearance({ readingGap: "huge" }).readingGap).toBe("balanced");
    expect(READING_GAP_PRESETS).toEqual({
      tight: "0.4em",
      balanced: "0.6em",
      airy: "0.85em",
    });
  });

  it("exposes the compact, comfortable, and large reading style metrics", () => {
    expect(READING_STYLE_PRESETS).toEqual({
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
    });
  });

  it("accepts only boolean hover-only values and defaults missing or invalid to true", () => {
    expect(isHoverOnly(true)).toBe(true);
    expect(isHoverOnly(false)).toBe(true);
    expect(isHoverOnly("true")).toBe(false);
    expect(isHoverOnly(1)).toBe(false);
    expect(isHoverOnly(undefined)).toBe(false);
    expect(parseAppearance({ version: APPEARANCE_VERSION, hoverOnly: false }).hoverOnly).toBe(
      false,
    );
    expect(parseAppearance({ version: 2, hoverOnly: false }).hoverOnly).toBe(false);
    expect(parseAppearance({ hoverOnly: false }).hoverOnly).toBe(true);
    expect(parseAppearance({ hoverOnly: "true" }).hoverOnly).toBe(true);
  });

  it("accepts only boolean individual kanji values and defaults missing or invalid to true", () => {
    expect(isShowIndividualKanji(true)).toBe(true);
    expect(isShowIndividualKanji(false)).toBe(true);
    expect(isShowIndividualKanji("false")).toBe(false);
    expect(isShowIndividualKanji(0)).toBe(false);
    expect(isShowIndividualKanji(undefined)).toBe(false);
    expect(parseAppearance({ showIndividualKanji: false }).showIndividualKanji).toBe(false);
    expect(parseAppearance({ showIndividualKanji: "false" }).showIndividualKanji).toBe(true);
  });

  it("accepts near-word and bottom-corner tooltip placements and defaults others to near-word", () => {
    expect(isTooltipPlacement("near-word")).toBe(true);
    expect(isTooltipPlacement("bottom-left")).toBe(true);
    expect(isTooltipPlacement("bottom-right")).toBe(true);
    expect(isTooltipPlacement("top-left")).toBe(false);
    expect(isTooltipPlacement(undefined)).toBe(false);
    expect(parseAppearance({}).tooltipPlacement).toBe("near-word");
    expect(parseAppearance({ tooltipPlacement: "bottom-left" }).tooltipPlacement).toBe(
      "bottom-left",
    );
    expect(parseAppearance({ tooltipPlacement: "bottom-right" }).tooltipPlacement).toBe(
      "bottom-right",
    );
    expect(parseAppearance({ tooltipPlacement: "top-right" }).tooltipPlacement).toBe("near-word");
    expect(
      parseAppearance({
        theme: "dark",
        readingStyle: "large",
        readingGap: "balanced",
        tooltipPlacement: "sideways",
      }),
    ).toEqual({
      theme: "dark",
      lightColor: "#0052a3",
      darkColor: "#9ccaff",
      readingScript: "hiragana",
      readingStyle: "large",
      readingGap: "balanced" as const,
      hoverOnly: true,
      showIndividualKanji: true,
      tooltipPlacement: "near-word",
    });
  });

  it("validates hex colors only", () => {
    expect(isValidThemeColor("#06c")).toBe(true);
    expect(isValidThemeColor("#0066cc")).toBe(true);
    expect(isValidThemeColor("#GGG")).toBe(false);
    expect(isValidThemeColor("rgb(0, 0, 0)")).toBe(false);
    expect(isValidThemeColor("")).toBe(false);
    expect(isValidThemeColor(123)).toBe(false);
  });

  it("resolves light and dark colors and backgrounds from the selected theme", () => {
    const settings = {
      theme: "light" as const,
      lightColor: "#111",
      darkColor: "#222",
      readingScript: "hiragana" as const,
      readingStyle: "comfortable" as const,
      readingGap: "balanced" as const,
      hoverOnly: false,
      showIndividualKanji: true,
      tooltipPlacement: "near-word" as const,
    };
    expect(resolveFuriganaColor(settings)).toBe("#111");
    expect(resolveFuriganaBackground(settings)).toBe("#fff");
    expect(resolveFuriganaColor({ ...settings, theme: "dark" })).toBe("#222");
    expect(resolveFuriganaBackground({ ...settings, theme: "dark" })).toBe("#000");
  });

  it("expands shorthand colors for native color inputs", () => {
    expect(toColorInputValue("#06c")).toBe("#0066cc");
    expect(toColorInputValue("#8AB4F8")).toBe("#8ab4f8");
    expect(toColorInputValue("invalid")).toBe("#0052a3");
  });
});
