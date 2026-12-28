/** A scatter point's center in the chart's CSS pixels, and whether it is shown. */
export type HitPoint = { x: number; y: number; visible: boolean };

/**
 * How far from a point's center a tap or pointer still picks it, in CSS
 * pixels: the 18px hit button's diameter, so a tap anywhere on a button finds
 * a point.
 */
export const HIT_RADIUS = 18;

/**
 * The index of the visible point nearest (x, y), or null when none is within
 * maxDistance. Overlapping points each get a hit button, and the browser gives
 * a tap to the topmost one, which can be a neighbor's: on a phone, tapping one
 * point opened the point 3px away. Resolving the tap to the nearest center
 * selects the point that was tapped. A tie goes to the earlier point.
 */
export function nearestPoint(
  points: readonly HitPoint[],
  x: number,
  y: number,
  maxDistance: number = HIT_RADIUS,
): number | null {
  let best: number | null = null;
  let bestDistance = Infinity;
  points.forEach((p, i) => {
    if (!p.visible || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  });
  return bestDistance <= maxDistance ? best : null;
}
