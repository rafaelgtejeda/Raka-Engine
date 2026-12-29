import {describe,it,expect} from "vitest";
import {DISASTER_KINDS,DisasterDirector,MAX_EVENTS,validateDisasterPlan,type DisasterKind} from "./index";
const w=12,h=10,terrain=Array.from({length:w*h},(_,i)=>({elevation:(i%w)*.4,fuel:.8,sea:i%w===0}));
const make=()=>new DisasterDirector(w,h,terrain);
const advance=(d:DisasterDirector,seconds:number,depth=new Float64Array(w*h))=>{for(let i=0;i<seconds*4;i++)d.step(depth);};
const exchange=(d:DisasterDirector)=>{const a=new Float64Array(w*h);d.writeWaterExchange(a);return a;};
describe("deterministic disaster director",()=>{
 it("has eleven distinct, bounded hazard models",()=>{
  for(const kind of DISASTER_KINDS){
   const d=make();d.schedule({kind,x:kind==="tsunami"?0:5,y:5,radius:5,intensity:1,duration:20,cascade:false});advance(d,6);
   const cell=d.cell(kind==="tsunami"?0:5,5)!;
   expect(Object.values(cell).every(Number.isFinite),kind).toBe(true);
   const c=d.climate(),ex=exchange(d);
   switch(kind){
    case "flood":expect(c.rain).toBeGreaterThan(.5);expect(ex.some(x=>x>0)).toBe(true);break;
    case "tsunami":expect(ex[5*w]).toBeGreaterThan(0);expect(ex[5*w+1]).toBe(0);break;
    case "hurricane":expect(c.wind).toBeGreaterThan(.5);expect(c.rain).toBeGreaterThan(.5);break;
    case "tornado":expect(cell.wind).toBeGreaterThan(.5);expect(cell.debris).toBeGreaterThan(0);break;
    case "earthquake":expect(cell.shake).toBeGreaterThan(.5);expect(cell.damageRate).toBeGreaterThan(0);break;
    case "volcano":expect(cell.heat).toBeGreaterThan(.5);expect(cell.debris).toBeGreaterThan(0);break;
    case "wildfire":expect(cell.fire).toBeGreaterThan(.1);expect(cell.fuel).toBeLessThan(.8);break;
    case "landslide":expect(cell.debris).toBeGreaterThan(.1);break;
    case "drought":expect(ex.some(x=>x<0)).toBe(true);expect(c.temperatureC).toBeGreaterThan(24);break;
    case "blizzard":expect(c.snow).toBeGreaterThan(.5);expect(cell.ice).toBeGreaterThan(0);break;
    case "hail":expect(c.hail).toBeGreaterThan(.5);expect(cell.damageRate).toBeGreaterThan(0);break;
   }
  }
 });
 it("emits deterministic start, end and bounded cascading effects",()=>{
  const a=make(),b=make(),events:string[]=[],other:string[]=[];
  for(const [d,list] of [[a,events],[b,other]] as const){
   d.events.on("started",e=>list.push("start:"+e.kind));d.events.on("ended",e=>list.push("end:"+e.kind));d.events.on("chained",e=>list.push("chain:"+e.kind));
   d.schedule({kind:"earthquake",x:1,y:5,radius:4,intensity:1,duration:4,delay:.5});advance(d,10);
  }
  expect(events).toEqual(other);expect(events).toContain("chain:tsunami");expect(events).toContain("end:tsunami");expect(a.pendingCount).toBe(0);
  expect(a.cell(1,5)).toEqual(b.cell(1,5));expect(a.climate()).toEqual(b.climate());
 });
 it("does not generate inland tsunamis or slides on flat terrain",()=>{
  const d=new DisasterDirector(4,4,Array.from({length:16},()=>({elevation:0,fuel:0,sea:false})));let chain=0;d.events.on("chained",()=>chain++);
  d.schedule({kind:"earthquake",x:1,y:1,radius:3,intensity:1,duration:2});for(let i=0;i<20;i++)d.step(new Float64Array(16));expect(chain).toBe(0);
 });
 it("allows terrain-driven inland landslide and hurricane flood chains",()=>{
  const d=make(),chains:DisasterKind[]=[];d.events.on("chained",e=>chains.push(e.kind));
  d.schedule({kind:"earthquake",x:9,y:5,radius:2,intensity:1,duration:5});d.schedule({kind:"hurricane",x:2,y:5,radius:2,intensity:1,duration:5});advance(d,2);
  expect(chains).toContain("landslide");expect(chains).toContain("flood");
 });
 it("water suppresses fire and recovery does not clear active debris",()=>{
  const dry=make(),wet=make();for(const d of [dry,wet])d.schedule({kind:"wildfire",x:5,y:5,radius:4,intensity:1,duration:8});
  advance(dry,4);advance(wet,4,new Float64Array(w*h).fill(.2));expect(wet.cell(5,5)!.fire).toBeLessThan(dry.cell(5,5)!.fire);
  const d=make();d.schedule({kind:"landslide",x:5,y:5,radius:4,intensity:1,duration:10});advance(d,8);
  const before=d.cell(5,5)!.debris;d.recover(20);expect(d.cell(5,5)!.debris).toBe(before);
  advance(d,4);const after=d.cell(5,5)!.debris;d.recover(20);expect(d.cell(5,5)!.debris).toBeLessThan(after);
 });
 it("validates plans atomically and enforces event budget and fixed time",()=>{
  const d=make(),e={kind:"flood",x:5,y:5,radius:5,intensity:.7,duration:5};
  const plan={format:"raka-disaster-plan",version:1,events:[e,{...e,x:999}]};expect(()=>d.schedulePlan(plan)).toThrow();expect(d.pendingCount).toBe(0);
  expect(()=>validateDisasterPlan({format:"raka-disaster-plan",version:9,events:[e]},w,h)).toThrow();
  d.schedulePlan({...plan,events:Array.from({length:MAX_EVENTS},()=>e)});expect(d.pendingCount).toBe(MAX_EVENTS);
  expect(()=>d.schedulePlan({...plan,events:[e]})).toThrow();expect(d.pendingCount).toBe(MAX_EVENTS);
  expect(()=>d.step(new Float64Array(w*h).fill(NaN))).toThrow();expect(d.elapsedSeconds).toBe(0);
 });
 it("bounds work and memory under 4096 cells and 8 simultaneous events",()=>{
  const n=4096,d=new DisasterDirector(64,64,Array.from({length:n},(_,i)=>({elevation:i%64*.1,fuel:.6,sea:i%64===0}))),depth=new Float64Array(n),timings:number[]=[];
  for(let i=0;i<MAX_EVENTS;i++)d.schedule({kind:DISASTER_KINDS[i]!,x:32,y:32,radius:64,intensity:1,duration:12,cascade:false});
  for(let i=0;i<40;i++){const t=performance.now();d.step(depth);timings.push(performance.now()-t);}
  const result=new Float64Array(n);d.writeWaterExchange(result);expect(result.every(v=>Number.isFinite(v)&&Math.abs(v)<=.5)).toBe(true);
  const sorted=timings.slice(8).sort((a,b)=>a-b);console.info("Disaster director 4096 cells × 8 events, CPU step diagnostic ms",{p50:sorted[Math.floor(sorted.length*.5)],p95:sorted[Math.floor(sorted.length*.95)]});
 });
});

