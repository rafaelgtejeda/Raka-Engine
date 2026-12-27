import {describe,expect,it} from "vitest";
import {surfaceMovementFactor,surfaceRoadCondition,waterClimateFromWeather} from "./surface-climate";
describe("shared gameplay surface",()=>{
 it("maps weather once and rejects non-finite input",()=>{
  expect(waterClimateFromWeather({rain:1,sun:0,temperatureC:20})).toEqual({rainMmHour:180,evaporationMmHour:.25});
  expect(()=>waterClimateFromWeather({rain:NaN,sun:0,temperatureC:0})).toThrow();
 });
 it("local standing water reduces road grip and character speed without mutating road-wide climate",()=>{
  const road={wetness:0,mud:0,ice:0,grip:1,dust:0};
  const flooded={elevation:0,depth:.5,wetness:1,flowX:0,flowY:0,shore:false};
  const effective=surfaceRoadCondition(road,flooded);
  expect(effective.wetness).toBe(1);expect(effective.grip).toBe(.75);
  expect(surfaceMovementFactor()).toBe(1);
  expect(surfaceMovementFactor(flooded,road)).toBeLessThan(surfaceMovementFactor(flooded));
  expect(road).toEqual({wetness:0,mud:0,ice:0,grip:1,dust:0});
 });
});
