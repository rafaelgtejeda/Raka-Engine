import type { Cell } from "./index";

/** Coordinates are continuous tile units; cell centres are integers. */
export interface GridPoint { x: number; y: number }
export interface GridSweepOptions {
  /** Authoritative occupancy, including map bounds and dynamic hazards. */
  isBlocked(x: number, y: number): boolean;
  /** Permit movement inside/out of the initial cell only, e.g. evacuation. */
  allowBlockedStart?: boolean;
  /** Maximum number of crossed grid boundaries, not frame subdivisions. */
  maxCrossings?: number;
}
export type GridSweepResult =
  | { kind: "clear" }
  | { kind: "blocked"; cell: Cell }
  | { kind: "budget" };

const MAX_COORDINATE = 2 ** 30;
const MAX_CROSSINGS = 4096;

/**
 * Traverse the grid cells crossed by a point segment in 2D. Exact corner
 * transitions check both orthogonal neighbours before entering the diagonal.
 * The half-open cell convention matches Math.round, including negative tiles.
 * Movement along a shared edge belongs to the rounded cell only.
 * No state is mutated. This is point occupancy, not rigid-body collision.
 */
export function sweepGrid(from: GridPoint, to: GridPoint, options: GridSweepOptions): GridSweepResult {
  const limit = options.maxCrossings ?? MAX_CROSSINGS;
  if (![from.x, from.y, to.x, to.y].every(v => Number.isFinite(v) && Math.abs(v) <= MAX_COORDINATE)
      || !Number.isSafeInteger(limit) || limit < 1 || limit > MAX_CROSSINGS) {
    throw new RangeError("Invalid grid sweep");
  }
  let x = Math.round(from.x), y = Math.round(from.y);
  const endX = Math.round(to.x), endY = Math.round(to.y);
  if (Math.abs(endX - x) + Math.abs(endY - y) > limit) return { kind: "budget" };

  const blocked = (cx: number, cy: number): GridSweepResult | undefined =>
    options.isBlocked(cx, cy) ? { kind: "blocked", cell: { x: cx, y: cy } } : undefined;

  const start = !options.allowBlockedStart && blocked(x, y);
  if (start) return start;
  const dx = to.x - from.x, dy = to.y - from.y;
  const sx = Math.sign(dx), sy = Math.sign(dy);

  while (x !== endX || y !== endY) {
    // Compute each crossing directly from its boundary, avoiding cumulative
    // floating-point drift across long segments. A finished axis is inactive.
    const tx = x === endX ? Infinity : (x + sx * .5 - from.x) / dx;
    const ty = y === endY ? Infinity : (y + sy * .5 - from.y) / dy;
    if (Number.isFinite(tx) && Number.isFinite(ty) && Math.abs(tx - ty) <= 8 * Number.EPSILON) {
      const hit = blocked(x + sx, y) ?? blocked(x, y + sy);
      if (hit) return hit;
      x += sx; y += sy;
    } else if (tx < ty) {
      x += sx;
    } else {
      y += sy;
    }
    const hit = blocked(x, y);
    if (hit) return hit;
  }
  return { kind: "clear" };
}
