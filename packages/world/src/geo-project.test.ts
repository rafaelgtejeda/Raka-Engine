import { describe, expect, it } from "vitest";
import { exportGeoWorldProject, MAX_GEO_PROJECT_TEXT, openGeoWorldProject, prepareGeoWorld } from "./geo-project";

const source = JSON.stringify({
  type: "FeatureCollection", features: [
    { type: "Feature", id: "east", properties: { highway: "residential", surface: "asphalt" }, geometry: { type: "LineString", coordinates: [[0, 0], [.0018, 0]] } },
    { type: "Feature", id: "north", properties: { highway: "track" }, geometry: { type: "LineString", coordinates: [[.0005, .0008], [.0005, -.0005]] } },
  ],
});
const options = { defaultSurface: "dirt" as const, wear: .65, metersPerTile: 10, chunkSize: 4, seed: 81 };
const provenance = { kind: "external" as const, label: "Mapa autorizado", attribution: "Autor declarado", license: "Licença declarada" };

describe("GeoWorld portable project v1", () => {
  it("round-trips exact input, resolved origin, provenance, geometry, profiles and chunks", () => {
    const initial = prepareGeoWorld(source, { ...options, origin: { lat: 0, lon: .0005 } }, provenance);
    const text = exportGeoWorldProject(initial);
    const restored = openGeoWorldProject(text);
    expect(restored.project).toEqual(initial.project);
    expect(restored.project.source).toBe(source);
    expect(restored.origin).toEqual({ lat: 0, lon: .0005 });
    expect(restored.project.provenance).toEqual(provenance);
    expect(restored.document).toEqual(initial.document);
    expect(restored.network.roadCells()).toEqual(initial.network.roadCells());
    expect(restored.chunks).toEqual(initial.chunks);
    expect(restored.chunks.some(chunk => chunk.coordinate.x < 0 || chunk.coordinate.y < 0)).toBe(true);
    for (const road of restored.document.roads) expect(restored.network.roadProfile(road.id)).toEqual(initial.network.roadProfile(road.id));
    expect(exportGeoWorldProject(restored)).toBe(text);
  });
  it("persists an inferred first-point origin explicitly", () => {
    const built = prepareGeoWorld(source, options);
    expect(built.project.options.origin).toEqual({ lat: 0, lon: 0 });
    expect(openGeoWorldProject(exportGeoWorldProject(built)).origin).toEqual(built.origin);
  });
  it("preserves mandatory Overpass attribution even without declared metadata", () => {
    const osm = JSON.stringify({ elements: [{ type: "way", id: 3, tags: { highway: "track" }, geometry: [{ lat: 0, lon: 0 }, { lat: 0, lon: .001 }] }] });
    const restored = openGeoWorldProject(exportGeoWorldProject(prepareGeoWorld(osm, options)));
    expect(restored.document.attribution).toBe("© OpenStreetMap contributors");
    expect(restored.document.sources[0]?.surfaceSource).toBe("project-default");
    expect(restored.project.provenance.license).toBe("");
  });
  it("does not persist transient road weather or trust a forged raster payload", () => {
    const built = prepareGeoWorld(source, options);
    built.network.step({ rain: 1, sun: 0, temperatureC: 20 }, 60);
    const envelope = JSON.parse(exportGeoWorldProject(built));
    envelope.cells = [{ x: 9999, y: 9999, roadId: "forged" }];
    const reopened = openGeoWorldProject(JSON.stringify(envelope));
    expect(reopened.network.cellAt(9999, 9999)).toBeUndefined();
    expect(reopened.network.condition(reopened.document.roads[0]!.id)?.wetness).toBe(0);
    expect(reopened.network.roadCells()).toEqual(built.network.roadCells());
  });
  it.each([
    { version: 2 }, { format: "other" }, { source: "bad" },
    { options: { ...options } },
    { options: { ...options, origin: { lat: 90, lon: 0 } } },
    { options: { ...options, origin: { lat: 0, lon: 0 }, seed: 1.5 } },
    { options: { ...options, origin: { lat: 0, lon: 0 }, chunkSize: 128 } },
    { options: { ...options, origin: { lat: 0, lon: 0 }, metersPerTile: "10" } },
    { provenance: { ...provenance, label: "" } },
    { provenance: { ...provenance, license: "x".repeat(513) } },
  ])("rejects invalid serialized project fields", patch => {
    const valid = JSON.parse(exportGeoWorldProject(prepareGeoWorld(source, options, provenance)));
    expect(() => openGeoWorldProject(JSON.stringify({ ...valid, ...patch }))).toThrow();
  });
  it("rejects project input beyond the document budget", () => {
    expect(() => openGeoWorldProject(" ".repeat(MAX_GEO_PROJECT_TEXT + 1))).toThrow("size limit");
  });
});
