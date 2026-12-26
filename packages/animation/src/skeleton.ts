/** Local bone transforms in world units and radians. Parents precede children. */
export interface Bone2D { readonly name:string; readonly parent:string|null; readonly x:number; readonly y:number; readonly rotation:number; }
export interface BonePose2D { readonly x:number; readonly y:number; readonly rotation:number; }

/** Resolve local transforms into world space without mutating the input pose. */
export function resolveSkeleton(bones:readonly Bone2D[]):ReadonlyMap<string,BonePose2D>{
 const world=new Map<string,BonePose2D>();
 for(const bone of bones){
  if(!bone.name||world.has(bone.name)||![bone.x,bone.y,bone.rotation].every(Number.isFinite))throw new Error("Invalid bone");
  if(bone.parent===null){world.set(bone.name,{x:bone.x,y:bone.y,rotation:bone.rotation});continue;}
  const parent=world.get(bone.parent);
  if(!parent)throw new Error("Parent must precede child");
  const c=Math.cos(parent.rotation),s=Math.sin(parent.rotation);
  world.set(bone.name,{x:parent.x+bone.x*c-bone.y*s,y:parent.y+bone.x*s+bone.y*c,rotation:parent.rotation+bone.rotation});
 }
 return world;
}

/** Blend translation and shortest-arc rotation between two local poses. */
export function blendBonePose(a:BonePose2D,b:BonePose2D,t:number):BonePose2D{
 if(!Number.isFinite(t)||t<0||t>1||![a.x,a.y,a.rotation,b.x,b.y,b.rotation].every(Number.isFinite))throw new RangeError("Invalid pose blend");
 const delta=Math.atan2(Math.sin(b.rotation-a.rotation),Math.cos(b.rotation-a.rotation));
 return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,rotation:a.rotation+delta*t};
}
