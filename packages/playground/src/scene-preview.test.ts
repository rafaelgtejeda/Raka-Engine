import { describe, expect, it } from "vitest";
import { fitView, pickTile, renderTiles, validatePreview, MAX_PREVIEW_TILES } from "./scene-preview";
import { project } from "../../graphics/src/contracts";

describe("isometric scene preview", () => {
  it("fits signed cells and elevation walls into desktop and mobile views", () => {
    const tiles = renderTiles([{ x: -6, y: 2, z: 42, color: 2 }, { x: 4, y: -8, z: -15, color: 3 }]);
    expect(tiles.map(t => t.height)).toEqual([42, 0]);
    for (const [width, height] of [[900, 500], [320, 300]] as const) {
      const view = fitView(tiles, width, height);
      expect(view.scale).toBeGreaterThan(0);
      for (const tile of tiles) {
        const p = project(tile.x, tile.y, tile.z);
        expect(view.x + (p.x - 32) * view.scale).toBeGreaterThanOrEqual(0);
        expect(view.x + (p.x + 32) * view.scale).toBeLessThanOrEqual(width);
        expect(view.y + p.y * view.scale).toBeGreaterThanOrEqual(0);
        expect(view.y + (p.y + 32 + tile.height!) * view.scale).toBeLessThanOrEqual(height);
      }
    }
  });
  it("picks an elevated top face using the same viewport transform", () => {
    const tiles = renderTiles([{ x: -3, y: 2, z: 24, color: 4 }, { x: 7, y: 1, z: 0, color: 5 }]);
    const view = fitView(tiles, 320, 300);
    const p = project(-3, 2, 24);
    expect(pickTile(tiles, view, p.x * view.scale + view.x, (p.y + 16) * view.scale + view.y)).toEqual(tiles[0]);
    expect(pickTile(tiles, view, 0, 0)).toBeUndefined();
  });
  it("picks the last rendered tile when top faces overlap", () => {
    const tiles = renderTiles([{ x: 0, y: 0, z: 0, color: 2 }, { x: 1, y: 1, z: 32, color: 3 }]);
    const view = fitView(tiles, 400, 300);
    expect(pickTile(tiles, view, view.x, view.y + 16 * view.scale)).toEqual(tiles[1]);
  });
  it("bounds preview workload independently from the file format", () => {
    const tile = { x: 0, y: 0, z: 0, color: 1 };
    expect(() => validatePreview(Array(MAX_PREVIEW_TILES + 1).fill(tile))).toThrow("4096");
    expect(() => validatePreview([{ ...tile, x: 100_001 }])).toThrow("limite");
    expect(fitView([], 320, 240)).toEqual({ x: 160, y: 120, scale: 1 });
    expect(() => fitView([], 0, 0)).toThrow();
  });
});
