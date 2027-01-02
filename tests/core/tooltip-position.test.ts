import { describe, expect, it } from "vitest";
import { clampTooltipPosition, positionTooltip } from "../../src/core/tooltip-position";

describe("tooltip positioning", () => {
  it("centers below the anchor when it fits", () => {
    expect(
      clampTooltipPosition(
        { left: 400, top: 200, bottom: 220, width: 40 },
        { width: 200, height: 100 },
        { width: 1000, height: 800 },
      ),
    ).toEqual({ left: 320, top: 228 });
  });

  it("clamps horizontally inside the viewport", () => {
    expect(
      clampTooltipPosition(
        { left: 2, top: 100, bottom: 120, width: 20 },
        { width: 200, height: 100 },
        { width: 1000, height: 800 },
      ).left,
    ).toBe(8);
    expect(
      clampTooltipPosition(
        { left: 970, top: 100, bottom: 120, width: 20 },
        { width: 200, height: 100 },
        { width: 1000, height: 800 },
      ).left,
    ).toBe(792);
  });

  it("flips above the anchor when there is no room below", () => {
    expect(
      clampTooltipPosition(
        { left: 400, top: 720, bottom: 740, width: 40 },
        { width: 200, height: 100 },
        { width: 1000, height: 800 },
      ),
    ).toEqual({ left: 320, top: 612 });
  });

  it("clamps vertically when the tooltip does not fit above or below", () => {
    expect(
      clampTooltipPosition(
        { left: 400, top: 100, bottom: 900, width: 40 },
        { width: 200, height: 200 },
        { width: 1000, height: 400 },
      ).top,
    ).toBe(192);
    expect(
      clampTooltipPosition(
        { left: 0, top: 0, bottom: 10, width: 10 },
        { width: 500, height: 500 },
        { width: 300, height: 300 },
      ),
    ).toEqual({ left: 8, top: 8 });
  });

  it("pins the tooltip to the bottom corners with an 8px viewport margin", () => {
    const anchor = { left: 400, top: 200, bottom: 220, width: 40 };
    const tooltip = { width: 200, height: 100 };
    const viewport = { width: 1000, height: 800 };
    expect(positionTooltip("near-word", anchor, tooltip, viewport)).toEqual({
      left: 320,
      top: 228,
    });
    expect(positionTooltip("bottom-left", anchor, tooltip, viewport)).toEqual({
      left: 8,
      top: 692,
    });
    expect(positionTooltip("bottom-right", anchor, tooltip, viewport)).toEqual({
      left: 792,
      top: 692,
    });
  });

  it("clamps pinned tooltips inside the viewport when the tooltip is oversized", () => {
    expect(
      positionTooltip(
        "bottom-left",
        { left: 0, top: 0, bottom: 10, width: 10 },
        { width: 500, height: 500 },
        { width: 300, height: 300 },
      ),
    ).toEqual({ left: 8, top: 8 });
    expect(
      positionTooltip(
        "bottom-right",
        { left: 0, top: 0, bottom: 10, width: 10 },
        { width: 500, height: 500 },
        { width: 300, height: 300 },
      ),
    ).toEqual({ left: 8, top: 8 });
  });
});
