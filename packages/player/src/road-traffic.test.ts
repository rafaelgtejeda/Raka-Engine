import {describe,it,expect} from "vitest";
import {RoadNetwork,type RoadFixture} from "../../world/src/index";
import {demoVehicleCatalog} from "../../vehicle/src/index";
import {WaterSimulation,cellConfig} from "../../water/src/index";
import {movingVolumeContact,type DynamicBody} from "../../physics/src/index";
import {RoadTrafficSession,type RoadLaneSpec,type TrafficEnvironment} from "./road-traffic";
import {advanceSurfaceClimate} from "./surface-climate";
const m=10;
const point=(x:number,y:number)=>({lat:-y*m*180/(Math.PI*6371008.8),lon:x*m*180/(Math.PI*6371008.8)});
const definitions=[
 {id:"east",points:[point(0,5),point(12,5)],highway:"residential",surface:"asphalt" as const,wear:0},
 {id:"south",points:[point(6,0),point(6,10)],highway:"residential",surface:"asphalt" as const,wear:0}
];
const signal:RoadFixture={id:"signal",x:6,y:5,kind:"signal",greenSeconds:4,amberSeconds:2,clearanceSeconds:1,provenance:"manual"};
const lanes:RoadLaneSpec[]=[
 {id:"east",from:{x:1,y:5},to:{x:11,y:5},offsetMeters:1.8,widthMeters:3.2,limitKmh:36},
 {id:"south",from:{x:6,y:1},to:{x:6,y:9},offsetMeters:-1.8,widthMeters:3.2,limitKmh:36}
];
function make(fixtures:readonly RoadFixture[]=[signal],env:TrafficEnvironment={}){
 const roads=new RoadNetwork(definitions,{lat:0,lon:0},m,317,fixtures),traffic=new RoadTrafficSession(roads,demoVehicleCatalog,lanes,env);
 return {roads,traffic};
}
function spawn(t:RoadTrafficSession,id:string,laneId="east",distanceMeters=0,classId="car"){return t.spawn({id,laneId,distanceMeters,classId,occupants:1,cargoKg:0});}
const at=(t:RoadTrafficSession,id:string)=>t.vehicles().find(s=>s.id===id)!;
function advance(t:RoadTrafficSession,roads:RoadNetwork,seconds:number){for(let i=0;i<seconds*4;i++){roads.step({rain:0,sun:0,temperatureC:24},.25);t.step(.25);}}
describe("authored traffic controller",()=>{
 it("rejects invalid geometry, overlapping lanes, occupied spawns and capacity mutation",()=>{
  const {roads,traffic}=make();
  expect(()=>new RoadTrafficSession(roads,demoVehicleCatalog,[{...lanes[0]!,to:{x:10,y:6}}])).toThrow();
  expect(()=>new RoadTrafficSession(roads,demoVehicleCatalog,[...lanes,{...lanes[0]!,id:"overlap"}])).toThrow();
  spawn(traffic,"one");expect(()=>spawn(traffic,"other","east",1)).toThrow();
  expect(()=>traffic.setLoad("one",{occupants:6,cargoKg:0})).toThrow();
  expect(at(traffic,"one").occupants).toBe(1);
 });
 it("accelerates, respects a red or amber stop line and releases on green",()=>{
  const {roads,traffic}=make();spawn(traffic,"car","south",15);
  // South initially red. Freeze shared signal clock while inspecting braking.
  for(let i=0;i<40;i++)traffic.step(.25);
  const stopped=at(traffic,"car");
  expect(stopped.distanceMeters).toBeCloseTo(40-5-2.2-.25);expect(stopped.speedMps).toBe(0);
  roads.infrastructure.step(7); // phase turns green on south.
  for(let i=0;i<8;i++)traffic.step(.25);
  expect(at(traffic,"car").distanceMeters).toBeGreaterThan(stopped.distanceMeters);
  roads.infrastructure.step(4); // amber; car already committed, clear crossing
  for(let i=0;i<40;i++)traffic.step(.25);
  expect(at(traffic,"car").arrived).toBe(true);
 });
 it("maintains following gap and never overlaps at a crossing across ticks",()=>{
  const {roads,traffic}=make();
  spawn(traffic,"lead","east",12);spawn(traffic,"follow","east",0);spawn(traffic,"south","south",12);
  for(let i=0;i<200;i++){
   const before=traffic.vehicles();advance(traffic,roads,.25);const after=traffic.vehicles();
   const lead=at(traffic,"lead"),follow=at(traffic,"follow");
   if(!lead.arrived&&!follow.arrived)expect(lead.distanceMeters-follow.distanceMeters>=5.6-1e-6).toBe(true);
   for(let a=0;a<before.length;a++)for(let b=a+1;b<before.length;b++){
    const p=before[a]!,q=before[b]!;if(p.arrived||q.arrived)continue;
    const p2=after.find(s=>s.id===p.id)!,q2=after.find(s=>s.id===q.id)!;
    expect(movingVolumeContact({id:p.id,position:p,volume:p.volume},p2,{id:q.id,position:q,volume:q.volume},q2)).toBeNull();
   }
  }
  expect(traffic.vehicles().every(s=>s.arrived)).toBe(true);
 });
 it("holds at PARE for the authored dwell and at pedestrian occupation, then releases",()=>{
  let external:DynamicBody[]=[{id:"pedestrian",position:{x:6,y:5},volume:{halfWidth:.03,halfDepth:.03,bottom:0,top:1.8}}];
  const stop:RoadFixture={id:"pare",x:6,y:5,axis:"x",kind:"stop",provenance:"manual"},cross:RoadFixture={id:"cross",x:6,y:5,axis:"x",kind:"crosswalk",provenance:"manual"};
  const {traffic}=make([stop,cross],{externalBodies:()=>external});spawn(traffic,"one","east",25);
  for(let i=0;i<48;i++)traffic.step(.25);
  const stopped=at(traffic,"one");expect(stopped.distanceMeters).toBeCloseTo(50-5-2.2-.25);expect(stopped.reason).toBe("crosswalk");
  external=[];traffic.step(.25);expect(at(traffic,"one").distanceMeters).toBeGreaterThan(stopped.distanceMeters);
  const justStop=make([stop]).traffic;spawn(justStop,"one","east",25);
  let dwell=0;
  for(let i=0;i<60;i++){justStop.step(.25);const v=at(justStop,"one");if(v.speedMps===0&&v.distanceMeters>40&&v.distanceMeters<43)dwell+=.25;}
  expect(dwell>=.75).toBe(true);
 });
 it("keeps a blocked exit free for cross traffic, then releases after reopening",()=>{
  let closed=true;
  const {traffic}=make([],{blocked:(x,y)=>closed&&x===7&&y===5});
  spawn(traffic,"first","east",35);
  for(let i=0;i<32;i++)traffic.step(.25);
  const stopped=at(traffic,"first");
  expect(stopped.distanceMeters).toBeCloseTo(42.55);
  expect(stopped.speedMps).toBe(0);
  expect(stopped.reason).toBe("closure");
  spawn(traffic,"cross","south",20);
  for(let i=0;i<60;i++){
   traffic.step(.25);
   expect(at(traffic,"first").distanceMeters).toBe(stopped.distanceMeters);
  }
  expect(at(traffic,"cross").arrived).toBe(true);
  closed=false;
  for(let i=0;i<60;i++)traffic.step(.25);
  expect(at(traffic,"first").arrived).toBe(true);
 });
 it("uses the full vehicle length when a flooded exit has only one free tile",()=>{
  const water=new WaterSimulation({version:1,preset:"urban",width:13,height:11,cellMeters:m,flowRate:0,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:143},(_,i)=>cellConfig(0,i===5*13+8?.4:0))});
  for(const [classId,expected] of [["bus",39.25],["car",62.55]] as const){
   const {traffic}=make([],{waterAt:(x,y)=>water.cell(x,y)});
   spawn(traffic,"v","east",20,classId);
   for(let i=0;i<80;i++)traffic.step(.25);
   expect(at(traffic,"v").distanceMeters).toBeCloseTo(expected);
   expect(at(traffic,"v").speedMps).toBe(0);
  }
 });
 it("propagates a blocked exit across adjacent gates in reverse travel",()=>{
  const crossing:RoadFixture={id:"zebra",x:5,y:5,axis:"x",kind:"crosswalk",provenance:"manual"};
  const {roads}=make([crossing]);
  const east=lanes[0]!;
  const traffic=new RoadTrafficSession(roads,demoVehicleCatalog,[{...east,id:"west",from:east.to,to:east.from}],
   {blocked:(x,y)=>x===4&&y===5});
  spawn(traffic,"v","west",20);
  for(let i=0;i<50;i++)traffic.step(.25);
  expect(at(traffic,"v").distanceMeters).toBeCloseTo(42.55);
  expect(at(traffic,"v").speedMps).toBe(0);
 });
 it("never backs a committed vehicle up when a closure appears mid-crossing",()=>{
  let closed=false;
  const {traffic}=make([],{blocked:(x,y)=>closed&&x===7&&y===5});
  spawn(traffic,"v","east",42);
  for(let i=0;i<6;i++)traffic.step(.25);
  const entered=at(traffic,"v").distanceMeters;
  expect(entered).toBeGreaterThan(42.55);
  closed=true;
  for(let i=0;i<24;i++)traffic.step(.25);
  expect(at(traffic,"v").distanceMeters).toBeCloseTo(52.55);
  closed=false;
  for(let i=0;i<60;i++)traffic.step(.25);
  expect(at(traffic,"v").arrived).toBe(true);
 });
 it("persistent speed sign limits and road irregularities use authoritative fixtures",()=>{
  const fixtures:RoadFixture[]=[{id:"slow",x:3,y:5,axis:"x",kind:"speed-limit",kmh:18,provenance:"manual"},
   {id:"bump",x:4,y:5,axis:"x",kind:"speed-bump",lengthMeters:3,heightMeters:.1,provenance:"manual"}];
  const {traffic}=make(fixtures);spawn(traffic,"one");
  let sawBump=false;
  for(let i=0;i<200;i++){traffic.step(.25);const v=at(traffic,"one");
   if(v.distanceMeters>20&&!v.arrived)expect(v.speedMps<=5+1e-6).toBe(true);
   if(Math.abs(v.verticalAcceleration)>0)sawBump=true;
  }
  expect(sawBump).toBe(true);
 });
 it("shares climate and water, stops before closure and recovers when reopened",()=>{
  const water=new WaterSimulation({version:1,preset:"urban",width:13,height:11,cellMeters:m,flowRate:0,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:143},()=>cellConfig(0,0))});
  let closed=true;
  const {roads,traffic}=make([],{waterAt:(x,y)=>water.cell(x,y),blocked:(x,y)=>closed&&x===4&&y===5});
  spawn(traffic,"one");
  advanceSurfaceClimate(roads,water,{rain:1,sun:0,temperatureC:20},30);
  for(let i=0;i<80;i++)traffic.step(.25);
  const stopped=at(traffic,"one");expect(stopped.distanceMeters).toBeCloseTo(30-5-2.2-.25);expect(stopped.speedMps).toBe(0);
  expect(stopped.grip).toBeLessThan(1);
  closed=false;for(let i=0;i<12;i++)traffic.step(.25);
  expect(at(traffic,"one").distanceMeters).toBeGreaterThan(stopped.distanceMeters);
  expect(Math.abs(water.ledger().error)).toBeLessThan(1e-6);
 });
});

