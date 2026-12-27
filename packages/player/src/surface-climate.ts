import type { RoadNetwork, RoadWeather, RoadCondition } from "../../world/src/index";
import { clamp, waterMovementFactor, type WaterSimulation, type WaterClimate, type WaterCellState } from "../../water/src/index";

/** One weather input and simulation interval for roads and the optional water region.
 * Rainfall/evaporation mapping is a tunable game approximation, not a weather forecast. */
export function waterClimateFromWeather(weather: RoadWeather): WaterClimate {
  if (!weather || ![weather.rain,weather.sun,weather.temperatureC].every(Number.isFinite)) throw new RangeError("Invalid surface climate");
  return {rainMmHour:clamp(weather.rain)*180, evaporationMmHour:.25+clamp(weather.sun)*1.5};
}

export function advanceSurfaceClimate(roads: RoadNetwork, water: WaterSimulation | null, weather: RoadWeather, seconds: number): void {
  if (!Number.isFinite(seconds)||seconds<0||(water&&seconds>60)) throw new RangeError("Invalid surface climate interval");
  const climate=waterClimateFromWeather(weather);
  roads.step(weather,seconds);
  if(water)for(let remaining=seconds;remaining>0;remaining-=10)water.advance(Math.min(remaining,10),climate);
}


/** Local gameplay response: physical depth supplements road-wide climatic grip.
 * No mass is created or removed, and the underlying road condition is untouched. */
export function surfaceRoadCondition(condition: RoadCondition,water?: WaterCellState): RoadCondition {
  if(!water||water.depth<=.001)return {...condition};
  const wetness=Math.max(condition.wetness,clamp(water.depth/.025));
  return {...condition,wetness,grip:Math.min(condition.grip,1-wetness*.25)};
}

/** One character/vehicle speed input from local depth and pavement grip. */
export function surfaceMovementFactor(water?: WaterCellState,road?: RoadCondition):number {
  return waterMovementFactor(water?.depth??0)*(road?surfaceRoadCondition(road,water).grip:1);
}
