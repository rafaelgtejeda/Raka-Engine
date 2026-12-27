import { Component, type Entity } from "../../ecs/src/index";
import { Runtime } from "../../runtime/src/index";
import { parseScene, type SceneTile } from "../../tilemap/src/scene";

/** Hydrates the portable tile document into the actual Runtime ECS.
 * Only entities owned by this scene are replaced. A malformed import changes
 * neither the previous scene nor entities belonging to other systems. */
export class SceneSession {
  readonly runtime: Runtime;
  readonly tile = new Component<SceneTile>();
  private entities: Entity[] = [];

  constructor(runtime = new Runtime()) { this.runtime = runtime; }

  replaceJSON(json: string, validate?: (tiles: readonly Readonly<SceneTile>[]) => void): void {
    const scene = parseScene(json);
    // Applications can impose stricter rendering budgets before mutating ECS.
    validate?.(scene.tiles);
    const world = this.runtime.world;
    const next = scene.tiles.map(tile => {
      const id = world.create();
      world.set(id, this.tile, { ...tile });
      return id;
    });
    for (const id of this.entities) world.destroy(id);
    this.entities = next;
  }

  /** Return a detached snapshot; systems may update components between frames. */
  tiles(): SceneTile[] {
    return this.entities.flatMap(id => {
      const tile = this.runtime.world.get(id, this.tile);
      return tile ? [{ ...tile }] : [];
    });
  }

  clear(): void {
    for (const id of this.entities) this.runtime.world.destroy(id);
    this.entities = [];
  }
}
