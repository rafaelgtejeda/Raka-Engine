import {describe,it,expect} from "vitest";
import {BIOMES,FLORA_BY_ID,VegetationRegion,createBiomeConfig,validateBiomeConfig,biomeWeather,MAX_VISIBLE_PLANTS} from "./index";
const terrain=(n:number,depth=0)=>Array.from({length:n},()=>({elevation:0,waterDepth:depth,blocked:false}));
const climate={rain:0,sun:1,temperatureC:27,wind:0};
describe("RAKA biome catalog and ecology",()=>{
 it("defines six Brazilian and fourteen global distinct presets with valid plant layers",()=>{
  expect(BIOMES.filter(b=>b.group==="brasil")).toHaveLength(6);expect(BIOMES.filter(b=>b.group==="mundo")).toHaveLength(14);expect(new Set(BIOMES.map(b=>b.id)).size).toBe(20);
  for(const b of BIOMES){for(const id of b.canopy)expect(FLORA_BY_ID.get(id)?.layer).toBe("canopy");for(const id of b.understory)expect(FLORA_BY_ID.get(id)?.layer).toBe("ground");expect(biomeWeather(b,"winter").rain).toBeGreaterThanOrEqual(0);}
 });
 it("generates deterministic global-coordinate plants across overlapping regions",()=>{
  const c=createBiomeConfig("mata-atlantica",8,8,71),a=new VegetationRegion(c,terrain(64),-4,3),b=new VegetationRegion(c,terrain(64),0,3);
  for(let y=0;y<8;y++)for(let x=0;x<4;x++){const ca=a.cell(x+4,y)!,cb=b.cell(x,y)!;expect(ca.cover).toBe(cb.cover);expect(ca.canopy?.phase).toBe(cb.canopy?.phase);expect(ca.ground?.species).toBe(cb.ground?.species);}
  expect(new VegetationRegion({...c,seed:72},terrain(64),-4,3).metrics()).not.toEqual(a.metrics());
 });
 it("excludes roads, rejects invalid edits atomically, validates depths and retains authored edits",()=>{
  const c=createBiomeConfig("pantanal",8,8),t=terrain(64);t[0]!.blocked=true;t[1]!.waterDepth=.9;
  const v=new VegetationRegion(c,t),before=v.config();expect(v.cell(0,0)?.canopy).toBeUndefined();expect(()=>v.paint({x:0,y:0,layer:"canopy",species:"ipe"})).toThrow();expect(()=>v.paint({x:1,y:0,layer:"canopy",species:"ipe"})).toThrow();expect(v.config()).toEqual(before);
  v.paint({x:1,y:0,layer:"ground",species:"lily"});expect(v.cell(1,0)?.ground?.species).toBe("lily");
  expect(new VegetationRegion(v.config(),t).cell(1,0)).toEqual(v.cell(1,0));
  expect(()=>validateBiomeConfig({...c,width:65})).toThrow();
 });
 it("seasons change flowering and dormancy without reseeding plants",()=>{
  const v=new VegetationRegion(createBiomeConfig("cerrado",8,8),terrain(64));v.paint({x:0,y:0,layer:"canopy",species:"ipe"});
  expect(v.cell(0,0)?.canopy?.flowering).toBe(true);const state=v.cell(0,0)!.canopy!;
  v.setSeason("winter");expect(v.cell(0,0)?.canopy?.dormant).toBe(true);expect(v.cell(0,0)?.canopy?.flowering).toBe(false);expect(v.cell(0,0)?.canopy?.growth).toBe(state.growth);
 });
 it("drought, prolonged flooding and wind stress cause distinct physical effects",()=>{
  const c=createBiomeConfig("amazonia",12,12),dry=new VegetationRegion(c,terrain(144)),flood=new VegetationRegion(c,terrain(144)),storm=new VegetationRegion(c,terrain(144));
  for(let i=0;i<3;i++){dry.advance(10,{...climate,temperatureC:48},new Float64Array(144));flood.advance(10,{...climate,rain:1},new Float64Array(144).fill(2));storm.advance(10,{...climate,rain:1,wind:1},new Float64Array(144).fill(.1));}
  expect(dry.metrics().soilMoisture).toBeLessThan(flood.metrics().soilMoisture);expect(flood.metrics().cover).toBeLessThan(dry.metrics().cover);
  expect(storm.metrics().fallen).toBeGreaterThan(0);const fallen=storm.instances().find(p=>p.fallen)!;expect(storm.isBlocked(fallen.x,fallen.y)).toBe(true);expect(storm.movementFactor(fallen.x,fallen.y)).toBe(0);
  storm.paint({x:fallen.x,y:fallen.y,layer:"canopy",species:null});expect(storm.isBlocked(fallen.x,fallen.y)).toBe(false);
 });
 it("bounds visible sprites and culls consistently while all 4096 cells remain simulated",()=>{
  const v=new VegetationRegion({...createBiomeConfig("amazonia",64,64),density:2},terrain(4096));
  expect(v.metrics().plants).toBeGreaterThan(MAX_VISIBLE_PLANTS);expect(v.instances()).toHaveLength(MAX_VISIBLE_PLANTS);
  const subset=v.instances({x:10,y:12,width:4,height:4},12);expect(subset.length).toBeLessThanOrEqual(12);expect(subset.every(p=>p.x>=10&&p.x<14&&p.y>=12&&p.y<16)).toBe(true);expect(v.instances({x:10,y:12,width:4,height:4},12)).toEqual(subset);
  const t=performance.now();for(let i=0;i<20;i++)v.advance(1,climate,new Float64Array(4096));console.info("4096-cell ecology mean CPU ms",(performance.now()-t)/20);
 });
});
