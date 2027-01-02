import type { TooltipPlacement } from "./appearance";

interface AnchorRect {
  left: number;
  top: number;
  bottom: number;
  width: number;
}

interface TooltipSize {
  width: number;
  height: number;
}

interface ViewportSize {
  width: number;
  height: number;
}

interface TooltipPosition {
  left: number;
  top: number;
}

interface TooltipPositionOptions {
  margin?: number;
  gap?: number;
}

export function clampTooltipPosition(
  anchor: AnchorRect,
  tooltip: TooltipSize,
  viewport: ViewportSize,
  options: TooltipPositionOptions = {},
): TooltipPosition {
  const margin = options.margin ?? 8;
  const gap = options.gap ?? 8;
  const maxLeft = Math.max(margin, viewport.width - tooltip.width - margin);
  const preferredLeft = anchor.left + (anchor.width - tooltip.width) / 2;
  const left = Math.min(Math.max(preferredLeft, margin), maxLeft);
  const maxTop = Math.max(margin, viewport.height - tooltip.height - margin);
  let top = anchor.bottom + gap;
  if (top > maxTop) {
    const above = anchor.top - gap - tooltip.height;
    top = above >= margin ? above : maxTop;
  }
  top = Math.min(Math.max(top, margin), maxTop);
  return { left, top };
}

export function positionTooltip(
  placement: TooltipPlacement,
  anchor: AnchorRect,
  tooltip: TooltipSize,
  viewport: ViewportSize,
  options: TooltipPositionOptions = {},
): TooltipPosition {
  if (placement === "near-word") {
    return clampTooltipPosition(anchor, tooltip, viewport, options);
  }
  const margin = options.margin ?? 8;
  const maxLeft = Math.max(margin, viewport.width - tooltip.width - margin);
  const maxTop = Math.max(margin, viewport.height - tooltip.height - margin);
  return {
    left: placement === "bottom-left" ? margin : maxLeft,
    top: maxTop,
  };
}
