import { sampleRoadIrregularity } from "./road-geometry";
/** Optional authored road infrastructure. Coordinates are global GeoWorld cells;
 * dimensions are metres, speed limits km/h, and timings simulation seconds. */
export type RoadAxis = "x" | "y";
type Placement = { id: string; x: number; y: number; provenance: "manual" | "surveyed" | "procedural" };
export type RoadFixture = Readonly<Placement & (
  | { kind: "pothole" | "speed-bump"; axis: RoadAxis; lengthMeters: number; heightMeters: number }
  | { kind: "speed-limit"; axis: RoadAxis; kmh: number }
  | { kind: "stop" | "yield" | "crosswalk"; axis: RoadAxis }
  | { kind: "patch" | "crack"; axis: RoadAxis; severity: number }
  | { kind: "storm-drain"; axis: RoadAxis; side: "negative" | "positive"; capacityLitersPerSecond: number; clogging: number }
  | { kind: "signal"; greenSeconds: number; amberSeconds: number; clearanceSeconds: number }
)>;
/** Positive/negative refers to the transverse global coordinate, not legal lane direction. */
export type StormDrain = Extract<RoadFixture,{kind:"storm-drain"}>;
export type SignalColor = "red" | "amber" | "green";
export interface RoadFixtureSample {
  elevationOffsetMeters: number;
  /** Second derivative of height with respect to distance (1/m). */
  curvature: number;
  speedLimitKmh: number | null;
  stopRequired: boolean;
  yieldRequired: boolean;
  crosswalk: boolean;
  /** Authored surface distress, dimensionless 0–1. */
  distress: number;
  signal: SignalColor | null;
}
const MAX_FIXTURES = 4096;
const key = (x: number, y: number) => `${x}:${y}`;
const bounded = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
/** Validates and normalizes untrusted project data; never assumes surveyed details. */
export function validateRoadFixtures(raw: unknown, metersPerTile: number, hasRoad: (x:number,y:number)=>boolean): readonly RoadFixture[] {
  if (!Array.isArray(raw) || raw.length > MAX_FIXTURES) throw new RangeError("Invalid road fixtures budget");
  const ids = new Set<string>(), slots = new Set<string>();
  return Object.freeze(raw.map(value => {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new RangeError("Invalid road fixture");
    const {id,x,y,kind,provenance,axis} = value;
    if (typeof id !== "string" || !id.trim() || id.length > 128 || ids.has(id) ||
        !Number.isSafeInteger(x) || !Number.isSafeInteger(y) || !hasRoad(x,y) ||
        !["manual","surveyed","procedural"].includes(provenance)) throw new RangeError("Invalid road fixture placement");
    const base = {id,x,y,provenance} as Placement;
    const place = key(x,y);
    let slot: string, fixture: RoadFixture;
    if (kind === "signal") {
      const {greenSeconds,amberSeconds,clearanceSeconds} = value;
      if (!bounded(greenSeconds,1,300) || !bounded(amberSeconds,1,15) || !bounded(clearanceSeconds,1,15)) throw new RangeError("Invalid signal timings");
      // A crossing needs connections in both directions; the grid is not lane geometry.
      if (!hasRoad(x-1,y)||!hasRoad(x+1,y)||!hasRoad(x,y-1)||!hasRoad(x,y+1)) throw new RangeError("Signal requires a four-way road crossing");
      slot = place+":signal";
      fixture = {...base,kind,greenSeconds,amberSeconds,clearanceSeconds};
    } else {
      if (axis !== "x" && axis !== "y") throw new RangeError("Invalid fixture axis");
      if (kind === "pothole" || kind === "speed-bump") {
        const {lengthMeters,heightMeters} = value;
        if (!bounded(lengthMeters,.05,metersPerTile) || !bounded(heightMeters,.01,.5)) throw new RangeError("Invalid road irregularity dimensions");
        slot = place+":surface";
        fixture = {...base,kind,axis,lengthMeters,heightMeters};
      } else if (kind === "speed-limit") {
        const {kmh} = value;
        if (!bounded(kmh,5,130)) throw new RangeError("Invalid speed limit");
        slot = place+":"+axis+":speed";
        fixture = {...base,kind,axis,kmh};
      } else if (kind === "storm-drain") {
        const {side,capacityLitersPerSecond,clogging}=value;
        if ((side!=="negative"&&side!=="positive")||!bounded(capacityLitersPerSecond,.1,1000)||!bounded(clogging,0,1))
          throw new RangeError("Invalid storm drain capacity, side or clogging");
        // One drain per hydraulic cell: avoid duplicate sinks from raster overlap.
        slot=place+":storm-drain";
        fixture={...base,kind,axis,side,capacityLitersPerSecond,clogging};
      } else if (kind === "patch" || kind === "crack") {
        const {severity}=value;
        if(!bounded(severity,0,1))throw new RangeError("Invalid surface distress");
        slot=place+":"+kind;
        fixture={...base,kind,axis,severity};
      } else if(kind==="crosswalk"){
        slot=place+":"+axis+":crosswalk";
        fixture={...base,kind,axis};
      } else if (kind === "stop" || kind === "yield") {
        slot = place+":"+axis+":priority";
        fixture = {...base,kind,axis};
      } else throw new RangeError("Unknown road fixture");
    }
    if (slots.has(slot)) throw new RangeError("Conflicting road fixtures");
    slots.add(slot);ids.add(id);return Object.freeze(fixture);
  }));
}

