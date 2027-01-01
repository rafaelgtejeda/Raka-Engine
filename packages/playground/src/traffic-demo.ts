import {PixiTileRenderer,type Tile,type Environment} from "../../graphics/src/index";
import {qualityProfiles} from "../../graphics/src/quality";
import {fitView} from "./scene-preview";
import {roadArtwork} from "./road-surface";
import {roadColor} from "./road-demo";
import {createTrafficScenario,trafficWidth,trafficHeight,trafficMeters} from "./traffic-scenario";
import {tileWaterStyle} from "@raka/water";
const labels={moving:"Em movimento",signal:"Semáforo",stop:"PARE",crosswalk:"Travessia",intersection:"Cruzamento",queue:"Fila",closure:"Interdição",collision:"Colisão",exit:"Chegou"};
const colors:Record<string,number>={"east-car":0x3e9bf4,"east-bus":0x48be88,"south-car":0xfaad52,"south-truck":0xef7777};
const names:Record<string,string>={"east-car":"Carro azul","east-bus":"Ônibus verde","south-car":"Carro laranja","south-truck":"Caminhão vermelho"};
async function mount(){
 const host=document.querySelector<HTMLElement>("#traffic-scene")!,status=document.querySelector<HTMLOutputElement>("#traffic-status")!,list=document.querySelector<HTMLElement>("#traffic-list")!;
 const notice=document.querySelector<HTMLElement>("#notice")!,run=document.querySelector<HTMLButtonElement>("#run")!;
 const rain=document.querySelector<HTMLInputElement>("#rain")!,crossing=document.querySelector<HTMLInputElement>("#crossing")!,closed=document.querySelector<HTMLInputElement>("#closed")!;
 const exitClosed=document.querySelector<HTMLInputElement>("#exit-closed")!;
 const renderer=await PixiTileRenderer.mount(host,qualityProfiles.medium);
 let scene=createTrafficScenario(),running=false,last=0,accumulator=0,frame=0;
 const environment:Environment={ambient:.95,fog:0,fogColor:0x263743,lights:[]};
 const draw=()=>{
  const {roads,water,traffic}=scene,tiles:Tile[]=[];
  const signalX=roads.infrastructure.signalAt(6,5,"x"),signalY=roads.infrastructure.signalAt(6,5,"y");
  for(let y=0;y<trafficHeight;y++)for(let x=0;x<trafficWidth;x++){
   const cell=roads.cellAt(x,y),links=roads.connectionsAt(x,y),wet=water.cell(x,y);
   const condition=cell?roads.condition(cell.roadId):undefined;
   const fixtures=roads.infrastructure.at(x,y);
   tiles.push({x,y,z:0,color:scene.blocked(x,y)?0x9e4944:cell&&condition?roadColor(cell,condition):0x436951,
    ...(cell&&condition&&links?{surfaceDetails:roadArtwork(cell,condition,links,fixtures,trafficMeters,{x:roads.infrastructure.signalAt(x,y,"x"),y:roads.infrastructure.signalAt(x,y,"y")})}:{}),
    ...(wet&&wet.depth>.0005?{water:tileWaterStyle(wet,scene.elapsed,scene.rain?1:0,scene.rain?0:1,"urban")}: {})});
  }
  const vehicles=traffic.vehicles();
  for(const v of vehicles)if(!v.arrived)tiles.push({renderLayer:1,x:v.x,y:v.y,z:v.volume.top*4,height:v.volume.top*4,footprint:{halfWidth:v.volume.halfWidth,halfDepth:v.volume.halfDepth},color:colors[v.id]??0xffffff});
  if(scene.crossing)tiles.push({renderLayer:1,x:6,y:5,z:8,height:8,footprint:{halfWidth:.035,halfDepth:.035},color:0xffe478});
  if(host.clientWidth&&host.clientHeight)renderer.render(tiles,environment,fitView(tiles,host.clientWidth,host.clientHeight));
  const arrived=vehicles.filter(v=>v.arrived).length,south=vehicles.find(v=>v.id==="south-car")!;
  const east=vehicles.find(v=>v.id==="east-car")!;
  Object.assign(status.dataset,{eastDistance:String(east.distanceMeters),eastSpeed:String(east.speedMps),eastReason:east.reason,
   rendered:String(tiles.length),elapsed:String(scene.elapsed),active:String(vehicles.length-arrived),arrived:String(arrived),signalX,signalY,southDistance:String(south.distanceMeters),southSpeed:String(south.speedMps),wetness:String(roads.condition("south")?.wetness??0)});
  const phase=(s:string|null)=>s==="green"?"verde":s==="amber"?"amarelo":"vermelho";
  status.textContent=`Tempo: ${scene.elapsed.toFixed(2)} s · Semáforo X: ${phase(signalX)} · Y: ${phase(signalY)} · Ativos: ${vehicles.length-arrived} · Chegadas: ${arrived}`;
  list.replaceChildren(...vehicles.map(v=>{const li=document.createElement("li");li.style.borderLeft="4px solid #"+(colors[v.id]??0xffffff).toString(16).padStart(6,"0");li.textContent=`${names[v.id]??v.id}: ${labels[v.reason]} · ${(v.speedMps*3.6).toFixed(1)} km/h`;return li;}));
  if(arrived===vehicles.length&&running)stop();
 };
 function stop(){running=false;last=0;accumulator=0;run.textContent="Executar";cancelAnimationFrame(frame);}
 function tick(now:number){
  if(!running)return;
  if(last)accumulator+=Math.min(.25,(now-last)/1000);last=now;
  if(accumulator>=.25){scene.advance(.25);accumulator-=.25;draw();}
  if(running)frame=requestAnimationFrame(tick);
 }
 run.onclick=()=>{if(running)stop();else{running=true;run.textContent="Pausar";frame=requestAnimationFrame(tick);}};
 const step=(s:number)=>{stop();scene.advance(s);draw();};
 document.querySelector<HTMLButtonElement>("#step-one")!.onclick=()=>step(1);
 document.querySelector<HTMLButtonElement>("#step-five")!.onclick=()=>step(5);
 document.querySelector<HTMLButtonElement>("#reset")!.onclick=()=>{stop();scene.dispose();scene=createTrafficScenario();rain.checked=crossing.checked=closed.checked=exitClosed.checked=false;notice.textContent="";draw();};
 rain.onchange=()=>{scene.setRain(rain.checked);draw();};
 exitClosed.onchange=()=>{scene.setExitClosed(exitClosed.checked);draw();};
 closed.onchange=()=>{scene.setClosed(closed.checked);draw();};
 crossing.onchange=()=>{if(!scene.setCrossing(crossing.checked)){crossing.checked=scene.crossing;notice.textContent="A travessia está ocupada por um veículo.";}else notice.textContent="";draw();};
 const resize=new ResizeObserver(draw);resize.observe(host);
 window.addEventListener("pagehide",()=>{stop();resize.disconnect();scene.dispose();},{once:true});
 draw();
}
mount().catch(error=>{document.querySelector("#traffic-status")!.textContent="Falha: "+String(error);throw error;});
