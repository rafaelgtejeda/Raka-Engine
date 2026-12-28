import {describe,expect,it} from "vitest";
import {sampleRoadIrregularity,sampleQuarterTurn} from "./road-geometry";
describe("shared road geometry",()=>{
 it("samples raised and depressed cosine profiles with zero outside their footprint",()=>{
  expect(sampleRoadIrregularity(0,4,.12).elevationOffsetMeters).toBe(.12);
  expect(sampleRoadIrregularity(0,2.4,-.12).elevationOffsetMeters).toBe(-.12);
  expect(sampleRoadIrregularity(2,4,.12)).toEqual({elevationOffsetMeters:0,curvature:0});
  expect(sampleRoadIrregularity(1,4,.12).elevationOffsetMeters).toBeCloseTo(.06);
  expect(()=>sampleRoadIrregularity(0,0,.12)).toThrow();
 });
 it("maintains tangent continuity through a quarter-turn and exit",()=>{
  for(const direction of [-1,1] as const){
   const r=5.5,l=r*Math.PI/2,end=sampleQuarterTurn(l,r,direction);
   expect(end.x).toBeCloseTo(r);expect(end.y).toBeCloseTo(direction*r);expect(end.heading).toBeCloseTo(direction*Math.PI/2);
   expect(sampleQuarterTurn(l+3,r,direction).y).toBeCloseTo(direction*(r+3));
   expect(sampleQuarterTurn(0,r,direction)).toEqual({x:0,y:direction===-1?-0:0,heading:direction===-1?-0:0});
   expect(Math.hypot(sampleQuarterTurn(l+.001,r,direction).x-sampleQuarterTurn(l-.001,r,direction).x,sampleQuarterTurn(l+.001,r,direction).y-sampleQuarterTurn(l-.001,r,direction).y)).toBeCloseTo(.002,6);
  }
 });
});
