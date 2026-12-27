import {
  importRoadDocument, RoadNetwork, RoadChunkIndex, chunkAddress,
  type GeoPoint, type RoadImportOptions, type RoadImportResult, type RoadChunk, type RoadCell
} from "@raka/world";

export interface GeoPreviewOptions extends RoadImportOptions {
  origin?: GeoPoint;
  metersPerTile: number;
  chunkSize: number;
  seed: number;
}
export interface GeoPreview {
  document: RoadImportResult;
  origin: GeoPoint;
  network: RoadNetwork;
  index: RoadChunkIndex;
  chunks: readonly RoadChunk[];
}
/** Builds a new preview transactionally; previous Studio scene remains untouched. */
export function prepareGeoPreview(json: string, options: GeoPreviewOptions): GeoPreview {
  if (![4,8,16,32].includes(options.chunkSize)) throw new RangeError("Choose a supported preview chunk size");
  if (!Number.isFinite(options.metersPerTile) || options.metersPerTile < 1 || options.metersPerTile > 1000) throw new RangeError("Tile scale must be 1–1000 meters");
  const document = importRoadDocument(json, options);
  const first = document.roads[0]?.points[0];
  if (!first) throw new Error("No highway centerlines found in the document");
  const origin = { ...(options.origin ?? first) };
  const network = new RoadNetwork(document.roads, origin, options.metersPerTile, options.seed);
  const index = new RoadChunkIndex(network, options.chunkSize);
  return { document, origin, network, index, chunks: index.occupied() };
}
export function previewCells(chunk: RoadChunk, chunkSize: number): ReadonlyMap<number, RoadCell> {
  const cells = new Map<number, RoadCell>();
  for (const cell of chunk.cells) {
    const address = chunkAddress(cell, chunkSize);
    if (address.chunk.x !== chunk.coordinate.x || address.chunk.y !== chunk.coordinate.y) throw new RangeError("Cell outside preview chunk");
    cells.set(address.local.y * chunkSize + address.local.x, cell);
  }
  return cells;
}

export const sampleGeoJSON = JSON.stringify({
  type: "FeatureCollection", features: [
    { type: "Feature", id: "sample-main", properties: { highway: "residential", surface: "asphalt" }, geometry: {type:"LineString",coordinates:[[0,0],[.0024,0]]} },
    { type: "Feature", id: "sample-side", properties: { highway: "track", surface: "ground" }, geometry: {type:"LineString",coordinates:[[.0012,.0007],[.0012,-.0007]]} },
    { type: "Feature", id: "sample-unknown", properties: { highway: "service" }, geometry: {type:"LineString",coordinates:[[.0017,0],[.0017,-.0007]]} }
  ]
}, null, 2);
