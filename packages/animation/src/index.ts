export class AnimationClip<T> {
 constructor(readonly frames:readonly T[],readonly fps:number,readonly loop=true){if(!frames.length||!Number.isFinite(fps)||fps<=0)throw new RangeError("Invalid clip");}
 sample(seconds:number):T {if(!Number.isFinite(seconds)||seconds<0)throw new RangeError("Invalid time");const index=Math.floor(seconds*this.fps);return this.frames[this.loop?index%this.frames.length:Math.min(index,this.frames.length-1)]!;}
}