import {describe,it,expect} from "vitest";
import {CollisionGrid,HeightCollisionGrid,canOccupyGridVolume,heightSpansOverlap,sweepGrid,sweepGridVolume,type GridVolume} from "./index";

const body:GridVolume={halfWidth:.22,halfDepth:.23,bottom:0,top:1.8};
const p=(x:number,y:number)=>({x,y});
describe("continuous grid volume",()=>{
 it("blocks a lateral obstacle missed by a centre point, without tunnelling at speed",()=>{
  const isBlocked=(x:number,y:number)=>x===2&&y===3;
  expect(sweepGrid(p(1.35,1),p(1.35,5),{isBlocked})).toEqual({kind:"clear"});
  expect(sweepGridVolume(p(1.35,1),p(1.35,5),{volume:body,isBlocked})).toEqual({kind:"blocked",cell:p(2,3)});
  expect(sweepGridVolume(p(1,1),p(1,5),{volume:body,isBlocked})).toEqual({kind:"clear"});
 });
 it("reports earliest contact in either direction and deterministic tied contacts",()=>{
  const isBlocked=(x:number,y:number)=>y===0&&(x===1||x===3);
  expect(sweepGridVolume(p(-2,0),p(5,0),{volume:body,isBlocked})).toEqual({kind:"blocked",cell:p(1,0)});
  expect(sweepGridVolume(p(5,0),p(-2,0),{volume:body,isBlocked})).toEqual({kind:"blocked",cell:p(3,0)});
  const tied=(x:number,y:number)=>x===1&&(y===0||y===1);
  expect(sweepGridVolume(p(-2,.5),p(5,.5),{volume:body,isBlocked:tied})).toEqual({kind:"blocked",cell:p(1,0)});
 });
 it("rejects exact horizontal edge contact and avoids broadphase-only false hits",()=>{
  const volume={...body,halfWidth:.25,halfDepth:.25};
  const isBlocked=(x:number,y:number)=>x===2&&y===0;
  expect(sweepGridVolume(p(0,.75),p(4,.75),{volume,isBlocked})).toEqual({kind:"blocked",cell:p(2,0)});
  expect(sweepGridVolume(p(0,.75001),p(4,.75001),{volume,isBlocked})).toEqual({kind:"clear"});
  expect(sweepGridVolume(p(0,0),p(4,4),{volume,isBlocked})).toEqual({kind:"clear"});
 });
 it("keeps height-separated decks and ground distinct, including exact support contact",()=>{
  const columns=new HeightCollisionGrid();
  columns.setSpans(2,0,[{bottom:3,top:4}]);
  const isBlocked=(x:number,y:number,span:{bottom:number;top:number})=>columns.isBlocked(x,y,span);
  expect(sweepGridVolume(p(0,0),p(4,0),{volume:body,isBlocked})).toEqual({kind:"clear"});
  expect(sweepGridVolume(p(0,0),p(4,0),{volume:{...body,top:3.01},isBlocked})).toEqual({kind:"blocked",cell:p(2,0)});
  expect(sweepGridVolume(p(0,0),p(4,0),{volume:{...body,bottom:4,top:5},isBlocked})).toEqual({kind:"clear"});
  expect(heightSpansOverlap({bottom:0,top:3},{bottom:3,top:4})).toBe(false);
 });
 it("rejects invalid columns atomically, copies span data, and enforces budget",()=>{
  const columns=new HeightCollisionGrid(1),span={bottom:1,top:2};
  columns.setSpans(0,0,[span]);span.top=100;
  expect(columns.isBlocked(0,0,{bottom:3,top:4})).toBe(false);
  expect(()=>columns.setSpans(0,0,[{bottom:3,top:2}])).toThrow(RangeError);
  expect(columns.isBlocked(0,0,{bottom:1.5,top:2.5})).toBe(true);
  expect(()=>columns.setSpans(1,0,[span])).toThrow(RangeError);
  columns.setSpans(0,0,[]);columns.setSpans(1,0,[span]);
  expect(columns.isBlocked(0,0,{bottom:1,top:2})).toBe(false);
 });
 it("permits only explicitly escapable initial hazard overlap, never a new hazard",()=>{
  const grid=new CollisionGrid();
  grid.setBlocked(0,0);grid.setBlocked(2,0);
  const isBlocked=(x:number,y:number)=>grid.isBlocked(x,y);
  const canEscapeStart=(x:number,y:number)=>x===0&&y===0;
  expect(sweepGridVolume(p(0,0),p(1,0),{volume:body,isBlocked})).toEqual({kind:"blocked",cell:p(0,0)});
  expect(sweepGridVolume(p(0,0),p(1,0),{volume:body,isBlocked,canEscapeStart})).toEqual({kind:"clear"});
  expect(sweepGridVolume(p(0,0),p(3,0),{volume:body,isBlocked,canEscapeStart:()=>true})).toEqual({kind:"blocked",cell:p(2,0)});
  expect(canOccupyGridVolume(p(0,0),{volume:body,isBlocked,canEscapeStart})).toBe(false);
 });
 it("checks stationary footprint and map bounds for negative and fractional cells",()=>{
  const isBlocked=(x:number,y:number)=>x<0||y<0||x>=3||y>=3;
  expect(canOccupyGridVolume(p(0,0),{volume:body,isBlocked})).toBe(true);
  expect(canOccupyGridVolume(p(-.4,0),{volume:body,isBlocked})).toBe(false);
  expect(canOccupyGridVolume(p(2.4,2.4),{volume:body,isBlocked})).toBe(false);
 });
 it("limits broadphase before callbacks, validates extents, and supports zero-length motion",()=>{
  let calls=0;
  const isBlocked=()=>{calls++;return false;};
  expect(sweepGridVolume(p(0,0),p(100,100),{volume:body,isBlocked,maxCells:10})).toEqual({kind:"budget"});
  expect(calls).toBe(0);
  expect(()=>sweepGridVolume(p(0,0),p(1,1),{volume:{...body,halfWidth:0},isBlocked})).toThrow(RangeError);
  expect(()=>sweepGridVolume(p(0,0),p(1,1),{volume:{...body,top:NaN},isBlocked})).toThrow(RangeError);
  expect(()=>sweepGridVolume(p(0,0),p(Infinity,0),{volume:body,isBlocked})).toThrow(RangeError);
  expect(()=>sweepGridVolume(p(0,0),p(1,1),{volume:body,isBlocked,maxCells:16385})).toThrow(RangeError);
  expect(()=>sweepGridVolume(p(2**30,0),p(2**30,0),{volume:{...body,halfWidth:2},isBlocked})).toThrow(RangeError);
  expect(sweepGridVolume(p(0,0),p(0,0),{volume:body,isBlocked})).toEqual({kind:"clear"});
  expect(calls).toBe(1);
 });
});
