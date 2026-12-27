import { describe, expect, it } from "vitest";
import { MAX_SCENE_TEXT, MAX_SCENE_TILES, paint, parseScene } from "./scene";

describe("portable tile scene v1", () => {
  it("accepts signed coordinates and elevation, RGB extremes and ignores extra fields", () => {
    expect(parseScene('{"version":1,"tiles":[{"x":-4,"y":3,"z":-10,"color":0,"extra":true},{"x":1,"y":0,"z":100,"color":16777215}]}'))
      .toEqual({ version: 1, tiles: [{ x: -4, y: 3, z: -10, color: 0 }, { x: 1, y: 0, z: 100, color: 0xffffff }] });
  });

  it.each([null, {}, {x:1.5,y:0,z:0,color:0}, {x:0,y:0,z:"0",color:0}, {x:0,y:0,z:0,color:-1}, {x:0,y:0,z:0,color:0x1000000}])
    ("rejects invalid tile %j", tile => {
      expect(() => parseScene(JSON.stringify({ version: 1, tiles: [tile] }))).toThrow();
    });

  it("rejects duplicate cells and excessive text or tile counts", () => {
    const tile = { x: 0, y: 0, z: 1, color: 2 };
    expect(() => parseScene(JSON.stringify({ version: 1, tiles: [tile, { ...tile, z: 2 }] }))).toThrow("Duplicate");
    expect(() => parseScene(" ".repeat(MAX_SCENE_TEXT + 1))).toThrow("size");
    expect(() => parseScene(JSON.stringify({ version: 1, tiles: Array(MAX_SCENE_TILES + 1).fill(tile) }))).toThrow("Invalid scene");
  });

  it("validates edits and retains one tile per cell", () => {
    const scene = parseScene('{"version":1,"tiles":[]}');
    const first = paint(scene, { x: 1, y: 2, z: 0, color: 1 });
    const second = paint(first, { x: 1, y: 2, z: 4, color: 2 });
    expect(scene.tiles).toEqual([]);
    expect(first.tiles[0]!.z).toBe(0);
    expect(second.tiles).toEqual([{ x: 1, y: 2, z: 4, color: 2 }]);
    expect(() => paint(scene, { x: 0, y: 0, z: Infinity, color: 0 })).toThrow();
  });
});
