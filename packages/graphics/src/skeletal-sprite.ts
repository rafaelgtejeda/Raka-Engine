import {Container,Sprite,type Texture} from "pixi.js";
import {resolveSkeleton,type Bone2D} from "../../animation/src/skeleton";
import {resolveSpriteAttachments,type SpriteAttachment2D} from "../../animation/src/skeleton-attachments";
/** Cache scoped to one synchronous render; never reuse across frames. */
export class SkeletalPoseCache {
 private poses=new WeakMap<readonly Bone2D[],WeakMap<readonly SpriteAttachment2D[],ReturnType<typeof resolveSpriteAttachments>>>();
 resolve(bones:readonly Bone2D[],attachments:readonly SpriteAttachment2D[]){
  let byAttachment=this.poses.get(bones);if(!byAttachment){byAttachment=new WeakMap();this.poses.set(bones,byAttachment);}
  let pose=byAttachment.get(attachments);if(!pose){pose=resolveSpriteAttachments(resolveSkeleton(bones),attachments);byAttachment.set(attachments,pose);}return pose;
 }
}
/** Screen-space skeletal view. The caller owns textures and mounts the container. */
export class SkeletalSpriteView extends Container {
 private parts:Sprite[]=[];
 updatePose(bones:readonly Bone2D[],attachments:readonly SpriteAttachment2D[],textureFor:(id:string)=>Texture|undefined,cache?:SkeletalPoseCache):void{
  const resolved=cache?cache.resolve(bones,attachments):resolveSpriteAttachments(resolveSkeleton(bones),attachments);
  const textures=resolved.map(a=>{const texture=textureFor(a.textureId);if(!texture)throw new Error("Unknown skeletal texture: "+a.textureId);return texture;});
  while(this.parts.length>resolved.length){const part=this.parts.pop()!;this.removeChild(part);part.destroy();}
  for(let i=0;i<resolved.length;i++){
   const a=resolved[i]!,texture=textures[i]!;
   let part=this.parts[i];
   if(!part){part=new Sprite(texture);part.anchor.set(.5);this.parts.push(part);this.addChild(part);}
   if(part.texture!==texture)part.texture=texture;part.position.set(a.x,a.y);part.rotation=a.rotation;
  }
 }
}
