import { Component, type Entity } from "../../ecs/src/index";
import { Runtime } from "../../runtime/src/index";
import {
  openGeoWorldProject, type GeoWorldPrepared, type GeoPoint, type RoadCell,
  type RoadCondition, type RoadWeather, type GeoProvenance, type ChunkCoordinate,
  type StreetLampSample, type StreetLampBounds, type RoadAxis, type RoadConnections, type RoadFixture, type RoadFixtureSample, type LevelRoadSample, type LevelRoadLeg, type LevelRoadConfig, type LevelBodySweep,
} from "../../world/src/index";

import {RoadTrafficSession,type RoadLaneSpec,type TrafficRules,type TrafficEnvironment} from "./road-traffic";
import type {VehicleCatalog} from "../../vehicle/src/index";
import { moveTowards } from "../../movement/src/index";
import { validateMetricBody, type MetricBody } from "../../physics/src/index";
import { WaterSimulation, type WaterCellState, type WaterLedger } from "../../water/src/index";
import { DisasterWorldSession, type DisasterWorldOptions, type SurfaceImpact } from "./disaster-world";
import {VegetationRegion,validateBiomeConfig} from "../../biome/src/index";
import {VegetationSurface} from "./vegetation-surface";
import type { DisasterSpec } from "../../disaster/src/index";
import { advanceSurfaceClimate, surfaceMovementFactor, surfaceRoadCondition } from "./surface-climate";

export interface ActiveRoadCell extends RoadCell { readonly condition: RoadCondition; readonly water?: WaterCellState }
export interface VehicleRoadSample extends RoadFixtureSample {
  movementFactor: number;
  blocked: boolean;
  /** Kinematic vertical acceleration at the supplied speed; not a suspension solver. */
  verticalAcceleration: number;
}
export interface LevelVehicleSample extends LevelRoadSample {
  readonly waterDepth:number; readonly movementFactor:number; readonly blocked:boolean;
}
export interface LevelBodyMotion {
  readonly distance:number;
  readonly sweep:LevelBodySweep;
  readonly blocked:boolean;
  readonly sample:LevelVehicleSample;
}
export interface GeoWorldInfo {
  format: "geojson" | "overpass";
  origin: GeoPoint;
  metersPerTile: number;
  seed:number;
  provenance: GeoProvenance;
  attribution: string | null;
  roads: number;
  fallbacks: number;
  chunks: number;
  totalCells: number;
  selected: number;
  coordinate: ChunkCoordinate;
  chunkSize: number;
}

/** Player hydration of one occupied geographic chunk at a time. Geometry and
 * per-road climate remain in the map session; only the selected road cells
 * have ECS entities. No disk/network streaming or terrain mesh is implied. */
export class GeoWorldSession {
  readonly road = new Component<RoadCell>();
  private prepared: GeoWorldPrepared | null = null;
  private selected = 0;
  private entities: Entity[] = [];
  private totalCells = 0;
  private lightingHour=12;
  private roadDrainsEnabled=true;
  private disasters:DisasterWorldSession|null=null;
  private vegetation:VegetationRegion|null=null;
  private vegetationSurface:VegetationSurface|null=null;
  private traffic:RoadTrafficSession|null=null;
  private waterRegion: {x:number;y:number;simulation:WaterSimulation}|null=null;

  constructor(readonly runtime = new Runtime()) {}

  replaceJSON(json: string): void {
    const next = openGeoWorldProject(json);
    const initial = Math.max(0, next.chunks.findIndex(c => c.coordinate.x === 0 && c.coordinate.y === 0));
    const chunk = next.chunks[initial];
    if (!chunk) throw new Error("GeoWorld project has no occupied chunks");
    // All format and geometry validation precedes any change to the ECS.
    this.replaceEntities(chunk.cells);
    this.disableRoadTraffic();
    this.prepared = next;this.lightingHour=12;this.roadDrainsEnabled=true;
    this.waterRegion = null;this.disasters=null;this.vegetation=null;this.vegetationSurface=null;
    this.selected = initial;
    this.totalCells = next.network.roadCells().length;
  }

  private replaceEntities(cells: readonly RoadCell[]): void {
    const world = this.runtime.world;
    const next = cells.map(cell => {
      const id = world.create();
      world.set(id, this.road, cell);
      return id;
    });
    for (const id of this.entities) world.destroy(id);
    this.entities = next;
  }

