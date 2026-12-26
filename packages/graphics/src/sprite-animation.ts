import {AnimationClip,sampleAnimationEvents,type AnimationEvent,type AnimationEventOccurrence} from "../../animation/src/index";
export class SpriteAnimator {
 private clips=new Map<string,AnimationClip<string>>();private active:string|null=null;private elapsed=0;private paused=false;
 private events=new Map<string,readonly AnimationEvent<string>[]>();
 private listeners=new Set<(event:AnimationEventOccurrence<string>)=>void>();
 register(name:string,frames:readonly string[],fps:number,loop=true):void{if(!name||this.clips.has(name)||frames.some(f=>!f))throw new Error("Invalid animation");this.clips.set(name,new AnimationClip([...frames],fps,loop));}
 /** Register markers in seconds, relative to the clip start. */
 setEvents(name:string,events:readonly AnimationEvent<string>[]):void{
  const clip=this.clips.get(name);if(!clip)throw new Error("Unknown animation");
  sampleAnimationEvents(events,clip.frames.length/clip.fps,false,0,0);
  this.events.set(name,events.map(e=>({...e})));
 }
 onEvent(listener:(event:AnimationEventOccurrence<string>)=>void):()=>void{this.listeners.add(listener);return ()=>{this.listeners.delete(listener);};}
 private emit(events:readonly AnimationEventOccurrence<string>[]):void{for(const event of events)for(const listener of [...this.listeners])listener(event);}
 play(name:string,restart=false):void{
  const clip=this.clips.get(name);if(!clip)throw new Error("Unknown animation");
  const changed=this.active!==name||restart;
  if(changed){this.active=name;this.elapsed=0;}this.paused=false;
  if(changed)this.emit(sampleAnimationEvents(this.events.get(name)??[],clip.frames.length/clip.fps,clip.loop,-1,0));
 }
 pause():void{this.paused=true;}
 step(dt:number):void{
  if(!Number.isFinite(dt)||dt<0)throw new RangeError("Invalid delta");
  if(!this.paused&&this.active){
   const clip=this.clips.get(this.active)!;const duration=clip.frames.length/clip.fps;
   const markers=this.events.get(this.active)??[];
   const end=clip.loop?this.elapsed+dt:Math.min(duration,this.elapsed+dt);
   const occurrences=markers.length?sampleAnimationEvents(markers,duration,clip.loop,this.elapsed,end):[];
   this.elapsed=clip.loop?(this.elapsed+dt%duration)%duration:end;
   this.emit(occurrences);
  }
 }
 get frame():string|undefined{return this.active===null?undefined:this.clips.get(this.active)!.sample(this.elapsed);}
}
