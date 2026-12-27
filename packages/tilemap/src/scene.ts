/** Version 1 of the portable Studio tile-scene document. Elevation is in
 * projection pixels, not meters; x and y are integer grid coordinates. */
export interface SceneTile { x: number; y: number; z: number; color: number }
export interface Scene { version: 1; tiles: SceneTile[] }

export const MAX_SCENE_TILES = 100_000;
export const MAX_SCENE_TEXT = 16 * 1024 * 1024;

function validateTile(value: unknown): SceneTile {
  if (!value || typeof value !== "object") throw new Error("Invalid scene tile");
  const { x, y, z, color } = value as SceneTile;
  if (![x, y, z, color].every(Number.isSafeInteger) || color < 0 || color > 0xffffff) {
    throw new Error("Invalid scene tile");
  }
  return { x, y, z, color };
}

/** Shared, bounded parser. Unknown fields are ignored; one tile per cell. */
export function parseScene(json: string): Scene {
  if (typeof json !== "string" || json.length > MAX_SCENE_TEXT) throw new RangeError("Scene document exceeds size limit");
  const value: unknown = JSON.parse(json);
  if (!value || typeof value !== "object") throw new Error("Invalid scene");
  const { version, tiles } = value as Partial<Scene>;
  if (version !== 1 || !Array.isArray(tiles) || tiles.length > MAX_SCENE_TILES) throw new Error("Invalid scene");
  const cells = new Set<string>();
  const result = tiles.map(value => {
    const tile = validateTile(value);
    const key = `${tile.x}:${tile.y}`;
    if (cells.has(key)) throw new Error("Duplicate scene cell");
    cells.add(key);
    return tile;
  });
  return { version: 1, tiles: result };
}

/** Pure Studio editing operation with the same one-cell contract as import. */
export function paint(scene: Scene, value: SceneTile): Scene {
  const tile = validateTile(value);
  const tiles = scene.tiles.filter(t => t.x !== tile.x || t.y !== tile.y);
  if (tiles.length >= MAX_SCENE_TILES) throw new RangeError("Scene exceeds tile limit");
  return { version: 1, tiles: [...tiles, tile] };
}