  selectChunk(index: number): void {
    const map = this.prepared;
    if (!map || !Number.isSafeInteger(index) || index < 0 || index >= map.chunks.length) throw new RangeError("Invalid GeoWorld chunk index");
    if (index === this.selected) return;
    this.replaceEntities(map.chunks[index]!.cells);
    this.selected = index;
  }

  /** Explicit simulation-time step; no dependency on wall-clock time.
   * Loaded and unloaded ECS chunks share the same authoritative conditions. */
  advanceClimate(weather: RoadWeather & {wind?:number}, seconds: number): void {
    if (!this.prepared) throw new Error("No GeoWorld project loaded");
    if(this.disasters){
      if(!Number.isFinite(seconds)||seconds<0||seconds>60||!Number.isInteger(seconds/.25))throw new RangeError("Invalid GeoWorld disaster interval");
      for(let t=seconds;t>0;t-=10)this.disasters.advance(Math.min(10,t),weather);
    }else if(this.vegetationSurface){
      if(!Number.isFinite(seconds)||seconds<0||seconds>60||![weather.rain,weather.sun,weather.temperatureC,weather.wind??0].every(Number.isFinite)||Math.abs(weather.temperatureC)>100)throw new RangeError("Invalid vegetation climate");
      const climate={rain:Math.max(0,Math.min(1,weather.rain)),sun:Math.max(0,Math.min(1,weather.sun)),temperatureC:weather.temperatureC,wind:Math.max(0,Math.min(1,weather.wind??0))};
      for(let t=seconds;t>0;t-=1){const dt=Math.min(t,1);this.vegetationSurface.prepare();advanceSurfaceClimate(this.prepared.network,this.waterRegion!.simulation,weather,dt);this.vegetationSurface.afterStep(dt,climate);}
    }else advanceSurfaceClimate(this.prepared.network,this.waterRegion?.simulation??null,weather,seconds);
  }

  /** An explicitly authored water grid aligned to geographic tiles. One region
   * remains authoritative across chunk changes. No elevation inferred from roads. */
  attachWater(config: unknown, x: number, y: number): void {
    if(!this.prepared||!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||!Number.isSafeInteger(x+64)||!Number.isSafeInteger(y+64))throw new RangeError("Invalid water region origin");
    const simulation=new WaterSimulation(config);
    if(simulation.config().cellMeters!==this.prepared.network.metersPerTile)throw new RangeError("Water cells must match GeoWorld metres per tile");
    this.applyRoadDrains(simulation,x,y,this.roadDrainsEnabled);
    this.waterRegion={x,y,simulation};this.disasters=null;this.vegetation=null;this.vegetationSurface=null;
  }

