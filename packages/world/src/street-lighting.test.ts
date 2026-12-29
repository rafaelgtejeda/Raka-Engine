import {describe,it,expect} from "vitest";
import {StreetLightingNetwork,type StreetLampSpec} from "./street-lighting";
import {prepareGeoWorld,exportGeoWorldProject,openGeoWorldProject} from "./geo-project";
const post:StreetLampSpec={id:"a",x:2,y:1,roadX:2,roadY:0,model:"concrete-double-t",circuit:"main",heightMeters:9,provenance:"manual"};
const valid=(x:number,y:number,rx:number,ry:number)=>y===1&&ry===0&&x===rx;
const env={hour:21,waterDepth:0,hazard:0};
describe("street lighting",()=>{
 it("rejects road/invalid cells, duplicate IDs/locations and unknown models",()=>{
  expect(()=>new StreetLightingNetwork([{...post,y:0}],valid)).toThrow();
  expect(()=>new StreetLightingNetwork([post,{...post,id:"b"}],valid)).toThrow();
  expect(()=>new StreetLightingNetwork([{...post,model:"unknown"}],valid)).toThrow();
  expect(()=>new StreetLightingNetwork([{...post,heightMeters:NaN}],valid)).toThrow();
 });
 it("uses explicit time, circuit and environmental state without mutating configuration",()=>{
  const n=new StreetLightingNetwork([post],valid),p=n.posts[0]!;
  expect(n.sample(p,env).lit).toBe(true);
  expect(n.sample(p,{...env,hour:12}).reason).toBe("daylight");
  n.setCircuitPowered("main",false);expect(n.sample(p,env).reason).toBe("outage");
  n.setCircuitPowered("main",true);expect(n.sample(p,{...env,waterDepth:.3}).reason).toBe("environment");
  expect(n.sample(p,{...env,hazard:.7}).lit).toBe(false);
  expect(n.sample(p,env).lit).toBe(true);expect(p).toEqual(post);
 });
 it("keeps deterministic IDs and unique results across queries; rejects unbounded requests",()=>{
  const b={...post,id:"b",x:5,roadX:5};const n=new StreetLightingNetwork([b,post],valid);
  expect(n.inBounds({x:0,y:0,width:4,height:4})).toEqual([post]);
  expect(n.inBounds({x:4,y:0,width:4,height:4})).toEqual([b]);
  expect(n.posts.map(p=>p.id)).toEqual(["a","b"]);
  expect(()=>n.inBounds({x:0,y:0,width:129,height:4})).toThrow();
 });
 it("validates actual road frontage and round-trips authored project without circuit state",()=>{
  const source=JSON.stringify({type:"FeatureCollection",features:[{type:"Feature",id:"road",properties:{highway:"residential",surface:"asphalt"},geometry:{type:"LineString",coordinates:[[0,0],[.001,0]]}}]});
  const options={origin:{lat:0,lon:0},metersPerTile:10,chunkSize:4,seed:1,defaultSurface:"asphalt" as const,wear:.1,streetLamps:[post]};
  const project=prepareGeoWorld(source,options);
  project.network.lighting.setCircuitPowered("main",false);
  const restored=openGeoWorldProject(exportGeoWorldProject(project));expect(restored.network.lighting.posts).toEqual([post]);
  expect(restored.network.lighting.sample(restored.network.lighting.posts[0]!,env).lit).toBe(true);
  expect(()=>prepareGeoWorld(source,{...options,streetLamps:[{...post,y:0,roadX:3}]})).toThrow();
  expect(()=>prepareGeoWorld(source,{...options,fixtures:[{id:"cross",x:2,y:0,kind:"crosswalk",axis:"x",provenance:"manual"}]})).toThrow();
 });
});
