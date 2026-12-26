import type { RoadSurface } from "./roads";
export interface RoadWeather { rain:number; temperatureC:number; sun:number }
export interface RoadCondition { wetness:number; mud:number; ice:number; grip:number; dust:number }
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
/** Pure simulation step; rates are tunable gameplay defaults, not physical measurements. */
export function updateRoadCondition(surface:RoadSurface,previous:RoadCondition,weather:RoadWeather,seconds:number):RoadCondition {
 if(!Number.isFinite(seconds)||seconds<0||!Object.values(weather).every(Number.isFinite)||!Object.values(previous).every(Number.isFinite))throw new RangeError("Invalid weather step");
 const rain=clamp(weather.rain),sun=clamp(weather.sun);
 const wetness=clamp(previous.wetness+seconds*(rain/120-(1-rain)*(0.001+sun*0.004)));
 const mud=surface==="dirt"?clamp(previous.mud+seconds*(wetness*rain/180-(1-wetness)/300)):0;
 const ice=clamp(previous.ice+seconds*(weather.temperatureC<0?wetness/180:-Math.max(1,weather.temperatureC)/600));
 const grip=clamp(1-wetness*0.25-mud*0.4-ice*0.65);
 const dust=surface==="dirt"||surface==="gravel"?clamp((1-wetness)*(1-mud)*(1-ice)):0;
 return {wetness,mud,ice,grip,dust};
}