/** Indexed immutable fixtures, mutable signal clocks. No per-frame scanning of the map. */
export class RoadInfrastructure {
  readonly fixtures: readonly RoadFixture[];
  private readonly cells = new Map<string,RoadFixture[]>();
  private readonly signals = new Map<string,{ fixture: Extract<RoadFixture,{kind:"signal"}>; phase: number }>();
  constructor(raw: unknown, readonly metersPerTile: number, hasRoad:(x:number,y:number)=>boolean) {
    if(!Number.isFinite(metersPerTile)||metersPerTile<=0)throw new RangeError("Invalid road fixture scale");
    this.fixtures=validateRoadFixtures(raw,metersPerTile,hasRoad);
    for(const f of this.fixtures){
      const k=key(f.x,f.y),list=this.cells.get(k)??[];list.push(f);this.cells.set(k,list);
      if(f.kind==="signal")this.signals.set(k,{fixture:f,phase:0});
    }
  }
  at(x:number,y:number): readonly RoadFixture[] { return [...(this.cells.get(key(x,y))??[])]; }
  stormDrainAt(x:number,y:number):StormDrain|undefined {
    return this.cells.get(key(x,y))?.find((fixture):fixture is StormDrain=>fixture.kind==="storm-drain");
  }
  step(seconds:number):void{
    if(!Number.isFinite(seconds)||seconds<0)throw new RangeError("Invalid road signal step");
    for(const state of this.signals.values()){
      const f=state.fixture,cycle=2*(f.greenSeconds+f.amberSeconds+f.clearanceSeconds);
      state.phase=(state.phase+seconds%cycle)%cycle;
    }
  }
  signalAt(x:number,y:number,axis:RoadAxis):SignalColor|null {
    const state=this.signals.get(key(x,y));if(!state)return null;
    const f=state.fixture,half=f.greenSeconds+f.amberSeconds+f.clearanceSeconds;
    const t=state.phase-(axis==="y"?half:0);
    return t<0||t>=half?"red":t<f.greenSeconds?"green":t<f.greenSeconds+f.amberSeconds?"amber":"red";
  }
  /** Offset relative to the cell centre along the fixture axis. The cosine
   * profile is symmetric, smooth at the ends, and does not change terrain/water mass. */
  sample(x:number,y:number,axis:RoadAxis,offsetMeters=0):RoadFixtureSample {
    if((axis!=="x"&&axis!=="y")||!Number.isFinite(offsetMeters)||Math.abs(offsetMeters)>this.metersPerTile/2)throw new RangeError("Invalid road sample");
    const s:RoadFixtureSample={elevationOffsetMeters:0,curvature:0,speedLimitKmh:null,stopRequired:false,yieldRequired:false,crosswalk:false,distress:0,signal:this.signalAt(x,y,axis)};
    for(const f of this.cells.get(key(x,y))??[]){
      if(f.kind==="signal"||f.axis!==axis)continue;
      if(f.kind==="stop")s.stopRequired=true;
      else if(f.kind==="yield")s.yieldRequired=true;
      else if(f.kind==="speed-limit")s.speedLimitKmh=f.kmh;
      else if(f.kind==="crosswalk")s.crosswalk=true;
      else if(f.kind==="patch"||f.kind==="crack")s.distress=Math.max(s.distress,f.severity);
      else if((f.kind==="pothole"||f.kind==="speed-bump")&&Math.abs(offsetMeters)<f.lengthMeters/2){
        const height=(f.kind==="pothole"?-1:1)*f.heightMeters;
        const profile=sampleRoadIrregularity(offsetMeters,f.lengthMeters,height);
        s.elevationOffsetMeters=profile.elevationOffsetMeters;
        s.curvature=profile.curvature;
      }
    }
    return s;
  }
}
