import { it, expect } from "vitest";
import { FixedStepClock } from "./index";
it("limits catch-up work", () => {
  const clock = new FixedStepClock(0.125, 3);
  let steps = 0;
  clock.advance(10, () => steps++);
  expect(steps).toBe(3);
});
it("accumulates fractional steps", () => {
  const clock = new FixedStepClock(0.125);
  let steps = 0;
  expect(clock.advance(0.0625, () => steps++)).toBe(0.5);
  clock.advance(0.0625, () => steps++);
  expect(steps).toBe(1);
});
