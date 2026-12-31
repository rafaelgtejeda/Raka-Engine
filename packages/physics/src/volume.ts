import type { Cell } from "./index";
import type { GridPoint, GridSweepResult } from "./sweep";

/** Vertical interval, in the caller's world height units (normally metres). */
export interface HeightSpan { readonly bottom: number; readonly top: number }
/** Horizontal half-extents in tile units; vertical span is independent of tile size. */
export interface GridVolume extends HeightSpan {
  readonly halfWidth: number;
  readonly halfDepth: number;
}
export interface GridVolumeOptions {
  readonly volume: GridVolume;
  /** Authoritative occupancy: producer may ignore height for full-column hazards. */
  isBlocked(x: number, y: number, span: HeightSpan): boolean;
  /** Only dynamic hazards already intersecting the initial footprint may be escaped.
   * The caller must distinguish hazards from walls, buildings and map bounds. */
  canEscapeStart?(x: number, y: number): boolean;
  /** Maximum broadphase cells tested per call; exhaustion rejects the whole move. */
  readonly maxCells?: number;
}

const MAX_COORD = 2 ** 30;
const MAX_HALF_EXTENT = 8;
const DEFAULT_BUDGET = 4096;
const MAX_BUDGET = 16384;
const checkFinite = (v: number) => Number.isFinite(v) && Math.abs(v) <= MAX_COORD;
export function validateHeightSpan(span: HeightSpan): void {
  if (!span || !checkFinite(span.bottom) || !checkFinite(span.top) || span.bottom >= span.top)
    throw new RangeError("Invalid height span");
}
export function validateGridVolume(volume: GridVolume): void {
  validateHeightSpan(volume);
  if (![volume.halfWidth, volume.halfDepth].every(v => Number.isFinite(v) && v > 0 && v <= MAX_HALF_EXTENT))
    throw new RangeError("Invalid volume footprint");
}
/** Vertical contact alone is permitted (e.g. standing atop a deck). */
export function heightSpansOverlap(a: HeightSpan, b: HeightSpan): boolean {
  validateHeightSpan(a); validateHeightSpan(b);
  return a.bottom < b.top && b.bottom < a.top;
}

/** Intersect a centre segment with a cell expanded by the body's horizontal
 * half-extents (Minkowski sum). Horizontal edge/corner contact is conservative:
 * touching a blocked tile counts as a collision. */
function entryTime(from: GridPoint, to: GridPoint, x: number, y: number, ex: number, ey: number): number | undefined {
  let enter = 0, exit = 1;
  const axis = (a: number, b: number, lo: number, hi: number): boolean => {
    const d = b - a;
    if (d === 0) return a >= lo && a <= hi;
    const t1 = (lo - a) / d, t2 = (hi - a) / d;
    enter = Math.max(enter, Math.min(t1, t2));
    exit = Math.min(exit, Math.max(t1, t2));
    return enter <= exit;
  };
  return axis(from.x, to.x, x - ex, x + ex) && axis(from.y, to.y, y - ey, y + ey) ? enter : undefined;
}

/**
 * Continuous translational collision for an axis-aligned rectangular footprint
 * and a fixed height span. The occupancy callback is queried only for cells
 * that are actually touched. Earliest contact wins; ties use y then x.
 * Work is bounded before any state query. No rotation, slopes or impulse solver.
 */
export function sweepGridVolume(from: GridPoint, to: GridPoint, options: GridVolumeOptions): GridSweepResult {
  validateGridVolume(options.volume);
  const budget = options.maxCells ?? DEFAULT_BUDGET;
  if (![from.x, from.y, to.x, to.y].every(checkFinite) || !Number.isSafeInteger(budget)
      || budget < 1 || budget > MAX_BUDGET || typeof options.isBlocked !== "function"
      || (options.canEscapeStart !== undefined && typeof options.canEscapeStart !== "function"))
    throw new RangeError("Invalid grid volume sweep");
  // Expand cell bounds by footprint. Integer cells are centred at integer positions.
  const {halfWidth, halfDepth, bottom, top} = options.volume;
  const ex = .5 + halfWidth, ey = .5 + halfDepth;
  const minX = Math.ceil(Math.min(from.x, to.x) - ex) || 0, maxX = Math.floor(Math.max(from.x, to.x) + ex) || 0;
  const minY = Math.ceil(Math.min(from.y, to.y) - ey) || 0, maxY = Math.floor(Math.max(from.y, to.y) + ey) || 0;
  if (![minX,maxX,minY,maxY].every(checkFinite)) throw new RangeError("Grid volume leaves coordinate bounds");
  if ((maxX - minX + 1) * (maxY - minY + 1) > budget) return {kind:"budget"};
  const span = Object.freeze({bottom, top});
  let earliest = Infinity, hit: Cell | undefined;
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const time = entryTime(from, to, x, y, ex, ey);
    if (time === undefined || time >= earliest || !options.isBlocked(x, y, span)) continue;
    if (time === 0 && options.canEscapeStart?.(x,y)) {
      // A linear segment cannot leave and re-enter the same expanded cell.
      // This exception never applies to a tile first touched later in the step.
      continue;
    }
    earliest = time;
    hit = {x,y};
  }
  return hit ? {kind:"blocked",cell:hit} : {kind:"clear"};
}

/** Uses exactly the same footprint/height rules for pathfinding and spawning. */
export function canOccupyGridVolume(point: GridPoint, options: GridVolumeOptions): boolean {
  const {volume,isBlocked,maxCells} = options;
  return sweepGridVolume(point, point, {volume,isBlocked,...(maxCells===undefined?{}:{maxCells})}).kind === "clear";
}

/** Bounded optional cell column store. No renderer dependency. Static or
 * dynamic producers can replace a cell's spans atomically; readers get no
 * access to mutable storage. A boolean CollisionGrid remains supported. */
export class HeightCollisionGrid {
  private readonly columns = new Map<string, readonly HeightSpan[]>();
  constructor(private readonly maxColumns = 65536) {
    if (!Number.isSafeInteger(maxColumns) || maxColumns < 1 || maxColumns > 65536)
      throw new RangeError("Invalid height column budget");
  }
  private key(x: number,y: number): string {
    if (![x,y].every(n=>Number.isSafeInteger(n)&&checkFinite(n))) throw new RangeError("Invalid height cell");
    return x+","+y;
  }
  setSpans(x: number, y: number, spans: readonly HeightSpan[]): void {
    const key = this.key(x,y);
    if (!Array.isArray(spans) || spans.length > 32) throw new RangeError("Invalid height column");
    if (!spans.length) { this.columns.delete(key); return; }
    if (!this.columns.has(key) && this.columns.size >= this.maxColumns) throw new RangeError("Height column budget exceeded");
    const copy = spans.map(s => { validateHeightSpan(s); return {bottom:s.bottom,top:s.top}; });
    this.columns.set(key,copy);
  }
  isBlocked(x: number,y: number, span: HeightSpan): boolean {
    validateHeightSpan(span);
    return this.columns.get(this.key(x,y))?.some(s=>s.bottom<span.top&&span.bottom<s.top) ?? false;
  }
}
