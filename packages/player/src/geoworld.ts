import { Component, type Entity } from "../../ecs/src/index";
import { Runtime } from "../../runtime/src/index";
import {
  openGeoWorldProject, type GeoWorldPrepared, type GeoPoint, type RoadCell,
  type RoadCondition, type RoadWeather, type GeoProvenance, type ChunkCoordinate,
} from "../../world/src/index";

import { WaterSimulation, type WaterCellState, type WaterLedger } from "../../water/src/index";
import { advanceSurfaceClimate, surfaceMovementFactor, surfaceRoadCondition } from "./surface-climate";

export interface ActiveRoadCell extends RoadCell { readonly condition: RoadCondition; readonly water?: WaterCellState }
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
  private waterRegion: {x:number;y:number;simulation:WaterSimulation}|null=null;

  constructor(readonly runtime = new Runtime()) {}

  replaceJSON(json: string): void {
    const next = openGeoWorldProject(json);
    const initial = Math.max(0, next.chunks.findIndex(c => c.coordinate.x === 0 && c.coordinate.y === 0));
    const chunk = next.chunks[initial];
    if (!chunk) throw new Error("GeoWorld project has no occupied chunks");
    // All format and geometry validation precedes any change to the ECS.
    this.replaceEntities(chunk.cells);
    this.prepared = next;
    this.waterRegion = null;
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
    advanceSurfaceClimate(this.prepared.network,this.waterRegion?.simulation??null,weather,seconds);
  }

  /** An explicitly authored water grid aligned to geographic tiles. One region
   * remains authoritative across chunk changes. No elevation inferred from roads. */
  attachWater(config: unknown, x: number, y: number): void {
    if(!this.prepared||!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||!Number.isSafeInteger(x+64)||!Number.isSafeInteger(y+64))throw new RangeError("Invalid water region origin");
    const simulation=new WaterSimulation(config);
    if(simulation.config().cellMeters!==this.prepared.network.metersPerTile)throw new RangeError("Water cells must match GeoWorld metres per tile");
    this.waterRegion={x,y,simulation};
  }

  waterAt(x:number,y:number):WaterCellState|undefined {
    const region=this.waterRegion;
    return region?.simulation.cell(x-region.x,y-region.y);
  }

  waterLedger():WaterLedger|null {return this.waterRegion?.simulation.ledger()??null;}

  /** Movement reads the same water state as rendering; no duplicate simulation. */
  movementFactorAt(x:number,y:number):number {
    const road=this.prepared?.network.cellAt(x,y);
    return surfaceMovementFactor(this.waterAt(x,y),road?this.prepared?.network.condition(road.roadId):undefined);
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
      if(!cell)return [];
      const water=this.waterAt(cell.x,cell.y);
      return [{ ...cell, defects: [...cell.defects], condition: surfaceRoadCondition(network.condition(cell.roadId)!,water), ...(water?{water}: {}) }];
    });
  }

  clear(): void {
    this.replaceEntities([]);
    this.prepared = null;
    this.waterRegion = null;
    this.selected = 0;
    this.totalCells = 0;
  }
}
