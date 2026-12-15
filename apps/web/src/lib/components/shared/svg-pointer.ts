export interface SvgRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Maps client pointer coordinates into SVG viewBox coordinates,
 * accounting for CSS scaling between the rendered rect and viewBox dimensions.
 */
export function clientToSvgPoint(
  clientX: number,
  clientY: number,
  rect: SvgRect,
  viewWidth: number,
  viewHeight: number,
): { x: number; y: number } {
  const scaleX = viewWidth / (rect.width || 1);
  const scaleY = viewHeight / (rect.height || 1);
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}
