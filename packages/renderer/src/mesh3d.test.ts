import {describe,expect,it} from "vitest";
import {quadMesh,validateMesh3D,buildRoadDeckMeshes,srgbHexToLinear,validatePbrFactors,validateFrame3D} from "./index";
const source={nodes:[{id:"a",x:0,y:0,z:0},{id:"b",x:40,y:0,z:6},{id:"c",x:80,y:0,z:6},{id:"d",x:60,y:-10,z:0},{id:"e",x:60,y:10,z:0}],segments:[{id:"ramp",from:"a",to:"b",width:8,kind:"ramp",deckThickness:.6},{id:"deck",from:"b",to:"c",width:8,kind:"bridge",deckThickness:.6},{id:"ground",from:"d",to:"e",width:8,kind:"ground"}]};
describe("metric road mesh foundation",()=>{
 it("uses shared endpoint without transverse faces and preserves exact elevation",()=>{
  const [a,b,c]=buildRoadDeckMeshes(source);
  expect(a!.top.positions.slice(6,9)).toEqual(b!.top.positions.slice(3,6));
  expect(a!.top.positions.slice(9,12)).toEqual(b!.top.positions.slice(0,3));
  expect(a!.top.uv.slice(4,6)).toEqual(b!.top.uv.slice(2,4));
  expect(validateMesh3D(b!.top)).toEqual({min:[40,-4,6],max:[80,4,6]});
  expect(validateMesh3D(c!.top).max[2]).toBe(0);
  expect(b!.deck!.indices.length).toBe(18);
  expect(validateMesh3D(b!.deck!).min[2]).toBeCloseTo(5.4);
 });
 it("uses slope normals and region-local coordinates with valid winding",()=>{
  const [a]=buildRoadDeckMeshes(source,[40,0,0]);
  expect(a!.top.normals[0]).toBeCloseTo(-.14834);
  expect(a!.top.normals[2]).toBeCloseTo(.98894);
  expect(validateMesh3D(a!.top).min[0]).toBe(-40);
 });
 it("rejects duplicate IDs and degenerate geometry",()=>{
  expect(()=>buildRoadDeckMeshes({...source,nodes:[...source.nodes,source.nodes[0]!]})).toThrow();
  expect(()=>buildRoadDeckMeshes({...source,segments:[{...source.segments[0]!,to:"a"}]})).toThrow();
  expect(()=>quadMesh([{corners:[[0,0,0],[0,0,0],[1,1,0],[0,1,0]]}])).toThrow();
 });
 it("rejects invalid indices, normals and backwards winding",()=>{
  const mesh=buildRoadDeckMeshes(source)[0]!.top;
  expect(()=>validateMesh3D({...mesh,indices:new Uint32Array([0,1,99])})).toThrow();
  expect(()=>validateMesh3D({...mesh,indices:new Uint32Array([0,2,1])})).toThrow();
  expect(()=>validateMesh3D({...mesh,normals:new Float32Array(mesh.normals.length)})).toThrow();
 });
 it("decodes sRGB and validates material/frame instead of propagating NaN",()=>{
  expect(srgbHexToLinear(0x808080)[0]).toBeCloseTo(.21586);
  expect(srgbHexToLinear(0xffffff)).toEqual([1,1,1]);
  expect(()=>validatePbrFactors({baseColor:[.2,.2,.2],roughness:1.1,metallic:0,emissive:[0,0,0]})).toThrow();
  const frame={viewProjection:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),eye:[0,0,1] as const,lightDirection:[0,0,1] as const,lightRadiance:[3,3,3] as const,ambient:[.15,.15,.15] as const,clearColor:[.1,.1,.1] as const};
  expect(()=>validateFrame3D(frame)).not.toThrow();
  expect(()=>validateFrame3D({...frame,lightDirection:[0,0,0]})).toThrow();
 });
});