  /** A single hydraulic grid owns water volume, including stormwater removed
   * from roadway cells. Rates are L/s, coordinates are global tiles.
   * No second drainage simulation runs during disasters or climate steps. */
  private applyRoadDrains(simulation:WaterSimulation,x0:number,y0:number,enabled:boolean):void {
    const network=this.prepared?.network;
    const config=simulation.config();
    const rates=new Float64Array(config.cells.length);
    if(enabled&&network)for(let y=0;y<config.height;y++)for(let x=0;x<config.width;x++){
      const i=y*config.width+x,drain=network.infrastructure.stormDrainAt(x+x0,y+y0);
      if(drain&&config.cells[i]!.boundary==="none")rates[i]=drain.capacityLitersPerSecond*(1-drain.clogging);
    }
    simulation.setRoadDrainCapacity(rates);
  }
  setRoadDrainsEnabled(enabled:boolean):void {
    if(!this.prepared||typeof enabled!=="boolean")throw new RangeError("Invalid road drainage state");
    const r=this.waterRegion;
    if(r)this.applyRoadDrains(r.simulation,r.x,r.y,enabled);
    this.roadDrainsEnabled=enabled;
  }
  /** Authoring is persistent; this operational switch resets on map reload. */
  roadDrainStatus():{enabled:boolean;authored:number;effectiveLitersPerSecond:number;removedCubicMeters:number}{
    const authored=this.prepared?.network.infrastructure.fixtures.filter(f=>f.kind==="storm-drain").length??0;
    const water=this.waterRegion?.simulation;
    return {enabled:this.roadDrainsEnabled,authored,effectiveLitersPerSecond:water?.roadDrainCapacityLitersPerSecond()??0,removedCubicMeters:water?.ledger().roadDrained??0};
  }
  /** Opt-in hazard simulation reuses the existing authored water region and
   * map network. Local structures/citizens are optional, never inferred. */
  enableDisasters(options:Omit<DisasterWorldOptions,"origin"|"vegetation">={}):DisasterWorldSession{
    if(!this.prepared||!this.waterRegion)throw new Error("Attach a water region first");
    if(this.disasters)throw new Error("Disaster region already enabled");
    const region=this.waterRegion;
    const next=new DisasterWorldSession(region.simulation,this.prepared.network,{...options,origin:{x:region.x,y:region.y},...(this.vegetation?{vegetation:this.vegetation}:{})});
    this.disasters=next;this.vegetationSurface=null;return next;
  }
  /** Explicit biome authoring over the same persistent hydraulic region. */
  attachBiome(raw:unknown):VegetationRegion{
    const r=this.waterRegion;if(!r||!this.prepared)throw new Error("Attach a water region first");
    const c=validateBiomeConfig(raw);if(c.width!==r.simulation.width||c.height!==r.simulation.height)throw new RangeError("Biome grid mismatch");
    const structures=this.disasters?.buildings()??[],occupied=[...(this.disasters?.safePoints()??[]),...(this.disasters?.citizens()??[])];
    const terrain=r.simulation.config().cells.map((cell,i)=>{const x=i%c.width,y=Math.floor(i/c.width);return {elevation:cell.elevation,waterDepth:r.simulation.cell(x,y)!.depth,blocked:!!this.prepared!.network.cellAt(x+r.x,y+r.y)||!!this.prepared!.network.lighting.at(x+r.x,y+r.y)||structures.some(b=>x>=b.x&&x<b.x+b.width&&y>=b.y&&y<b.y+b.height)||occupied.some(b=>Math.round(b.x)===x&&Math.round(b.y)===y)};});
    const next=new VegetationRegion(c,terrain,r.x,r.y);
    if(this.disasters)this.disasters.attachVegetation(next);else this.vegetationSurface=new VegetationSurface(next,r.simulation);
    this.vegetation=next;return next;
  }
  vegetationRegion():VegetationRegion|null{return this.vegetation;}
  scheduleDisaster(spec:DisasterSpec):number{
    if(!this.disasters||!this.waterRegion)throw new Error("No disaster region");
    return this.disasters.schedule({...spec,x:spec.x-this.waterRegion.x,y:spec.y-this.waterRegion.y});
  }
  disasterAt(x:number,y:number):SurfaceImpact|undefined{
    if(!this.disasters||!this.waterRegion)return;
    return this.disasters.surfaceAt(x-this.waterRegion.x,y-this.waterRegion.y);
  }

  waterAt(x:number,y:number):WaterCellState|undefined {
    const region=this.waterRegion;
    return region?.simulation.cell(x-region.x,y-region.y);
  }

  waterLedger():WaterLedger|null {return this.waterRegion?.simulation.ledger()??null;}

  /** Movement reads the same water state as rendering; no duplicate simulation. */
  movementFactorAt(x:number,y:number):number {
    if(this.prepared?.network.lighting.at(x,y))return 0;
    const impact=this.disasterAt(x,y);if(impact)return impact.blocked?0:impact.speedFactor;
    const road=this.prepared?.network.cellAt(x,y);
    return surfaceMovementFactor(this.waterAt(x,y),road?this.prepared?.network.condition(road.roadId):undefined)*(this.vegetation?.movementFactor(x-this.vegetation.originX,y-this.vegetation.originY)??1);
  }

  /** Local material condition includes the same hydraulic depth used by movement. */
  roadConditionAt(x:number,y:number): RoadCondition|undefined {
    const network=this.prepared?.network, road=network?.cellAt(x,y);
    const condition=road&&network?.condition(road.roadId);
    return condition&&surfaceRoadCondition(condition,this.waterAt(x,y));
  }

