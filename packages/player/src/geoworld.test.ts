import { describe, expect, it } from "vitest";
import { Component } from "../../ecs/src/index";
import { exportGeoWorldProject, prepareGeoWorld } from "../../world/src/index";
import { GeoWorldSession } from "./geoworld";

const source = JSON.stringify({ type: "FeatureCollection", features: [{
  type: "Feature", id: "long", properties: { highway: "track", surface: "ground" },
  geometry: { type: "LineString", coordinates: [[-.001, 0], [.001, 0]] },
}] });
const project = prepareGeoWorld(source, {
  origin: { lat: 0, lon: 0 }, metersPerTile: 10, chunkSize: 4, seed: 317, defaultSurface: "gravel", wear: .3,
});
const json = exportGeoWorldProject(project);

describe("GeoWorld Player ECS session", () => {
  it("reads pavement conditions for rendering from the same global road state", () => {
    const session = new GeoWorldSession();
    session.replaceJSON(json);
    expect(session.roadConditionAt(0,0)?.wetness).toBe(0);
    expect(session.roadConditionAt(0,99)).toBeUndefined();
    session.advanceClimate({rain:1,sun:0,temperatureC:20},60);
    expect(session.roadConditionAt(0,0)?.wetness).toBe(.5);
    expect(session.roadConditionAt(-5,0)?.wetness).toBe(.5);
    expect(session.movementFactorAt(0,0)).toBe(session.roadConditionAt(0,0)?.grip);
  });
  it("hydrates only one occupied chunk, preserving global road cells and metadata", () => {
    const session = new GeoWorldSession();
    session.replaceJSON(json);
    const info = session.info()!;
    expect(info.coordinate).toEqual({ x: 0, y: 0 });
    expect(info.totalCells).toBe(project.network.roadCells().length);
    expect(info.chunks).toBe(project.chunks.length);
    expect(session.runtime.world.query(session.road)).toHaveLength(project.chunks[info.selected]!.cells.length);
    expect(session.activeCells().map(({condition,...cell})=>cell)).toEqual(project.chunks[info.selected]!.cells);
    const prior = session.runtime.world.query(session.road);
    session.selectChunk(0);
    expect(session.info()?.coordinate.x).toBeLessThan(0);
    for (const id of prior) expect(session.runtime.world.get(id, session.road)).toBeUndefined();
    expect(session.activeCells().every(c => c.x < 0)).toBe(true);
  });
  it("preserves climate through chunk changes, including previously unloaded ECS cells", () => {
    const session = new GeoWorldSession();
    session.replaceJSON(json);
    const initial = session.info()!.selected;
    session.advanceClimate({ rain: 1, sun: 0, temperatureC: 20 }, 60);
    expect(session.activeCells().every(c => c.condition.wetness === .5)).toBe(true);
    session.selectChunk(0);
    expect(session.activeCells().every(c => c.condition.wetness === .5)).toBe(true);
    session.advanceClimate({ rain: 0, sun: 1, temperatureC: 20 }, 60);
    session.selectChunk(initial);
    expect(session.activeCells().every(c => Math.abs(c.condition.wetness - .2) < 1e-9)).toBe(true);
  });
  it("invalid files and indices leave the previous map and other entities untouched", () => {
    const session = new GeoWorldSession();
    const other = new Component<string>();
    const id = session.runtime.world.create();
    session.runtime.world.set(id, other, "NPC");
    session.replaceJSON(json);
    const snapshot = session.info(), cells = session.activeCells();
    expect(() => session.replaceJSON('{"format":"raka-geoworld","version":2}')).toThrow();
    expect(() => session.selectChunk(-1)).toThrow();
    expect(() => session.advanceClimate({ rain: 1, sun: 0, temperatureC: 20 }, -1)).toThrow();
    expect(session.info()).toEqual(snapshot);
    expect(session.activeCells()).toEqual(cells);
    session.replaceJSON(json);
    expect(session.runtime.world.get(id, other)).toBe("NPC");
    session.clear();
    expect(session.info()).toBeNull();
    expect(session.activeCells()).toEqual([]);
    expect(session.runtime.world.query()).toEqual([id]);
  });
  it("exposes detached climate and cell snapshots", () => {
    const session = new GeoWorldSession();
    session.replaceJSON(json);
    const cell = session.activeCells()[0]!;
    cell.condition.wetness = 1;
    expect(session.activeCells()[0]!.condition.wetness).toBe(0);
    const info = session.info()!;
    info.origin.lat = 80;
    expect(session.info()?.origin.lat).toBe(0);
  });
});

