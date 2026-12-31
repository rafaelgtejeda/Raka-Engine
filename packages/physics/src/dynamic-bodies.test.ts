import {describe,it,expect} from "vitest";
import {DynamicBodyIndex,movingVolumeContact,type DynamicBody} from "./dynamic-bodies";
const pose=(id:string,x:number,y:number,bottom=0,top=1.8,half=.2):DynamicBody=>({id,position:{x,y},volume:{halfWidth:half,halfDepth:half,bottom,top}});
describe("continuous moving bodies",()=>{
 it("detects crossing paths and swaps at their actual common tick time",()=>{
  const a=pose("a",-2,0),b=pose("b",0,-2);
  expect(movingVolumeContact(a,{x:2,y:0},b,{x:0,y:2})).toBeCloseTo(.4);
  expect(movingVolumeContact(a,{x:2,y:0},pose("b",2,0),{x:-2,y:0})).toBeCloseTo(.45);
  expect(movingVolumeContact(a,{x:2,y:0},b,{x:0,y:0})).toBeNull();
 });
 it("keeps different vertical levels separate including touching heights",()=>{
  const a=pose("a",-2,0);
  expect(movingVolumeContact(a,{x:2,y:0},pose("bridge",0,0,1.8,3.6),{x:0,y:0})).toBeNull();
  expect(movingVolumeContact(a,{x:2,y:0},pose("low",0,0,1.79,3.6),{x:0,y:0})).toBeCloseTo(.4);
 });
 it("blocks edge contact and rejects invalid data",()=>{
  expect(movingVolumeContact(pose("a",0,0),{x:2,y:0},pose("b",1,.4),{x:1,y:.4})).toBeCloseTo(.3);
  expect(()=>movingVolumeContact(pose("a",0,0),{x:NaN,y:0},pose("b",1,0),{x:1,y:0})).toThrow();
 });
 it("rejects overlapping starts; permits distinct levels",()=>{
  expect(()=>new DynamicBodyIndex([pose("a",0,0),pose("b",0,0)])).toThrow();
  expect(new DynamicBodyIndex([pose("a",0,0),pose("b",0,0,2,4)]).body("b")?.position).toEqual({x:0,y:0});
 });
 it("reserves accepted trajectories and rejects crossings even with disjoint endpoints",()=>{
  const index=new DynamicBodyIndex([pose("a",-2,0),pose("b",0,-2)]);
  expect(index.tryMove("a",{x:2,y:0})).toEqual({kind:"clear"});
  const result=index.tryMove("b",{x:0,y:2});
  expect(result.kind).toBe("blocked");
  if(result.kind==="blocked"){expect(result.bodyId).toBe("a");expect(result.time).toBeCloseTo(.4);}
  expect(index.body("b")?.position).toEqual({x:0,y:-2});
  expect(()=>index.tryMove("b",{x:0,y:1})).toThrow();
  index.beginStep();
  expect(index.tryMove("b",{x:0,y:2})).toEqual({kind:"clear"});
 });
 it("does not assume an unprocessed body's departure, blocks swaps and permits following",()=>{
  const index=new DynamicBodyIndex([pose("a",0,0),pose("b",1,0)]);
  expect(index.tryMove("a",{x:1,y:0}).kind).toBe("blocked");
  expect(index.tryMove("b",{x:2,y:0}).kind).toBe("clear");
  index.beginStep();
  expect(index.tryMove("b",{x:3,y:0}).kind).toBe("clear");
  expect(index.tryMove("a",{x:1,y:0}).kind).toBe("clear");
 });
 it("uses current poses for path queries and rejects spawn in a reserved trajectory",()=>{
  const index=new DynamicBodyIndex([pose("a",0,0)]);
  expect(index.tryMove("a",{x:3,y:0}).kind).toBe("clear");
  expect(index.canOccupy(pose("probe",1,0))).toBe(true);
  expect(index.canOccupy(pose("probe",3,0))).toBe(false);
  expect(index.canOccupy(pose("a",3,0))).toBe(true);
  expect(index.tryAdd(pose("new",1,0)).kind).toBe("blocked");
  index.beginStep();expect(index.tryAdd(pose("new",1,0)).kind).toBe("clear");
 });
 it("fails closed on budget and reports deterministic earliest ID ties",()=>{
  const index=new DynamicBodyIndex([pose("a",0,0),pose("z",2,.3,0,1.8,.1),pose("b",2,-.3,0,1.8,.1)]);
  const hit=index.tryMove("a",{x:4,y:0});expect(hit.kind).toBe("blocked");
  if(hit.kind==="blocked")expect(hit.bodyId).toBe("b");
  index.beginStep();expect(index.tryMove("a",{x:100000,y:100000}).kind).toBe("budget");
  expect(index.body("a")?.position).toEqual({x:0,y:0});
 });
 it("returns detached copies and never retains mutable input positions",()=>{
  const raw=pose("a",0,0),index=new DynamicBodyIndex([raw]);
  (raw.position as {x:number}).x=5;
  const copy=index.body("a")!;(copy.position as {x:number}).x=7;
  expect(index.body("a")?.position).toEqual({x:0,y:0});
 });
});
