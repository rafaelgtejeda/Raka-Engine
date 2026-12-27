import { describe, expect, it } from "vitest";
import { FixedStepClock } from "./index";
import { World, Component } from "../../ecs/src/index";

describe("FixedStepClock and ECS integration", () => {
  function simulate(frames: number[]) {
    const world = new World();
    const position = new Component<number>();
    const velocity = new Component<number>();
    const entity = world.create();
    world.set(entity, position, 0);
    world.set(entity, velocity, 8);
    const clock = new FixedStepClock(0.125, 5);
    let ticks = 0;
    for (const frame of frames) {
      clock.advance(frame, dt => {
        ticks++;
        for (const id of world.query(position, velocity)) {
          world.set(id, position, world.get(id, position)! + world.get(id, velocity)! * dt);
        }
      });
    }
    return { ticks, position: world.get(entity, position) };
  }
  it("produces identical ECS state across frame partitions", () => {
    expect(simulate(Array(16).fill(0.0625))).toEqual({ ticks: 8, position: 8 });
    expect(simulate(Array(4).fill(0.25))).toEqual({ ticks: 8, position: 8 });
  });
  it("bounds ECS updates after a suspended frame", () => {
    expect(simulate([10, 0])).toEqual({ ticks: 5, position: 5 });
  });
  it("excludes destroyed entities from subsequent simulation steps", () => {
    const world = new World();
    const position = new Component<number>();
    const entity = world.create();
    world.set(entity, position, 0);
    const clock = new FixedStepClock(0.125);
    clock.advance(0.125, () => world.destroy(entity));
    clock.advance(0.125, () => expect(world.query(position)).toEqual([]));
    expect(world.get(entity, position)).toBeUndefined();
  });
});
