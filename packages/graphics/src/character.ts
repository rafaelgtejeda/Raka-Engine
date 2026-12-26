import {SpriteAnimator} from "./sprite-animation";
export type Facing="e"|"se"|"s"|"sw"|"w"|"nw"|"n"|"ne";
const directions:readonly Facing[]=["e","se","s","sw","w","nw","n","ne"];
export function facing(dx:number,dy:number,previous:Facing="s"):Facing{if(![dx,dy].every(Number.isFinite))throw new RangeError("Invalid movement");if(dx===0&&dy===0)return previous;return directions[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8]!;}
export class CharacterAnimation{direction:Facing="s";constructor(readonly animator:SpriteAnimator){} update(dx:number,dy:number,dt:number,running=false):void{this.direction=facing(dx,dy,this.direction);const state=dx===0&&dy===0?"idle":running?"run":"walk";this.animator.play(state+"-"+this.direction);this.animator.step(dt);}}
