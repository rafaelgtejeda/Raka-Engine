import {BIOMES,FLORA_BY_ID,biomeWeather,createBiomeConfig,validateBiomeConfig,type Season} from "@raka/biome";
import {FixedStepClock} from "@raka/core";
import {PixiTileRenderer,type Tile,type TileView} from "../../graphics/src/index";
import {qualityProfiles} from "../../graphics/src/quality";
import {registerVegetationAtlas,vegetationTiles} from "../../graphics/src/vegetation-sprites";
import {weatherFrame,type WeatherMode} from "../../graphics/src/weather-fx";
import {disasterParticles} from "../../graphics/src/disaster-fx";
import {tileWaterStyle} from "@raka/water";
import type {DisasterKind} from "@raka/disaster";
import {createBiomeScenario} from "./biome-scenario";
import {fitView,pickTile} from "./scene-preview";
import {roadColor} from "./road-demo";
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as T;
const input=(id:string)=>el<HTMLInputElement>(id),select=(id:string)=>el<HTMLSelectElement>(id),num=(id:string)=>Number(input(id).value);
const mix=(a:number,b:number,f:number)=>{const ch=(s:number)=>Math.round((a>>s&255)*(1-f)+(b>>s&255)*f);return ch(16)<<16|ch(8)<<8|ch(0);};
async function main(){
 const host=el("biome-view"),status=el<HTMLOutputElement>("biome-status"),error=el("biome-error"),preset=select("biome-preset");
 for(const group of ["brasil","mundo"]){const opt=document.createElement("optgroup");opt.label=group==="brasil"?"Brasil":"Mundo";for(const p of BIOMES.filter(p=>p.group===group))opt.append(new Option(p.label,p.id));preset.append(opt);}
 const renderer=await PixiTileRenderer.mount(host,qualityProfiles.medium);registerVegetationAtlas(renderer);
 let scene=createBiomeScenario(),running=false,disposed=false,generation=0,raf=0,last=performance.now(),dirty=true,view:TileView={x:0,y:0,scale:1},terrain:Tile[]=[],selected:{x:number;y:number}|null=null;
 const clock=new FixedStepClock(.25,4);
 const setWeather=()=>{const c=biomeWeather(scene.vegetation.biome(),scene.vegetation.config().season);input("biome-rain").value=String(c.rain);input("biome-wind").value=String(c.wind);input("biome-temperature").value=String(c.temperatureC);};
 const baseline=()=>{const rain=num("biome-rain");return {rain,sun:Math.max(.15,1-rain*.78),temperatureC:num("biome-temperature"),wind:num("biome-wind")};};
 function render(){
  const {world,vegetation,roads,waterConfig}=scene,w=world.width,h=world.height,p=vegetation.biome(),m=vegetation.metrics(),weather=world.effects(),t=world.director.elapsedSeconds,b=baseline();
  terrain=waterConfig.cells.map((base,i)=>{const x=i%w,y=Math.floor(i/w),surface=world.surfaceAt(x,y)!,cell=vegetation.cell(x,y)!,road=roads.cellAt(x,y);
   let color=road&&surface.road?roadColor(road,surface.road):mix(p.dryGround,p.ground,cell.soilMoisture);color=mix(color,0x51463c,surface.disaster.fire*.65);color=mix(color,0xd7e2e5,Math.max(surface.disaster.ice,b.temperatureC<0?.38:0));
   if(selected?.x===x&&selected.y===y)color=mix(color,0xffe09b,.4);
   const z=Math.max(0,base.elevation*11);return {x,y,z,height:z,color,...(surface.water.depth>.02?{water:tileWaterStyle(surface.water,t,Math.max(b.wind,weather.wind),b.sun,"lake")}: {})};
  });
  const sprites=vegetationTiles(vegetation.instances(undefined,Number(select("biome-lod").value)),(x,y)=>terrain[y*w+x]!.z,t,Math.max(b.wind,weather.wind));
  const tiles=[...terrain,...sprites],mode:WeatherMode=weather.smoke>.2?"smoke":weather.snow>.1?"snow":Math.max(b.rain,weather.rain)>.2?"rain":"clear";
  const fx=weatherFrame({mode,intensity:Math.max(b.rain,weather.smoke,weather.snow,weather.rain),wind:Math.max(b.wind,weather.wind)*6,hour:12,reduceFlashing:true},t,48,w,h);
  if(host.clientWidth&&host.clientHeight){view=fitView(tiles,host.clientWidth,host.clientHeight);renderer.render(tiles,{ambient:fx.ambient,fog:fx.fog,fogColor:0x66847a,particles:[...fx.particles,...disasterParticles(world.director.active(),t,24,w,h)],lights:[]},view);}
  for(const k of ["plants","canopy","flowers","charred","fallen"] as const)el(k).textContent=String(m[k]);el("soil").textContent=Math.round(m.soilMoisture*100)+"%";
  const ledger=world.water.ledger();status.value=p.label+" · "+t.toFixed(2)+" s · cobertura "+Math.round(m.cover*100)+"% · "+sprites.length+" sprites · água "+ledger.stored.toFixed(2)+" m³ · erro "+ledger.error.toExponential(1)+" m³";
  Object.assign(status.dataset,{...Object.fromEntries(Object.entries(m).map(([k,v])=>[k,String(v)])),preset:p.id,elapsed:String(t),rendered:String(sprites.length),balance:String(ledger.error),stored:String(ledger.stored),infiltrated:String(ledger.infiltrated),active:String(world.director.active().length),rain:String(world.climate().rain)});
  if(selected){const c=vegetation.cell(selected.x,selected.y)!;el("biome-selection").textContent="("+selected.x+", "+selected.y+") · "+[c.canopy,c.ground].filter(Boolean).map(q=>FLORA_BY_ID.get(q!.species)!.label+" ("+Math.round(q!.health*100)+"% saúde)").join(" / ")+" · fator de movimento "+world.surfaceAt(selected.x,selected.y)!.speedFactor.toFixed(2);}
  dirty=false;
 }
 function action(f:()=>void){try{f();error.textContent="";dirty=true;render();}catch(e){error.textContent=String(e);}}
 function replace(raw:unknown){const next=createBiomeScenario(raw);scene=next;generation++;selected=null;running=false;clock.reset();el("biome-run").textContent="Iniciar tempo real";const c=scene.vegetation.config();preset.value=c.preset;select("biome-season").value=c.season;input("biome-seed").value=String(c.seed);input("biome-density").value=String(c.density);setWeather();}
 el("biome-generate").onclick=()=>action(()=>replace({...createBiomeConfig(preset.value,scene.world.width,scene.world.height,num("biome-seed")),density:num("biome-density"),season:select("biome-season").value}));
 preset.onchange=()=>action(()=>replace({...createBiomeConfig(preset.value,scene.world.width,scene.world.height,num("biome-seed")),density:num("biome-density"),season:select("biome-season").value}));
 select("biome-season").onchange=()=>action(()=>{scene.vegetation.setSeason(select("biome-season").value as Season);setWeather();});
 select("biome-lod").onchange=()=>action(()=>{});
 for(const id of ["biome-rain","biome-wind","biome-temperature"])input(id).oninput=()=>{dirty=true;};
 el("biome-trigger").onclick=()=>action(()=>{const point=selected??{x:Math.floor(scene.world.width/2),y:Math.floor(scene.world.height/2)};scene.world.schedule({kind:select("biome-hazard").value as DisasterKind,...point,radius:Math.max(scene.world.width,scene.world.height),intensity:.95,duration:30,cascade:true});});
 el("biome-advance").onclick=()=>action(()=>scene.world.advance(10,baseline()));
 el("biome-run").onclick=()=>{running=!running;last=performance.now();clock.reset();el("biome-run").textContent=running?"Pausar":"Iniciar tempo real";};
 input("biome-import").onchange=async()=>{const f=input("biome-import").files?.[0];input("biome-import").value="";if(!f)return;const token=++generation;try{if(f.size>524288)throw new Error("Projeto acima de 512 KiB");const c=validateBiomeConfig(JSON.parse(await f.text()));if(!disposed&&token===generation)action(()=>replace(c));}catch(e){if(token===generation)error.textContent=String(e);}};
 host.addEventListener("pointerdown",e=>{const r=host.getBoundingClientRect(),p=pickTile(terrain,view,e.clientX-r.left-host.clientLeft,e.clientY-r.top-host.clientTop);if(p)action(()=>{selected={x:p.x,y:p.y};});});
 const resize=new ResizeObserver(()=>dirty=true);resize.observe(host);setWeather();
 const frame=(now:number)=>{if(disposed)return;const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;if(running){try{clock.advance(dt*4,()=>{scene.world.advance(.25,baseline());dirty=true;});}catch(e){running=false;error.textContent=String(e);el("biome-run").textContent="Iniciar tempo real";}}if(dirty)render();raf=requestAnimationFrame(frame);};
 for(const id of ["biome-generate","biome-trigger","biome-advance","biome-run","biome-import"])el<HTMLInputElement>(id).disabled=false;
 render();raf=requestAnimationFrame(frame);window.addEventListener("pagehide",()=>{disposed=true;generation++;cancelAnimationFrame(raf);resize.disconnect();renderer.dispose();},{once:true});
}
void main().catch(e=>el("biome-error").textContent=String(e));
