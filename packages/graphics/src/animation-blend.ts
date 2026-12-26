/** Crossfade between sprite frames; renderers consume the weighted layers. */
export class SpriteCrossfade {
 private previous: string | undefined;
 private current?: string;
 private elapsed = 0;
 private duration = 0;
 transition(from: string | undefined, to: string, duration: number): void {
  if (!to || !Number.isFinite(duration) || duration < 0) throw new RangeError("Invalid transition");
  this.previous = from === to ? undefined : from;
  this.current = to;
  this.elapsed = 0;
  this.duration = duration;
 }
 /** Update the destination frame without restarting the transition. */
 follow(frame: string): void {
  if (!frame) throw new Error("Invalid frame");
  this.current = frame;
 }
 step(dt: number): void {
  if (!Number.isFinite(dt) || dt < 0) throw new RangeError("Invalid delta");
  this.elapsed = Math.min(this.duration, this.elapsed + dt);
  if (this.elapsed >= this.duration) this.previous = undefined;
 }
 get layers(): readonly {frame:string; alpha:number}[] {
  if (!this.current) return [];
  if (!this.previous || this.duration === 0) return [{frame:this.current,alpha:1}];
  const t = this.elapsed / this.duration;
  return [{frame:this.previous,alpha:1-t},{frame:this.current,alpha:t}];
 }
}
