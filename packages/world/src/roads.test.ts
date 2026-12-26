import { describe, expect, it } from "vitest";
import { generateRoadProfile } from "./roads";
describe("road profiles",()=>{
 it("is reproducible",()=>expect(generateRoadProfile("a",100,"asphalt",1,42)).toEqual(generateRoadProfile("a",100,"asphalt",1,42)));
 it("leaves pristine roads intact",()=>expect(generateRoadProfile("a",100,"asphalt",0,42).defects).toEqual([]));
 it("keeps generated defects within the road",()=>{const p=generateRoadProfile("a",100,"asphalt",1,42);expect(p.defects.length).toBe(10);expect(p.defects.every(d=>d.distanceMeters>=0&&d.distanceMeters<100&&d.provenance==="procedural")).toBe(true);});
 it("rejects invalid wear",()=>expect(()=>generateRoadProfile("a",100,"asphalt",2,42)).toThrow());
});
