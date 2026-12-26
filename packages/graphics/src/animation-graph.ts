import {AnimationStateMachine,type Transition} from "../../animation/src/state-machine";
import {SpriteAnimator} from "./sprite-animation";
import {SpriteCrossfade} from "./animation-blend";

/** Drives playback and optional state-entry crossfades. Bind crossfade to the tile renderer. */
export class SpriteAnimationGraph<C>{
 readonly machine:AnimationStateMachine<C>;
 readonly crossfade=new SpriteCrossfade();
 constructor(readonly animator:SpriteAnimator,initial:string,states:readonly string[],transitions:readonly Transition<C>[],blendSeconds=0){
  if(!Number.isFinite(blendSeconds)||blendSeconds<0)throw new RangeError("Invalid blend duration");
  let initialized=false;
  this.machine=new AnimationStateMachine(initial,states,transitions,s=>{
   const from=initialized?animator.frame:undefined;
   animator.play(s,true);
   const to=animator.frame;
   if(to)this.crossfade.transition(from,to,blendSeconds);
   initialized=true;
  });
 }
 update(dt:number,context:Readonly<C>):void{
  this.animator.step(dt);
  this.crossfade.step(dt);
  const frame=this.animator.frame;
  if(frame)this.crossfade.follow(frame);
  this.machine.step(dt,context);
 }
}
