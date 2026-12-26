import {type WeatherMode,type WeatherSettings} from "../../graphics/src/weather-fx";
import {WeatherTransition} from "../../graphics/src/weather-transition";
import {PixiTileRenderer,type Tile} from "../../graphics/src/index";
import {findPath} from "../../pathfinding/src/index";
import {moveTowards} from "../../movement/src/index";
import {CollisionGrid} from "../../physics/src/index";
import {Runtime} from "../../runtime/src/index";
async function main(){
 const host=document.querySelector<HTMLElement>("#game")!;
 const status=document.querySelector<HTMLOutputElement>("#status")!;
 const renderer=await PixiTileRenderer.mount(host);
 const grid=new CollisionGrid();const tiles:Tile[]=[];
 for(let x=0;x<8;x++)for(let y=0;y<8;y++){const blocked=x===3&&y>0&&y<6;grid.setBlocked(x,y,blocked);tiles.push({x,y,z:blocked?24:0,height:blocked?24:0,color:blocked?0x64748b:0x70a66d});}
 let position={x:0,y:0};let route:{x:number;y:number}[]=[];
 const runtime=new Runtime();runtime.addSystem((_,dt)=>{const next=route[0];if(!next)return;position=moveTowards(position,next,3,dt);if(position.x===next.x&&position.y===next.y)route.shift();});
 host.addEventListener("pointerdown",event=>{const canvas=host.querySelector("canvas")!;const rect=canvas.getBoundingClientRect();const sx=event.clientX-rect.left-rect.width/2,sy=event.clientY-rect.top-64-16;const goal={x:Math.round(sx/64+sy/32),y:Math.round(sy/32-sx/64)};const start={x:Math.round(position.x),y:Math.round(position.y)};const path=findPath(start,goal,{width:8,height:8,isBlocked:(x,y)=>grid.isBlocked(x,y)});if(path)route=path;status.value=path?"Rota encontrada":"Destino inacessível";});
 const controls=document.createElement("div");const label=document.createElement("label");label.textContent="Luz ambiente ";const ambient=document.createElement("input");ambient.type="range";ambient.min="0";ambient.max="1";ambient.step=".01";ambient.value=".25";label.append(ambient);const fogLabel=document.createElement("label");fogLabel.textContent=" Neblina ";const fog=document.createElement("input");fog.type="range";fog.min="0";fog.max="1";fog.step=".01";fog.value=".1";fogLabel.append(fog);controls.append(label,fogLabel);const weather=document.createElement("select");weather.setAttribute("aria-label","Clima");for(const mode of ["clear","rain","snow","storm","smoke","fog"]){const option=document.createElement("option");option.value=mode;option.textContent=mode;weather.append(option);}const hour=document.createElement("input");hour.type="range";hour.min="0";hour.max="24";hour.value="12";hour.setAttribute("aria-label","Hora do dia");const intensity=document.createElement("input");intensity.type="range";intensity.min="0";intensity.max="1";intensity.step=".01";intensity.value=".7";intensity.setAttribute("aria-label","Intensidade climática");controls.append(weather,hour,intensity);host.before(controls);const startTime=performance.now();const settings=():WeatherSettings=>({mode:weather.value as WeatherMode,intensity:Number(intensity.value),wind:2,hour:Number(hour.value),reduceFlashing:true});const transition=new WeatherTransition(settings());let accepted=JSON.stringify(settings());
 runtime.start();let last=performance.now(),frame=0;
 const loop=(now:number)=>{runtime.tick((now-last)/1000);last=now;const time=(now-startTime)/1000;const next=settings();const key=JSON.stringify(next);if(key!==accepted&&transition.change(next,time,2))accepted=key;const fx=transition.sample(time,256);renderer.render([...tiles,{...position,z:8,color:0xf4b942}],{ambient:Number(ambient.value)*fx.ambient,fog:Math.max(Number(fog.value),fx.fog),particles:fx.particles,fogColor:0x526477,walls:[{a:{x:3,y:.5},b:{x:3,y:5.5}}],lights:[{...position,radius:3,intensity:.85},{x:6,y:5,radius:4,intensity:.6}]});frame=requestAnimationFrame(loop);};frame=requestAnimationFrame(loop);
 window.addEventListener("pagehide",()=>{cancelAnimationFrame(frame);runtime.stop();renderer.dispose();},{once:true});
}
void main().catch(error=>{document.querySelector("#status")!.textContent=String(error);});