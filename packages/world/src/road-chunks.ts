import { chunkAddress, type ChunkCoordinate, type WorldPosition } from "./chunks";
import type { RoadCell, RoadNetwork } from "./road-network";

export interface RoadChunk {
  readonly coordinate: Readonly<ChunkCoordinate>;
  readonly cells: readonly RoadCell[];
}
const key = (p: ChunkCoordinate) => `${p.x}:${p.y}`;

/**
 * Immutable spatial index of an existing RoadNetwork. Coordinates and road IDs
 * remain global across chunk borders; mutable climate stays on the network.
 * Indexing does not mean disk/network streaming or unloading simulation state.
 */
export class RoadChunkIndex {
  private readonly chunks = new Map<string, RoadChunk>();
  constructor(readonly network: RoadNetwork, readonly chunkSize: number) {
    // Validate even for an empty network.
    chunkAddress({ x: 0, y: 0 }, chunkSize);
    const buckets = new Map<string, { coordinate: ChunkCoordinate; cells: RoadCell[] }>();
    for (const cell of network.roadCells()) {
      const { chunk } = chunkAddress(cell, chunkSize);
      const id = key(chunk);
      const bucket = buckets.get(id) ?? { coordinate: chunk, cells: [] };
      bucket.cells.push(cell);
      buckets.set(id, bucket);
    }
    for (const [id, bucket] of buckets) this.chunks.set(id, Object.freeze({
      coordinate: Object.freeze(bucket.coordinate),
      cells: Object.freeze(bucket.cells)
    }));
  }

  get size(): number { return this.chunks.size; }
  get(coordinate: ChunkCoordinate): RoadChunk | undefined {
    if (![coordinate.x, coordinate.y].every(Number.isSafeInteger)) throw new RangeError("Invalid road chunk coordinate");
    return this.chunks.get(key(coordinate));
  }
  occupied(): readonly RoadChunk[] {
    return [...this.chunks.values()].sort((a, b) => a.coordinate.y - b.coordinate.y || a.coordinate.x - b.coordinate.x);
  }
  cellAt(position: WorldPosition): RoadCell | undefined {
    const { chunk } = chunkAddress(position, this.chunkSize);
    return this.chunks.has(key(chunk)) ? this.network.cellAt(position.x, position.y) : undefined;
  }

  /** Bounded set of occupied chunks around a world-cell position (square radius). */
  around(position: WorldPosition, radius: number): readonly RoadChunk[] {
    const { chunk } = chunkAddress(position, this.chunkSize);
    if (!Number.isSafeInteger(radius) || radius < 0 || radius > 32) throw new RangeError("Invalid road chunk window radius");
    if (![chunk.x-radius,chunk.x+radius,chunk.y-radius,chunk.y+radius].every(Number.isSafeInteger)) throw new RangeError("Road chunk window outside coordinate range");
    const result: RoadChunk[] = [];
    for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) {
      const candidate = this.get({ x: chunk.x + x, y: chunk.y + y });
      if (candidate) result.push(candidate);
    }
    return result;
  }
}

export interface RoadChunkDelta {
  readonly entered: readonly RoadChunk[];
  readonly exited: readonly RoadChunk[];
  readonly active: readonly RoadChunk[];
}
/** Stateful viewport selector; renderer/storage may subscribe to entered/exited sets. */
export class RoadChunkWindow {
  private active = new Map<string, RoadChunk>();
  constructor(readonly index: RoadChunkIndex) {}
  move(position: WorldPosition, radius: number): RoadChunkDelta {
    const chunks = this.index.around(position, radius);
    const next = new Map(chunks.map(chunk => [key(chunk.coordinate), chunk]));
    const entered = chunks.filter(chunk => !this.active.has(key(chunk.coordinate)));
    const exited = [...this.active.values()].filter(chunk => !next.has(key(chunk.coordinate)));
    this.active = next;
    return { entered, exited, active: chunks };
  }
  clear(): RoadChunkDelta {
    const exited = [...this.active.values()];
    this.active.clear();
    return { entered: [], exited, active: [] };
  }
}
