import { Component, type Entity } from "../../ecs/src/index";
import { Runtime } from "../../runtime/src/index";
import {
  openGeoWorldProject, type GeoWorldPrepared, type GeoPoint, type RoadCell,
  type RoadCondition, type RoadWeather, type GeoProvenance, type ChunkCoordinate,
} from "../../world/src/index";

export interface ActiveRoadCell extends RoadCell { readonly condition: RoadCondition }
export interface GeoWorldInfo {
  format: "geojson" | "overpass";
  origin: GeoPoint;
  metersPerTile: number;
  provenance: GeoProvenance;
  attribution: string | null;
  roads: number;
  fallbacks: number;
  chunks: number;
  totalCells: number;
  selected: number;
  coordinate: ChunkCoordinate;
  chunkSize: number;
}

/** Player hydration of one occupied geographic chunk at a time. Geometry and
 * per-road climate remain in the map session; only the selected road cells
 * have ECS entities. No disk/network streaming or terrain mesh is implied. */
export class GeoWorldSession {
  readonly road = new Component<RoadCell>();
  private prepared: GeoWorldPrepared | null = null;
  private selected = 0;
  private entities: Entity[] = [];
  private totalCells = 0;

  constructor(readonly runtime = new Runtime()) {}

  replaceJSON(json: string): void {
    const next = openGeoWorldProject(json);
    const initial = Math.max(0, next.chunks.findIndex(c => c.coordinate.x === 0 && c.coordinate.y === 0));
    const chunk = next.chunks[initial];
    if (!chunk) throw new Error("GeoWorld project has no occupied chunks");
    // All format and geometry validation precedes any change to the ECS.
    this.replaceEntities(chunk.cells);
    this.prepared = next;
    this.selected = initial;
    this.totalCells = next.network.roadCells().length;
  }

  private replaceEntities(cells: readonly RoadCell[]): void {
    const world = this.runtime.world;
    const next = cells.map(cell => {
      const id = world.create();
      world.set(id, this.road, cell);
      return id;
    });
    for (const id of this.entities) world.destroy(id);
    this.entities = next;
  }

  selectChunk(index: number): void {
    const map = this.prepared;
    if (!map || !Number.isSafeInteger(index) || index < 0 || index >= map.chunks.length) throw new RangeError("Invalid GeoWorld chunk index");
    if (index === this.selected) return;
    this.replaceEntities(map.chunks[index]!.cells);
    this.selected = index;
  }

  /** Explicit simulation-time step; no dependency on wall-clock time.
   * Loaded and unloaded ECS chunks share the same authoritative conditions. */
  advanceClimate(weather: RoadWeather, seconds: number): void {
    if (!this.prepared) throw new Error("No GeoWorld project loaded");
    this.prepared.network.step(weather, seconds);
  }

  info(): GeoWorldInfo | null {
    const map = this.prepared;
    if (!map) return null;
    return {
      format: map.document.format, origin: { ...map.origin },
      metersPerTile: map.network.metersPerTile, provenance: { ...map.project.provenance },
      attribution: map.document.attribution, roads: map.document.roads.length,
      fallbacks: map.document.sources.filter(s => s.surfaceSource === "project-default").length,
      chunks: map.chunks.length, totalCells: this.totalCells,
      selected: this.selected, coordinate: { ...map.chunks[this.selected]!.coordinate },
      chunkSize: map.index.chunkSize,
    };
  }

  activeCells(): ActiveRoadCell[] {
    if (!this.prepared) return [];
    const network = this.prepared.network;
    return this.entities.flatMap(id => {
      const cell = this.runtime.world.get(id, this.road);
      return cell ? [{ ...cell, defects: [...cell.defects], condition: network.condition(cell.roadId)! }] : [];
    });
  }

  clear(): void {
    this.replaceEntities([]);
    this.prepared = null;
    this.selected = 0;
    this.totalCells = 0;
  }
}
