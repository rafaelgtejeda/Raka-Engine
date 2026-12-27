import { describe, expect, it } from "vitest";
import { FixedStepClock } from "./index";

describe("FixedStepClock qualification", () => {
  it("accumulates fractional frames and emits fixed simulation steps", () => {
    const clock = new FixedStepClock(0.125, 5);
    const updates: number[] = [];
    const update = (dt: number) => updates.push(dt);
    expect(clock.advance(0.0625, update)).toBe(0.5);
    expect(updates).toEqual([]);
    expect(clock.advance(0.0625, update)).toBe(0);
    expect(updates).toEqual([0.125]);
  });
  it("produces equivalent steps for different frame partitions", () => {
    const simulate = (frames: number[]) => {
      const clock = new FixedStepClock(0.125, 5);
      const steps: number[] = [];
      for (const elapsed of frames) clock.advance(elapsed, dt => steps.push(dt));
      return steps;
    };
    expect(simulate([0.5])).toEqual(simulate([0.0625, 0.1875, 0.25]));
    expect(simulate([0.5])).toHaveLength(4);
  });
  it("bounds catch-up after a long pause and discards excess backlog", () => {
    const clock = new FixedStepClock(0.125, 3);
    const steps: number[] = [];
    expect(clock.advance(100, dt => steps.push(dt))).toBe(0);
    expect(steps).toHaveLength(3);
    clock.advance(0, dt => steps.push(dt));
    expect(steps).toHaveLength(3);
  });
  it("resets fractional backlog", () => {
    const clock = new FixedStepClock(0.125);
    clock.advance(0.0625, () => {});
    clock.reset();
    expect(clock.advance(0.0625, () => { throw new Error("Unexpected step"); })).toBe(0.5);
  });
  it("rejects invalid configuration and elapsed time", () => {
    for (const step of [0, -1, NaN, Infinity]) expect(() => new FixedStepClock(step)).toThrow(RangeError);
    for (const limit of [0, -1, 1.5, Infinity]) expect(() => new FixedStepClock(0.125, limit)).toThrow(RangeError);
    const clock = new FixedStepClock(0.125);
    for (const elapsed of [-1, NaN, Infinity]) expect(() => clock.advance(elapsed, () => {})).toThrow(RangeError);
  });
  it("maintains the expected step count at the default 60 Hz", () => {
    const clock = new FixedStepClock();
    let count = 0;
    for (let frame = 0; frame < 30; frame++) clock.advance(1 / 30, () => count++);
    expect(count).toBe(60);
  });
});
