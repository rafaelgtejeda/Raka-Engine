import { StreetLightingNetwork } from "./street-lighting";
import { LevelRoadNetwork } from "./road-levels";
import { RoadInfrastructure } from "./road-infrastructure";
import { importGeoRoads, type GeoPoint, type GeoRoad } from "./geoworld";
import { generateRoadProfile, type RoadDefectKind, type RoadProfile, type RoadSurface } from "./roads";
import { updateRoadCondition, type RoadCondition, type RoadWeather } from "./road-weather";

export interface RoadDefinition extends GeoRoad {
  surface: RoadSurface;
  wear: number;
}
/** Visual connectivity of the raster only; does not establish lane right-of-way. */
export interface RoadConnections { readonly west:boolean; readonly east:boolean; readonly north:boolean; readonly south:boolean }
export interface RoadCell {
  readonly x: number;
  readonly y: number;
  readonly roadId: string;
  readonly surface: RoadSurface;
  readonly wear: number;
  readonly defects: readonly RoadDefectKind[];
}
interface Point { x: number; y: number }
const key = (x: number, y: number) => `${x}:${y}`;
const surfaces: readonly RoadSurface[] = ["asphalt", "cobblestone", "gravel", "dirt", "concrete"];
const MAX_WORK = 100_000;
const MAX_DEFECTS = 100_000;

function dryCondition(surface: RoadSurface): RoadCondition {
  return { wetness: 0, mud: 0, ice: 0, grip: 1, dust: surface === "dirt" || surface === "gravel" ? 1 : 0 };
}

/**
 * Bounded, offline road geometry in local metric coordinates. Rasterization
 * creates a four-connected, one-cell-wide centerline. Intersections belong to
 * the lexicographically first road ID; profiles and weather remain per road.
 * This is a grid foundation, not a lane-level traffic or terrain model.
 */
export class RoadNetwork {
  readonly infrastructure: RoadInfrastructure;
  readonly lighting: StreetLightingNetwork;
  readonly levels: LevelRoadNetwork;
  private readonly cells = new Map<string, RoadCell>();
  private readonly profiles = new Map<string, RoadProfile>();
  private readonly conditions = new Map<string, RoadCondition>();

