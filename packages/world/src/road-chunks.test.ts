import { describe, expect, it } from "vitest";
import { RoadNetwork, RoadChunkIndex, RoadChunkWindow, type GeoPoint } from "./index";
const point = (x:number,y:number):GeoPoint => ({lat:-y*180/(Math.PI*6371008.8),lon:x*180/(Math.PI*6371008.8)});
const network = () => new RoadNetwork([
  {id:"street",highway:"residential",surface:"asphalt",wear:.5,points:[point(-30,0),point(60,0)]}
],point(0,0),10,42);
describe("road chunk integration",()=>{
 it("partitions negative and positive global cells exactly once across boundaries",()=>{
  const roads=network(),index=new RoadChunkIndex(roads,4);
  expect(index.occupied().map(c=>c.coordinate)).toEqual([{x:-1,y:0},{x:0,y:0},{x:1,y:0}]);
  expect(index.occupied().flatMap(c=>c.cells)).toEqual(roads.roadCells());
  expect(index.cellAt({x:-1,y:0})).toBe(roads.cellAt(-1,0));
  expect(index.cellAt({x:0,y:0})?.roadId).toBe(index.cellAt({x:-1,y:0})?.roadId);
  expect(index.cellAt({x:4,y:0})?.roadId).toBe("street");
  expect(index.cellAt({x:90,y:5})).toBeUndefined();
 });
 it("reports entered and exited chunks without duplicate loads",()=>{
  const window=new RoadChunkWindow(new RoadChunkIndex(network(),4));
  const first=window.move({x:0,y:0},0);
  expect(first.entered.map(c=>c.coordinate)).toEqual([{x:0,y:0}]);
  expect(window.move({x:1,y:0},0).entered).toHaveLength(0);
  const moved=window.move({x:4,y:0},0);
  expect(moved.entered.map(c=>c.coordinate)).toEqual([{x:1,y:0}]);
  expect(moved.exited.map(c=>c.coordinate)).toEqual([{x:0,y:0}]);
  expect(window.clear().exited).toHaveLength(1);
  expect(window.clear().exited).toHaveLength(0);
 });
 it("keeps common road weather state across chunks and culls only selection",()=>{
  const roads=network(),window=new RoadChunkWindow(new RoadChunkIndex(roads,4));
  const first=window.move({x:-1,y:0},0).active[0]!.cells[0]!;
  roads.step({rain:1,sun:0,temperatureC:20},30);
  const second=window.move({x:4,y:0},0).active[0]!.cells[0]!;
  expect(roads.condition(first.roadId)).toEqual(roads.condition(second.roadId));
  expect(roads.condition(second.roadId)!.wetness).toBeGreaterThan(0);
 });
 it("bounds viewport windows and input coordinates",()=>{
  const index=new RoadChunkIndex(network(),4);
  expect(index.around({x:0,y:0},1)).toHaveLength(3);
  expect(()=>index.around({x:0,y:0},33)).toThrow(RangeError);
  expect(()=>index.get({x:NaN,y:0})).toThrow(RangeError);
  expect(()=>new RoadChunkIndex(network(),0)).toThrow(RangeError);
 });
});
