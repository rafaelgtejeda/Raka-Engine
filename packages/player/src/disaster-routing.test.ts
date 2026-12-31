import {it,expect} from "vitest";
import {WaterSimulation,cellConfig} from "../../water/src/index";
import {RoadNetwork} from "../../world/src/index";
import {DisasterWorldSession} from "./disaster-world";

it("evacuation avoids a passable but flooded corridor using the shared hydraulic state",()=>{
 const width=5,height=3,meters=10;
 const cells=Array.from({length:width*height},(_,i)=>{
  const x=i%width,y=Math.floor(i/width),depth=y===1?(x===0?.09:x<4?.25:0):0;
  return cellConfig(-depth,depth);
 });
 const water=new WaterSimulation({version:1,preset:"urban",width,height,cellMeters:meters,flowRate:0,tideAmplitude:0,tidePeriod:120,cells});
 const roads=new RoadNetwork([],{lat:0,lon:0},meters,317);
 const world=new DisasterWorldSession(water,roads,{citizens:[{id:"agent",x:0,y:1}],shelters:[{x:4,y:1}]});
 expect(world.surfaceAt(1,1)?.blocked).toBe(false);
 world.advance(.25,{rain:0,sun:0,temperatureC:24});
 const agent=world.citizens()[0]!;
 expect(agent.state).toBe("evacuating");expect(agent.x).toBe(0);expect(agent.y).not.toBe(1);
 world.advance(5,{rain:0,sun:0,temperatureC:24});
 expect(world.citizens()[0]).toMatchObject({x:4,y:1,state:"sheltered"});
 expect(Math.abs(water.ledger().error)).toBeLessThan(1e-6);
});

it("validates actual metric footprint against buildings at spawn and shelter",()=>{
 const make=(wide:boolean)=>{
  const width=5,height=3,meters=1,cells=Array.from({length:width*height},()=>cellConfig(0,0));
  const water=new WaterSimulation({version:1,preset:"urban",width,height,cellMeters:meters,flowRate:0,tideAmplitude:0,tidePeriod:120,cells});
  const roads=new RoadNetwork([],{lat:0,lon:0},meters,317);
  return new DisasterWorldSession(water,roads,{
   buildings:[{id:"wall",x:2,y:1,width:1,height:1}],
   citizens:[{id:"agent",x:1,y:1}],shelters:[{x:3,y:1}],
   citizenFootprintMeters:{width:wide?1.2:.6,depth:.6,height:1.8}
  });
 };
 expect(make(false).citizens()).toHaveLength(1);
 expect(()=>make(true)).toThrow(RangeError);
});

function crowdWorld(citizens:readonly {id:string;x:number;y:number}[],shelters:readonly {x:number;y:number}[],width=9){
 const height=3,meters=1;
 const cells=Array.from({length:width*height},(_,i)=>cellConfig(0,i===width||i===width+1?.09:0));
 const water=new WaterSimulation({version:1,preset:"urban",width,height,cellMeters:meters,flowRate:0,tideAmplitude:0,tidePeriod:120,cells});
 return new DisasterWorldSession(water,new RoadNetwork([],{lat:0,lon:0},meters,317),{
  citizenFootprintMeters:{width:.6,depth:.6,height:1.8},citizens,shelters
 });
}
it("rejects an overlapping physical spawn without affecting legacy point sessions",()=>{
 expect(()=>crowdWorld([{id:"a",x:0,y:1},{id:"b",x:0,y:1}],[{x:3,y:1}])).toThrow();
 const water=new WaterSimulation({version:1,preset:"urban",width:3,height:3,cellMeters:1,flowRate:0,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:9},()=>cellConfig(0,0))});
 const legacy=new DisasterWorldSession(water,new RoadNetwork([],{lat:0,lon:0},1,317),{
  citizens:[{id:"a",x:0,y:1},{id:"b",x:0,y:1}],shelters:[{x:2,y:1}]
 });
 expect(legacy.citizens()).toHaveLength(2);expect(legacy.citizenOccupancy().enabled).toBe(false);
});
it("routes around stationary physical bodies rather than walking through their cell",()=>{
 const world=crowdWorld([{id:"a",x:0,y:1},{id:"b",x:1,y:1}],[{x:4,y:1}]);
 // Second citizen is wet too, but its first planned movement may be delayed;
 // the initial A* for a must use b's actual footprint.
 world.advance(.25,{rain:0,sun:0,temperatureC:24});
 expect(world.citizens()[0]!.x).toBe(0);
 expect(world.citizens()[0]!.y===1).toBe(false);
});
it("accounts for multiple interior occupants and queues their exit when a shelter becomes unsafe",()=>{
 const world=crowdWorld([{id:"a",x:0,y:1},{id:"b",x:1,y:1}],[{x:3,y:1},{x:8,y:1}]);
 world.advance(5,{rain:0,sun:0,temperatureC:24});
 expect(world.citizenOccupancy()).toMatchObject({outside:0,inside:2,waitingExit:0});
 expect(world.citizens().every(a=>a.state==="sheltered"&&a.insideShelter&&a.x===3)).toBe(true);
 world.schedule({kind:"earthquake",x:3,y:1,radius:1,intensity:1,duration:4,cascade:false});
 world.advance(.25,{rain:0,sun:0,temperatureC:24});
 expect(world.citizenOccupancy()).toMatchObject({outside:1,inside:1,waitingExit:1,bodyConflicts:1});
 for(let i=0;i<24;i++){
  world.advance(.25,{rain:0,sun:0,temperatureC:24});
  const outside=world.citizens().filter(a=>!a.insideShelter);
  if(outside.length===2)expect(Math.abs(outside[0]!.x-outside[1]!.x)>.6||Math.abs(outside[0]!.y-outside[1]!.y)>.6).toBe(true);
 }
 expect(world.citizenOccupancy()).toMatchObject({outside:0,inside:2,waitingExit:0,budgetRejects:0});
 expect(world.citizens().every(a=>a.state==="sheltered"&&a.x===8)).toBe(true);
});
