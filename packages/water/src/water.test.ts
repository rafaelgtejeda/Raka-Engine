import {describe,expect,it} from "vitest";
import {WaterSimulation,createWaterPreset,validateWaterConfig,cellConfig,waterMovementFactor,tileWaterStyle,WaterRipples,type WaterConfig} from "./index";
const dry={rainMmHour:0,evaporationMmHour:0};
const config=(cells:WaterConfig["cells"],changes:Partial<WaterConfig>={}):WaterConfig=>({version:1,preset:"urban",width:2,height:2,cellMeters:1,flowRate:.5,tideAmplitude:0,tidePeriod:120,cells,...changes});
describe("conservative water",()=>{
 it("flows downhill, preserves total volume and never creates negative depths",()=>{const sim=new WaterSimulation(config([cellConfig(1,1),cellConfig(0),cellConfig(0),cellConfig(-1)]));sim.advance(3,dry);expect(sim.cell(1,1)!.depth).toBeGreaterThan(0);expect(sim.cell(0,0)!.depth).toBeLessThan(1);expect(sim.ledger().stored).toBeCloseTo(1,8);expect(sim.ledger().error).toBeCloseTo(0,8);});
 it("does not flow when heads match",()=>{const sim=new WaterSimulation(config([cellConfig(1,1),cellConfig(0,2),cellConfig(0,2),cellConfig(-1,3)]));sim.advance(10,dry);expect(sim.cell(0,0)!.depth).toBe(1);expect(sim.cell(1,1)!.depth).toBe(3);});
 it("uses cubic metres and mm/hour rainfall",()=>{const sim=new WaterSimulation(config(Array.from({length:4},()=>cellConfig()),{flowRate:0,cellMeters:2}));sim.advance(10,{rainMmHour:360,evaporationMmHour:0});expect(sim.cell(0,0)!.depth).toBeCloseTo(.001,9);expect(sim.ledger().rain).toBeCloseTo(.016,9);expect(sim.ledger().error).toBeCloseTo(0,9);});
 it("accounts for drains, infiltration, evaporation and wet sand drying",()=>{const sim=new WaterSimulation(config(Array.from({length:4},()=>cellConfig(0,.002,{infiltration:100,drain:1})),{flowRate:0}));sim.advance(10,{rainMmHour:0,evaporationMmHour:20});const l=sim.ledger();expect(l.drained).toBeGreaterThan(0);expect(l.infiltrated).toBeGreaterThan(0);expect(l.evaporated).toBeGreaterThan(0);expect(l.stored).toBe(0);expect(l.error).toBeCloseTo(0,8);expect(sim.cell(0,0)!.wetness).toBeLessThan(1);expect(sim.cell(0,0)!.wetness).toBeGreaterThan(0);});
 it("tracks open sea boundary exchange, tides and recession",()=>{const sim=new WaterSimulation(createWaterPreset("beach"));for(let i=0;i<3;i++)sim.advance(10,dry);expect(sim.tideMeters).toBeCloseTo(.42,7);expect(sim.ledger().inflow).toBeGreaterThan(0);for(let i=0;i<6;i++)sim.advance(10,dry);expect(sim.tideMeters).toBeCloseTo(-.42,7);expect(sim.ledger().outflow).toBeGreaterThan(0);expect(sim.ledger().error).toBeCloseTo(0,7);});
 it("river has measurable directional current and outlet exchange",()=>{const sim=new WaterSimulation(createWaterPreset("river"));sim.advance(10,dry);expect(sim.renderField().filter((n,i)=>i%4===3&&n>0).length).toBeGreaterThan(10);expect(sim.ledger().inflow+sim.ledger().outflow).toBeGreaterThan(0);expect(sim.ledger().error).toBeCloseTo(0,7);});
 it("lake is initially an equilibrium and detects shoreline",()=>{const sim=new WaterSimulation(createWaterPreset("lake"));const initial=sim.ledger().stored;sim.advance(10,dry);expect(sim.ledger().stored).toBeCloseTo(initial,8);expect(sim.cell(8,6)!.depth).toBeGreaterThan(1);expect(Array.from({length:sim.width*sim.height},(_,i)=>sim.cell(i%sim.width,Math.floor(i/sim.width))!).some(c=>c.shore)).toBe(true);});
 it("rain collects in urban basin and drains",()=>{const sim=new WaterSimulation(createWaterPreset("urban"));for(let i=0;i<20;i++)sim.advance(10,{rainMmHour:500,evaporationMmHour:0});expect(sim.cell(1,5)!.depth).toBeGreaterThan(sim.cell(7,0)!.depth);expect(sim.ledger().drained).toBeGreaterThan(0);expect(sim.ledger().error).toBeCloseTo(0,7);});
 it("limits storage and accounts for overflow",()=>{const sim=new WaterSimulation(config(Array.from({length:4},()=>cellConfig(0,20)),{flowRate:0}));sim.advance(10,{rainMmHour:500,evaporationMmHour:0});expect(sim.ledger().stored).toBeCloseTo(80,8);expect(sim.ledger().overflow).toBeGreaterThan(0);expect(sim.ledger().error).toBeCloseTo(0,8);});
 it("deterministic for identical substeps and isolates config",()=>{const c=createWaterPreset("beach");const a=new WaterSimulation(c),b=new WaterSimulation(c);a.advance(1,dry);for(let i=0;i<4;i++)b.advance(.25,dry);expect(a.renderField()).toEqual(b.renderField());c.cells[0]!.depth=0;expect(a.config().cells[0]!.depth).toBeGreaterThan(0);});
 it("rejects malformed configurations and invalid steps before mutation",()=>{const c=createWaterPreset("lake");for(const invalid of [null,{...c,width:1000},{...c,cells:[]},{...c,cells:c.cells.map(v=>({...v,depth:NaN}))},{...c,tidePeriod:0}])expect(()=>validateWaterConfig(invalid)).toThrow();const sim=new WaterSimulation(c);expect(()=>sim.advance(11,dry)).toThrow();expect(()=>sim.advance(1,{rainMmHour:-1,evaporationMmHour:0})).toThrow();expect(sim.elapsedSeconds).toBe(0);});
 it("bounds wetness movement and effects, ripple lifetime and count",()=>{const s=new WaterSimulation(createWaterPreset("beach"));const style=tileWaterStyle(s.cell(0,0)!,1,.8,1,"beach");expect(style.alpha).toBeLessThanOrEqual(1);expect(style.glint).toBeGreaterThanOrEqual(0);expect(waterMovementFactor(0)).toBe(1);expect(waterMovementFactor(4)).toBe(.15);const r=new WaterRipples();for(let i=0;i<10;i++)r.add(1,1,i*.1);expect(r.active(1).length).toBe(8);expect(r.active(5)).toEqual([]);});
});

