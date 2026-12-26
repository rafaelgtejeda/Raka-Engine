import {Container,Sprite,type Texture} from "pixi.js";
import {resolveSkeleton,type Bone2D} from "../../animation/src/skeleton";
import {resolveSpriteAttachments,type SpriteAttachment2D} from "../../animation/src/skeleton-attachments";
/** Screen-space skeletal view. The caller owns textures and mounts the container. */
export class SkeletalSpriteView extends Container {
 private parts:Sprite[]=[];
 updatePose(bones:readonly Bone2D[],attachments:readonly SpriteAttachment2D[],textureFor:(id:string)=>Texture|undefined):void{
  const resolved=resolveSpriteAttachments(resolveSkeleton(bones),attachments);
  const textures=resolved.map(a=>{const texture=textureFor(a.textureId);if(!texture)throw new Error("Unknown skeletal texture: "+a.textureId);return texture;});
  while(this.parts.length>resolved.length){const part=this.parts.pop()!;this.removeChild(part);part.destroy();}
  for(let i=0;i<resolved.length;i++){
   const a=resolved[i]!,texture=textures[i]!;
   let part=this.parts[i];
   if(!part){part=new Sprite(texture);part.anchor.set(.5);this.parts.push(part);this.addChild(part);}
   part.texture=texture;part.position.set(a.x,a.y);part.rotation=a.rotation;
  }
 }
}
