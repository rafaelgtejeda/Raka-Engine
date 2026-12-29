/** Deterministic fixed-step simulation clock; rendering is independent. */
export class FixedStepClock {
  private accumulator = 0;
  private readonly backlogLimit:number;
  private readonly epsilon:number;
  constructor(readonly step = 1 / 60, readonly maxSteps = 5) {
    if (!Number.isFinite(step) || step <= 0 || !Number.isSafeInteger(maxSteps) || maxSteps < 1 || maxSteps > 10000 || !Number.isFinite(step*maxSteps)) throw new RangeError("Invalid clock configuration");
    this.backlogLimit=step*maxSteps;
    // Rounding error proportional to the bounded accumulated time, not
    // absolute wall-clock seconds. Tiny genuinely incomplete frames remain.
    this.epsilon=(step*Number.EPSILON)*maxSteps*4;
  }
  /** Advance by elapsed seconds; return interpolation fraction. Excess backlog is discarded. */
  advance(elapsed: number, update: (dt: number) => void): number {
    if (!Number.isFinite(elapsed) || elapsed < 0) throw new RangeError("Invalid elapsed time");
    this.accumulator = Math.min(this.accumulator + elapsed, this.backlogLimit);
    let count = 0;
    while (count < this.maxSteps && (this.accumulator >= this.step || (this.accumulator>0&&this.step-this.accumulator<=this.epsilon))) {
      this.accumulator = Math.max(0,this.accumulator-this.step);
      if(this.accumulator<=this.epsilon)this.accumulator=0;
      update(this.step);
      count++;
    }
    return this.accumulator / this.step;
  }
  reset(): void { this.accumulator = 0; }
}