describe("bounded shallow-water hydraulics",()=>{
 it("uses terrain crest and never leaks through higher dry cells",()=>{
   const sim=new WaterSimulation(config([cellConfig(0,.4),cellConfig(1),cellConfig(1),cellConfig(2)]));
   sim.advance(10,dry);expect(sim.cell(0,0)!.depth).toBe(.4);expect(sim.cell(1,0)!.depth).toBe(0);
 });
 it("uses surface resistance and maintains backward compatibility",()=>{
   const scenario=(roughness:number)=>config([cellConfig(.02,.012,{roughness}),cellConfig(0,0,{roughness}),cellConfig(1),cellConfig(1)],{cellMeters:10,flowRate:.5});
   const smooth=new WaterSimulation(scenario(.015)),rough=new WaterSimulation(scenario(.15));
   smooth.advance(.25,dry);rough.advance(.25,dry);
   expect(smooth.cell(1,0)!.depth).toBeGreaterThan(rough.cell(1,0)!.depth*2);
   expect(smooth.ledger().error).toBeCloseTo(0,8);expect(rough.ledger().error).toBeCloseTo(0,8);
   const legacy=scenario(.035);legacy.cells=legacy.cells.map(({roughness,...c})=>c);
   expect(validateWaterConfig(legacy).cells.every(c=>c.roughness===.035)).toBe(true);
   expect(()=>validateWaterConfig(scenario(0))).toThrow();
 });
 it("keeps bounded, finite depths and mass under mixed 64x64 load",()=>{
   const width=64,height=64,sim=new WaterSimulation(config(Array.from({length:width*height},(_,i)=>cellConfig((i%width)*.05+(i%7)*.025,i%13===0?1:0,{roughness:.025+(i%5)*.025,infiltration:i%11===0?10:0,drain:i%17===0?2:0})),{width,height,cellMeters:2,flowRate:2}));
   const buffer=sim.renderField();const timings:number[]=[];
   for(let i=0;i<160;i++){
     const start=performance.now();sim.advance(.25,{rainMmHour:500,evaporationMmHour:2});timings.push(performance.now()-start);
   }
   expect(sim.renderField(buffer)).toBe(buffer);
   expect(buffer.every(Number.isFinite)).toBe(true);
   for(let i=0;i<buffer.length;i+=4){expect(buffer[i]).toBeGreaterThanOrEqual(0);expect(buffer[i]).toBeLessThanOrEqual(20);}
   expect(Math.abs(sim.ledger().error)).toBeLessThan(1e-6);
   const sorted=timings.slice(20).sort((a,b)=>a-b);
   console.info("Water 4096 cells, CPU step ms (diagnostic, not a device SLA)",{p50:sorted[Math.floor(sorted.length*.5)],p95:sorted[Math.floor(sorted.length*.95)]});
 });
});

