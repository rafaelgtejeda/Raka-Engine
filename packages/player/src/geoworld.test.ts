import { describe, expect, it } from "vitest";
import { Component } from "../../ecs/src/index";
import { exportGeoWorldProject, prepareGeoWorld } from "../../world/src/index";
import { GeoWorldSession } from "./geoworld";

const source = JSON.stringify({ type: "FeatureCollection", features: [{
  type: "Feature", id: "long", properties: { highway: "track", surface: "ground" },
  geometry: { type: "LineString", coordinates: [[-.001, 0], [.001, 0]] },
}] });
const project = prepareGeoWorld(source, {
  origin: { lat: 0, lon: 0 }, metersPerTile: 10, chunkSize: 4, seed: 317, defaultSurface: "gravel", wear: .3,
});
const json = exportGeoWorldProject(project);

describe("GeoWorld Player ECS session", () => {
  it("hydrates only one occupied chunk, preserving global road cells and metadata", () => {
    const session = new GeoWorldSession();
    session.replaceJSON(json);
    const info = session.info()!;
    expect(info.coordinate).toEqual({ x: 0, y: 0 });
    expect(info.totalCells).toBe(project.network.roadCells().length);
    expect(info.chunks).toBe(project.chunks.length);
    expect(session.runtime.world.query(session.road)).toHaveLength(project.chunks[info.selected]!.cells.length);
    expect(session.activeCells().map(({condition,...cell})=>cell)).toEqual(project.chunks[info.selected]!.cells);
    const prior = session.runtime.world.query(session.road);
    session.selectChunk(0);
    expect(session.info()?.coordinate.x).toBeLessThan(0);
    for (const id of prior) expect(session.runtime.world.get(id, session.road)).toBeUndefined();
    expect(session.activeCells().every(c => c.x < 0)).toBe(true);
  });
  it("preserves climate through chunk changes, including previously unloaded ECS cells", () => {
    const session = new GeoWorldSession();
    session.replaceJSON(json);
    const initial = session.info()!.selected;
    session.advanceClimate({ rain: 1, sun: 0, temperatureC: 20 }, 60);
    expect(session.activeCells().every(c => c.condition.wetness === .5)).toBe(true);
    session.selectChunk(0);
    expect(session.activeCells().every(c => c.condition.wetness === .5)).toBe(true);
    session.advanceClimate({ rain: 0, sun: 1, temperatureC: 20 }, 60);
    session.selectChunk(initial);
    expect(session.activeCells().every(c => Math.abs(c.condition.wetness - .2) < 1e-9)).toBe(true);
  });
  it("invalid files and indices leave the previous map and other entities untouched", () => {
    const session = new GeoWorldSession();
    const other = new Component<string>();
    const id = session.runtime.world.create();
    session.runtime.world.set(id, other, "NPC");
    session.replaceJSON(json);
    const snapshot = session.info(), cells = session.activeCells();
    expect(() => session.replaceJSON('{"format":"raka-geoworld","version":2}')).toThrow();
    expect(() => session.selectChunk(-1)).toThrow();
    expect(() => session.advanceClimate({ rain: 1, sun: 0, temperatureC: 20 }, -1)).toThrow();
    expect(session.info()).toEqual(snapshot);
    expect(session.activeCells()).toEqual(cells);
    session.replaceJSON(json);
    expect(session.runtime.world.get(id, other)).toBe("NPC");
    session.clear();
    expect(session.info()).toBeNull();
    expect(session.activeCells()).toEqual([]);
    expect(session.runtime.world.query()).toEqual([id]);
  });
  it("exposes detached climate and cell snapshots", () => {
    const session = new GeoWorldSession();
    session.replaceJSON(json);
    const cell = session.activeCells()[0]!;
    cell.condition.wetness = 1;
    expect(session.activeCells()[0]!.condition.wetness).toBe(0);
    const info = session.info()!;
    info.origin.lat = 80;
    expect(session.info()?.origin.lat).toBe(0);
  });
});