it("lava follows low terrain and cools faster in water",()=>{
 const a=make(),b=make(),e={kind:"volcano" as const,x:8,y:5,radius:2,intensity:1,duration:16};
 a.schedule(e);b.schedule(e);advance(a,8);advance(b,8,new Float64Array(w*h).fill(.2));
 expect(a.cell(7,5)!.lava).toBeGreaterThan(0);expect(a.cell(8,5)!.lava).toBeGreaterThan(b.cell(8,5)!.lava);
 expect(b.cell(8,5)!.debris).toBeGreaterThan(0);
});

it("defers immutable notifications, isolates observer failures and rejects recursive stepping",()=>{
 const d=make(),seen:number[]=[];
 d.events.on("started",()=>{d.step(new Float64Array(w*h));});
 d.events.on("started",e=>{expect(Object.isFrozen(e)).toBe(true);seen.push(e.id);});
 const id=d.schedule({kind:"flood",x:2,y:2,radius:2,intensity:.6,duration:2});
 d.step(new Float64Array(w*h),"deferred");
 expect(seen).toEqual([]);expect(d.elapsedSeconds).toBe(.25);
 expect(()=>d.step(new Float64Array(w*h))).toThrow();
 d.flushNotifications();expect(seen).toEqual([id]);
 expect(d.notificationDiagnostics()).toMatchObject({failures:1,last:{id,notice:"started"}});
 d.step(new Float64Array(w*h));expect(d.elapsedSeconds).toBe(.5);
});
