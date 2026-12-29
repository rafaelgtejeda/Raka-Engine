import type {SurfaceDecal} from "../../graphics/src/contracts";
import {asphaltGrain,type RoadAxis,type RoadCell,type RoadCondition,type RoadConnections,type RoadFixture,type SignalColor} from "@raka/world";

export type RoadArtworkKind="grain"|"centerline"|"edge"|"crosswalk"|"bump"|"pothole"|"patch"|"crack"|"signal"|"sign"|"drain";
export interface RoadArtwork extends SurfaceDecal {readonly kind:RoadArtworkKind}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const rectangle=(kind:RoadArtworkKind,axis:RoadAxis,a:number,b:number,c:number,d:number,color:number,alpha=1):RoadArtwork=>{
  const points=[{u:a,v:c},{u:b,v:c},{u:b,v:d},{u:a,v:d}].map(p=>axis==="x"?p:{u:p.v,v:p.u});
  return {kind,color,alpha,points};
};
const polygon=(kind:RoadArtworkKind,axis:RoadAxis,points:readonly [number,number][],color:number,alpha=1):RoadArtwork=>({
  kind,color,alpha,points:points.map(([u,v])=>axis==="x"?{u,v}:{u:v,v:u})
});
/** Bounded, deterministic artwork for the existing one-cell-wide raster. All
 * markings are synthetic, not inferred OSM lane geometry or legal signage.
 * Junctions, corners and dead ends intentionally have no centerline. */
export function roadArtwork(cell:RoadCell,condition:RoadCondition,links:RoadConnections,fixtures:readonly RoadFixture[],metersPerTile:number,signals?:Readonly<Record<RoadAxis,SignalColor|null>>):readonly RoadArtwork[]{
  if(!Number.isFinite(metersPerTile)||metersPerTile<=0)throw new RangeError("Invalid tile scale");
  const out:RoadArtwork[]=[];
  const xStraight=links.west&&links.east&&!links.north&&!links.south;
  const yStraight=links.north&&links.south&&!links.west&&!links.east;
  const axis:RoadAxis|null=xStraight?"x":yStraight?"y":null;
  // A small curb grate is a ground decal, not a model of the underground
  // network. Draw before lower-priority grain to preserve the decal budget.
  for(const drain of fixtures)if(drain.kind==="storm-drain"){
    const v=drain.side==="negative"?.025:.895;
    out.push(rectangle("drain",drain.axis,.36,.64,v,v+.08,0x888b87));
    out.push(rectangle("drain",drain.axis,.38,.62,v+.012,v+.068,0x202629));
    for(let i=0;i<4;i++){
      const u=.40+i*.055;out.push(rectangle("drain",drain.axis,u,u+.021,v+.013,v+.067,0x747c7e));
    }
  }
  // Stable road ID is not needed for world-anchored grain; wetness reduces contrast.
  if(cell.surface==="asphalt")for(let i=0;i<5;i++){
    const u=.035+asphaltGrain(cell.x,cell.y,i*3+17)*.88;
    const v=.035+asphaltGrain(cell.x,cell.y,i*3+18)*.88;
    out.push(rectangle("grain","x",u,u+.025,v,v+.018,i%2?0xa4a8a9:0x15191b,.20*(1-clamp(condition.wetness)*.65)));
  }
  const painted=cell.surface==="asphalt"||cell.surface==="concrete";
  const crossing=fixtures.some(f=>f.kind==="crosswalk");
  const irregular=fixtures.some(f=>f.kind==="pothole"||f.kind==="speed-bump");
  if(axis&&painted){
    // Stripe phase is global, so chunk boundaries cannot restart the pattern.
    const index=axis==="x"?cell.x:cell.y;
    if(!crossing&&!irregular&&((index%2)+2)%2===0)out.push(rectangle("centerline",axis,.12,.88,.487,.513,0xd2b357,.91));
    out.push(rectangle("edge",axis,0,1,.065,.085,0xd2d4ce,.78),rectangle("edge",axis,0,1,.915,.935,0xd2d4ce,.78));
  }
  // Crossings on junction cells have no approach data: retain inspector
  // but suppress ambiguous pavement paint rather than inventing alignment.
  if(axis&&painted&&fixtures.some(f=>f.kind==="crosswalk"&&f.axis===axis)){
    for(let i=0;i<6;i++){const v=.15+i*.12;out.push(rectangle("crosswalk",axis,.36,.64,v,v+.07,0xecece6,.92));}
  }
  for(const f of fixtures){
    if(f.kind==="speed-bump"){
      const l=clamp(f.lengthMeters/metersPerTile),a=.5-l/2;
      // Strips use the same authored footprint as the cosine-profile sampler.
      const intensity=clamp(f.heightMeters/.5);
      const colors=[0x484b49,0x72706a,0x969288,0x746e60,0x343735];
      for(let i=0;i<5;i++)out.push(rectangle("bump",f.axis,a+l*i/5,a+l*(i+1)/5,.12,.88,colors[i]!, .48+intensity*.52));
    }else if(f.kind==="pothole"){
      const l=clamp(f.lengthMeters/metersPerTile),a=.5-l/2,b=.5+l/2;
      out.push(polygon("pothole",f.axis,[[a,.46],[a+l*.2,.35],[b-l*.22,.31],[b,.49],[b-l*.15,.63],[a+l*.25,.66]],0x77766f,.8));
      out.push(polygon("pothole",f.axis,[[a+l*.09,.49],[a+l*.26,.39],[b-l*.24,.36],[b-l*.08,.5],[b-l*.19,.60],[a+l*.27,.62]],0x1f2324,.55+clamp(f.heightMeters/.5)*.45));
    }else if(f.kind==="patch"){
      out.push(polygon("patch",f.axis,[[.17,.22],[.73,.18],[.81,.72],[.31,.79],[.19,.61]],0x252b2e,.2+.55*f.severity));
    }else if(f.kind==="crack"){
      out.push(polygon("crack",f.axis,[[.13,.45],[.39,.4],[.52,.59],[.84,.52],[.84,.55],[.51,.63],[.37,.44],[.13,.48]],0x141819,.3+.6*f.severity));
    }else if(f.kind==="signal"&&signals){
      const colors={red:0xe14c45,amber:0xeab94b,green:0x51b77b};
      for(const [orientation,center] of [["x",.23],["y",.77]] as const){
        const color=signals[orientation];if(!color)continue;
        out.push(rectangle("signal",orientation,center-.07,center+.07,.08,.22,0x172126,.95));
        out.push(rectangle("signal",orientation,center-.04,center+.04,.11,.19,colors[color],1));
      }
    }else if(f.kind==="stop"||f.kind==="yield"||f.kind==="speed-limit"){
      // Ground-plane diagnostic markers, not actual signs or authoritative approach direction.
      const color=f.kind==="stop"?0xc9423d:f.kind==="yield"?0xe7c16b:0xe4e4db;
      out.push(rectangle("sign",f.axis,.25,.30,.18,.82,color,.95));
    }
  }
  return out.slice(0,32);
}
