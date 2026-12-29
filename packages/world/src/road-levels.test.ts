import {describe,it,expect} from "vitest";
import {LevelRoadNetwork,type LevelRoadConfig} from "./road-levels";
const n=(id:string,x:number,y:number,z:number)=>({id,x,y,z});
const config:LevelRoadConfig={nodes:[n("west",-40,0,0),n("east",40,0,0),n("north",0,-40,6),n("south",0,40,6),n("ramp-bottom",0,-80,0),n("t-west",-40,0,-6),n("t-east",40,0,-6)],segments:[
 {id:"ground",from:"west",to:"east",kind:"ground",width:8,surface:"asphalt"},
 {id:"viaduct",from:"north",to:"south",kind:"viaduct",width:8,surface:"asphalt",deckThickness:.8},
 {id:"ramp",from:"ramp-bottom",to:"north",kind:"ramp",width:8,surface:"asphalt",oneWay:true},
 {id:"tunnel",from:"t-west",to:"t-east",kind:"tunnel",width:8,surface:"asphalt",clearance:4.5}
]};
describe("multilevel road network",()=>{
 it("keeps stacked footprints independent; computes the deck underside clearance",()=>{
  const g=new LevelRoadNetwork(config),at=g.at(0,0);
  expect(at.map(s=>[s.id,s.z])).toEqual([["tunnel",-6],["ground",0],["viaduct",6]]);
  expect(at[1]!.headroom).toBeCloseTo(5.2);expect(at[0]!.headroom).toBe(4.5);
  expect(g.route("west","south")).toBeNull();expect(g.route("t-west","east")).toBeNull();
  expect(g.at(30,30)).toEqual([]);
 });
 it("connects only explicit ramp endpoints and preserves directionality",()=>{
  const g=new LevelRoadNetwork(config),route=g.route("ramp-bottom","south")!;
  expect(route.map(s=>s.id)).toEqual(["ramp","viaduct"]);
  expect(g.sample("ramp",route[0]!.length/2)?.z).toBeCloseTo(3);
  expect(g.sample("ramp",route[0]!.length)?.headroom).toBe(Infinity);
  expect(g.route("south","ramp-bottom")).toBeNull();
 });
 it("updates bridge and ground from climate without directly raining inside a tunnel",()=>{
  const g=new LevelRoadNetwork(config);g.step({rain:1,sun:0,temperatureC:20},60);
  expect(g.sample("ground",40)?.condition.wetness).toBe(.5);
  expect(g.sample("viaduct",40)?.condition.wetness).toBe(.5);
  expect(g.sample("tunnel",40)?.condition.wetness).toBe(0);
 });
 it("rejects disconnected references, impossible grades, missing clearance and duplicate ids",()=>{
  expect(()=>new LevelRoadNetwork({...config,segments:[{...config.segments[0],to:"missing"}]})).toThrow();
  expect(()=>new LevelRoadNetwork({...config,nodes:[...config.nodes,config.nodes[0]]})).toThrow();
  expect(()=>new LevelRoadNetwork({...config,segments:[{...config.segments[3],clearance:undefined}]})).toThrow();
  expect(()=>new LevelRoadNetwork({...config,nodes:[n("a",0,0,0),n("b",1,0,10)],segments:[{id:"x",from:"a",to:"b",width:2,kind:"ramp",surface:"asphalt"}]})).toThrow();
 });
 it("supports author-defined one-way roundabout links without automatic crossing turns",()=>{
  const g=new LevelRoadNetwork({nodes:[n("a",0,0,0),n("b",10,0,0),n("c",10,10,0),n("d",0,10,0)],segments:[["a","b"],["b","c"],["c","d"],["d","a"]].map(([from,to],i)=>({id:"s"+i,from,to,kind:"ground",width:4,surface:"asphalt",oneWay:true}))});
  expect(g.route("a","d")?.map(x=>x.id)).toEqual(["s0","s1","s2"]);
 });
});
