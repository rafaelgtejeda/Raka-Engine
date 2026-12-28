import { describe, expect, it } from "vitest";
import { asphaltMaterial, asphaltGrain, clipRoadMarking } from "./asphalt-material";
import { updateRoadCondition } from "./road-weather";

describe("asphalt material and marking geometry", () => {
  const dry = { wetness:0, ice:0, grip:1, mud:0, dust:0 };
  it("responds to authoritative road weather and recovers as it dries", () => {
    const wet = updateRoadCondition("asphalt",dry,{rain:1,sun:0,temperatureC:20},120);
    const recovered = updateRoadCondition("asphalt",wet,{rain:0,sun:1,temperatureC:25},300);
    const a=asphaltMaterial(.6,dry), b=asphaltMaterial(.6,wet);
    expect(b.albedo).toBeLessThan(a.albedo);
    expect(b.roughness).toBeLessThan(a.roughness);
    expect(b.specular).toBeGreaterThan(a.specular);
    expect(b.metallic).toBe(0);
    expect(wet.grip).toBeLessThan(dry.grip);
    expect(asphaltMaterial(.6,recovered)).toEqual(a);
  });
  it("uses stable global coordinates and distinguishes old from new asphalt", () => {
    expect(asphaltGrain(-320,128,317)).toBe(asphaltGrain(-320,128,317));
    expect(asphaltGrain(-320,128,317)).not.toBe(asphaltGrain(-319,128,317));
    expect(asphaltMaterial(1,dry).albedo).toBeGreaterThan(asphaltMaterial(0,dry).albedo);
    expect(()=>asphaltMaterial(NaN,dry)).toThrow();
  });
  it("clips partial dashes and overlapping exclusion intervals", () => {
    expect(clipRoadMarking(119,122.5,[[118.5,121.6],[124,136]])).toEqual([[121.6,122.5]]);
    expect(clipRoadMarking(-9,-5.5,[[-6,6]])).toEqual([[-9,-6]]);
    expect(clipRoadMarking(0,20,[[4,10],[8,16]])).toEqual([[0,4],[16,20]]);
    expect(clipRoadMarking(5,6,[[4,10]])).toEqual([]);
  });
});