  constructor(definitions: readonly RoadDefinition[], origin: GeoPoint, readonly metersPerTile: number, seed: number, fixtures: unknown = [], levels: unknown = undefined, lamps: unknown = []) {
    if (!Number.isFinite(metersPerTile) || metersPerTile <= 0 || !Number.isSafeInteger(seed)) {
      throw new RangeError("Invalid road network configuration");
    }
    if (definitions.length > MAX_WORK || definitions.reduce((sum, road) => sum + road.points.length, 0) > MAX_WORK) {
      throw new RangeError("Road network exceeds geometry budget");
    }
    this.levels = new LevelRoadNetwork(levels);
    const imported = importGeoRoads(definitions, origin);
    const byId = new Map(definitions.map(road => [road.id, road]));
    const cellPoint = (point: Point): Point => {
      const cell = { x: Math.round(point.x / metersPerTile), y: Math.round(point.y / metersPerTile) };
      if (![cell.x, cell.y].every(Number.isSafeInteger)) throw new RangeError("Invalid road cell");
      return cell;
    };
    let work = 0;
    let defectCount = 0;
    for (const road of imported.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) {
      const definition = byId.get(road.id)!;
      if (!surfaces.includes(definition.surface)) throw new RangeError("Invalid road surface");
      const segments: { a: Point; b: Point; length: number; start: number }[] = [];
      let length = 0;
      for (let i = 1; i < road.points.length; i++) {
        const a = road.points[i - 1]!, b = road.points[i]!;
        const segmentLength = Math.hypot(b.x - a.x, b.y - a.y);
        if (segmentLength > 0) {
          segments.push({ a, b, length: segmentLength, start: length });
          length += segmentLength;
        }
      }
      if (!Number.isFinite(definition.wear) || definition.wear < 0 || definition.wear > 1) throw new RangeError("Invalid road wear");
      // Preflight traversal and cumulative procedural output before allocating defects.
      for (const segment of segments) {
        const a = cellPoint(segment.a), b = cellPoint(segment.b);
        work += Math.abs(b.x - a.x) + Math.abs(b.y - a.y) + 1;
        if (!Number.isSafeInteger(work) || work > MAX_WORK) throw new RangeError("Road network exceeds cell budget");
      }
      defectCount += Math.floor(length / 10 * definition.wear);
      if (!Number.isSafeInteger(defectCount) || defectCount > MAX_DEFECTS) throw new RangeError("Road network exceeds defect budget");
      const profile = generateRoadProfile(road.id, length, definition.surface, definition.wear, seed);
      this.profiles.set(road.id, profile);
      this.conditions.set(road.id, dryCondition(profile.surface));
      const defectsByCell = new Map<string, RoadDefectKind[]>();
      let segmentIndex = 0;
      for (const defect of profile.defects) {
        while (segmentIndex < segments.length - 1 && defect.distanceMeters >= segments[segmentIndex]!.start + segments[segmentIndex]!.length) segmentIndex++;
        const segment = segments[segmentIndex]!;
        const t = (defect.distanceMeters - segment.start) / segment.length;
        const point = cellPoint({ x: segment.a.x + (segment.b.x - segment.a.x) * t, y: segment.a.y + (segment.b.y - segment.a.y) * t });
        const id = key(point.x, point.y);
        const list = defectsByCell.get(id) ?? [];
        list.push(defect.kind);
        defectsByCell.set(id, list);
      }
      const add = (x: number, y: number) => {
        const id = key(x, y);
        if (!this.cells.has(id)) this.cells.set(id, Object.freeze({
          x, y, roadId: road.id, surface: profile.surface, wear: profile.wear,
          defects: Object.freeze([...(defectsByCell.get(id) ?? [])])
        }));
      };
      for (const segment of segments) {
        const start = cellPoint(segment.a), end = cellPoint(segment.b);
        let x = start.x, y = start.y;
        const dx = Math.abs(end.x - x), dy = Math.abs(end.y - y);
        const sx = x < end.x ? 1 : -1, sy = y < end.y ? 1 : -1;
        let error = dx - dy;
        add(x, y);
        while (x !== end.x || y !== end.y) {
          const twice = 2 * error;
          if (twice > -dy) { error -= dy; x += sx; add(x, y); }
          if (twice < dx) { error += dx; y += sy; add(x, y); }
        }
      }
    }
    this.infrastructure = new RoadInfrastructure(fixtures, metersPerTile, (x,y)=>this.cells.has(key(x,y)));
    this.lighting = new StreetLightingNetwork(lamps,(x,y,rx,ry)=>!this.cellAt(x,y)&&!!this.cellAt(rx,ry)&&!this.infrastructure.at(rx,ry).some(f=>f.kind==="crosswalk"||f.kind==="signal")&&this.levels.at(x*metersPerTile,y*metersPerTile).length===0);
  }

  cellAt(x: number, y: number): RoadCell | undefined { return this.cells.get(key(x, y)); }
  connectionsAt(x:number,y:number):RoadConnections|undefined {
    if(!this.cellAt(x,y))return;
    return {west:!!this.cellAt(x-1,y),east:!!this.cellAt(x+1,y),north:!!this.cellAt(x,y-1),south:!!this.cellAt(x,y+1)};
  }
  roadCells(): readonly RoadCell[] { return [...this.cells.values()]; }
  roadProfile(id: string): RoadProfile | undefined {
    const profile = this.profiles.get(id);
    return profile && { ...profile, defects: profile.defects.map(defect => ({ ...defect })) };
  }
  condition(id: string): RoadCondition | undefined {
    const value = this.conditions.get(id);
    return value && { ...value };
  }
  /** One simulation step from the caller's authoritative climate. */
  step(weather: RoadWeather, seconds: number): void {
    if (!Number.isFinite(seconds) || seconds < 0 || ![weather.rain, weather.sun, weather.temperatureC].every(Number.isFinite)) {
      throw new RangeError("Invalid road weather step");
    }
    if (seconds === 0) return;
    this.infrastructure.step(seconds);
    this.levels.step(weather,seconds);
    for (const [id, profile] of this.profiles) {
      this.conditions.set(id, updateRoadCondition(profile.surface, this.conditions.get(id)!, weather, seconds));
    }
  }
}
