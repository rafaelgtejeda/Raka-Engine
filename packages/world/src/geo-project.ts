import type { StreetLampSpec } from "./street-lighting";
import type { LevelRoadConfig } from "./road-levels";
import { importRoadDocument, type RoadImportOptions, type RoadImportResult } from "./geo-import";
import { type GeoPoint } from "./geoworld";
import type { RoadFixture } from "./road-infrastructure";
import { RoadNetwork } from "./road-network";
import { RoadChunkIndex, type RoadChunk } from "./road-chunks";

/** Map authoring document, not a simulation save. The original offline input
 * and the resolved projection are retained; all derived data is rebuilt. */
export const MAX_GEO_PROJECT_TEXT = 18 * 1024 * 1024;
export const MAX_GEO_PROJECT_FILE = 32 * 1024 * 1024;
export interface GeoProjectOptions extends RoadImportOptions {
  origin?: GeoPoint;
  metersPerTile: number;
  chunkSize: number;
  seed: number;
  fixtures?: readonly RoadFixture[];
  levels?: LevelRoadConfig;
  streetLamps?: readonly StreetLampSpec[];
}
export interface GeoProvenance {
  readonly kind: "synthetic" | "external";
  readonly label: string;
  readonly attribution: string;
  readonly license: string;
}
export interface GeoWorldProject {
  readonly format: "raka-geoworld";
  readonly version: 1;
  readonly source: string;
  readonly options: Readonly<Omit<GeoProjectOptions, "origin"> & { origin: Readonly<GeoPoint> }>;
  readonly provenance: GeoProvenance;
}
export interface GeoWorldPrepared {
  readonly project: GeoWorldProject;
  readonly document: RoadImportResult;
  readonly origin: GeoPoint;
  readonly network: RoadNetwork;
  readonly index: RoadChunkIndex;
  readonly chunks: readonly RoadChunk[];
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid GeoWorld project object");
  return value as Record<string, unknown>;
}
function metadata(value: unknown): GeoProvenance {
  const p = record(value);
  if (p.kind !== "synthetic" && p.kind !== "external") throw new Error("Invalid GeoWorld source kind");
  const read = (key: string, max: number, required = false): string => {
    const value = p[key];
    if (typeof value !== "string" || value.length > max || (required && !value.trim())) throw new Error(`Invalid source ${key}`);
    return value.trim();
  };
  return Object.freeze({ kind: p.kind, label: read("label", 256, true), attribution: read("attribution", 1024), license: read("license", 512) });
}
function point(value: unknown): GeoPoint {
  const p = record(value);
  if (typeof p.lat !== "number" || typeof p.lon !== "number" || !Number.isFinite(p.lat) || !Number.isFinite(p.lon) || Math.abs(p.lat) > 85 || Math.abs(p.lon) > 180) {
    throw new RangeError("Invalid geographic origin");
  }
  return { lat: p.lat, lon: p.lon };
}

/** Recreates the identical road IDs, profiles and chunk coordinates from the
 * original document and settings. A resolved origin is always persisted. */
export function prepareGeoWorld(source: string, options: GeoProjectOptions, provenance: GeoProvenance = {
  kind: "external", label: "Fonte não informada", attribution: "", license: "",
}): GeoWorldPrepared {
  if (![4, 8, 16, 32].includes(options.chunkSize)) throw new RangeError("Choose a supported preview chunk size");
  if (!Number.isFinite(options.metersPerTile) || options.metersPerTile < 1 || options.metersPerTile > 1000) throw new RangeError("Tile scale must be 1–1000 meters");
  if (!Number.isSafeInteger(options.seed)) throw new RangeError("Invalid GeoWorld seed");
  const declared = metadata(provenance);
  const document = importRoadDocument(source, options);
  const first = document.roads[0]?.points[0];
  if (!first) throw new Error("No highway centerlines found in the document");
  const origin = point(options.origin ?? first);
  const network = new RoadNetwork(document.roads, origin, options.metersPerTile, options.seed, options.fixtures === undefined ? [] : options.fixtures, options.levels, options.streetLamps === undefined ? [] : options.streetLamps);
  const index = new RoadChunkIndex(network, options.chunkSize);
  const project: GeoWorldProject = Object.freeze({
    format: "raka-geoworld",
    version: 1,
    source,
    options: Object.freeze({
      origin: Object.freeze({ ...origin }),
      metersPerTile: options.metersPerTile, chunkSize: options.chunkSize,
      seed: options.seed, defaultSurface: options.defaultSurface, wear: options.wear,
      ...(options.fixtures !== undefined ? { fixtures: network.infrastructure.fixtures } : {}),
      ...(options.levels !== undefined ? { levels: network.levels.config } : {}),
      ...(options.streetLamps !== undefined ? { streetLamps: network.lighting.posts } : {}),
    }),
    provenance: declared,
  });
  return { project, document, origin, network, index, chunks: index.occupied() };
}

export function exportGeoWorldProject(prepared: GeoWorldPrepared): string {
  const json = JSON.stringify(prepared.project);
  if (json.length > MAX_GEO_PROJECT_TEXT) throw new RangeError("GeoWorld project exceeds size limit");
  return json;
}

/** Parse strictly and re-run the bounded world importer. Never trust stored
 * raster cells/profiles or an external application's derived values. */
export function openGeoWorldProject(json: string): GeoWorldPrepared {
  if (typeof json !== "string" || json.length > MAX_GEO_PROJECT_TEXT) throw new RangeError("GeoWorld project exceeds size limit");
  const envelope = record(JSON.parse(json));
  if (envelope.format !== "raka-geoworld" || envelope.version !== 1 || typeof envelope.source !== "string") {
    throw new Error("Unsupported GeoWorld project");
  }
  const options = record(envelope.options);
  // The persisted format requires an explicit, valid resolved origin.
  const origin = point(options.origin);
  return prepareGeoWorld(envelope.source, {
    origin,
    metersPerTile: options.metersPerTile as number,
    chunkSize: options.chunkSize as number,
    seed: options.seed as number,
    defaultSurface: options.defaultSurface as RoadImportOptions["defaultSurface"],
    wear: options.wear as number,
    ...(options.fixtures !== undefined ? { fixtures: options.fixtures as readonly RoadFixture[] } : {}),
    ...(options.levels !== undefined ? { levels: options.levels as LevelRoadConfig } : {}),
    ...(options.streetLamps !== undefined ? { streetLamps: options.streetLamps as readonly StreetLampSpec[] } : {}),
  }, metadata(envelope.provenance));
}
