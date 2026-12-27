import type { GeoPoint } from "./geoworld";
import type { RoadDefinition } from "./road-network";
import type { RoadSurface } from "./roads";

export const MAX_ROAD_DOCUMENT_LENGTH = 8 * 1024 * 1024;
const MAX_ENTRIES = 100_000;
const surfaces: readonly RoadSurface[] = ["asphalt", "cobblestone", "gravel", "dirt", "concrete"];
export interface RoadImportOptions {
  /** Used only when no supported surface tag is present. Never a surveyed material. */
  defaultSurface: RoadSurface;
  /** Artist-configured procedural wear, not inferred from the source. */
  wear: number;
}
export interface RoadSource {
  roadId: string;
  sourceId: string;
  rawSurface: string | null;
  surfaceSource: "mapped-tag" | "project-default";
}
export interface RoadImportResult {
  format: "geojson" | "overpass";
  roads: RoadDefinition[];
  sources: RoadSource[];
  skippedNonRoad: number;
  /** GeoJSON may have originated from OSM too; its source license must be supplied separately. */
  attribution: string | null;
}

type RecordValue = Record<string, unknown>;
function object(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}
function identifier(value: unknown): string | undefined {
  return text(value) ?? (typeof value === "number" && Number.isSafeInteger(value) ? String(value) : undefined);
}
function list(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value) || value.length > MAX_ENTRIES) throw new Error(`Invalid or oversized ${label}`);
  return value;
}
function point(lat: unknown, lon: unknown): GeoPoint {
  if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) {
    throw new RangeError("Invalid geographic coordinate (WGS84 latitude ±85, longitude ±180)");
  }
  return { lat, lon };
}
function position(value: unknown): GeoPoint {
  if (!Array.isArray(value) || value.length < 2) throw new Error("Invalid GeoJSON position");
  // GeoJSON positions are longitude, latitude; optional altitude is deliberately not used.
  return point(value[1], value[0]);
}
function material(tag: string | null, fallback: RoadSurface): { surface: RoadSurface; source: RoadSource["surfaceSource"] } {
  const value = tag?.toLowerCase();
  const groups: Record<RoadSurface, readonly string[]> = {
    asphalt: ["asphalt"],
    cobblestone: ["cobblestone", "sett", "paving_stones", "unhewn_cobblestone"],
    gravel: ["gravel", "fine_gravel", "compacted", "pebblestone"],
    dirt: ["dirt", "earth", "ground", "mud", "sand"],
    concrete: ["concrete", "concrete:plates", "concrete:lanes"]
  };
  for (const surface of surfaces) if (value && groups[surface].includes(value)) return { surface, source: "mapped-tag" };
  return { surface: fallback, source: "project-default" };
}

/**
 * Offline decoder for tagged GeoJSON FeatureCollections and Overpass JSON ways.
 * Accepts explicit highway tags only; unsupported/non-road features are not invented.
 * Malformed geometry on a tagged road rejects the document atomically.
 */
