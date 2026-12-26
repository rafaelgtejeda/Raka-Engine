import { describe, it, expect } from "vitest";
import { IsometricProjection } from "./index";
describe("projection", () => {
  const projection = new IsometricProjection(64, 32);
  it("projects a tile", () => expect(projection.toScreen({x: 2, y: 1})).toEqual({x: 32, y: 48}));
  it("round trips negative and fractional coordinates", () => {
    const p = {x: -2.5, y: 3.25};
    expect(projection.toWorld(projection.toScreen(p))).toEqual(p);
  });
  it("rejects invalid dimensions", () => expect(() => new IsometricProjection(0, 32)).toThrow());
});