describe("GeoWorld shared surface simulation",()=>{
 it("shares climate, authored water depth and movement across ECS chunk changes",()=>{
   const session=new GeoWorldSession();session.replaceJSON(json);
   const start=session.info()!.selected;
   const config={version:1,preset:"urban",width:32,height:4,cellMeters:10,flowRate:1,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:128},(_,i)=>({elevation:0,depth:i===16?.4:0,infiltration:0,drain:0,boundary:"none",level:0}))};
   session.attachWater(config,-16,0);
   expect(session.movementFactorAt(0,0)).toBeLessThan(1);
   const flooded=session.activeCells().find(c=>c.x===0&&c.y===0);
   if(flooded)expect(flooded.condition.grip).toBeLessThan(1);
   session.advanceClimate({rain:1,sun:0,temperatureC:20},60);
   const first=session.waterLedger()!;
   expect(first.rain).toBeCloseTo(38.4,7); // 180 mm/h * 60 s * 12800 m²
   expect(Math.abs(first.error)).toBeLessThan(1e-6);
   expect(session.activeCells().some(c=>c.water&&c.water.depth>0)).toBe(true);
   session.selectChunk(0);
   expect(session.waterLedger()).toEqual(first);
   expect(session.activeCells().some(c=>c.water&&c.water.depth>0)).toBe(true);
   expect(()=>session.attachWater({...config,cellMeters:1},-16,0)).toThrow();
   expect(()=>session.advanceClimate({rain:1,sun:0,temperatureC:20},61)).toThrow();
   expect(session.waterLedger()).toEqual(first);
   session.selectChunk(start);
   session.advanceClimate({rain:0,sun:1,temperatureC:20},60);
   expect(session.waterLedger()!.stored).toBeLessThan(first.stored);
   session.replaceJSON(json);
   expect(session.waterLedger()).toBeNull();
 });
});

it("GeoWorld uses one existing hydraulic region for scripted disasters across chunks",()=>{
 const s=new GeoWorldSession();s.replaceJSON(json);const selected=s.info()!.selected;
 const config={version:1,preset:"urban",width:32,height:4,cellMeters:10,flowRate:1,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:128},()=>({elevation:0,depth:0,infiltration:0,drain:0,boundary:"none",level:0}))};
 s.attachWater(config,-16,0);s.enableDisasters();
 s.scheduleDisaster({kind:"flood",x:0,y:0,radius:5,intensity:1,duration:10});
 s.advanceClimate({rain:0,sun:1,temperatureC:20},5);const l=s.waterLedger()!;
 expect(l.surfaceInflow).toBeGreaterThan(0);expect(Math.abs(l.error)).toBeLessThan(1e-6);expect(s.waterAt(0,0)!.depth).toBeGreaterThan(0);
 expect(s.disasterAt(0,0)!.disaster.hazard).toBeGreaterThan(0);s.selectChunk(0);expect(s.waterLedger()).toEqual(l);s.selectChunk(selected);
 expect(s.movementFactorAt(0,0)).toBeLessThan(1);s.replaceJSON(json);expect(s.disasterAt(0,0)).toBeUndefined();
});

describe("persistent GeoWorld biomes",()=>{
 it("uses one water grid through chunk changes and disaster activation",()=>{
  const session=new GeoWorldSession();session.replaceJSON(json);
  session.attachWater({version:1,preset:"urban",width:32,height:8,cellMeters:10,flowRate:1,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:256},()=>({elevation:0,depth:0,infiltration:20,drain:0,boundary:"none",level:0}))},-16,0);
  const region=session.attachBiome({format:"raka-biome",version:1,preset:"cerrado",width:32,height:8,seed:317,density:1,season:"spring",edits:[]});
  expect(region.metrics().plants).toBeGreaterThan(0);
  expect(region.cell(16,0)?.canopy).toBeUndefined();
  session.advanceClimate({rain:.3,sun:.7,temperatureC:24,wind:.3},5);expect(region.elapsedSeconds).toBe(5);
  const old=region.metrics();session.selectChunk(0);expect(session.vegetationRegion()).toBe(region);expect(region.metrics()).toEqual(old);
  const disaster=session.enableDisasters();expect(disaster.vegetationRegion()).toBe(region);
  session.scheduleDisaster({kind:"wildfire",x:0,y:3,radius:15,intensity:1,duration:30});session.advanceClimate({rain:0,sun:1,temperatureC:34},20);
  expect(region.metrics().charred).toBeGreaterThan(0);expect(region.metrics().fuel).toBeLessThan(old.fuel);expect(Math.abs(session.waterLedger()!.error)).toBeLessThan(1e-6);
  session.clear();expect(session.vegetationRegion()).toBeNull();
 });
});

