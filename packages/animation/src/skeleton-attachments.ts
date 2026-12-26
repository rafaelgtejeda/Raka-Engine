import {type BonePose2D} from "./skeleton";
/** Sprite attachment offsets are expressed in the bone's local coordinate system. */
export interface SpriteAttachment2D extends BonePose2D {
 readonly bone:string; readonly textureId:string; readonly order:number;
}
export interface ResolvedSpriteAttachment2D extends SpriteAttachment2D {}
export function resolveSpriteAttachments(pose:ReadonlyMap<string,BonePose2D>,attachments:readonly SpriteAttachment2D[]):ResolvedSpriteAttachment2D[]{
 return attachments.map(a=>{
  const bone=pose.get(a.bone);
  if(!bone||!a.textureId||![a.x,a.y,a.rotation,a.order].every(Number.isFinite))throw new Error("Invalid sprite attachment");
  const c=Math.cos(bone.rotation),s=Math.sin(bone.rotation);
  return {...a,x:bone.x+a.x*c-a.y*s,y:bone.y+a.x*s+a.y*c,rotation:bone.rotation+a.rotation};
 }).sort((a,b)=>a.order-b.order);
}
