import { beforeEach, describe, expect, it } from "vitest";
import {
  READING_CLEARANCE_VAR,
  READING_PADDING_VAR,
  READING_RADIUS_VAR,
  READING_SIZE_VAR,
  READING_WEIGHT_VAR,
  applyReadingStyle,
  setReadingStyleVariables,
} from "../../src/dom/reading-style";

describe("reading style variables", () => {
  beforeEach(() => {
    for (const name of [
      READING_SIZE_VAR,
      READING_WEIGHT_VAR,
      READING_PADDING_VAR,
      READING_RADIUS_VAR,
      READING_CLEARANCE_VAR,
    ]) {
      document.documentElement.style.removeProperty(name);
    }
  });

  it("applies compact, comfortable, and large metrics to the document root", () => {
    applyReadingStyle(document, "compact", "tight");
    expect(document.documentElement.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.55em");
    expect(document.documentElement.style.getPropertyValue(READING_WEIGHT_VAR)).toBe("500");
    expect(document.documentElement.style.getPropertyValue(READING_PADDING_VAR)).toBe("0.14em");
    expect(document.documentElement.style.getPropertyValue(READING_RADIUS_VAR)).toBe("2px");
    expect(document.documentElement.style.getPropertyValue(READING_CLEARANCE_VAR)).toBe("0.4em");

    applyReadingStyle(document, "comfortable", "balanced");
    expect(document.documentElement.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.62em");
    expect(document.documentElement.style.getPropertyValue(READING_WEIGHT_VAR)).toBe("600");
    expect(document.documentElement.style.getPropertyValue(READING_PADDING_VAR)).toBe("0.22em");
    expect(document.documentElement.style.getPropertyValue(READING_RADIUS_VAR)).toBe("3px");
    expect(document.documentElement.style.getPropertyValue(READING_CLEARANCE_VAR)).toBe("0.6em");

    applyReadingStyle(document, "large", "airy");
    expect(document.documentElement.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.72em");
    expect(document.documentElement.style.getPropertyValue(READING_WEIGHT_VAR)).toBe("700");
    expect(document.documentElement.style.getPropertyValue(READING_PADDING_VAR)).toBe("0.30em");
    expect(document.documentElement.style.getPropertyValue(READING_RADIUS_VAR)).toBe("4px");
    expect(document.documentElement.style.getPropertyValue(READING_CLEARANCE_VAR)).toBe("0.85em");
  });

  it("sets the same variables on an element for the preview", () => {
    const preview = document.createElement("section");
    setReadingStyleVariables(preview.style, "large", "balanced");
    expect(preview.style.getPropertyValue(READING_CLEARANCE_VAR)).toBe("0.6em");
    expect(preview.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.72em");
    expect(preview.style.getPropertyValue(READING_WEIGHT_VAR)).toBe("700");
    expect(document.documentElement.style.getPropertyValue(READING_SIZE_VAR)).toBe("");
  });
});
