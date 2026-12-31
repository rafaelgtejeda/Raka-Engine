import { intersectsSlopedDeck, validateMetricBody, type MetricBody } from "../../physics/src/index";
import { updateRoadCondition, type RoadCondition, type RoadWeather } from "./road-weather";
import type { RoadSurface } from "./roads";

export type LevelRoadKind = "ground" | "bridge" | "viaduct" | "tunnel" | "ramp";
export interface LevelRoadNode { readonly id:string; readonly x:number; readonly y:number; readonly z:number }
export interface LevelRoadSegment {
  readonly id:string; readonly from:string; readonly to:string; readonly kind:LevelRoadKind;
  readonly width:number; readonly surface:RoadSurface; readonly oneWay?:boolean;
  /** Swept deck below its driving surface (bridge/viaduct/ramp). */
  readonly deckThickness?:number;
  /** Authored clear height inside a tunnel. */
  readonly clearance?:number;
}
export interface LevelRoadConfig { readonly nodes:readonly LevelRoadNode[]; readonly segments:readonly LevelRoadSegment[] }
export interface LevelRoadSample {
  readonly id:string; readonly kind:LevelRoadKind; readonly surface:RoadSurface;
  readonly x:number; readonly y:number; readonly z:number; readonly distance:number; readonly grade:number;
  readonly lateralDistance:number; readonly condition:RoadCondition; readonly headroom:number;
}
export interface LevelRoadLeg { readonly id:string; readonly from:string; readonly to:string; readonly length:number }
export type LevelBodySweep = {readonly kind:"clear"} | {readonly kind:"blocked";readonly reason:"width"|"clearance"|"direction"|"deck";readonly obstacleId:string} | {readonly kind:"budget"};
interface Indexed { segment:LevelRoadSegment; a:LevelRoadNode; b:LevelRoadNode; horizontal:number; length:number }
const surfaces:readonly RoadSurface[]=["asphalt","cobblestone","gravel","dirt","concrete"];
const kinds:readonly LevelRoadKind[]=["ground","bridge","viaduct","tunnel","ramp"];
const BIN=64,MAX_ITEMS=4096,MAX_INDEX=100000;
const validId=(v:unknown):v is string=>typeof v==="string"&&v.trim()===v&&v.length>0&&v.length<=100;
const finite=(v:unknown,limit:number):v is number=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<=limit;
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const bin=(v:number)=>Math.floor(v/BIN);
const key=(x:number,y:number)=>x+":"+y;
const initial=(surface:RoadSurface):RoadCondition=>({wetness:0,mud:0,ice:0,grip:1,dust:surface==="dirt"||surface==="gravel"?1:0});

/** Authored metric network. Intersections connect ONLY by shared node ID;
 * overlaps in XY/elevation never create implicit junctions. Immutable topology,
 * spatial bins for contact queries, and separate climate state for each segment. */
