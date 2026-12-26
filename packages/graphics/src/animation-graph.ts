import {AnimationStateMachine,type Transition} from "../../animation/src/state-machine";
import {SpriteAnimator} from "./sprite-animation";
export class SpriteAnimationGraph<C>{readonly machine:AnimationStateMachine<C>;constructor(readonly animator:SpriteAnimator,initial:string,states:readonly string[],transitions:readonly Transition<C>[]){this.machine=new AnimationStateMachine(initial,states,transitions,s=>animator.play(s,true));}update(dt:number,context:Readonly<C>):void{this.animator.step(dt);this.machine.step(dt,context);}}
