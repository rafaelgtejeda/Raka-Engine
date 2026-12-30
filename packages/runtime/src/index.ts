import { FixedStepClock } from "../../core/src/index";
import { World } from "../../ecs/src/index";

export type System = (world: World, dt: number) => void;

/** Owns the authoritative fixed-step ECS loop. Systems execute in registration order. */
export class Runtime {
  readonly world = new World();
  private readonly clock = new FixedStepClock();
  private readonly systems = new Set<System>();
  private running = false;
  private ticking = false;

  /** Registration changes take effect on the next simulation step. */
  addSystem(system: System): () => void {
    this.systems.add(system);
    return () => { this.systems.delete(system); };
  }

  /** Idempotent while running: preserves fractional simulation time. */
  start(): void {
    if (this.running) return;
    this.clock.reset();
    this.running = true;
  }

  /** Finish an in-flight step but drop pending catch-up and interpolation time. */
  stop(): void {
    this.running = false;
    this.clock.reset();
  }

  /**
   * Advance by elapsed seconds. A system must never recursively advance the
   * authoritative clock. On failure, propagate the error and discard pending
   * time; state mutations already applied by systems are not rolled back.
   */
  tick(seconds: number): number {
    if (this.ticking) throw new Error("Reentrant runtime tick");
    if (!this.running) return 0;
    this.ticking = true;
    try {
      return this.clock.advance(seconds, dt => {
        for (const system of [...this.systems]) system(this.world, dt);
      });
    } catch (error) {
      this.clock.reset();
      throw error;
    } finally {
      this.ticking = false;
    }
  }
}