export class LevelRoadNetwork {
  readonly config:LevelRoadConfig;
  private readonly nodes=new Map<string,LevelRoadNode>();
  private readonly segments=new Map<string,Indexed>();
  private readonly bins=new Map<string,Indexed[]>();
  private readonly adjacent=new Map<string,LevelRoadLeg[]>();
  private readonly conditions=new Map<string,RoadCondition>();
  constructor(raw:unknown={nodes:[],segments:[]}) {
    if(!record(raw)||!Array.isArray(raw.nodes)||!Array.isArray(raw.segments)||raw.nodes.length>MAX_ITEMS||raw.segments.length>MAX_ITEMS)throw new RangeError("Invalid level road data");
    for(const n of raw.nodes){
      if(!record(n)||!validId(n.id)||this.nodes.has(n.id)||!finite(n.x,1e7)||!finite(n.y,1e7)||!finite(n.z,1e4))throw new RangeError("Invalid level road node");
      const node=Object.freeze({id:n.id,x:n.x,y:n.y,z:n.z});
      this.nodes.set(node.id,node);this.adjacent.set(node.id,[]);
    }
    let work=0;
    for(const s of raw.segments){
      if(!record(s)||!validId(s.id)||this.segments.has(s.id)||!validId(s.from)||!validId(s.to)||!kinds.includes(s.kind as LevelRoadKind)||!surfaces.includes(s.surface as RoadSurface)||!finite(s.width,40)||s.width<1||(s.oneWay!==undefined&&typeof s.oneWay!=="boolean"))throw new RangeError("Invalid level road segment");
      const a=this.nodes.get(s.from),b=this.nodes.get(s.to);
      if(!a||!b||a===b)throw new RangeError("Unknown or repeated road endpoint");
      const horizontal=Math.hypot(b.x-a.x,b.y-a.y);
      if(horizontal<.1||horizontal>10000||Math.abs(b.z-a.z)/horizontal>.25)throw new RangeError("Invalid road length or grade");
      if(s.deckThickness!==undefined&&(!finite(s.deckThickness,10)||s.deckThickness<=0||!["bridge","viaduct","ramp"].includes(s.kind as string)))throw new RangeError("Invalid deck thickness");
      if(s.kind==="tunnel"&&(!finite(s.clearance,20)||s.clearance<1))throw new RangeError("Tunnel clearance required");
      if(s.kind!=="tunnel"&&s.clearance!==undefined)throw new RangeError("Clearance belongs to tunnels");
      const segment:LevelRoadSegment=Object.freeze({id:s.id,from:s.from,to:s.to,kind:s.kind as LevelRoadKind,width:s.width,surface:s.surface as RoadSurface,oneWay:s.oneWay??false,...(["bridge","viaduct","ramp"].includes(s.kind as string)?{deckThickness:(s.deckThickness as number|undefined)??.6}:{}),...(s.kind==="tunnel"?{clearance:s.clearance as number}:{})});
      const length=Math.hypot(horizontal,b.z-a.z),indexed={segment,a,b,horizontal,length};
      const pad=segment.width/2,l=bin(Math.min(a.x,b.x)-pad),r=bin(Math.max(a.x,b.x)+pad),t=bin(Math.min(a.y,b.y)-pad),u=bin(Math.max(a.y,b.y)+pad);
      work+=(r-l+1)*(u-t+1);if(work>MAX_INDEX)throw new RangeError("Level road spatial budget exceeded");
      this.segments.set(segment.id,indexed);this.conditions.set(segment.id,initial(segment.surface));
      for(let y=t;y<=u;y++)for(let x=l;x<=r;x++){const k=key(x,y),list=this.bins.get(k)??[];if(list.length>=128)throw new RangeError("Level road bin density exceeded");list.push(indexed);this.bins.set(k,list);}
      this.adjacent.get(a.id)!.push(Object.freeze({id:segment.id,from:a.id,to:b.id,length}));
      if(!segment.oneWay)this.adjacent.get(b.id)!.push(Object.freeze({id:segment.id,from:b.id,to:a.id,length}));
    }
    this.config=Object.freeze({nodes:Object.freeze([...this.nodes.values()]),segments:Object.freeze([...this.segments.values()].map(s=>s.segment))});
  }
  /** Deterministic minimum-hop route; graph connectivity is explicit. */
  route(from:string,to:string,body?:MetricBody):readonly LevelRoadLeg[]|null {
    if(body)validateMetricBody(body);
    const checked=new Map<string,boolean>(),budget={remaining:100000};
    if(!this.nodes.has(from)||!this.nodes.has(to))return null;
    const queue=[from],prev=new Map<string,LevelRoadLeg|null>([[from,null]]);
    for(let i=0;i<queue.length;i++){
      const n=queue[i]!;if(n===to)break;
      for(const e of this.adjacent.get(n)??[])if(!prev.has(e.to)){
        if(body){
          // Geometry is identical in either permitted direction; each edge is checked once.
          if(!checked.has(e.id)){
            const result=this.sweepBodyInternal(this.segments.get(e.id)!,0,e.length,body,budget);
            if(result.kind==="budget")return null;
            checked.set(e.id,result.kind==="clear");
          }
          if(!checked.get(e.id))continue;
        }
        prev.set(e.to,e);queue.push(e.to);
      }
    }
    if(!prev.has(to))return null;
    const result:LevelRoadLeg[]=[];let cursor=to;
    while(cursor!==from){const e=prev.get(cursor)!;result.push(e);cursor=e.from;}
    return result.reverse();
  }
  /** Continuous metric occupancy along an explicit road. Unknown IDs or
   * invalid distances reject; callers never silently fall back to XY.
   * Body width, length and height are full dimensions in metres. */
  sweepBody(id:string,fromDistance:number,toDistance:number,body:MetricBody):LevelBodySweep {
    validateMetricBody(body);
    const s=this.segments.get(id);
    if(!s)throw new RangeError("Unknown level road");
    if(![fromDistance,toDistance].every(d=>Number.isFinite(d)&&d>=0&&d<=s.length+1e-8))
      throw new RangeError("Invalid segment distance");
    return this.sweepBodyInternal(s,Math.min(fromDistance,s.length),Math.min(toDistance,s.length),body,{remaining:100000});
  }
  private sweepBodyInternal(s:Indexed,from:number,to:number,body:MetricBody,budget:{remaining:number}):LevelBodySweep {
    const id=s.segment.id,blocked=(reason:"width"|"clearance"|"direction"|"deck",obstacleId=id):LevelBodySweep=>({kind:"blocked",reason,obstacleId});
    if(--budget.remaining<0)return {kind:"budget"};
    if(to<from&&s.segment.oneWay)return blocked("direction");
    if(body.width>s.segment.width)return blocked("width");
    if(body.height>(s.segment.clearance??Infinity))return blocked("clearance");
    const point=(d:number)=>({x:s.a.x+(s.b.x-s.a.x)*d/s.length,y:s.a.y+(s.b.y-s.a.y)*d/s.length,z:s.a.z+(s.b.z-s.a.z)*d/s.length});
    const a=point(from),b=point(to),radius=Math.hypot(body.length,body.width)/2;
    // Cap extension of a conservative deck footprint may reach past indexed
    // capsule bounds by at most half of the maximum authored width (20 m).
    const pad=radius+20,l=bin(Math.min(a.x,b.x)-pad),r=bin(Math.max(a.x,b.x)+pad),
      t=bin(Math.min(a.y,b.y)-pad),u=bin(Math.max(a.y,b.y)+pad);
    budget.remaining-=(r-l+1)*(u-t+1);
    if(budget.remaining<0)return {kind:"budget"};
    const candidates=new Set<Indexed>();
    for(let y=t;y<=u;y++)for(let x=l;x<=r;x++){
      const list=this.bins.get(key(x,y))??[];
      budget.remaining-=list.length;
      if(budget.remaining<0)return {kind:"budget"};
      for(const other of list)if(other!==s&&other.segment.deckThickness!==undefined)candidates.add(other);
    }
    for(const other of [...candidates].sort((a,b)=>a.segment.id<b.segment.id?-1:a.segment.id>b.segment.id?1:0)){
      let lo=Math.min(from,to),hi=Math.max(from,to);
      // Authored adjoining surfaces share support at the joint. Ignore only
      // the local seam, never an entire connected segment (which may overlap
      // again or rise above the body farther from the endpoint).
      const seam=(radius+other.segment.width/2)*s.length/s.horizontal;
      if(s.a.id===other.a.id||s.a.id===other.b.id){if(hi<=seam)continue;lo=Math.max(lo,seam);}
      if(s.b.id===other.a.id||s.b.id===other.b.id){if(lo>=s.length-seam)continue;hi=Math.min(hi,s.length-seam);}
      if(lo>hi)continue;
      if(intersectsSlopedDeck(point(lo),point(hi),{x:s.b.x-s.a.x,y:s.b.y-s.a.y},body,
        {a:other.a,b:other.b,width:other.segment.width,thickness:other.segment.deckThickness!}))
        return blocked("deck",other.segment.id);
    }
    return {kind:"clear"};
  }
  private project(s:Indexed,x:number,y:number):{t:number;lateralDistance:number} {
    const t=Math.max(0,Math.min(1,((x-s.a.x)*(s.b.x-s.a.x)+(y-s.a.y)*(s.b.y-s.a.y))/(s.horizontal*s.horizontal)));
    return {t,lateralDistance:Math.hypot(x-(s.a.x+(s.b.x-s.a.x)*t),y-(s.a.y+(s.b.y-s.a.y)*t))};
  }
  private nearby(x:number,y:number){return this.bins.get(key(bin(x),bin(y)))??[];}
  private build(s:Indexed,t:number,lateralDistance:number,x:number,y:number):LevelRoadSample {
    const z=s.a.z+(s.b.z-s.a.z)*t;
    let headroom=s.segment.clearance??Infinity;
    for(const other of this.nearby(x,y)){
      if(other===s||other.segment.deckThickness===undefined)continue;
      const p=this.project(other,x,y);
      if(p.lateralDistance>other.segment.width/2)continue;
      const upper=other.a.z+(other.b.z-other.a.z)*p.t;
      // Connected endpoints are ramp/deck transitions, not overhead obstructions.
      if(s.a.id===other.a.id||s.a.id===other.b.id||s.b.id===other.a.id||s.b.id===other.b.id)continue;
      if(upper>z+.05)headroom=Math.max(0,Math.min(headroom,upper-other.segment.deckThickness-z));
    }
    return {id:s.segment.id,kind:s.segment.kind,surface:s.segment.surface,x,y,z,distance:s.length*t,grade:(s.b.z-s.a.z)/s.horizontal,lateralDistance,condition:{...this.conditions.get(s.segment.id)!},headroom};
  }
  /** All surfaces under a horizontal point (lowest first), never collapse Z. */
  at(x:number,y:number):readonly LevelRoadSample[] {
    if(!finite(x,1e7)||!finite(y,1e7))throw new RangeError("Invalid level road query");
    return this.nearby(x,y).flatMap(s=>{const p=this.project(s,x,y);return p.lateralDistance<=s.segment.width/2?[this.build(s,p.t,p.lateralDistance,x,y)]:[];}).sort((a,b)=>a.z-b.z||a.id.localeCompare(b.id));
  }
  /** Sample along an identified deck. Distance is true 3D length in metres. */
  sample(id:string,distance:number):LevelRoadSample|undefined {
    const s=this.segments.get(id);if(!s)return;
    if(!Number.isFinite(distance)||distance<0||distance>s.length+1e-8)throw new RangeError("Invalid segment distance");
    const t=Math.min(1,distance/s.length),x=s.a.x+(s.b.x-s.a.x)*t,y=s.a.y+(s.b.y-s.a.y)*t;
    return this.build(s,t,0,x,y);
  }
  /** Driven by RoadNetwork.step, never by rendering. Tunnel roof shields direct
   * precipitation; tunnel portal flood/drainage is not yet modeled. */
  step(weather:RoadWeather,seconds:number):void {
    if(!Number.isFinite(seconds)||seconds<0||![weather.rain,weather.sun,weather.temperatureC].every(Number.isFinite))throw new RangeError("Invalid level climate step");
    if(seconds===0)return;
    for(const [id,s] of this.segments){const climate=s.segment.kind==="tunnel"?{...weather,rain:0,sun:0}:weather;
      this.conditions.set(id,updateRoadCondition(s.segment.surface,this.conditions.get(id)!,climate,seconds));}
  }
}
