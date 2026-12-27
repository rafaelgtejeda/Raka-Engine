import { describe, expect, it } from "vitest";
import { Component } from "../../ecs/src/index";
import { Runtime } from "../../runtime/src/index";
import { paint, parseScene, type Scene } from "../../tilemap/src/scene";
import { Player, type FrameDriver } from "./index";
import { SceneSession } from "./scene";

const exported = () => {
  let scene: Scene = { version: 1, tiles: [] };
  scene = paint(scene, { x: -2, y: 3, z: 24, color: 0x80ad55 });
  scene = paint(scene, { x: 0, y: 0, z: -8, color: 0x223344 });
  return JSON.stringify(scene);
};

describe("Studio tile scene → Player ECS", () => {
  it("preserves coordinates, elevation and RGB and exposes detached snapshots", () => {
    const session = new SceneSession();
    session.replaceJSON(exported());
    expect(session.tiles()).toEqual(parseScene(exported()).tiles);
    const snapshot = session.tiles();
    snapshot[0]!.z = 1000;
    expect(session.tiles()[0]!.z).toBe(24);
  });

  it("replaces only scene-owned entities after successful validation", () => {
    const runtime = new Runtime();
    const other = new Component<string>();
    const entity = runtime.world.create();
    runtime.world.set(entity, other, "NPC");
    const session = new SceneSession(runtime);
    session.replaceJSON(exported());
    const previous = runtime.world.query(session.tile);
    session.replaceJSON('{"version":1,"tiles":[{"x":1,"y":1,"z":0,"color":42}]}');
    expect(runtime.world.query(session.tile)).toHaveLength(1);
    for (const id of previous) expect(runtime.world.get(id, session.tile)).toBeUndefined();
    expect(runtime.world.get(entity, other)).toBe("NPC");
    session.clear();
    expect(runtime.world.query()).toEqual([entity]);
    session.clear();
  });

  it("preserves previous scene on malformed or over-budget import", () => {
    const session = new SceneSession();
    session.replaceJSON(exported());
    const before = session.runtime.world.query(session.tile);
    expect(() => session.replaceJSON('{"version":2,"tiles":[]}')).toThrow();
    expect(() => session.replaceJSON('{"version":1,"tiles":[]}', () => { throw Error("budget"); })).toThrow("budget");
    expect(session.runtime.world.query(session.tile)).toEqual(before);
    expect(session.tiles()).toEqual(parseScene(exported()).tiles);
  });

  it("runs scene components through the real Player fixed-step loop", () => {
    const session = new SceneSession();
    session.replaceJSON(exported());
    session.runtime.addSystem(world => {
      for (const id of world.query(session.tile)) {
        const tile = world.get(id, session.tile)!;
        world.set(id, session.tile, { ...tile, z: tile.z + 1 });
      }
    });
    const callbacks: ((t: number) => void)[] = [];
    const driver: FrameDriver = { request: cb => callbacks.push(cb), cancel: () => {}, now: () => 0 };
    const frames: number[][] = [];
    const player = new Player(session.runtime, driver, () => frames.push(session.tiles().map(t => t.z)));
    player.start();
    callbacks[0]!(20);
    callbacks[1]!(40);
    expect(frames).toEqual([[25, -7], [26, -6]]);
    player.stop();
    callbacks[2]!(60);
    expect(frames).toHaveLength(2);
  });
});
