import {PixiTileRenderer,type Tile,type TileView} from "../../graphics/src/index";
import {disasterParticles} from "../../graphics/src/disaster-fx";
import {weatherFrame,type WeatherMode} from "../../graphics/src/weather-fx";
import {qualityProfiles} from "../../graphics/src/quality";
import {FixedStepClock} from "../../core/src/index";
import {tileWaterStyle} from "@raka/water";
import {type DisasterKind} from "@raka/disaster";
import {createDisasterScenario,DISASTER_WIDTH,DISASTER_HEIGHT} from "./disaster-scenario";
import {fitView,pickTile} from "./scene-preview";
import {roadColor} from "./road-demo";
const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const number=(id:string)=>Number(el<HTMLInputElement>(id).value);
const names:Record<DisasterKind,string>={flood:"Enchente",tsunami:"Tsunami",tornado:"Tornado",hurricane:"Furacão",earthquake:"Terremoto",volcano:"Vulcão",wildfire:"Incêndio florestal",landslide:"Deslizamento",drought:"Seca",blizzard:"Nevasca",hail:"Granizo"};
const mix=(a:number,b:number,f:number)=>{f=Math.max(0,Math.min(1,f));const ch=(v:number)=>Math.round((a>>v&255)*(1-f)+(b>>v&255)*f);return (ch(16)<<16)|(ch(8)<<8)|ch(0);};
async function main(){
 const host=el<HTMLElement>("disaster-view"),status=el<HTMLOutputElement>("disaster-status"),log=el<HTMLElement>("disaster-log"),err=el<HTMLOutputElement>("disaster-error");
 const renderer=await PixiTileRenderer.mount(host,qualityProfiles.medium);
 let scene=createDisasterScenario(),clock=new FixedStepClock(.25,4),running=false,disposed=false,raf=0,last=performance.now(),dirty=true,generation=0;
 let messages:string[]=[],terrainTiles:Tile[]=[],view:TileView={x:0,y:0,scale:1};
 let unsubscribe:(()=>void)[]=[];
 const addLog=(s:string)=>{messages=[s,...messages].slice(0,4);log.textContent=messages.join(" · ");};
 function bind(){
  unsubscribe.forEach(f=>f());const events=scene.world.director.events;
  unsubscribe=[events.on("started",e=>addLog("Iniciou: "+names[e.kind])),events.on("ended",e=>addLog("Terminou: "+names[e.kind])),events.on("chained",e=>addLog("Reação em cadeia: "+names[e.kind]))];
 }
 bind();
 function render(){
  const {world,config,roads}=scene,wx=world.effects(),time=world.director.elapsedSeconds;
  let damage=0,blocked=0,fire=0,ice=0,debris=0,depth=0;
  terrainTiles=config.cells.map((base,i)=>{
   const x=i%DISASTER_WIDTH,y=Math.floor(i/DISASTER_WIDTH),impact=world.surfaceAt(x,y)!,d=impact.disaster;
   if(impact.blocked)blocked++;fire=Math.max(fire,d.fire);ice=Math.max(ice,d.ice);debris=Math.max(debris,d.debris);depth=Math.max(depth,impact.water.depth);
   const road=roads.cellAt(x,y);let color=road&&impact.road?roadColor(road,impact.road):base.elevation<0?0x557e84:0x739a66;
   color=mix(color,0x796157,d.debris);color=mix(color,0xf9a043,Math.max(d.fire,d.heat,d.lava));color=mix(color,0xd3e7ee,d.ice);
   if(d.hazard>.25&&d.fire<.1&&d.heat<.1&&d.debris<.1&&d.ice<.1)color=mix(color,0xe6a36c,d.hazard*.35);
   const z=Math.max(0,base.elevation*8);
   return {x,y,z,height:z,color,...(impact.water.depth>.02?{water:tileWaterStyle(impact.water,time,wx.wind,world.climate().sun,"urban")}: {})};
  });
  const tiles=[...terrainTiles];
  for(const b of world.buildings()){if(b.health<.999)damage++;for(let y=b.y;y<b.y+b.height;y++)for(let x=b.x;x<b.x+b.width;x++){
    const terrain=terrainTiles[y*DISASTER_WIDTH+x]!,height=Math.max(4,b.health*30);tiles.push({x,y,z:terrain.z+height,height,color:mix(0x795c50,0xe6bc93,b.health)});
  }}
  for(const p of world.safePoints()){const t=terrainTiles[p.y*DISASTER_WIDTH+p.x]!;tiles.push({x:p.x,y:p.y,z:t.z+6,height:6,color:0x44d1a0});}
  const agents=world.citizens(),evacuating=agents.filter(a=>a.state==="evacuating").length,sheltered=agents.filter(a=>a.state==="sheltered").length,stranded=agents.filter(a=>a.state==="stranded").length;
  const occupancy=world.citizenOccupancy();
  // An interior is abstract: do not draw several physical agents on the
  // entrance or invent displaced sprite positions. Total remains in the HUD.
  for(const a of agents){
   if(a.insideShelter)continue;
   const t=terrainTiles[Math.round(a.y)*DISASTER_WIDTH+Math.round(a.x)]!;
   tiles.push({x:a.x,y:a.y,z:t.z+5,color:a.state==="stranded"?0xe86b62:0xf9de83,billboard:{width:13,height:19}});
  }
  const kind:WeatherMode=wx.smoke>.2?"smoke":wx.snow>.1?"snow":world.climate().rain>.15?(wx.wind>.25?"storm":"rain"):"clear";
  const fx=weatherFrame({mode:kind,intensity:Math.max(wx.smoke,wx.snow,world.climate().rain,wx.wind),wind:wx.wind*6,hour:12,reduceFlashing:true},time,64,DISASTER_WIDTH,DISASTER_HEIGHT);
  const localFx=disasterParticles(world.director.active(),time,32,DISASTER_WIDTH,DISASTER_HEIGHT);
  if(host.clientWidth&&host.clientHeight){
   view=fitView(tiles,host.clientWidth,host.clientHeight);
   renderer.render(tiles,{ambient:fx.ambient,fog:fx.fog,fogColor:0x536573,particles:[...fx.particles,...localFx],lights:[]},view);
  }
  const ledger=world.water.ledger(),active=world.director.active().length;
  el("stored").textContent=ledger.stored.toFixed(2)+" m³";el("damage").textContent=String(damage);el("evacuating").textContent=String(evacuating);el("sheltered").textContent=String(sheltered);
  const extra=ledger.surfaceInflow-ledger.surfaceOutflow;
  status.value=`${time.toFixed(2)} s · ${active} ativos / ${world.director.pendingCount} na fila · ${stranded} sem rota · ${blocked} tiles bloqueados · ${occupancy.outside} no exterior / ${occupancy.inside} no interior${occupancy.waitingExit?(" ("+occupancy.waitingExit+" aguardando saída)"):""} · troca hidráulica ${extra.toFixed(2)} m³ · balanço ${ledger.error.toExponential(1)} m³`;
  Object.assign(status.dataset,{elapsed:String(time),active:String(active),pending:String(world.director.pendingCount),stored:String(ledger.stored),balance:String(ledger.error),surfaceInflow:String(ledger.surfaceInflow),surfaceOutflow:String(ledger.surfaceOutflow),damage:String(damage),evacuating:String(evacuating),sheltered:String(sheltered),stranded:String(stranded),blocked:String(blocked),fire:String(fire),ice:String(ice),debris:String(debris),depth:String(depth),rain:String(world.climate().rain),rendered:String(tiles.length),outside:String(occupancy.outside),inside:String(occupancy.inside),waitingExit:String(occupancy.waitingExit),bodyConflicts:String(occupancy.bodyConflicts),bodyBudgetRejects:String(occupancy.budgetRejects),renderedCitizens:String(agents.filter(a=>!a.insideShelter).length)});
  dirty=false;
 }
 function act(fn:()=>void){try{fn();err.value="";dirty=true;render();}catch(e){err.value=String(e);}}
 const kind=el<HTMLSelectElement>("disaster-kind"),run=el<HTMLButtonElement>("run"),file=el<HTMLInputElement>("disaster-import");
 kind.addEventListener("change",()=>{el<HTMLInputElement>("event-x").value=kind.value==="tsunami"?"1":kind.value==="wildfire"||kind.value==="volcano"||kind.value==="landslide"?"12":"6";});
 el<HTMLInputElement>("event-intensity").addEventListener("input",()=>{el("intensity-value").textContent=Math.round(number("event-intensity")*100)+"%";});
 el("trigger").addEventListener("click",()=>act(()=>{const id=scene.world.schedule({kind:kind.value as DisasterKind,x:number("event-x"),y:number("event-y"),radius:number("event-radius"),duration:number("event-duration"),intensity:number("event-intensity"),delay:number("event-delay"),cascade:el<HTMLInputElement>("cascade").checked});addLog("Evento agendado #"+id);}));
 run.addEventListener("click",()=>{running=!running;clock.reset();last=performance.now();run.textContent=running?"Pausar":"Iniciar tempo real";});
 el("advance").addEventListener("click",()=>act(()=>scene.world.advance(5)));
 el("recover").addEventListener("click",()=>act(()=>scene.world.recover(20)));
 el("reset").addEventListener("click",()=>act(()=>{generation++;scene=createDisasterScenario();clock.reset();running=false;run.textContent="Iniciar tempo real";messages=[];log.textContent="";bind();}));
 file.addEventListener("change",async()=>{const f=file.files?.[0];file.value="";if(!f)return;const token=++generation;try{if(f.size>65536)throw new RangeError("Roteiro acima de 64 KiB");const data=JSON.parse(await f.text());if(disposed||token!==generation)return;act(()=>{scene.world.director.schedulePlan(data);addLog("Roteiro importado.");});}catch(e){if(token===generation&&!disposed)err.value=String(e);}});
 host.addEventListener("pointerdown",e=>{const r=host.getBoundingClientRect(),p=pickTile(terrainTiles,view,e.clientX-r.left-host.clientLeft,e.clientY-r.top-host.clientTop);if(p){el<HTMLInputElement>("event-x").value=String(p.x);el<HTMLInputElement>("event-y").value=String(p.y);}});
 const resize=new ResizeObserver(()=>{dirty=true;});resize.observe(host);
 const frame=(now:number)=>{if(disposed)return;const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;if(running)clock.advance(dt*number("time-speed"),()=>{scene.world.advance(.25);dirty=true;});if(dirty)render();raf=requestAnimationFrame(frame);};
 for(const id of ["trigger","run","advance","recover","reset","disaster-import"])el<HTMLInputElement>(id).disabled=false;
 render();raf=requestAnimationFrame(frame);
 window.addEventListener("pagehide",()=>{disposed=true;generation++;cancelAnimationFrame(raf);resize.disconnect();unsubscribe.forEach(f=>f());renderer.dispose();},{once:true});
}
void main().catch(e=>{el<HTMLOutputElement>("disaster-error").value=String(e);});

