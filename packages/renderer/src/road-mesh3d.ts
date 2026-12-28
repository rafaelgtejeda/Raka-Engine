import {quadMesh,type Mesh3D,type Vec3} from "./mesh3d";
/** Structural subset of LevelRoadNetwork.config: renderer does not own or mutate topology. */
export interface RoadMeshSource {
 readonly nodes:readonly {readonly id:string;readonly x:number;readonly y:number;readonly z:number}[];
 readonly segments:readonly {readonly id:string;readonly from:string;readonly to:string;readonly width:number;readonly kind:string;readonly deckThickness?:number}[];
}
export interface RoadDeckMesh { readonly segmentId:string; readonly top:Mesh3D; readonly deck?:Mesh3D }
/** Straight authored stretches. Collinear, equal-width endpoints coincide across grades.
 * General curve/junction mitering and intersections are intentionally outside this slice. */
export function buildRoadDeckMeshes(source:RoadMeshSource,origin:Vec3=[0,0,0]):readonly RoadDeckMesh[] {
 if(source.nodes.length>4096||source.segments.length>4096||!origin.every(Number.isFinite))throw new RangeError("Road mesh budget exceeded");
 const nodes=new Map(source.nodes.map(n=>[n.id,n]));
 if(nodes.size!==source.nodes.length||source.segments.length!==new Set(source.segments.map(s=>s.id)).size)throw new RangeError("Duplicate IDs");
 return source.segments.map(s=>{
  const a=nodes.get(s.from),b=nodes.get(s.to);
  if(!a||!b||![a.x,a.y,a.z,b.x,b.y,b.z,s.width].every(Number.isFinite)||s.width<1||s.width>40)throw new RangeError("Invalid road geometry");
  const len=Math.hypot(b.x-a.x,b.y-a.y);
  if(len<.1||len>10000||Math.abs(b.z-a.z)/len>.25)throw new RangeError("Invalid road grade");
  const x=-(b.y-a.y)/len*s.width/2,y=(b.x-a.x)/len*s.width/2;
  const at=(n:typeof a,sign:number):Vec3=>[n.x+sign*x-origin[0],n.y+sign*y-origin[1],n.z-origin[2]];
  const al=at(a,1),ar=at(a,-1),br=at(b,-1),bl=at(b,1);
  const top=quadMesh([{corners:[al,ar,br,bl],uv:[al[0],al[1],ar[0],ar[1],br[0],br[1],bl[0],bl[1]]}]);
  if(s.deckThickness===undefined)return {segmentId:s.id,top};
  const t=s.deckThickness;if(!Number.isFinite(t)||t<=0||t>10)throw new RangeError("Invalid deck thickness");
  const down=(v:Vec3):Vec3=>[v[0],v[1],v[2]-t];
  const dl=down(al),dr=down(ar),er=down(br),el=down(bl);
  // Bottom and longitudinal sides only. End-wall/cap generation is a separate junction task:
  // internal transverse faces would cause coincident geometry at ramp/deck transitions.
  const deck=quadMesh([{corners:[dl,el,er,dr]},{corners:[al,bl,el,dl]},{corners:[ar,dr,er,br]}]);
  return {segmentId:s.id,top,deck};
 });
}