it("vehicle road sampling uses authored fixtures, shared water and disaster movement without blocking pedestrians",()=>{
 const fixtures=[{id:"hole",x:0,y:0,kind:"pothole",axis:"x",lengthMeters:2,heightMeters:.1,provenance:"manual"}] as const;
 const p=prepareGeoWorld(source,{...project.project.options,fixtures});
 const s=new GeoWorldSession();s.replaceJSON(exportGeoWorldProject(p));
 const dry=s.vehicleRoadAt(0,0,"x",0,20)!;
 expect(dry.elevationOffsetMeters).toBeCloseTo(-.1);
 expect(s.vehicleRoadAt(0,0,"x",0,40)!.verticalAcceleration).toBeCloseTo(dry.verticalAcceleration*4);
 expect(s.vehicleRoadAt(0,0,"y")!.elevationOffsetMeters).toBe(0);
 expect(s.movementFactorAt(0,0)).toBe(1);
 const config={version:1,preset:"urban",width:4,height:4,cellMeters:10,flowRate:1,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:16},()=>({elevation:0,depth:.5,infiltration:0,drain:0,boundary:"none",level:0}))};
 s.attachWater(config,0,0);expect(s.vehicleRoadAt(0,0,"x")!.movementFactor).toBeLessThan(dry.movementFactor);
 s.enableDisasters();expect(s.vehicleRoadAt(0,0,"x")!.blocked).toBe(true);
 const old=s.info()!.selected;s.selectChunk(0);expect(s.roadFixturesAt(0,0)).toEqual(fixtures);s.selectChunk(old);
 expect(s.vehicleRoadAt(0,0,"x")!.blocked).toBe(true);
});

it("queries raster connectivity across active chunk changes without altering topology",()=>{
 const s=new GeoWorldSession();s.replaceJSON(json);
 const links=s.roadConnectionsAt(0,0);expect(links).toBeDefined();
 expect(links!.west||links!.east||links!.north||links!.south).toBe(true);
 s.selectChunk(0);expect(s.roadConnectionsAt(0,0)).toEqual(links);
 expect(s.roadConnectionsAt(99999,99999)).toBeUndefined();
 s.clear();expect(s.roadConnectionsAt(0,0)).toBeUndefined();
});

it("integrates authored street lamps with water, circuits, collision and chunk changes",()=>{
 const lamp={id:"p",x:1,y:1,roadX:1,roadY:0,model:"concrete-double-t",heightMeters:9,circuit:"main",provenance:"manual"} as const;
 const s=new GeoWorldSession();s.replaceJSON(exportGeoWorldProject(prepareGeoWorld(source,{...project.project.options,streetLamps:[lamp]})));
 const bounds={x:0,y:0,width:4,height:4};
 expect(s.streetLightingIn(bounds)[0]?.lit).toBe(false);s.setStreetLightingHour(21);
 expect(s.streetLightingIn(bounds)[0]?.lit).toBe(true);
 s.setStreetLightingCircuit("main",false);s.selectChunk(0);expect(s.streetLightingIn(bounds)[0]?.reason).toBe("outage");
 s.setStreetLightingCircuit("main",true);expect(s.movementFactorAt(1,1)).toBe(0);
 const cells=Array.from({length:16},(_,i)=>({elevation:0,depth:i===5?.4:0,infiltration:0,drain:0,boundary:"none",level:0}));
 s.attachWater({version:1,preset:"urban",width:4,height:4,cellMeters:10,flowRate:1,tideAmplitude:0,tidePeriod:120,cells},0,0);
 expect(s.streetLightingIn(bounds)[0]?.reason).toBe("environment");
 expect(()=>s.enableDisasters({buildings:[{id:"overlap",x:1,y:1,width:1,height:1}]})).toThrow();
 s.enableDisasters();expect(s.disasterAt(1,1)?.blocked).toBe(true);
 s.clear();expect(s.streetLightingIn(bounds)).toEqual([]);
});

