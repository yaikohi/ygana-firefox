import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { READING_GAP_PRESETS, READING_STYLE_PRESETS } from "../../src/core/appearance";
import {
  READING_CLEARANCE_VAR,
  READING_PADDING_VAR,
  READING_RADIUS_VAR,
  READING_SIZE_VAR,
  READING_WEIGHT_VAR,
  setReadingStyleVariables,
} from "../../src/dom/reading-style";

const css = readFileSync(resolve(process.cwd(), "src/styles/content.css"), "utf-8");
const rtRule = css.match(/(?:^|\n)ruby\.ygana-ruby rt\s*\{([^}]*)\}/)?.[1] ?? "";
const tooltipRule = css.match(/(?:^|\n)\.ygana-dictionary-tooltip\s*\{([^}]*)\}/)?.[1] ?? "";

describe("vertical-writing furigana CSS", () => {
  it("protects the reading gap with logical block and inline properties", () => {
    expect(rtRule).toMatch(
      /margin-block:\s*0 var\(--ygana-reading-clearance,\s*0\.6em\)\s*!important/,
    );
    expect(rtRule).toMatch(/margin-inline:\s*0\s*!important/);
    expect(rtRule).toMatch(/padding-block:\s*0\s*!important/);
    expect(rtRule).toMatch(
      /padding-inline:\s*var\(--ygana-reading-padding-inline,\s*0\.22em\)\s*!important/,
    );
    expect(rtRule).not.toMatch(/(?:^|;)\s*(?:margin|padding)\s*:/);
    expect(rtRule).not.toMatch(/(?:^|;)\s*(?:margin|padding)-(?:top|right|bottom|left)\s*:/);
  });

  it("inherits writing mode instead of setting it on Ygana ruby or readings", () => {
    expect(css).not.toMatch(/ruby\.ygana-ruby[^{]*\{[^}]*writing-mode/);
    expect(css).not.toMatch(/writing-mode:\s*(?:vertical|sideways)/);
    expect(tooltipRule).toMatch(/writing-mode:\s*horizontal-tb/);
  });

  it("maps every preset onto the shared logical padding and clearance variables", () => {
    const target = document.createElement("div");
    for (const [style, preset] of Object.entries(READING_STYLE_PRESETS)) {
      for (const [gap, clearance] of Object.entries(READING_GAP_PRESETS)) {
        setReadingStyleVariables(
          target.style,
          style as keyof typeof READING_STYLE_PRESETS,
          gap as keyof typeof READING_GAP_PRESETS,
        );
        expect(target.style.getPropertyValue(READING_SIZE_VAR)).toBe(preset.fontSize);
        expect(target.style.getPropertyValue(READING_WEIGHT_VAR)).toBe(preset.fontWeight);
        expect(target.style.getPropertyValue(READING_PADDING_VAR)).toBe(preset.paddingInline);
        expect(target.style.getPropertyValue(READING_RADIUS_VAR)).toBe(preset.borderRadius);
        expect(target.style.getPropertyValue(READING_CLEARANCE_VAR)).toBe(clearance);
      }
    }
  });
});
