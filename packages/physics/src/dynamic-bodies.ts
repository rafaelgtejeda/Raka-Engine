import type { GridPoint } from "./sweep";
import { heightSpansOverlap, validateGridVolume, type GridVolume } from "./volume";

export interface DynamicBody {
  readonly id:string;
  readonly position:GridPoint;
  readonly volume:GridVolume;
}
export type DynamicSweepResult =
  | {readonly kind:"clear"}
  | {readonly kind:"blocked";readonly bodyId:string;readonly time:number}
  | {readonly kind:"budget"};
const MAX_COORD=2**30, BIN=4, MAX_BINS=4096, MAX_REFERENCES=32768, MAX_INDEX_REFERENCES=100000;
export const MAX_DYNAMIC_BODIES=1024;
function validatePoint(p:GridPoint):void {
  if(!p||![p.x,p.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=MAX_COORD))
    throw new RangeError("Invalid body position");
}
function validateBody(b:DynamicBody):void {
  if(!b||typeof b.id!=="string"||!b.id.trim()||b.id.length>128)throw new RangeError("Invalid body ID");
  validatePoint(b.position);validateGridVolume(b.volume);
}
/** Exact continuous AABB contact for two linear translations over the same
 * normalized tick. XY is in tiles, height spans in the same caller datum.
 * Horizontal touching is blocked; vertical contact alone is allowed.
 * No rotation, vertical motion, force or impulse response. */
export function movingVolumeContact(
  a:DynamicBody,aTo:GridPoint,b:DynamicBody,bTo:GridPoint
):number|null {
  validateBody(a);validateBody(b);validatePoint(aTo);validatePoint(bTo);
  if(!heightSpansOverlap(a.volume,b.volume))return null;
  let enter=0,exit=1;
  const axis=(p:number,q:number,extent:number):boolean=>{
    const d=q-p;
    if(d===0)return Math.abs(p)<=extent;
    const t1=(-extent-p)/d,t2=(extent-p)/d;
    enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));
    return enter<=exit;
  };
  if(!axis(a.position.x-b.position.x,aTo.x-bTo.x,a.volume.halfWidth+b.volume.halfWidth)||
     !axis(a.position.y-b.position.y,aTo.y-bTo.y,a.volume.halfDepth+b.volume.halfDepth))return null;
  return enter||0;
}
interface RecordBody { start:DynamicBody; end:GridPoint; keys:string[]; attempted:boolean }
function sweptKeys(body:DynamicBody,end:GridPoint):string[]|null {
  const {position:p,volume:v}=body;
  const l=Math.floor((Math.min(p.x,end.x)-v.halfWidth)/BIN),r=Math.floor((Math.max(p.x,end.x)+v.halfWidth)/BIN);
  const t=Math.floor((Math.min(p.y,end.y)-v.halfDepth)/BIN),b=Math.floor((Math.max(p.y,end.y)+v.halfDepth)/BIN);
  if((r-l+1)*(b-t+1)>MAX_BINS)return null;
  const keys:string[]=[];
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)keys.push(x+":"+y);
  return keys;
}
function copyBody(b:DynamicBody):DynamicBody {
  return {id:b.id,position:{x:b.position.x,y:b.position.y},volume:{...b.volume}};
}
/** Authoritative kinematic step reservation index. One owner per simulation
 * region/tick. Each unprocessed body is stationary; accepted translations
 * reserve their full time-parametrized trajectory. Later moves test relative
 * motion against those reservations, not just final positions. Thus crossing,
 * swaps and overtaking cannot introduce intersections even with sequential
 * decisions. Conservative priority: a body cannot assume another will move.
 * Caller chooses ordering (rotate per tick for fairness). */
