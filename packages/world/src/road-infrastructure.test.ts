import { describe, expect, it } from "vitest";
import { RoadNetwork, type RoadFixture, exportGeoWorldProject, openGeoWorldProject, prepareGeoWorld } from "./index";
const origin={lat:0,lon:0};
const point=(x:number,y:number)=>({lat:-y*180/(Math.PI*6371008.8),lon:x*180/(Math.PI*6371008.8)});
const roads=[
 {id:"a",highway:"residential",surface:"asphalt" as const,wear:0,points:[point(-40,0),point(40,0)]},
 {id:"b",highway:"residential",surface:"asphalt" as const,wear:0,points:[point(0,-40),point(0,40)]}
];
const fixtures:RoadFixture[]=[
 {id:"signal",x:0,y:0,kind:"signal",greenSeconds:10,amberSeconds:3,clearanceSeconds:2,provenance:"manual"},
 {id:"bump",x:-2,y:0,kind:"speed-bump",axis:"x",lengthMeters:4,heightMeters:.12,provenance:"manual"},
 {id:"hole",x:2,y:0,kind:"pothole",axis:"x",lengthMeters:2,heightMeters:.1,provenance:"surveyed"},
 {id:"limit",x:2,y:0,kind:"speed-limit",axis:"x",kmh:30,provenance:"manual"},
 {id:"stop",x:0,y:-2,kind:"stop",axis:"y",provenance:"manual"},
 {id:"yield",x:0,y:2,kind:"yield",axis:"y",provenance:"manual"},
 {id:"crosswalk",x:1,y:0,kind:"crosswalk",axis:"x",provenance:"manual"},
 {id:"patch",x:3,y:0,kind:"patch",axis:"x",severity:.6,provenance:"manual"},
 {id:"crack",x:3,y:0,kind:"crack",axis:"x",severity:.8,provenance:"manual"}
];
const build=(raw:unknown=fixtures)=>new RoadNetwork(roads,origin,10,42,raw);
describe("authored road infrastructure",()=>{
 it("samples signed symmetric profiles, independent of traversal direction",()=>{
  const r=build().infrastructure;
  expect(r.sample(-2,0,"x").elevationOffsetMeters).toBeCloseTo(.12);
  expect(r.sample(2,0,"x").elevationOffsetMeters).toBeCloseTo(-.1);
  expect(r.sample(-2,0,"x",-1)).toEqual(r.sample(-2,0,"x",1));
  expect(r.sample(-2,0,"x",2).elevationOffsetMeters).toBe(0);
  expect(r.sample(-2,0,"y").elevationOffsetMeters).toBe(0);
  expect(r.sample(2,0,"x").curvature).toBeGreaterThan(0);
  expect(r.sample(-2,0,"x").curvature).toBeLessThan(0);
 });
 it("cycles with all-red clearance, never conflicting green, and same simulation weather step",()=>{
  const r=build(),s=r.infrastructure,weather={rain:1,sun:0,temperatureC:20};
  const state=()=>[s.signalAt(0,0,"x"),s.signalAt(0,0,"y")];
  expect(state()).toEqual(["green","red"]);
  r.step(weather,10);expect(state()).toEqual(["amber","red"]);
  r.step(weather,3);expect(state()).toEqual(["red","red"]);
  r.step(weather,2);expect(state()).toEqual(["red","green"]);
  r.step(weather,10);expect(state()).toEqual(["red","amber"]);
  r.step(weather,3);expect(state()).toEqual(["red","red"]);
  r.step(weather,2);expect(state()).toEqual(["green","red"]);
  expect(r.condition("a")?.wetness).toBeCloseTo(.25);
  expect(build().infrastructure.signalAt(0,0,"y")).toBe("red");
 });
 it("keeps directional rules and authored provenance isolated",()=>{
  const r=build().infrastructure;
  expect(r.sample(2,0,"x").speedLimitKmh).toBe(30);
  expect(r.sample(2,0,"y").speedLimitKmh).toBeNull();
  expect(r.sample(0,-2,"y").stopRequired).toBe(true);
  expect(r.sample(0,2,"y").yieldRequired).toBe(true);
  expect(r.sample(1,0,"x").crosswalk).toBe(true);
  expect(r.sample(1,0,"y").crosswalk).toBe(false);
  expect(r.sample(3,0,"x").distress).toBe(.8);
  expect(r.at(2,0)[0]?.provenance).toBe("surveyed");
  expect(Object.isFrozen(r.at(2,0)[0])).toBe(true);
  expect(r.at(99,99)).toEqual([]);
 });
 it.each([null,{},[{...fixtures[0],x:99}], [{...fixtures[0],x:2}], [{...fixtures[0],greenSeconds:0}], [{...fixtures[1],lengthMeters:11}], [{...fixtures[1],heightMeters:NaN}], [fixtures[1],{...fixtures[1],id:"other"}], [fixtures[1],fixtures[1]], Array(4097).fill(fixtures[1])].map(raw=>({raw})))("rejects invalid, conflicting or excessive fixture data",({raw})=>{
  expect(()=>build(raw)).toThrow(RangeError);
 });
 it("round-trips fixture authorship but not transient signal clocks",()=>{
  const source=JSON.stringify({type:"FeatureCollection",features:roads.map(r=>({type:"Feature",id:r.id,properties:{highway:r.highway},geometry:{type:"LineString",coordinates:r.points.map(p=>[p.lon,p.lat])}}))});
  const p=prepareGeoWorld(source,{origin,metersPerTile:10,chunkSize:4,seed:42,wear:0,defaultSurface:"asphalt",fixtures});
  p.network.step({rain:0,sun:1,temperatureC:20},15);
  const restored=openGeoWorldProject(exportGeoWorldProject(p));
  expect(restored.network.infrastructure.fixtures).toEqual(fixtures);
  expect(restored.network.infrastructure.signalAt(0,0,"x")).toBe("green");
  expect(restored.network.roadCells()).toEqual(p.network.roadCells());
 });
});

