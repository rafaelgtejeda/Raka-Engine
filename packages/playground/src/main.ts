import {createWaterPreset,WaterSimulation,tileWaterStyle} from "@raka/water";
import {StormControls} from "./storm-controls";
import {type WeatherMode,type WeatherSettings} from "../../graphics/src/weather-fx";
import {WeatherTransition} from "../../graphics/src/weather-transition";
import {PixiTileRenderer,type Tile} from "../../graphics/src/index";
import {findPath} from "../../pathfinding/src/index";
import {moveTowardsOnGrid,moveVolumeTowardsOnGrid,KinematicBodySystem} from "../../movement/src/index";
import {CollisionGrid,canOccupyGridVolume,type GridVolume} from "../../physics/src/index";
import {Runtime} from "../../runtime/src/index";
import {Player,browserDriver,advanceSurfaceClimate,surfaceMovementFactor,surfaceRoadCondition} from "@raka/player";
import {RoadChunkIndex} from "@raka/world";
import {createDemoRoadNetwork,roadClimate,blendRoadClimate,roadColor} from "./road-demo";
async function main(){
 const host=document.querySelector<HTMLElement>("#game")!;
 const status=document.querySelector<HTMLOutputElement>("#status")!;
 const renderer=await PixiTileRenderer.mount(host);await renderer.loadTexture("grass",`./grass.svg`);
 const grid=new CollisionGrid();const tiles:Tile[]=[];const water=new WaterSimulation(createWaterPreset("urban"));const waterStatus=document.createElement("output");waterStatus.id="water-urban-status";waterStatus.style.display="block";host.after(waterStatus);
 const roads=createDemoRoadNetwork();const roadChunks=new RoadChunkIndex(roads,4); const roadStatus=document.createElement("output");roadStatus.id="road-status";roadStatus.setAttribute("aria-label","Condições das ruas");host.after(roadStatus);
 for(let x=0;x<8;x++)for(let y=0;y<8;y++){const road=roadChunks.cellAt({x,y});const blocked=!road&&x===3&&y>0&&y<6;grid.setBlocked(x,y,blocked);tiles.push({x,y,z:blocked?24:0,height:blocked?24:0,normal:blocked?{x:-.5,y:0,z:1}:{x:0,y:0,z:1},...(!blocked&&!road?{textureId:"grass"}:{}),color:road?roadColor(road,roads.condition(road.roadId)!):blocked?0x64748b:0x70a66d});}
 let position={x:0,y:0};let route:{x:number;y:number}[]=[];
 // The diagnostic uses the same runtime, terrain, water and road occupancy
 // as click-to-move. The direct route exercises runtime collision revalidation.
 // Width/depth in tile units, elevation span in metres. Rendering consumes
 // these same horizontal dimensions, never the sprite's screen bounding box.
 const volume:GridVolume=Object.freeze({halfWidth:.22,halfDepth:.23,bottom:0,top:1.8});
 const testCells={front:{x:1,y:3},side:{x:2,y:3}};
 let testCell=testCells.front;
 const diagnostic=document.createElement("fieldset");
 const legend=document.createElement("legend");legend.textContent="Colisão em movimento (diagnóstico)";diagnostic.append(legend);
 const obstruction=document.createElement("input");obstruction.type="checkbox";
 const obstructionLabel=document.createElement("label");obstructionLabel.append(obstruction," Interditar passagem");
 const mode=document.createElement("select");mode.setAttribute("aria-label","Tipo de colisão");
 for(const [value,label] of [["volume","Volume 2.5D"],["point","Ponto (comparação)"]] as const){const option=document.createElement("option");option.value=value;option.textContent=label;mode.append(option);}
 const scenario=document.createElement("select");scenario.setAttribute("aria-label","Cenário de colisão");
 for(const [value,label] of [["front","Barreira frontal"],["side","Barreira lateral"]] as const){const option=document.createElement("option");option.value=value;option.textContent=label;scenario.append(option);}
 const traverse=document.createElement("button");traverse.type="button";traverse.textContent="Testar travessia";
 const movementStatus=document.createElement("output");movementStatus.id="movement-status";movementStatus.style.display="block";movementStatus.setAttribute("aria-live","polite");
 diagnostic.append(mode," ",scenario," ",obstructionLabel," ",traverse,movementStatus);host.after(diagnostic);
 const phase=(state:string,message:string)=>{movementStatus.dataset.state=state;movementStatus.value=message;};
 phase("idle","Teste: corpo amarelo, barreira vermelha. Compare ponto e volume.");
 const occupancy=(x:number,y:number)=>x<0||x>=8||y<0||y>=8||grid.isBlocked(x,y);
 const occupies=(x:number,y:number)=>mode.value==="volume"
   ?!canOccupyGridVolume(position,{volume,isBlocked:(px,py)=>px===x&&py===y})
   :Math.round(position.x)===x&&Math.round(position.y)===y;
 const setObstruction=(blocked:boolean)=>{
   const tile=tiles.find(t=>t.x===testCell.x&&t.y===testCell.y)!;
   grid.setBlocked(testCell.x,testCell.y,blocked);tile.height=blocked?18:0;tile.z=tile.height;
   if(!roadChunks.cellAt(testCell))tile.color=blocked?0xb84b49:0x70a66d;
 };
 obstruction.addEventListener("change",()=>{
   if(obstruction.checked&&occupies(testCell.x,testCell.y)){
     obstruction.checked=false;phase("occupied","Não é possível bloquear uma célula ocupada pelo corpo.");return;
   }
   setObstruction(obstruction.checked);
 });
 scenario.addEventListener("change",()=>{
   route=[];setObstruction(false);obstruction.checked=false;
   testCell=scenario.value==="side"?testCells.side:testCells.front;phase("idle","Selecione a barreira e teste a travessia.");
 });
 mode.addEventListener("change",()=>{
   route=[];
   if(mode.value==="volume"&&!canOccupyGridVolume(position,{volume,isBlocked:occupancy})){
     mode.value="point";phase("occupied","Sem espaço para ativar o volume nesta posição.");return;
   }
   phase("idle","Tipo de colisão atualizado.");
 });
 traverse.addEventListener("click",()=>{const x=scenario.value==="side"?1.35:1;position={x,y:1};route=[{x,y:5}];phase("moving","Travessia direta em andamento.");status.value="Travessia de diagnóstico";});
 // Two-body diagnostic uses the fixed-step runtime and existing volume renderer.
 const dynamicPanel=document.createElement("fieldset"),dynamicLegend=document.createElement("legend");
 dynamicLegend.textContent="Colisão entre entidades (diagnóstico)";dynamicPanel.append(dynamicLegend);
 const dynamicMode=document.createElement("select");dynamicMode.setAttribute("aria-label","Nível das entidades");
 for(const [value,label] of [["same","Mesmo nível — cruzamento"],["stacked","Níveis diferentes — passagem livre"]] as const){
  const option=new Option(label,value);dynamicMode.append(option);
 }
 const dynamicRun=document.createElement("button");dynamicRun.type="button";dynamicRun.textContent="Testar cruzamento de corpos";
 const dynamicReset=document.createElement("button");dynamicReset.type="button";dynamicReset.textContent="Voltar ao teste individual";
 const dynamicStatus=document.createElement("output");dynamicStatus.id="dynamic-collision-status";dynamicStatus.style.display="block";dynamicStatus.setAttribute("aria-live","polite");dynamicStatus.value="Amarelo e azul percorrem caminhos cruzados em um passo de diagnóstico.";
 dynamicPanel.append(dynamicMode," ",dynamicRun," ",dynamicReset,dynamicStatus);diagnostic.after(dynamicPanel);
 const runtime=new Runtime();
 let dynamicScene:{system:KinematicBodySystem;ids:readonly [number,number]}|null=null,dynamicPending=false;
 const resetDynamic=()=>{if(dynamicScene)for(const id of dynamicScene.ids)runtime.world.destroy(id);dynamicScene=null;dynamicPending=false;};
 dynamicReset.addEventListener("click",()=>{resetDynamic();dynamicStatus.value="Teste individual ativo.";});
 traverse.addEventListener("click",resetDynamic);
 scenario.addEventListener("change",resetDynamic);mode.addEventListener("change",resetDynamic);
 dynamicMode.addEventListener("change",resetDynamic);
 dynamicRun.addEventListener("click",()=>{
  resetDynamic();route=[];setObstruction(false);obstruction.checked=false;
  const upper=dynamicMode.value==="stacked"?{...volume,bottom:2,top:3.8}:volume;
  const system=new KinematicBodySystem(),a=runtime.world.create(),b=runtime.world.create();
  runtime.world.set(a,system.pose,{position:{x:4,y:4},volume});
  runtime.world.set(b,system.pose,{position:{x:5,y:3},volume:upper});
  runtime.world.set(a,system.intent,{target:{x:6,y:4},speed:1000});
  runtime.world.set(b,system.intent,{target:{x:5,y:5},speed:1000});
  dynamicScene={system,ids:[a,b]};
  phase("idle","Teste individual pausado durante o diagnóstico de dois corpos.");
  status.value="Diagnóstico entre entidades";dynamicPending=true;dynamicStatus.dataset.state="running";dynamicStatus.value="Executando um passo contínuo.";
 });
 runtime.addSystem((world,dt)=>{
   if(dynamicScene){
    if(dynamicPending){
     const {system,ids}=dynamicScene;
     system.step(world,dt,{isBlocked:(_,x,y)=>occupancy(x,y)});
     const a=world.get(ids[0],system.outcome)!,b=world.get(ids[1],system.outcome)!;
     dynamicPending=false;
     const state=a.sweep.kind!=="clear"||b.sweep.kind!=="clear"?"static":a.dynamic.kind!=="clear"?a.dynamic.kind:b.dynamic.kind;
     Object.assign(dynamicStatus.dataset,{state,aX:String(a.position.x),aY:String(a.position.y),bX:String(b.position.x),bY:String(b.position.y)});
     dynamicStatus.value=state==="blocked"?"Azul bloqueado: as trajetórias se cruzam no mesmo nível.":state==="clear"?"Travessias livres: volumes separados em altura.":"Travessia rejeitada pelo mapa ou orçamento.";
    }
    return;
   }
   const next=route[0];if(!next)return;
   const x=Math.round(position.x),y=Math.round(position.y),road=roadChunks.cellAt({x,y});
   const speed=3*surfaceMovementFactor(water.cell(x,y),road?roads.condition(road.roadId):undefined);
   const move=mode.value==="volume"?moveVolumeTowardsOnGrid(position,next,speed,dt,{volume,isBlocked:occupancy}):moveTowardsOnGrid(position,next,speed,dt,{isBlocked:occupancy});
   position=move.position;
   if(move.sweep.kind!=="clear"){route=[];status.value="Passagem bloqueada";phase("blocked","Passagem bloqueada. Escolha uma nova rota.");}
   else if(position.x===next.x&&position.y===next.y){route.shift();if(!route.length){status.value="Destino alcançado";phase("arrived","Destino alcançado.");}}
 });
 host.addEventListener("pointerdown",event=>{resetDynamic();const canvas=host.querySelector("canvas")!;const rect=canvas.getBoundingClientRect();const sx=event.clientX-rect.left-rect.width/2,sy=event.clientY-rect.top-64-16;const goal={x:Math.round(sx/64+sy/32),y:Math.round(sy/32-sx/64)};const start={x:Math.round(position.x),y:Math.round(position.y)};const path=findPath(start,goal,{width:8,height:8,isBlocked:(x,y)=>mode.value==="volume"?!canOccupyGridVolume({x,y},{volume,isBlocked:occupancy}):occupancy(x,y)});if(path){route=path;phase("moving","Rota calculada em andamento.");}status.value=path?"Rota encontrada":"Destino inacessível";});
 const controls=document.createElement("div");const label=document.createElement("label");label.textContent="Luz ambiente ";const ambient=document.createElement("input");ambient.type="range";ambient.min="0";ambient.max="1";ambient.step=".01";ambient.value=".25";label.append(ambient);const fogLabel=document.createElement("label");fogLabel.textContent=" Neblina ";const fog=document.createElement("input");fog.type="range";fog.min="0";fog.max="1";fog.step=".01";fog.value=".1";fogLabel.append(fog);controls.append(label,fogLabel);const weather=document.createElement("select");weather.setAttribute("aria-label","Clima");for(const mode of ["clear","rain","snow","storm","smoke","fog"]){const option=document.createElement("option");option.value=mode;option.textContent=mode;weather.append(option);}const hour=document.createElement("input");hour.type="range";hour.min="0";hour.max="24";hour.value="12";hour.setAttribute("aria-label","Hora do dia");const intensity=document.createElement("input");intensity.type="range";intensity.min="0";intensity.max="1";intensity.step=".01";intensity.value=".7";intensity.setAttribute("aria-label","Intensidade climática");const saturation=document.createElement("input");saturation.type="range";saturation.min="0";saturation.max="2";saturation.step=".05";saturation.value="1";saturation.setAttribute("aria-label","Saturação");const brightness=document.createElement("input");brightness.type="range";brightness.min="0";brightness.max="2";brightness.step=".05";brightness.value="1";brightness.setAttribute("aria-label","Brilho");const grain=document.createElement("input");grain.type="range";grain.min="0";grain.max="1";grain.step=".05";grain.value="0";grain.setAttribute("aria-label","Granulação");const blur=document.createElement("input");blur.type="range";blur.min="0";blur.max="16";blur.step=".5";blur.value="0";blur.setAttribute("aria-label","Desfoque");const vignette=document.createElement("input");vignette.type="range";vignette.min="0";vignette.max="1";vignette.step=".05";vignette.value="0";vignette.setAttribute("aria-label","Vinheta");const bloom=document.createElement("input");bloom.type="range";bloom.min="0";bloom.max="1";bloom.step=".05";bloom.value=".4";bloom.setAttribute("aria-label","Brilho emissivo");controls.append(weather,hour,intensity,saturation,brightness,grain,blur,vignette,bloom);host.before(controls);const settings=():WeatherSettings=>({mode:weather.value as WeatherMode,intensity:Number(intensity.value),wind:2,hour:Number(hour.value),reduceFlashing:true});const transition=new WeatherTransition(settings());const storm=new StormControls(host);let accepted=JSON.stringify(settings());
 // Both visual and physical conditions use the same fixed-step transition.
 const TRANSITION_SECONDS=2, ROAD_TIME_SCALE=30; // accelerated diagnostic weathering
 let time=0, climateStarted=0, climateFrom=roadClimate(settings()), climateTo=climateFrom;
 let stormFrom=0,stormTo=0;
 const listener=()=>({x:position.x*10,y:position.y*10});
 runtime.addSystem((_,dt)=>{
  time+=dt;
  const next=settings(), key=JSON.stringify(next);
  if(key!==accepted&&transition.change(next,time,TRANSITION_SECONDS)){
   accepted=key;climateFrom=climateTo;climateTo=roadClimate(next);stormFrom=stormTo;stormTo=next.mode==="storm"?next.intensity:0;climateStarted=time;
  }
  const progress=Math.max(0,Math.min(1,(time-climateStarted)/TRANSITION_SECONDS));
  const weight=progress*progress*(3-2*progress);
  storm.advance(dt,stormFrom+(stormTo-stormFrom)*weight,listener());
  const climate=blendRoadClimate(climateFrom,climateTo,progress);
  advanceSurfaceClimate(roads,water,climate,dt*ROAD_TIME_SCALE);
 });
 const player=new Player(runtime,browserDriver,()=>{
  const fx=transition.sample(time,256), stormFx=storm.visual(listener());
  const particles=stormFx.state.gust>0?fx.particles.map(p=>({...p,x:((p.x+stormFx.state.gust*p.z*.017)%8+8)%8})):fx.particles;
  let deepest=0;for(const tile of tiles){const road=roadChunks.cellAt(tile);const cell=water.cell(tile.x,tile.y)!;if(road)tile.color=tile.x===testCell.x&&tile.y===testCell.y&&obstruction.checked?0xb84b49:roadColor(road,surfaceRoadCondition(roads.condition(road.roadId)!,cell));deepest=Math.max(deepest,cell.depth);if(cell.depth>.0005&&!tile.height)tile.water=tileWaterStyle(cell,time,stormFx.state.gust,fx.ambient,"urban");else delete tile.water;}
  const ledger=water.ledger();waterStatus.dataset.depth=deepest.toFixed(6);waterStatus.dataset.stored=ledger.stored.toFixed(6);waterStatus.dataset.balance=String(ledger.error);waterStatus.value=`Água acumulada: ${ledger.stored.toFixed(2)} m³ | Poça mais profunda: ${(deepest*100).toFixed(2)} cm (diagnóstico ×30)`;
  const asphalt=roads.condition("asphalt")!,dirt=roads.condition("dirt")!;
  roadStatus.dataset.wetness=asphalt.wetness.toFixed(4);roadStatus.dataset.mud=dirt.mud.toFixed(4);roadStatus.dataset.grip=dirt.grip.toFixed(4);
  roadStatus.value=`Asfalto molhado: ${Math.round(asphalt.wetness*100)}% | Lama: ${Math.round(dirt.mud*100)}% | Aderência simulada: ${Math.round(dirt.grip*100)}% (clima ×30)`;
  movementStatus.dataset.x=position.x.toFixed(5);movementStatus.dataset.y=position.y.toFixed(5);
  const bodies:Tile[]=dynamicScene?dynamicScene.ids.map((id,i)=>{
   const body=runtime.world.get(id,dynamicScene!.system.pose)!;
   const color=i===0?0xffd254:0x65c7ff;
   return {...body.position,z:10+body.volume.bottom*8,footprint:body.volume,height:10,color,material:{albedo:color,emissive:color,emission:.65,roughness:.6}};
  }):[{...position,z:8,...(mode.value==="volume"?{footprint:volume,height:8}:{}),color:0xf4b942,material:{albedo:0xf4b942,emissive:0xffaa44,emission:.35,roughness:.6}}];
  renderer.render([...tiles,...bodies],{ambient:Math.min(1,Number(ambient.value)*fx.ambient+stormFx.state.flash),fog:Math.max(Number(fog.value),fx.fog),particles,...(stormFx.bolt?{lightning:stormFx.bolt}:{}),shadowSoftness:.35,bloom:Number(bloom.value),vignette:Number(vignette.value),grain:Number(grain.value),blur:Number(blur.value),grade:{saturation:Number(saturation.value),brightness:Number(brightness.value)},fogColor:0x526477,walls:[{a:{x:3,y:.5},b:{x:3,y:5.5}}],lights:[{...position,radius:3,intensity:.85,color:0xffc078},{x:6,y:5,radius:4,intensity:.6,color:0x80baff}]});
 });
 player.start();
 window.addEventListener("pagehide",()=>{player.stop();storm.dispose();renderer.dispose();},{once:true});
}
void main().catch(error=>{document.querySelector("#status")!.textContent=String(error);});