export function importRoadDocument(input: string, options: RoadImportOptions): RoadImportResult {
  if (typeof input !== "string" || input.length > MAX_ROAD_DOCUMENT_LENGTH) throw new RangeError("Road document exceeds input limit");
  if (!surfaces.includes(options.defaultSurface) || !Number.isFinite(options.wear) || options.wear < 0 || options.wear > 1) {
    throw new RangeError("Invalid road import options");
  }
  const root: unknown = JSON.parse(input);
  if (!object(root)) throw new Error("Invalid road document");
  const format = root.type === "FeatureCollection" ? "geojson" : Array.isArray(root.elements) ? "overpass" : null;
  if (format === null) throw new Error("Expected a GeoJSON FeatureCollection or Overpass JSON elements");
  const result: RoadImportResult = { format, roads: [], sources: [], skippedNonRoad: 0, attribution: format === "overpass" ? "© OpenStreetMap contributors" : null };
  const sourceIds = new Set<string>();
  let pointCount = 0;
  const start = (id: string) => {
    if (sourceIds.has(id)) throw new Error(`Duplicate road source ID: ${id}`);
    sourceIds.add(id);
  };
  const append = (sourceId: string, highway: string, surfaceTag: string | null, points: GeoPoint[], part?: number) => {
    if (points.length < 2 || !points.some(p => p.lat !== points[0]!.lat || p.lon !== points[0]!.lon)) {
      throw new Error(`Road ${sourceId} has no usable line`);
    }
    pointCount += points.length;
    if (pointCount > MAX_ENTRIES || result.roads.length >= MAX_ENTRIES) throw new RangeError("Road document exceeds geometry budget");
    const id = `${format}:${encodeURIComponent(sourceId)}${part === undefined ? "" : `/part/${part}`}`;
    const resolved = material(surfaceTag, options.defaultSurface);
    result.roads.push({ id, highway, surface: resolved.surface, wear: options.wear, points });
    result.sources.push({ roadId: id, sourceId, rawSurface: surfaceTag, surfaceSource: resolved.source });
  };

  if (format === "geojson") {
    // This decoder accepts standard WGS84 GeoJSON, not the deprecated custom CRS.
    if (root.crs !== undefined && root.crs !== null) throw new Error("Custom GeoJSON CRS is unsupported; export WGS84");
    const features = list(root.features, "GeoJSON features");
    for (const [index, feature] of features.entries()) {
      if (!object(feature) || feature.type !== "Feature") throw new Error("Invalid GeoJSON feature");
      const properties = object(feature.properties) ? feature.properties : {};
      const highway = text(properties.highway);
      if (!highway) { result.skippedNonRoad++; continue; }
      const id = identifier(feature.id) ?? identifier(properties["@id"]) ?? identifier(properties.id) ?? `feature-${index}`;
      const geometry = feature.geometry;
      if (!object(geometry)) throw new Error(`Missing geometry for road ${id}`);
      const rawSurface = text(properties.surface) ?? null;
      start(id);
      if (geometry.type === "LineString") {
        append(id, highway, rawSurface, list(geometry.coordinates, "LineString").map(position));
      } else if (geometry.type === "MultiLineString") {
        const parts = list(geometry.coordinates, "MultiLineString");
        if (!parts.length) throw new Error(`Empty MultiLineString: ${id}`);
        for (const [part, line] of parts.entries()) append(id, highway, rawSurface, list(line, "MultiLineString part").map(position), part);
      } else {
        // Tagged closed areas/points are not road centerlines. Fail rather than silently losing data.
        throw new Error(`Unsupported road geometry ${String(geometry.type)} for ${id}`);
      }
    }
  } else {
    const elements = list(root.elements, "Overpass elements");
    const nodes = new Map<string, GeoPoint>();
    for (const element of elements) {
      if (!object(element)) throw new Error("Invalid Overpass element");
      if (element.type !== "node") continue;
      const id = identifier(element.id);
      if (id === undefined || nodes.has(id)) throw new Error("Invalid or duplicate Overpass node ID");
      nodes.set(id, point(element.lat, element.lon));
    }
    for (const element of elements) {
      if (!object(element) || element.type !== "way") continue;
      const tags = object(element.tags) ? element.tags : {};
      const highway = text(tags.highway);
      if (!highway) { result.skippedNonRoad++; continue; }
      const rawId = identifier(element.id);
      if (rawId === undefined) throw new Error("Missing Overpass way ID");
      const id = `way/${rawId}`;
      start(id);
      const points = element.geometry !== undefined
        ? list(element.geometry, "Overpass way geometry").map(value => {
            if (!object(value)) throw new Error(`Invalid geometry for ${id}`);
            return point(value.lat, value.lon);
          })
        : list(element.nodes, "Overpass way nodes").map(value => {
            const node = nodes.get(identifier(value) ?? "");
            if (!node) throw new Error(`Missing node ${String(value)} for ${id}; export with geometry or referenced nodes`);
            return { ...node };
          });
      append(id, highway, text(tags.surface) ?? null, points);
    }
  }
  return result;
}
