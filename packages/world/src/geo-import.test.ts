import { describe, expect, it } from "vitest";
import { importRoadDocument, MAX_ROAD_DOCUMENT_LENGTH, RoadNetwork } from "./index";
const options = { defaultSurface: "gravel" as const, wear: .35 };
const feature = (id: string, surface: string | undefined, geometry: unknown) => ({
  type: "Feature", id, properties: { highway: "residential", ...(surface === undefined ? {} : { surface }) }, geometry
});
const line = { type: "LineString", coordinates: [[-48.5, -21.4, 550], [-48.4999, -21.4, 552]] };
const collection = (...features: unknown[]) => JSON.stringify({ type: "FeatureCollection", features });
describe("offline geographic road import", () => {
  it("keeps WGS84 longitude/latitude order, source identity, and tagged surface", () => {
    const result = importRoadDocument(collection(feature("way/12", "asphalt", line)), options);
    expect(result.format).toBe("geojson");
    expect(result.roads[0]).toEqual({
      id: "geojson:way%2F12", highway: "residential", surface: "asphalt", wear: .35,
      points: [{ lat: -21.4, lon: -48.5 }, { lat: -21.4, lon: -48.4999 }]
    });
    expect(result.sources[0]).toMatchObject({ sourceId: "way/12", surfaceSource: "mapped-tag", rawSurface: "asphalt" });
    expect(result.attribution).toBeNull();
    expect(new RoadNetwork(result.roads, result.roads[0]!.points[0]!, 5, 42).roadCells().length).toBeGreaterThan(1);
  });
  it("splits MultiLineString without ID collisions and skips explicitly non-road features", () => {
    const result = importRoadDocument(collection(
      feature("multi", "sett", { type: "MultiLineString", coordinates: [line.coordinates, [[-48.5,-21.41],[-48.49,-21.41]]] }),
      { type: "Feature", properties: { building: "yes" }, geometry: { type: "Polygon", coordinates: [] } }
    ), options);
    expect(result.roads.map(road => road.id)).toEqual(["geojson:multi/part/0","geojson:multi/part/1"]);
    expect(result.roads.map(road => road.surface)).toEqual(["cobblestone","cobblestone"]);
    expect(result.skippedNonRoad).toBe(1);
  });
  it("uses project defaults for unknown or absent tags without claiming observed material", () => {
    const result = importRoadDocument(collection(feature("a","paved",line),feature("b",undefined,line)), options);
    expect(result.roads.map(road => road.surface)).toEqual(["gravel","gravel"]);
    expect(result.sources.map(source => [source.rawSurface, source.surfaceSource])).toEqual([["paved","project-default"],[null,"project-default"]]);
  });
  it("reads Overpass ways with inline geometry and preserves OSM attribution", () => {
    const result = importRoadDocument(JSON.stringify({elements:[{type:"way",id:123,tags:{highway:"track",surface:"ground"},geometry:[{lat:-21.4,lon:-48.5},{lat:-21.4,lon:-48.49}]}]}),options);
    expect(result.format).toBe("overpass");
    expect(result.attribution).toBe("© OpenStreetMap contributors");
    expect(result.roads[0]).toMatchObject({id:"overpass:way%2F123",surface:"dirt"});
  });
  it("resolves referenced nodes regardless of element order", () => {
    const result = importRoadDocument(JSON.stringify({elements:[
      {type:"way",id:2,tags:{highway:"service",surface:"concrete:plates"},nodes:[5,6]},
      {type:"node",id:6,lat:0,lon:.001},{type:"node",id:5,lat:0,lon:0}
    ]}),options);
    expect(result.roads[0]!.points).toEqual([{lat:0,lon:0},{lat:0,lon:.001}]);
    expect(result.roads[0]!.surface).toBe("concrete");
  });
  it("rejects missing nodes, duplicate road IDs, unsupported road geometry and invalid coordinates", () => {
    expect(() => importRoadDocument(JSON.stringify({elements:[{type:"way",id:2,tags:{highway:"service"},nodes:[5,6]}]}),options)).toThrow(/Missing node/);
    expect(() => importRoadDocument(collection(feature("a","asphalt",line),feature("a","dirt",line)),options)).toThrow(/Duplicate/);
    expect(() => importRoadDocument(collection(feature("a","asphalt",{type:"Point",coordinates:[0,0]})),options)).toThrow(/Unsupported/);
    expect(() => importRoadDocument(collection(feature("a","asphalt",{type:"LineString",coordinates:[[0,0],[181,0]]})),options)).toThrow(/coordinate/);
    expect(() => importRoadDocument(collection(feature("a","asphalt",{type:"LineString",coordinates:[[0,0],[0,0]]})),options)).toThrow(/usable line/);
  });
  it("rejects unsupported documents, arbitrary CRS, invalid options and oversized inputs", () => {
    expect(() => importRoadDocument("{}",options)).toThrow(/Expected/);
    expect(() => importRoadDocument('{"type":"FeatureCollection","crs":{"name":"local"},"features":[]}',options)).toThrow(/CRS/);
    expect(() => importRoadDocument(collection(),{...options,wear:NaN})).toThrow(/options/);
    expect(() => importRoadDocument(" ".repeat(MAX_ROAD_DOCUMENT_LENGTH+1),options)).toThrow(/limit/);
  });
});