export class DynamicBodyIndex {
  private readonly bodies=new Map<string,RecordBody>();
  private readonly bins=new Map<string,Set<string>>();
  private references=0;
  constructor(initial:readonly DynamicBody[]=[]){
    if(!Array.isArray(initial)||initial.length>MAX_DYNAMIC_BODIES)throw new RangeError("Body budget exceeded");
    for(const b of initial){
      const result=this.tryAdd(b);
      if(result.kind!=="clear")throw new RangeError("Invalid initial body occupancy: "+b.id);
    }
  }
  private insert(id:string,keys:string[]):void{
    this.references+=keys.length;
    for(const k of keys){let set=this.bins.get(k);if(!set){set=new Set();this.bins.set(k,set);}set.add(id);}
  }
  private erase(id:string,keys:string[]):void{
    this.references-=keys.length;
    for(const k of keys){const set=this.bins.get(k)!;set.delete(id);if(!set.size)this.bins.delete(k);}
  }
  private check(body:DynamicBody,end:GridPoint,keys:string[],currentOnly:boolean):DynamicSweepResult{
    const ids=new Set<string>();let work=keys.length;
    for(const k of keys){
      const set=this.bins.get(k);if(!set)continue;
      work+=set.size;if(work>MAX_REFERENCES)return {kind:"budget"};
      for(const id of set)if(id!==body.id)ids.add(id);
    }
    let time=Infinity,bodyId="";
    for(const id of ids){
      const r=this.bodies.get(id)!;
      const other=currentOnly?{...r.start,position:r.end}:r.start;
      const hit=movingVolumeContact(body,end,other,r.end);
      if(hit!==null&&(hit<time||(hit===time&&id<bodyId))){time=hit;bodyId=id;}
    }
    return time!==Infinity?{kind:"blocked",bodyId,time}:{kind:"clear"};
  }
  /** Insert a non-overlapping stationary body. During a tick it also checks
   * accepted translations, so spawning cannot intersect earlier motion. */
  tryAdd(raw:DynamicBody):DynamicSweepResult{
    validateBody(raw);
    if(this.bodies.has(raw.id))throw new RangeError("Duplicate body ID");
    if(this.bodies.size>=MAX_DYNAMIC_BODIES)return {kind:"budget"};
    const body=copyBody(raw),keys=sweptKeys(body,body.position);
    if(!keys||this.references+keys.length>MAX_INDEX_REFERENCES)return {kind:"budget"};
    const result=this.check(body,body.position,keys,false);
    if(result.kind==="clear"){
      this.bodies.set(body.id,{start:body,end:body.position,keys,attempted:false});
      this.insert(body.id,keys);
    }
    return result;
  }
  /** Detached current position/volume, never exposes reservations or mutation. */
  body(id:string):DynamicBody|undefined{
    const r=this.bodies.get(id);
    return r?copyBody({...r.start,position:r.end}):undefined;
  }
  /** Exact stationary occupancy used by spawn and synchronous pathfinding.
   * Self excluded by ID. Budget exhaustion is treated as occupied. */
  canOccupy(body:DynamicBody):boolean{
    validateBody(body);
    const keys=sweptKeys(body,body.position);
    return !!keys&&this.check(body,body.position,keys,true).kind==="clear";
  }
  /** One attempted move per body per tick. Failure leaves it stationary. */
  tryMove(id:string,to:GridPoint):DynamicSweepResult{
    validatePoint(to);
    const r=this.bodies.get(id);
    if(!r)throw new RangeError("Unknown body");
    if(r.attempted)throw new Error("Body already processed this tick");
    const keys=sweptKeys(r.start,to);
    const result=keys&&this.references-r.keys.length+keys.length<=MAX_INDEX_REFERENCES?this.check(r.start,to,keys,false):{kind:"budget" as const};
    r.attempted=true;
    if(result.kind==="clear"&&keys){
      this.erase(id,r.keys);r.keys=keys;r.end={x:to.x,y:to.y};this.insert(id,keys);
    }
    return result;
  }
  /** Begin the next tick at all committed endpoints. Spatial index and
   * reservations are transient; callers persist body poses, not derived bins. */
  beginStep():void{
    this.bins.clear();this.references=0;
    for(const [id,r] of this.bodies){
      r.start={...r.start,position:r.end};r.keys=sweptKeys(r.start,r.end)!;r.attempted=false;this.insert(id,r.keys);
    }
  }
}
