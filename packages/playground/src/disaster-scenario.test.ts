import {describe,expect,it} from "vitest";
import {movingVolumeContact} from "../../physics/src/index";
import {createDisasterScenario} from "./disaster-scenario";
describe("integrated disaster scenario",()=>{
 it("flood feeds authoritative water, climate, local roads and evacuation without losing volume",()=>{
  const {world}=createDisasterScenario(),initial=world.water.ledger().stored;
  world.schedule({kind:"flood",x:6,y:6,radius:6,intensity:1,duration:24});
  world.advance(10);
  const ledger=world.water.ledger(),surface=world.surfaceAt(6,6)!;
  expect(ledger.surfaceInflow).toBeGreaterThan(0);expect(ledger.stored).toBeGreaterThan(initial);expect(Math.abs(ledger.error)).toBeLessThan(1e-6);
  expect(world.climate().rain).toBeGreaterThan(.5);expect(surface.water.depth).toBeGreaterThan(.1);
  expect(surface.road!.grip).toBeLessThan(1);expect(surface.speedFactor).toBeLessThan(1);
  expect(world.citizens().some(c=>c.state!=="idle")).toBe(true);
 });
 it("quake damages buildings, avoids blocked paths and permits safe recovery",()=>{
  const {world}=createDisasterScenario();
  world.schedule({kind:"earthquake",x:7,y:6,radius:5,intensity:1,duration:12,cascade:false});
  world.advance(10);expect(world.buildings().some(b=>b.health<.95)).toBe(true);
  world.advance(10);const before=world.buildings().map(b=>b.health);world.recover(20);const after=world.buildings().map(b=>b.health);
  expect(after.some((v,i)=>v>before[i]!)).toBe(true);
  for(const c of world.citizens())expect(Number.isFinite(c.x)&&Number.isFinite(c.y)).toBe(true);
  expect(world.citizens().some(c=>c.state==="sheltered"||c.state==="evacuating")).toBe(true);
 });
 it("coastal surge and drought use external exchanges with correct ledger",()=>{
  const {world}=createDisasterScenario();
  world.schedule({kind:"tsunami",x:1,y:6,radius:5,intensity:1,duration:15});world.advance(10);
  const surge=world.water.ledger();expect(surge.surfaceInflow).toBeGreaterThan(0);
  world.schedule({kind:"drought",x:1,y:6,radius:5,intensity:1,duration:10});world.advance(10);
  const ending=world.water.ledger();expect(ending.surfaceOutflow).toBeGreaterThan(0);expect(Math.abs(ending.error)).toBeLessThan(1e-6);
 });
});

it("never enters a newly hazardous cell during the integrated evacuation step",()=>{
 const {world}=createDisasterScenario();
 world.schedule({kind:"flood",x:6,y:6,radius:6,intensity:1,duration:24});
 let transitions=0;
 for(let step=0;step<80;step++){
  const previous=new Map(world.citizens().map(c=>[c.id,{x:Math.round(c.x),y:Math.round(c.y)}]));
  world.advance(.25);
  for(const c of world.citizens()){
   const before=previous.get(c.id)!,x=Math.round(c.x),y=Math.round(c.y);
   if(x===before.x&&y===before.y)continue;
   transitions++;
   expect(world.surfaceAt(x,y)?.blocked).toBe(false);
  }
 }
 expect(transitions).toBeGreaterThan(0);
});

it("preserves the six-agent Studio/Playground flood acceptance scenario",()=>{
 const {world}=createDisasterScenario();
 world.schedule({kind:"flood",x:6,y:6,radius:6,intensity:.85,duration:24,delay:0,cascade:true});
 world.advance(5);world.advance(5);
 expect(world.citizens().filter(c=>c.state==="sheltered")).toHaveLength(6);
 expect(world.citizens().filter(c=>c.state==="stranded")).toHaveLength(0);
});


it("keeps every pair of physical citizens disjoint throughout each flood tick",()=>{
 const {world}=createDisasterScenario(),volume={halfWidth:.03,halfDepth:.03,bottom:0,top:1.8};
 world.schedule({kind:"flood",x:6,y:6,radius:6,intensity:.85,duration:24,delay:0,cascade:true});
 let pairs=0;
 for(let tick=0;tick<40;tick++){
  const before=world.citizens();world.advance(.25);const after=world.citizens();
  for(let i=0;i<before.length;i++)for(let j=i+1;j<before.length;j++){
   const a=before[i]!,b=before[j]!,aEnd=after[i]!,bEnd=after[j]!;
   // Entry into the shelter happens after the reserved movement; interior
   // occupants are not exterior bodies. Include all actual exterior paths.
   if(a.insideShelter||b.insideShelter)continue;
   pairs++;
   expect(movingVolumeContact({id:a.id,position:a,volume},aEnd,{id:b.id,position:b,volume},bEnd)).toBeNull();
  }
 }
 expect(pairs).toBeGreaterThan(100);
 expect(world.citizenOccupancy()).toMatchObject({outside:0,inside:6,budgetRejects:0});
});
