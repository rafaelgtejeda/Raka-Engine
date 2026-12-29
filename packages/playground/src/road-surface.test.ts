import {describe,it,expect} from "vitest";
import {roadArtwork} from "./road-surface";
import type {RoadCell,RoadCondition,RoadConnections,RoadFixture} from "@raka/world";
const cell:RoadCell={x:0,y:0,roadId:"synthetic",surface:"asphalt",wear:.4,defects:[]};
const dry:RoadCondition={wetness:0,ice:0,mud:0,dust:0,grip:1};
const straight:RoadConnections={west:true,east:true,north:false,south:false};
const base={id:"fixture",x:0,y:0,provenance:"manual"} as const;
describe("isometric road surface artwork",()=>{
 it("draws a centerline on straight asphalt but not junctions, turns or dead ends",()=>{
  const center=(links:RoadConnections)=>roadArtwork(cell,dry,links,[],10).some(x=>x.kind==="centerline");
  expect(center(straight)).toBe(true);
  expect(center({...straight,north:true,south:true})).toBe(false);
  expect(center({...straight,east:false,north:true})).toBe(false);
  expect(center({...straight,east:false})).toBe(false);
 });
 it("uses global coordinates for stable phase and wetness reduces grain contrast",()=>{
  const a=roadArtwork({...cell,x:-2},dry,straight,[],10);
  expect(a).toEqual(roadArtwork({...cell,x:-2},dry,straight,[],10));
  expect(a.some(x=>x.kind==="centerline")).toBe(true);
  expect(roadArtwork({...cell,x:-1},dry,straight,[],10).some(x=>x.kind==="centerline")).toBe(false);
  expect(roadArtwork({...cell,x:-2},{...dry,wetness:1},straight,[],10)[0]!.alpha).toBeLessThan(a[0]!.alpha);
 });
 it("places six separated crosswalk bars and suppresses centerline and ambiguous junction paint",()=>{
  const fixture:RoadFixture={...base,kind:"crosswalk",axis:"x"};
  const result=roadArtwork(cell,dry,straight,[fixture],10);
  expect(result.filter(x=>x.kind==="crosswalk")).toHaveLength(6);
  expect(result.some(x=>x.kind==="centerline")).toBe(false);
  expect(roadArtwork(cell,dry,{...straight,north:true},[fixture],10).some(x=>x.kind==="crosswalk")).toBe(false);
 });
 it("uses authored bump length and rotates its footprint with the axis",()=>{
  const f:RoadFixture={...base,kind:"speed-bump",axis:"x",lengthMeters:4,heightMeters:.12};
  const bands=roadArtwork(cell,dry,straight,[f],10).filter(x=>x.kind==="bump");
  expect(bands).toHaveLength(5);
  expect(Math.min(...bands.flatMap(x=>x.points.map(p=>p.u)))).toBeCloseTo(.3);
  expect(Math.max(...bands.flatMap(x=>x.points.map(p=>p.u)))).toBeCloseTo(.7);
  const rotated=roadArtwork(cell,dry,{west:false,east:false,north:true,south:true},[{...f,axis:"y"}],10).filter(x=>x.kind==="bump");
  expect(rotated[0]!.points).toEqual(bands[0]!.points.map(p=>({u:p.v,v:p.u})));
 });
 it("keeps separate signal indicators, not a full-cell fill; respects polygon budget",()=>{
  const signal:RoadFixture={...base,kind:"signal",greenSeconds:15,amberSeconds:3,clearanceSeconds:2};
  const decals=roadArtwork(cell,dry,{...straight,north:true,south:true},[signal],10,{x:"green",y:"red"});
  const marks=decals.filter(x=>x.kind==="signal");
  expect(marks).toHaveLength(4);
  expect(marks.map(x=>x.color)).toContain(0x51b77b);
  expect(marks.map(x=>x.color)).toContain(0xe14c45);
  expect(decals.length).toBeLessThanOrEqual(32);
  expect(decals.flatMap(x=>x.points).every(p=>p.u>=0&&p.u<=1&&p.v>=0&&p.v<=1)).toBe(true);
 });
});

describe("storm drain visuals",()=>{
 it("keeps the grate bounded, rotated and on the authored curb side",()=>{
  const fixture:RoadFixture={...base,kind:"storm-drain",axis:"x",side:"negative",capacityLitersPerSecond:10,clogging:0};
  const marks=(f:RoadFixture)=>roadArtwork(cell,dry,straight,[f],10).filter(x=>x.kind==="drain");
  const negative=marks(fixture);expect(negative).toHaveLength(6);
  expect(negative.flatMap(x=>x.points).every(p=>p.v<.11&&p.u>=0&&p.u<=1)).toBe(true);
  expect(marks({...fixture,axis:"y"})[0]!.points).toEqual(negative[0]!.points.map(p=>({u:p.v,v:p.u})));
  expect(marks({...fixture,side:"positive"}).flatMap(x=>x.points).every(p=>p.v>.89&&p.v<=1)).toBe(true);
 });
});
