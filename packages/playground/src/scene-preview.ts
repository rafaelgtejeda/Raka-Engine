import { project, type Tile, type TileView } from "../../graphics/src/contracts";
import { orderTiles } from "../../graphics/src/scene-preparation";
import type { SceneTile } from "../../tilemap/src/scene";

export const MAX_PREVIEW_TILES = 4096;
const MAX_COORDINATE = 100_000;

export function validatePreview(tiles: readonly Readonly<SceneTile>[]): void {
  if (tiles.length > MAX_PREVIEW_TILES) throw new RangeError("Prévia limitada a 4096 tiles");
  if (tiles.some(t => Math.max(Math.abs(t.x), Math.abs(t.y), Math.abs(t.z)) > MAX_COORDINATE)) {
    throw new RangeError("Coordenadas fora do limite da prévia");
  }
}

/** Positive elevation is extruded down to z=0; negative elevation is a
 * displaced surface, not an excavated terrain mesh. */
export function renderTiles(tiles: readonly SceneTile[]): Tile[] {
  return tiles.map(tile => ({ ...tile, height: Math.max(0, tile.z) }));
}

/** Fits the full projected bounds (including elevation walls) into the view.
 * This transform is also used by picking, avoiding screen/world offset drift. */
export function fitView(tiles: readonly Tile[], width: number, height: number): TileView {
  if (![width, height].every(v => Number.isFinite(v) && v > 0)) throw new RangeError("Invalid preview dimensions");
  if (!tiles.length) return { x: width / 2, y: height / 2, scale: 1 };
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const tile of tiles) {
    const p = project(tile.x, tile.y, tile.z);
    left = Math.min(left, p.x - Math.max(32,(tile.billboard?.width??0)/2));
    right = Math.max(right, p.x + Math.max(32,(tile.billboard?.width??0)/2));
    top = Math.min(top, p.y, p.y+16-(tile.billboard?.height??0));
    bottom = Math.max(bottom, p.y + 32 + (tile.height ?? 0));
  }
  const padding = Math.min(24, width / 4, height / 4);
  const scale = Math.min(1, (width - padding * 2) / (right - left), (height - padding * 2) / (bottom - top));
  return {
    x: width / 2 - (left + right) / 2 * scale,
    y: height / 2 - (top + bottom) / 2 * scale,
    scale,
  };
}

/** Top-face hit testing in the same depth order as the renderer.
 * The diagnostic selects diamond faces only, not side walls. */
export function pickTile(tiles: readonly Tile[], view: TileView, screenX: number, screenY: number): Tile | undefined {
  const x = (screenX - view.x) / view.scale, y = (screenY - view.y) / view.scale;
  return orderTiles(tiles).reverse().find(tile => {
    const p = project(tile.x, tile.y, tile.z);
    return Math.abs(x - p.x) / 32 + Math.abs(y - p.y - 16) / 16 <= 1;
  });
}
