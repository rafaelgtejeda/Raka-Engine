import {SpriteAnimator} from "./sprite-animation";

/** Independent sprite tracks, ordered back to front. */
export class SpriteAnimationLayers {
 private readonly tracks=new Map<string,{animator:SpriteAnimator;order:number;opacity:number}>();
 add(name:string,animator:SpriteAnimator,order=0,opacity=1):void{
  if(!name||this.tracks.has(name)||!Number.isFinite(order)||!Number.isFinite(opacity)||opacity<0||opacity>1)throw new RangeError("Invalid animation layer");
  this.tracks.set(name,{animator,order,opacity});
 }
 remove(name:string):boolean{return this.tracks.delete(name);}
 step(dt:number):void{
  if(!Number.isFinite(dt)||dt<0)throw new RangeError("Invalid delta");
  for(const animator of new Set(Array.from(this.tracks.values(),t=>t.animator)))animator.step(dt);
 }
 get layers():readonly {name:string;frame:string;alpha:number}[]{
  return Array.from(this.tracks.entries()).sort((a,b)=>a[1].order-b[1].order).flatMap(([name,t])=>{
   const frame=t.animator.frame;
   return frame&&t.opacity>0?[{name,frame,alpha:t.opacity}]:[];
  });
 }
}
