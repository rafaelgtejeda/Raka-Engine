import {describe,it,expect} from "vitest";
import {createTrafficScenario} from "./traffic-scenario";
describe("traffic playground real simulation",()=>{
 it("keeps both east vehicles upstream while the south queue clears, then recovers",()=>{
  const s=createTrafficScenario();
  s.setExitClosed(true);
  for(let i=0;i<120;i++){
   s.advance(.25);
   const vehicles=s.traffic.vehicles();
   expect(vehicles.find(v=>v.id==="east-car")!.distanceMeters).toBeLessThanOrEqual(42.55);
   expect(vehicles.find(v=>v.id==="east-bus")!.distanceMeters).toBeLessThanOrEqual(39.25);
  }
  expect(s.traffic.vehicles().filter(v=>v.arrived).map(v=>v.id)).toEqual(["south-car","south-truck"]);
  s.setExitClosed(false);
  for(let i=0;i<12;i++)s.advance(5);
  expect(s.traffic.vehicles().every(v=>v.arrived)).toBe(true);
  s.dispose();
 });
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
