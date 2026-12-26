import {AnimationClip} from "../../animation/src/index";
export class SpriteAnimator {
 private clips=new Map<string,AnimationClip<string>>();private active:string|null=null;private elapsed=0;private paused=false;
 register(name:string,frames:readonly string[],fps:number,loop=true):void{if(!name||this.clips.has(name)||frames.some(f=>!f))throw new Error("Invalid animation");this.clips.set(name,new AnimationClip([...frames],fps,loop));}
 play(name:string,restart=false):void{if(!this.clips.has(name))throw new Error("Unknown animation");if(this.active!==name||restart){this.active=name;this.elapsed=0;}this.paused=false;}
 pause():void{this.paused=true;}
 step(dt:number):void{if(!Number.isFinite(dt)||dt<0)throw new RangeError("Invalid delta");if(!this.paused&&this.active){const clip=this.clips.get(this.active)!;const duration=clip.frames.length/clip.fps;this.elapsed=clip.loop?(this.elapsed+dt%duration)%duration:Math.min(duration,this.elapsed+dt);}}
 get frame():string|undefined{return this.active===null?undefined:this.clips.get(this.active)!.sample(this.elapsed);}
}
