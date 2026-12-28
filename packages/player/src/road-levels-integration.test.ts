import {describe,it,expect} from "vitest";
import {prepareGeoWorld,exportGeoWorldProject,type LevelRoadConfig} from "../../world/src/index";
import {GeoWorldSession} from "./geoworld";
const point=(x:number,y:number)=>[x*180/(Math.PI*6371008.8),-y*180/(Math.PI*6371008.8)];
const source=JSON.stringify({type:"FeatureCollection",features:[{type:"Feature",id:"base",properties:{highway:"residential",surface:"asphalt"},geometry:{type:"LineString",coordinates:[point(0,0),point(40,0)]}}]});
const levels:LevelRoadConfig={nodes:[
 {id:"a",x:0,y:0,z:0},{id:"b",x:40,y:0,z:0},{id:"c",x:20,y:-20,z:6},{id:"d",x:20,y:20,z:6},{id:"e",x:0,y:0,z:-5},{id:"f",x:40,y:0,z:-5}
],segments:[
 {id:"road",from:"a",to:"b",kind:"ground",width:6,surface:"asphalt"},
 {id:"bridge",from:"c",to:"d",kind:"bridge",width:6,surface:"asphalt"},
 {id:"tube",from:"e",to:"f",kind:"tunnel",width:6,surface:"asphalt",clearance:4}
]};
const json=exportGeoWorldProject(prepareGeoWorld(source,{origin:{lat:0,lon:0},metersPerTile:10,chunkSize:4,seed:7,defaultSurface:"asphalt",wear:0,levels}));
describe("GeoWorld level integration",()=>{
 it("round-trips authored data, queries distinct levels, and couples water by elevation",()=>{
  const s=new GeoWorldSession();s.replaceJSON(json);
  expect(s.levelRoadsAt(20,0).map(x=>x.id)).toEqual(["tube","road","bridge"]);
  expect(s.levelRoute("a","d")).toBeNull();
  s.attachWater({version:1,width:5,height:5,cellMeters:10,preset:"urban",flowRate:1,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:25},()=>({elevation:0,depth:.2,infiltration:0,drain:0,boundary:"none",level:0}))},0,-2);
  expect(s.levelVehicleAt("road",20)?.waterDepth).toBeCloseTo(.2);
  expect(s.levelVehicleAt("bridge",20)?.waterDepth).toBe(0);
  expect(s.levelVehicleAt("tube",20)?.waterDepth).toBe(0);
  expect(s.levelVehicleAt("road",20,6)?.blocked).toBe(true);
  expect(s.levelVehicleAt("tube",20,4.5)?.blocked).toBe(true);
  expect(s.levelVehicleAt("bridge",20)?.movementFactor).toBeGreaterThan(s.levelVehicleAt("road",20)!.movementFactor);
  s.advanceClimate({rain:1,sun:0,temperatureC:20},30);
  expect(s.levelVehicleAt("bridge",20)?.condition.wetness).toBeCloseTo(.25);
  expect(s.levelVehicleAt("tube",20)?.condition.wetness).toBe(0);
  s.selectChunk(Math.min(1,s.info()!.chunks-1));expect(s.levelVehicleAt("bridge",20)?.condition.wetness).toBeCloseTo(.25);
  s.clear();expect(s.levelRoadsAt(20,0)).toEqual([]);
 });
 it("keeps old map when malformed levels are imported",()=>{
  const s=new GeoWorldSession();s.replaceJSON(json);const bad=JSON.parse(json);bad.options.levels.segments[0].to="missing";
  expect(()=>s.replaceJSON(JSON.stringify(bad))).toThrow();expect(s.levelRoadsAt(20,0)).toHaveLength(3);
 });
});