describe("GeoWorld stormwater integration",()=>{
 const drain={id:"bueiro",x:1,y:0,kind:"storm-drain",axis:"x",side:"positive",capacityLitersPerSecond:20,clogging:.25,provenance:"manual"} as const;
 const drainageProject=exportGeoWorldProject(prepareGeoWorld(source,{...project.project.options,fixtures:[drain]}));
 const makeConfig=()=>({version:1,preset:"urban",width:8,height:4,cellMeters:10,flowRate:0,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:32},(_,i)=>({elevation:0,depth:i===1?.1:0,infiltration:0,drain:0,boundary:"none",level:0}))});
 const weather={rain:1,sun:0,temperatureC:20};
 it("drains the authoritative water, improves movement, preserves the ledger and survives chunk changes",()=>{
  const a=new GeoWorldSession(),b=new GeoWorldSession();
  for(const s of [a,b]){s.replaceJSON(drainageProject);s.attachWater(makeConfig(),0,0);}
  b.setRoadDrainsEnabled(false);
  expect(a.roadDrainStatus().effectiveLitersPerSecond).toBe(15);
  const initial=a.info()!.selected;a.selectChunk(0);
  for(const s of [a,b])s.advanceClimate(weather,60);
  a.selectChunk(initial);
  expect(a.waterAt(1,0)!.depth).toBeLessThan(b.waterAt(1,0)!.depth);
  expect(a.movementFactorAt(1,0)).toBeGreaterThan(b.movementFactorAt(1,0));
  expect(a.roadDrainStatus().removedCubicMeters).toBeCloseTo(.9,8);
  expect(b.roadDrainStatus().removedCubicMeters).toBe(0);
  expect(Math.abs(a.waterLedger()!.error)).toBeLessThan(1e-8);
  a.setRoadDrainsEnabled(false);a.advanceClimate(weather,1);
  expect(a.roadDrainStatus().removedCubicMeters).toBeCloseTo(.9,8);
  a.setRoadDrainsEnabled(true);a.advanceClimate(weather,1);
  expect(a.roadDrainStatus().removedCubicMeters).toBeCloseTo(.915,8);
 });
 it("uses the same sink during disaster ticks and doesn't duplicate the drain",()=>{
  const s=new GeoWorldSession();s.replaceJSON(drainageProject);s.attachWater(makeConfig(),0,0);s.enableDisasters();
  s.scheduleDisaster({kind:"flood",x:1,y:0,radius:2,intensity:.6,duration:10});
  s.advanceClimate(weather,5);
  expect(s.roadDrainStatus().removedCubicMeters).toBeCloseTo(.075,8);
  expect(s.waterLedger()!.surfaceInflow).toBeGreaterThan(0);
  expect(Math.abs(s.waterLedger()!.error)).toBeLessThan(1e-6);
 });
 it("does not attach a sink to a fixed boundary or to a different region; resets state on reload",()=>{
  const s=new GeoWorldSession();s.replaceJSON(drainageProject);
  const config=makeConfig();config.cells[1]!.boundary="outlet";
  s.attachWater(config,0,0);expect(s.roadDrainStatus().effectiveLitersPerSecond).toBe(0);
  s.attachWater(makeConfig(),50,50);expect(s.roadDrainStatus().effectiveLitersPerSecond).toBe(0);
  s.setRoadDrainsEnabled(false);s.replaceJSON(drainageProject);
  expect(s.roadDrainStatus()).toEqual({enabled:true,authored:1,effectiveLitersPerSecond:0,removedCubicMeters:0});
 });
});

it("disaster observers see the fully committed hydraulic tick and cannot suppress water or other listeners",()=>{
 const s=new GeoWorldSession();s.replaceJSON(json);
 s.attachWater({version:1,preset:"urban",width:4,height:4,cellMeters:10,flowRate:0,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:16},()=>({elevation:0,depth:0,infiltration:0,drain:0,boundary:"none",level:0}))},0,0);
 const world=s.enableDisasters();let observed=0;
 world.director.events.on("started",()=>{throw new Error("observer failure");});
 world.director.events.on("started",()=>{observed=world.water.ledger().surfaceInflow;world.advance(.25);});
 world.director.events.on("started",()=>{expect(world.water.elapsedSeconds).toBe(world.director.elapsedSeconds);});
 s.scheduleDisaster({kind:"flood",x:1,y:0,radius:2,intensity:.9,duration:2});
 s.advanceClimate({rain:0,sun:1,temperatureC:20},.25);
 expect(observed).toBeGreaterThan(0);expect(world.director.notificationDiagnostics().failures).toBe(2);
 expect(world.director.elapsedSeconds).toBe(.25);expect(world.water.elapsedSeconds).toBe(.25);
 expect(Math.abs(s.waterLedger()!.error)).toBeLessThan(1e-8);
 s.advanceClimate({rain:0,sun:1,temperatureC:20},.25);
 expect(world.director.elapsedSeconds).toBe(.5);
});
