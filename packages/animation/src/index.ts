export class AnimationClip<T> {
 constructor(readonly frames:readonly T[],readonly fps:number,readonly loop=true){if(!frames.length||!Number.isFinite(fps)||fps<=0)throw new RangeError("Invalid clip");}
 sample(seconds:number):T {if(!Number.isFinite(seconds)||seconds<0)throw new RangeError("Invalid time");const index=Math.floor(seconds*this.fps);return this.frames[this.loop?index%this.frames.length:Math.min(index,this.frames.length-1)]!;}
}

/** Events use seconds relative to the start of a clip. */
export interface AnimationEvent<T> { readonly time:number; readonly payload:T; }
export interface AnimationEventOccurrence<T> extends AnimationEvent<T> { readonly elapsed:number; }

/** Samples the half-open interval (from, to]; use from < 0 to include startup events. */
export function sampleAnimationEvents<T>(events:readonly AnimationEvent<T>[],duration:number,loop:boolean,from:number,to:number):AnimationEventOccurrence<T>[] {
 if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(from)||!Number.isFinite(to)||to<from||to<0)throw new RangeError("Invalid timeline");
 const sorted=[...events].sort((a,b)=>a.time-b.time);
 for(const event of sorted)if(!Number.isFinite(event.time)||event.time<0||event.time>=duration)throw new RangeError("Invalid event time");
 const result:AnimationEventOccurrence<T>[]=[];
 if(!sorted.length)return result;
 const first=loop?Math.max(0,Math.floor(from/duration)):0;
 const last=loop?Math.floor(to/duration):0;
 if(!Number.isSafeInteger(last)||last-first>10000)throw new RangeError("Event interval too large");
 for(let cycle=first;cycle<=last;cycle++){
  for(const event of sorted){
   const elapsed=cycle*duration+event.time;
   if(elapsed>from&&elapsed<=to)result.push({...event,elapsed});
  }
 }
 return result;
}

export * from "./skeleton";
export * from "./skeleton-attachments";
export * from "./inverse-kinematics";
export * from "./skeleton-ik";
