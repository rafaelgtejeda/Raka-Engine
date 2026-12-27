import { describe, expect, it } from "vitest";
import { createDemoRoadNetwork, roadClimate, blendRoadClimate, roadColor } from "./road-demo";
import type { WeatherSettings } from "../../graphics/src/weather-fx";
const clear: WeatherSettings = { mode: "clear", intensity: 1, wind: 2, hour: 12, reduceFlashing: true };
describe("playground road adapter", () => {
  it("maps selection to physical weather and blends without instantaneous jumps", () => {
    const a = roadClimate(clear), b = roadClimate({ ...clear, mode: "rain" });
    expect(a.rain).toBe(0);
    expect(b.rain).toBe(1);
    expect(blendRoadClimate(a, b, 0)).toEqual(a);
    expect(blendRoadClimate(a, b, 1)).toEqual(b);
    expect(blendRoadClimate(a, b, .5).rain).toBe(.5);
  });
  it("darkens actual rasterized road cells with wetness and mud", () => {
    const scene = createDemoRoadNetwork();
    const asphalt = scene.cellAt(1, 2)!, dirt = scene.cellAt(4, 6)!;
    expect(asphalt.surface).toBe("asphalt");
    expect(dirt.surface).toBe("dirt");
    const dry = roadColor(asphalt, scene.condition("asphalt")!);
    const dryDirt = roadColor(dirt, scene.condition("dirt")!);
    scene.step(roadClimate({ ...clear, mode: "rain" }), 60);
    expect(roadColor(asphalt, scene.condition("asphalt")!)).toBeLessThan(dry);
    expect(roadColor(dirt, scene.condition("dirt")!)).toBeLessThan(dryDirt);
  });
});