it("conserves explicit disaster source and sink, including overflow, and rejects invalid fields atomically",()=>{
 const sim=new WaterSimulation(config([cellConfig(0,19),cellConfig(0,1),cellConfig(0,.1),cellConfig()]));sim.applySurfaceExchange(new Float64Array([2,-3,-.05,.2]));
 const l=sim.ledger();expect(l.surfaceInflow).toBeCloseTo(2.2,9);expect(l.surfaceOutflow).toBeCloseTo(1.05,9);expect(l.overflow).toBe(1);expect(l.error).toBeCloseTo(0,9);
 const before=sim.renderField();expect(()=>sim.applySurfaceExchange(new Float64Array([1,0,NaN,0]))).toThrow();expect(sim.renderField()).toEqual(before);
 const depth=new Float64Array(4);sim.copyDepth(depth);expect([...depth]).toEqual([20,0,.05,.2]);
});

describe("external road stormwater drains",()=>{
 it("accounts for L/s once while retaining the base authored sink",()=>{
  const sim=new WaterSimulation(config([cellConfig(0,1,{drain:2}),cellConfig(),cellConfig(),cellConfig()],{flowRate:0}));
  const rates=new Float64Array([8,0,0,0]);
  sim.setRoadDrainCapacity(rates);
  rates[0]=100; // caller mutation must not modify the simulation
  sim.advance(10,dry);
  const result=sim.ledger();
  expect(result.roadDrained).toBeCloseTo(.08,10);
  expect(result.drained).toBeCloseTo(.10,10);
  expect(sim.cell(0,0)!.depth).toBeCloseTo(.9,10);
  expect(result.error).toBeCloseTo(0,10);
  expect(sim.config().cells[0]!.drain).toBe(2);
 });
 it("never drains more water than present and preserves the prior rates on invalid updates",()=>{
  const sim=new WaterSimulation(config([cellConfig(0,.001),cellConfig(),cellConfig(),cellConfig(0,0,{boundary:"outlet"})],{flowRate:0}));
  sim.setRoadDrainCapacity(new Float64Array([5,0,0,0]));
  for(const bad of [[NaN,0,0,0],[1,-1,0,0],[1,0,0,5],[1001,0,0,0],[1,0]])
   expect(()=>sim.setRoadDrainCapacity(new Float64Array(bad))).toThrow();
  sim.advance(10,dry);
  expect(sim.cell(0,0)!.depth).toBe(0);
  expect(sim.ledger().roadDrained).toBeCloseTo(.001,10);
  expect(sim.ledger().error).toBeCloseTo(0,10);
 });
});
