import { describe, expect, it } from "vitest";
import { prepareGeoPreview, previewCells, sampleGeoJSON } from "./geo-preview";
const options = { defaultSurface:"gravel" as const,wear:.3,metersPerTile:10,chunkSize:8,seed:317 };
describe("Studio geographic preview",()=>{
 it("imports a document with automatic origin and renders only a selected chunk",()=>{
  const preview=prepareGeoPreview(sampleGeoJSON,options);
  expect(preview.document.roads).toHaveLength(3);
  expect(preview.origin).toEqual({lat:0,lon:0});
  expect(preview.chunks.length).toBeGreaterThan(2);
  expect(preview.document.sources.filter(source=>source.surfaceSource==="project-default")).toHaveLength(1);
  for(const chunk of preview.chunks){
   const cells=previewCells(chunk,8);
   expect(cells.size).toBe(chunk.cells.length);
   expect([...cells.keys()].every(index=>index>=0&&index<64)).toBe(true);
  }
 });
 it("supports an explicit origin and preserves a prior preview on failed preparation",()=>{
  const prior=prepareGeoPreview(sampleGeoJSON,{...options,origin:{lat:0,lon:.001}});
  expect(prior.origin.lon).toBe(.001);
  expect(prior.chunks.some(chunk=>chunk.coordinate.x<0)).toBe(true);
  expect(()=>prepareGeoPreview("{}",options)).toThrow();
  expect(prior.document.roads).toHaveLength(3);
 });
 it("rejects an empty road dataset and excessive grid resolution",()=>{
  expect(()=>prepareGeoPreview('{"type":"FeatureCollection","features":[]}',options)).toThrow(/No highway/);
  expect(()=>prepareGeoPreview(sampleGeoJSON,{...options,chunkSize:1000})).toThrow(/chunk/);
  expect(()=>prepareGeoPreview(sampleGeoJSON,{...options,metersPerTile:0})).toThrow(/scale/);
 });
});
