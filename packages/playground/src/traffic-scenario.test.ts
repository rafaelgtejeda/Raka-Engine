import {describe,it,expect} from "vitest";
import {createTrafficScenario} from "./traffic-scenario";
describe("traffic playground real simulation",()=>{
 it("shares the clock and releases queued vehicles; rain changes the road",()=>{
  const s=createTrafficScenario();
  s.setRain(true);expect(s.setCrossing(true)).toBe(true);s.advance(5);
  const car=s.traffic.vehicles().find(v=>v.id==="south-car")!;
  expect(car.distanceMeters).toBeCloseTo(32.55);expect(car.speedMps).toBe(0);
  expect(s.roads.condition("south")!.wetness).toBeGreaterThan(0);
  s.setCrossing(false);s.advance(5);
  expect(s.traffic.vehicles().find(v=>v.id==="south-car")!.distanceMeters).toBeGreaterThan(car.distanceMeters);
  for(let i=0;i<12;i++)s.advance(5);
  expect(s.traffic.vehicles().every(v=>v.arrived)).toBe(true);
  s.dispose();expect(s.traffic.vehicles().length).toBe(0);
 });
});
