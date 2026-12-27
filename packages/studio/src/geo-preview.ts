import {
  prepareGeoWorld, chunkAddress, type GeoProjectOptions, type GeoWorldPrepared,
  type GeoProvenance, type RoadChunk, type RoadCell
} from "@raka/world";

export type GeoPreviewOptions = GeoProjectOptions;
export type GeoPreview = GeoWorldPrepared;
/** The engine owns the map format and import pipeline; Studio only previews. */
export function prepareGeoPreview(json: string, options: GeoPreviewOptions, provenance?: GeoProvenance): GeoPreview {
  return prepareGeoWorld(json, options, provenance);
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
