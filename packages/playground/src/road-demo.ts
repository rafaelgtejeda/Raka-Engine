import { RoadNetwork, type RoadCell, type RoadCondition, type RoadSurface, type RoadWeather } from "@raka/world";
import { asphaltMaterial } from "../../world/src/asphalt-material";
import type { WeatherSettings } from "../../graphics/src/weather-fx";

// Synthetic geography, deliberately not a real-world road survey.
const origin = { lat: 0, lon: 0 };
const metersPerTile = 10;
const point = (x: number, y: number) => ({
  lat: origin.lat - y * metersPerTile * 180 / (Math.PI * 6371008.8),
  lon: origin.lon + x * metersPerTile * 180 / (Math.PI * 6371008.8)
});
export function createDemoRoadNetwork(): RoadNetwork {
  return new RoadNetwork([
    { id: "asphalt", highway: "residential", surface: "asphalt", wear: .8, points: [point(1, 1), point(1, 6)] },
    { id: "dirt", highway: "track", surface: "dirt", wear: .6, points: [point(1, 6), point(6, 6)] }
  ], origin, metersPerTile, 317);
}

export function roadClimate(settings: WeatherSettings): RoadWeather {
  const day = Math.max(0, Math.sin((settings.hour - 6) * Math.PI / 12));
  const rain = settings.mode === "rain" || settings.mode === "storm" ? settings.intensity : 0;
  const sunlight = settings.mode === "clear" ? 1 : 1 - settings.intensity;
  return { rain, sun: day * sunlight, temperatureC: settings.mode === "snow" ? -5 : 15 + day * 10 };
}
export function blendRoadClimate(from: RoadWeather, to: RoadWeather, progress: number): RoadWeather {
  const t = Math.max(0, Math.min(1, progress));
  const w = t * t * (3 - 2 * t);
  const mix = (a: number, b: number) => a + (b - a) * w;
  return { rain: mix(from.rain, to.rain), sun: mix(from.sun, to.sun), temperatureC: mix(from.temperatureC, to.temperatureC) };
}

const colors: Record<RoadSurface, number> = {
  asphalt: 0x646972, cobblestone: 0x928b80, gravel: 0x988b76, dirt: 0xa98654, concrete: 0xb2afa5
};
/** Base color from shared pavement material; renderer lighting remains simplified. */
export function roadColor(cell: RoadCell, condition: RoadCondition): number {
  if (cell.surface === "asphalt") return asphaltMaterial(cell.wear, condition).albedo;
  const base = colors[cell.surface];
  const wear = 1 - cell.wear * .08 - Math.min(cell.defects.length, 3) * .04;
  const water = 1 - condition.wetness * .43;
  const mud = 1 - condition.mud * .25;
  const ice = condition.ice * .65;
  const channel = (shift: number) => Math.round((base >> shift & 255) * wear * water * mud * (1 - ice) + 230 * ice);
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}