describe("storm drain authoring",()=>{
 const drain:RoadFixture={id:"drain-1",x:2,y:0,kind:"storm-drain",axis:"x",side:"positive",capacityLitersPerSecond:8,clogging:.25,provenance:"manual"};
 it("indexes drains without changing vehicle rules",()=>{
  const network=build([...fixtures,drain]);
  expect(network.infrastructure.stormDrainAt(2,0)).toEqual(drain);
  expect(network.infrastructure.stormDrainAt(0,0)).toBeUndefined();
  expect(network.infrastructure.sample(2,0,"x")).toEqual(build().infrastructure.sample(2,0,"x"));
 });
 it("rejects duplicates, malformed capacities, clogging, coordinates and sides",()=>{
  for(const raw of [[drain,{...drain,id:"second",side:"negative"}],[{...drain,capacityLitersPerSecond:Infinity}],[{...drain,clogging:1.1}],[{...drain,side:"north"}],[{...drain,x:99}],[{...drain,capacityLitersPerSecond:0}]])
   expect(()=>build(raw)).toThrow();
 });
 it("round-trips version 1 without requiring drains in older projects",()=>{
  const source=JSON.stringify({type:"FeatureCollection",features:[{type:"Feature",properties:{highway:"residential"},geometry:{type:"LineString",coordinates:[[0,0],[.001,0]]}}]});
  const options={origin,metersPerTile:10,chunkSize:4,seed:1,defaultSurface:"asphalt" as const,wear:0};
  expect(openGeoWorldProject(exportGeoWorldProject(prepareGeoWorld(source,options))).network.infrastructure.stormDrainAt(2,0)).toBeUndefined();
  const restored=openGeoWorldProject(exportGeoWorldProject(prepareGeoWorld(source,{...options,fixtures:[drain]})));
  expect(restored.network.infrastructure.stormDrainAt(2,0)).toEqual(drain);
 });
});
