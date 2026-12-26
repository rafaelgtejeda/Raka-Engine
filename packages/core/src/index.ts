/** Deterministic fixed-step simulation clock; rendering is independent. */
export class FixedStepClock {
  private accumulator = 0;
  constructor(readonly step = 1 / 60, readonly maxSteps = 5) {
    if (!Number.isFinite(step) || step <= 0 || !Number.isSafeInteger(maxSteps) || maxSteps < 1) throw new RangeError("Invalid clock configuration");
  }
  /** Advance by elapsed seconds; return interpolation fraction. Excess backlog is discarded. */
  advance(elapsed: number, update: (dt: number) => void): number {
    if (!Number.isFinite(elapsed) || elapsed < 0) throw new RangeError("Invalid elapsed time");
    this.accumulator = Math.min(this.accumulator + elapsed, this.step * this.maxSteps);
    let count = 0;
    while (this.accumulator >= this.step && count < this.maxSteps) {
      this.accumulator -= this.step;
      update(this.step);
      count++;
    }
    return this.accumulator / this.step;
  }
  reset(): void { this.accumulator = 0; }
}
