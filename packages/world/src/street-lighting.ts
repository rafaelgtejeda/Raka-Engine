/** Authoring/gameplay values only; not electrical or civil engineering standards. */
export const STREET_LAMP_MODELS = {
  "concrete-double-t": {heightMeters:9, radiusMeters:19, color:0xffe7bc},
  "concrete-round": {heightMeters:8, radiusMeters:17, color:0xffefd4},
  "metal-curved": {heightMeters:7, radiusMeters:15, color:0xfff1db}
} as const;
export type StreetLampModel=keyof typeof STREET_LAMP_MODELS;
export interface StreetLampSpec {
  readonly id:string; readonly x:number; readonly y:number;
  readonly roadX:number; readonly roadY:number; readonly model:StreetLampModel;
  readonly circuit:string; readonly heightMeters:number;
  readonly provenance:"manual"|"surveyed"|"procedural";
}
export interface StreetLampEnvironment {readonly hour:number;readonly waterDepth:number;readonly hazard:number}
export interface StreetLampSample extends StreetLampSpec {
  readonly powered:boolean;readonly lit:boolean;readonly reason:"daylight"|"outage"|"environment"|"lit";
  readonly color:number;readonly radiusMeters:number;
}
export interface StreetLampBounds {readonly x:number;readonly y:number;readonly width:number;readonly height:number}
const id=(v:unknown):v is string=>typeof v==="string"&&/^[\w.-]{1,64}$/.test(v);
const cell=(x:number,y:number)=>x+":"+y;
const unit=(v:number)=>Number.isFinite(v)&&v>=0&&v<=1;
/** Explicit authored cells. Adjacent non-road cell is not evidence of an actual
 * sidewalk: authors must confirm clearance, accesses and legal placement. */
export class StreetLightingNetwork {
  readonly posts:readonly StreetLampSpec[];
  private readonly byCell=new Map<string,StreetLampSpec>();
  private readonly circuits=new Map<string,boolean>();
  constructor(raw:unknown,canPlace:(x:number,y:number,roadX:number,roadY:number)=>boolean){
    if(!Array.isArray(raw)||raw.length>4096)throw new RangeError("Invalid street lamp budget");
    const ids=new Set<string>();
    const result:StreetLampSpec[]=[];
    for(const v of raw){
      if(!v||typeof v!=="object"||Array.isArray(v))throw new RangeError("Invalid street lamp");
      const {id:postId,x,y,roadX,roadY,model,circuit,heightMeters,provenance}=v;
      if(!id(postId)||ids.has(postId)||!id(circuit)||
        ![x,y,roadX,roadY].every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=1e8)||
        Math.abs(x-roadX)+Math.abs(y-roadY)!==1||
        typeof model!=="string"||!Object.hasOwn(STREET_LAMP_MODELS,model)||
        typeof heightMeters!=="number"||!Number.isFinite(heightMeters)||heightMeters<3||heightMeters>16||
        !["manual","surveyed","procedural"].includes(provenance)||
        this.byCell.has(cell(x,y))||!canPlace(x,y,roadX,roadY))throw new RangeError("Invalid street lamp placement");
      const post=Object.freeze({id:postId,x,y,roadX,roadY,model,circuit,heightMeters,provenance}) as StreetLampSpec;
      ids.add(postId);result.push(post);this.byCell.set(cell(x,y),post);this.circuits.set(circuit,true);
    }
    this.posts=Object.freeze(result.sort((a,b)=>a.id.localeCompare(b.id)));
  }
  at(x:number,y:number):StreetLampSpec|undefined{return this.byCell.get(cell(x,y));}
  circuitIds():readonly string[]{return [...this.circuits.keys()].sort();}
  setCircuitPowered(circuit:string,powered:boolean):void{
    if(!this.circuits.has(circuit)||typeof powered!=="boolean")throw new RangeError("Invalid street lighting circuit");
    this.circuits.set(circuit,powered);
  }
  sample(post:StreetLampSpec,env:StreetLampEnvironment):StreetLampSample{
    const stored=this.at(post.x,post.y);
    if(stored!==post||!Number.isFinite(env.hour)||env.hour<0||env.hour>=24||
      !Number.isFinite(env.waterDepth)||env.waterDepth<0||!unit(env.hazard))throw new RangeError("Invalid street lamp sample");
    const powered=this.circuits.get(post.circuit)===true;
    const reason=!powered?"outage":env.waterDepth>=.3||env.hazard>=.65?"environment":env.hour>=6&&env.hour<18?"daylight":"lit";
    const model=STREET_LAMP_MODELS[post.model];
    return {...post,powered,lit:reason==="lit",reason,color:model.color,radiusMeters:model.radiusMeters};
  }
  /** Bounded, deterministic query; no wall-clock dependence and no state mutation. */
  inBounds(bounds:StreetLampBounds):readonly StreetLampSpec[]{
    if(![bounds.x,bounds.y,bounds.width,bounds.height].every(Number.isSafeInteger)||bounds.width<1||bounds.height<1||bounds.width>128||bounds.height>128)throw new RangeError("Invalid lamp bounds");
    return this.posts.filter(p=>p.x>=bounds.x&&p.y>=bounds.y&&p.x<bounds.x+bounds.width&&p.y<bounds.y+bounds.height);
  }
}
