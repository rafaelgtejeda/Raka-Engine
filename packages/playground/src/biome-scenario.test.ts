import {describe,it,expect} from "vitest";
import {createBiomeScenario} from "./biome-scenario";
import {BIOMES,createBiomeConfig} from "@raka/biome";
import {WaterSimulation,cellConfig,validateWaterConfig} from "@raka/water";
describe("shared biome, hydraulic, hazard and collision state",()=>{
 it("builds all twenty synthetic terrains and never generates vegetation inside a road",()=>{
  for(const b of BIOMES){const {world,vegetation,roads}=createBiomeScenario(createBiomeConfig(b.id));expect(vegetation.biome().id).toBe(b.id);expect(vegetation.metrics().plants).toBeGreaterThan(0);
   for(const r of roads.roadCells()){const c=vegetation.cell(r.x,r.y);if(c){expect(c.canopy).toBeUndefined();expect(c.ground).toBeUndefined();}}
   world.advance(1);expect(Math.abs(world.water.ledger().error)).toBeLessThan(1e-6);
  }
 });
 it("wildfire consumes actual plant fuel and damages the vegetation while hydraulic accounting stays conservative",()=>{
  const {world,vegetation}=createBiomeScenario(createBiomeConfig("cerrado"));
  const before=vegetation.metrics();world.schedule({kind:"wildfire",x:10,y:8,radius:20,duration:30,intensity:1,cascade:false});
  world.advance(10,{rain:0,sun:1,temperatureC:36,wind:.2});world.advance(10,{rain:0,sun:1,temperatureC:36,wind:.2});
  const after=vegetation.metrics();expect(after.charred).toBeGreaterThan(0);expect(after.fuel).toBeLessThan(before.fuel);expect(after.cover).toBeLessThan(before.cover);expect(Math.abs(world.water.ledger().error)).toBeLessThan(1e-6);
 });
 it("vegetation cover changes hydraulic infiltration and Manning resistance without creating water",()=>{
  const config=validateWaterConfig({version:1,preset:"lake",width:2,height:2,cellMeters:10,flowRate:1,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:4},(_,i)=>cellConfig(0,i===0?.6:0,{infiltration:40,roughness:.035}))});
  const bare=new WaterSimulation(config),vegetated=new WaterSimulation(config),initial=vegetated.ledger();vegetated.setVegetationCover(new Float64Array(4).fill(1));expect(vegetated.ledger()).toEqual(initial);
  expect(()=>vegetated.setVegetationCover(new Float64Array([1,0,0,2]))).toThrow();bare.advance(1,{rainMmHour:20,evaporationMmHour:0});vegetated.advance(1,{rainMmHour:20,evaporationMmHour:0});
  expect(vegetated.ledger().infiltrated).toBeGreaterThan(bare.ledger().infiltrated);expect(vegetated.cell(1,0)!.depth).toBeLessThan(bare.cell(1,0)!.depth);expect(Math.abs(vegetated.ledger().error)).toBeLessThan(1e-6);
 });
});
