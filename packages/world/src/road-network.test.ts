import { describe, expect, it } from "vitest";
import { RoadNetwork, type RoadDefinition } from "./index";

const origin = { lat: 0, lon: 0 };
const point = (x: number, y: number) => ({ lat: -y * 180 / (Math.PI * 6371008.8), lon: x * 180 / (Math.PI * 6371008.8) });
const road = (id: string, surface: RoadDefinition["surface"], points: ReturnType<typeof point>[]): RoadDefinition =>
  ({ id, highway: "residential", points, surface, wear: 1 });
const asphalt = road("a", "asphalt", [point(-20, 0), point(20, 0)]);
const dirt = road("b", "dirt", [point(0, 0), point(0, 40)]);

describe("integrated geographic road network", () => {
  it("projects roads into connected local cells and resolves junctions deterministically", () => {
    const network = new RoadNetwork([dirt, asphalt], origin, 10, 42);
    expect(network.roadCells()).toEqual(new RoadNetwork([asphalt, dirt], origin, 10, 42).roadCells());
    expect(network.cellAt(-2, 0)?.roadId).toBe("a");
    expect(network.cellAt(0, 0)?.roadId).toBe("a");
    expect(network.cellAt(0, 4)?.roadId).toBe("b");
    expect(network.roadCells()).toHaveLength(9);
    expect(network.roadProfile("a")?.lengthMeters).toBeCloseTo(40, 5);
  });
  it("connects diagonal centerlines across negative coordinates", () => {
    const network = new RoadNetwork([road("d", "gravel", [point(-20, -20), point(20, 20)])], origin, 10, 7);
    const cells = network.roadCells();
    expect(cells).toHaveLength(9);
    for (let i = 1; i < cells.length; i++) {
      const a = cells[i - 1]!, b = cells[i]!;
      expect(Math.abs(a.x - b.x) + Math.abs(a.y - b.y)).toBe(1);
    }
  });
  it("uses per-surface climate and preserves independent network state", () => {
    const network = new RoadNetwork([asphalt, dirt], origin, 10, 42);
    const other = new RoadNetwork([asphalt, dirt], origin, 10, 42);
    const initial = network.condition("b");
    network.step({ rain: 1, sun: 0, temperatureC: 20 }, 60);
    expect(network.condition("a")?.mud).toBe(0);
    expect(network.condition("b")!.mud).toBeGreaterThan(0);
    expect(network.condition("b")!.grip).toBeLessThan(network.condition("a")!.grip);
    expect(other.condition("b")).toEqual(initial);
    const wet = network.condition("a")!.wetness;
    network.step({ rain: 0, sun: 1, temperatureC: 20 }, 10);
    expect(network.condition("a")!.wetness).toBeLessThan(wet);
    expect(network.condition("a")!.wetness).toBeGreaterThan(0);
  });
  it("keeps procedural provenance and protects internal state", () => {
    const input = structuredClone([asphalt, dirt]);
    const network = new RoadNetwork(input, origin, 10, 42);
    expect(input).toEqual([asphalt, dirt]);
    const profile = network.roadProfile("a")!;
    expect(profile.defects.length).toBeGreaterThan(0);
    expect(profile.defects.every(defect => defect.provenance === "procedural")).toBe(true);
    profile.defects.length = 0;
    expect(network.roadProfile("a")!.defects.length).toBeGreaterThan(0);
    const condition = network.condition("a")!;
    condition.wetness = 1;
    expect(network.condition("a")!.wetness).toBe(0);
  });
  it("bounds procedural defects even at a coarse grid resolution", () => {
    const longRoads = Array.from({ length: 12 }, (_, i) => road("long-" + i, "asphalt", [point(0, i*1000), point(90000, i*1000)]));
    expect(() => new RoadNetwork(longRoads, origin, 1000, 42)).toThrow(/defect budget/);
  });
  it("rejects invalid geometry, duplicate IDs and excessive rasterization", () => {
    expect(() => new RoadNetwork([asphalt], origin, 0, 42)).toThrow(RangeError);
    expect(() => new RoadNetwork([asphalt, asphalt], origin, 10, 42)).toThrow();
    expect(() => new RoadNetwork([asphalt], origin, .00001, 42)).toThrow(RangeError);
    expect(() => new RoadNetwork([road("zero", "asphalt", [point(0, 0), point(0, 0)])], origin, 10, 42)).toThrow();
    const network = new RoadNetwork([], origin, 10, 42);
    expect(() => network.step({ rain: NaN, sun: 0, temperatureC: 20 }, 1)).toThrow(RangeError);
  });
});