  /** Optional ground traffic consumes this same map, water, vegetation and
   * disaster state. Caller steps climate/signals first, then traffic, once
   * per fixed tick. External bodies must be a stationary snapshot.
   * A successful map replacement disposes the old traffic region. */
  enableRoadTraffic(catalog:VehicleCatalog,lanes:readonly RoadLaneSpec[],rules:Partial<TrafficRules>={},externalBodies?:TrafficEnvironment["externalBodies"]):RoadTrafficSession{
    if(!this.prepared||this.traffic)throw new Error("Traffic region unavailable");
    const next=new RoadTrafficSession(this.prepared.network,catalog,lanes,{
      waterAt:(x,y)=>this.waterAt(x,y),
      blocked:(x,y)=>!!this.disasterAt(x,y)?.blocked||!!this.vegetation?.isBlocked(x-this.vegetation.originX,y-this.vegetation.originY),
      ...(externalBodies?{externalBodies}: {})
    },rules,this.runtime.world);
    this.traffic=next;return next;
  }
  roadTraffic():RoadTrafficSession|null{return this.traffic;}
  disableRoadTraffic():void{this.traffic?.dispose();this.traffic=null;}

  /** Explicit road graph APIs use global metres relative to GeoWorld origin. */
  levelRoadsAt(x:number,y:number):readonly LevelRoadSample[] {return this.prepared?.network.levels.at(x,y)??[];}
  levelConfig():LevelRoadConfig|undefined {return this.prepared?.network.levels.config;}
  levelRoute(from:string,to:string,body?:MetricBody):readonly LevelRoadLeg[]|null {return this.prepared?.network.levels.route(from,to,body)??null;}
  levelBodySweep(id:string,from:number,to:number,body:MetricBody):LevelBodySweep|undefined {
    return this.prepared?.network.levels.sweepBody(id,from,to,body);
  }
  /** Full-dimensional road follower; static clearance shared with route search.
   * Local water/grip is sampled at the same road elevation as the legacy vehicle. */
  levelBodyAt(id:string,distance:number,body:MetricBody):LevelVehicleSample|undefined {
    validateMetricBody(body);
    const network=this.prepared?.network,sample=network?.levels.sample(id,distance);
    if(!sample||!network)return;
    const sweep=network.levels.sweepBody(id,distance,distance,body);
    return this.levelSurfaceSample(sample,sweep.kind!=="clear");
  }
  /** Atomic kinematic step along ONE identified road. Caller owns route cursor
   * and advances across explicit graph joints. Local grip/depth affects speed;
   * only static geometry is swept continuously (not hydraulic hazards). */
  moveLevelBody(id:string,from:number,to:number,speed:number,dt:number,body:MetricBody):LevelBodyMotion|undefined {
    validateMetricBody(body);
    const levels=this.prepared?.network.levels;
    if(!levels)return;
    const start=this.levelBodyAt(id,from,body);
    if(!start)return;
    if(![speed,dt].every(Number.isFinite)||speed<0||speed>100||dt<0||dt>60)
      throw new RangeError("Invalid level movement interval");
    // Validate target even when stationary; do not cross unknown segment endpoints.
    levels.sample(id,to);
    const candidate=moveTowards({x:from,y:0},{x:to,y:0},speed*start.movementFactor,dt).x;
    const sweep=levels.sweepBody(id,from,candidate,body);
    const end=sweep.kind==="clear"?this.levelBodyAt(id,candidate,body)!:start;
    const accepted=sweep.kind==="clear"&&!start.blocked&&!end.blocked;
    return {distance:accepted?candidate:from,sweep,blocked:!accepted,sample:accepted?end:start};
  }
  levelVehicleAt(id:string,distance:number,vehicleHeight=2):LevelVehicleSample|undefined {
    if(!Number.isFinite(vehicleHeight)||vehicleHeight<=0||vehicleHeight>20)throw new RangeError("Invalid vehicle height");
    const network=this.prepared?.network,sample=network?.levels.sample(id,distance);
    if(!network||!sample)return;
    return this.levelSurfaceSample(sample,vehicleHeight>sample.headroom);
  }
  private levelSurfaceSample(sample:LevelRoadSample,blockedByHeight:boolean):LevelVehicleSample {
    const network=this.prepared!.network;
    const water=this.waterAt(Math.round(sample.x/network.metersPerTile),Math.round(sample.y/network.metersPerTile));
    // Compare elevations in the same authored datum. Surface water does not
    // magically enter a tunnel; portal flow is a future hydraulic connection.
    const depth=sample.kind==="tunnel"||!water||water.depth<=0?0:Math.max(0,Math.min(water.depth,water.elevation+water.depth-sample.z));
    const localWater=water&&depth>0?{...water,depth}:undefined;
    const movementFactor=blockedByHeight?0:surfaceMovementFactor(localWater,sample.condition);
    return {...sample,condition:surfaceRoadCondition(sample.condition,localWater),waterDepth:depth,movementFactor,blocked:blockedByHeight||movementFactor===0};
  }

