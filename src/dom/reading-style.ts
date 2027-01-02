import {
  READING_GAP_PRESETS,
  READING_STYLE_PRESETS,
  type ReadingGap,
  type ReadingStyle,
} from "../core/appearance";

export const READING_SIZE_VAR = "--ygana-reading-size";
export const READING_WEIGHT_VAR = "--ygana-reading-weight";
export const READING_PADDING_VAR = "--ygana-reading-padding-inline";
export const READING_RADIUS_VAR = "--ygana-reading-radius";
export const READING_CLEARANCE_VAR = "--ygana-reading-clearance";

export function setReadingStyleVariables(
  target: CSSStyleDeclaration,
  style: ReadingStyle,
  gap: ReadingGap,
): void {
  const preset = READING_STYLE_PRESETS[style];
  target.setProperty(READING_SIZE_VAR, preset.fontSize);
  target.setProperty(READING_WEIGHT_VAR, preset.fontWeight);
  target.setProperty(READING_PADDING_VAR, preset.paddingInline);
  target.setProperty(READING_RADIUS_VAR, preset.borderRadius);
  target.setProperty(READING_CLEARANCE_VAR, READING_GAP_PRESETS[gap]);
}

export function applyReadingStyle(doc: Document, style: ReadingStyle, gap: ReadingGap): void {
  setReadingStyleVariables(doc.documentElement.style, style, gap);
}