import {prepareGeoWorld,exportGeoWorldProject} from "../../world/src/index";
import {GeoWorldSession} from "./geoworld";
describe("GeoWorld road traffic lifecycle",()=>{
 it("reuses the runtime ECS and climate, and disposes only after valid replacement",()=>{
  const source=JSON.stringify({type:"FeatureCollection",features:[{type:"Feature",id:"base",properties:{highway:"residential",surface:"asphalt"},geometry:{type:"LineString",coordinates:[[0,0],[point(12,0).lon,0]]}}]});
  const json=exportGeoWorldProject(prepareGeoWorld(source,{origin:{lat:0,lon:0},metersPerTile:10,chunkSize:4,seed:7,defaultSurface:"asphalt",wear:0}));
  const s=new GeoWorldSession();s.replaceJSON(json);
  const traffic=s.enableRoadTraffic(demoVehicleCatalog,[{...lanes[0]!,from:{x:1,y:0},to:{x:11,y:0}}]);
  expect(traffic.world).toBe(s.runtime.world);expect(s.roadTraffic()).toBe(traffic);
  spawn(traffic,"one");
  s.advanceClimate({rain:1,sun:0,temperatureC:24},30);traffic.step(.25);
  expect(at(traffic,"one").grip).toBeLessThan(1);
  expect(()=>s.replaceJSON("{}")).toThrow();expect(s.roadTraffic()).toBe(traffic);
  s.replaceJSON(json);expect(traffic.vehicles().length).toBe(0);expect(s.roadTraffic()).toBeNull();
  const next=s.enableRoadTraffic(demoVehicleCatalog,[{...lanes[0]!,from:{x:1,y:0},to:{x:11,y:0}}]);spawn(next,"next");s.clear();
  expect(next.vehicles().length).toBe(0);expect(s.roadTraffic()).toBeNull();
 });
 it("closes a lane for actual water depth, not only a manual obstruction",()=>{
  const water=new WaterSimulation({version:1,preset:"urban",width:13,height:11,cellMeters:m,flowRate:0,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:143},(_,i)=>cellConfig(0,i===5*13+4?.4:0))});
  const {traffic}=make([],{waterAt:(x,y)=>water.cell(x,y)});
  spawn(traffic,"one");for(let i=0;i<80;i++)traffic.step(.25);
  expect(at(traffic,"one").reason).toBe("closure");expect(at(traffic,"one").distanceMeters).toBeCloseTo(22.55);
 });
});