  /** Explicit scenario clock and circuit state; independent from wall-clock time. */
  setStreetLightingHour(hour:number):void{if(!this.prepared||!Number.isFinite(hour)||hour<0||hour>=24)throw new RangeError("Invalid lighting hour");this.lightingHour=hour;}
  streetLightingHour():number{return this.lightingHour;}
  streetLightingCircuits():readonly string[]{return this.prepared?.network.lighting.circuitIds()??[];}
  setStreetLightingCircuit(circuit:string,powered:boolean):void{if(!this.prepared)throw new Error("No map");this.prepared.network.lighting.setCircuitPowered(circuit,powered);}
  streetLightingIn(bounds:StreetLampBounds):readonly StreetLampSample[]{
    const lighting=this.prepared?.network.lighting;if(!lighting)return [];
    return lighting.inBounds(bounds).map(p=>lighting.sample(p,{hour:this.lightingHour,waterDepth:this.waterAt(p.x,p.y)?.depth??0,hazard:this.disasterAt(p.x,p.y)?.disaster.hazard??0}));
  }

  /** Global raster connections, including neighbours outside the active chunk. */
  roadConnectionsAt(x:number,y:number):RoadConnections|undefined {return this.prepared?.network.connectionsAt(x,y);}

  roadFixturesAt(x:number,y:number): readonly RoadFixture[] {
    return this.prepared?.network.infrastructure.at(x,y)??[];
  }

  /** Vehicle-only input: the caller must enforce braking, stop/yield rules and
   * persistent speed zones. Signals never block pedestrians or evacuation routes. */
  vehicleRoadAt(x:number,y:number,axis:RoadAxis,offsetMeters=0,speedKmh=0):VehicleRoadSample|undefined {
    if(!Number.isFinite(speedKmh)||speedKmh<0||speedKmh>200)throw new RangeError("Invalid sample speed");
    const network=this.prepared?.network;
    if(!network?.cellAt(x,y))return;
    const fixture=network.infrastructure.sample(x,y,axis,offsetMeters);
    const movementFactor=this.movementFactorAt(x,y)*(1-fixture.distress*.2);
    const blocked=movementFactor===0||fixture.signal==="red"||fixture.signal==="amber";
    return {...fixture,movementFactor,blocked,verticalAcceleration:fixture.curvature*(speedKmh/3.6)**2};
  }

  info(): GeoWorldInfo | null {
    const map = this.prepared;
    if (!map) return null;
    return {
      format: map.document.format, origin: { ...map.origin },
      metersPerTile: map.network.metersPerTile, seed:map.project.options.seed, provenance: { ...map.project.provenance },
      attribution: map.document.attribution, roads: map.document.roads.length,
      fallbacks: map.document.sources.filter(s => s.surfaceSource === "project-default").length,
      chunks: map.chunks.length, totalCells: this.totalCells,
      selected: this.selected, coordinate: { ...map.chunks[this.selected]!.coordinate },
      chunkSize: map.index.chunkSize,
    };
  }

  activeCells(): ActiveRoadCell[] {
    if (!this.prepared) return [];
    const network = this.prepared.network;
    return this.entities.flatMap(id => {
      const cell = this.runtime.world.get(id, this.road);
      if(!cell)return [];
      const water=this.waterAt(cell.x,cell.y);
      return [{ ...cell, defects: [...cell.defects], condition: this.disasterAt(cell.x,cell.y)?.road??surfaceRoadCondition(network.condition(cell.roadId)!,water), ...(water?{water}: {}) }];
    });
  }

  clear(): void {
    this.disableRoadTraffic();
    this.replaceEntities([]);
    this.prepared = null;this.lightingHour=12;this.roadDrainsEnabled=true;
    this.waterRegion = null;this.disasters=null;this.vegetation=null;this.vegetationSurface=null;
    this.selected = 0;
    this.totalCells = 0;
  }
}
