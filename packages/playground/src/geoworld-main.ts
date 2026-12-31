import { PixiTileRenderer, type Tile, type TileView, type Environment } from "../../graphics/src/index";
import { qualityProfiles } from "../../graphics/src/quality";
import { Player, GeoWorldSession, browserDriver, type ActiveRoadCell, type DisasterWorldSession } from "@raka/player";
import { MAX_GEO_PROJECT_FILE, type RoadWeather } from "@raka/world";
import { fitView, pickTile } from "./scene-preview";
import {BIOMES,createBiomeConfig} from "@raka/biome";
import {registerVegetationAtlas,vegetationTiles} from "../../graphics/src/vegetation-sprites";
import type {DisasterKind} from "@raka/disaster";
import { tileWaterStyle,validateWaterConfig } from "@raka/water";
import { roadColor } from "./road-demo";
import { roadArtwork } from "./road-surface";
import { FrameProbe, type FrameProbeResult } from "../../debugger/src/index";
import type {PlayerFrameTiming} from "@raka/player";
import { registerStreetLampSprites,streetLampTiles,streetLampEnvironment } from "./street-lamp-art";

declare const __RAKA_BUILD_VERSION__:string;
declare const __RAKA_BUILD_COMMIT__:string;
const cellKey = (x: number, y: number) => `${x}:${y}`;
async function main(): Promise<void> {
  const host = document.querySelector<HTMLElement>("#geo-game")!;
  const file = document.querySelector<HTMLInputElement>("#geo-project-file")!;
  const waterFile = document.querySelector<HTMLInputElement>("#geo-water-file")!;
  const waterStatus = document.querySelector<HTMLOutputElement>("#geo-water-status")!;
  const disasterKind=document.querySelector<HTMLSelectElement>("#geo-disaster-kind")!;
  const disasterTrigger=document.querySelector<HTMLButtonElement>("#geo-disaster-trigger")!;
  const disasterStep=document.querySelector<HTMLButtonElement>("#geo-disaster-step")!;
  const disasterStatus=document.querySelector<HTMLOutputElement>("#geo-disaster-status")!;
  let disasters:DisasterWorldSession|null=null,region:{x:number;y:number;width:number;height:number}|null=null;
  const error = document.querySelector<HTMLOutputElement>("#geo-error")!;
  const status = document.querySelector<HTMLOutputElement>("#geo-status")!;
  const source = document.querySelector<HTMLElement>("#geo-source")!;
  const osm = document.querySelector<HTMLAnchorElement>("#geo-osm")!;
  const coordinate = document.querySelector<HTMLOutputElement>("#geo-coordinate")!;
  const climate = document.querySelector<HTMLOutputElement>("#geo-climate")!;
  const selection = document.querySelector<HTMLOutputElement>("#geo-selection")!;
  const prev = document.querySelector<HTMLButtonElement>("#geo-prev")!;
  const next = document.querySelector<HTMLButtonElement>("#geo-next")!;
  const rain = document.querySelector<HTMLButtonElement>("#geo-rain")!;
  const roadStatus = document.querySelector<HTMLOutputElement>("#geo-road-status")!;
  const roadStep = document.querySelector<HTMLButtonElement>("#geo-road-step")!;
  const sun = document.querySelector<HTMLButtonElement>("#geo-sun")!;
  const drainEnabled=document.querySelector<HTMLInputElement>("#geo-drain-enabled")!;
  const drainStatus=document.querySelector<HTMLOutputElement>("#geo-drain-status")!;
  const lampClock=document.querySelector<HTMLSelectElement>("#geo-lamp-clock")!;
  const lampPower=document.querySelector<HTMLInputElement>("#geo-lamp-power")!;
  const lampStatus=document.querySelector<HTMLOutputElement>("#geo-lamp-status")!;
  const profileStart=document.querySelector<HTMLButtonElement>("#geo-profile-start")!;
  const profileCancel=document.querySelector<HTMLButtonElement>("#geo-profile-cancel")!;
  const profileExport=document.querySelector<HTMLButtonElement>("#geo-profile-export")!;
  const profileStatus=document.querySelector<HTMLOutputElement>("#geo-profile-status")!;
  const probe=new FrameProbe();
  let profileReport:{scenario:ReturnType<typeof profileContext>;timings:FrameProbeResult;heapAfterBytes:number|null}|undefined;
  let profileScenario:ReturnType<typeof profileContext>|undefined;
  const renderer = await PixiTileRenderer.mount(host, qualityProfiles.medium);
  let lampSprites=false,environment:Environment|undefined;
  const biomePreset=document.querySelector<HTMLSelectElement>("#geo-biome-preset")!,biomeGenerate=document.querySelector<HTMLButtonElement>("#geo-biome-generate")!,biomeStatus=document.querySelector<HTMLOutputElement>("#geo-biome-status")!;
  for(const p of BIOMES)biomePreset.append(new Option(p.label,p.id));
  let atlas=false;
  const session = new GeoWorldSession();
  const levelPanel=document.querySelector<HTMLDetailsElement>("#geo-level-panel")!;
  const levelSelect=document.querySelector<HTMLSelectElement>("#geo-level-segment")!;
  const levelResult=document.querySelector<HTMLOutputElement>("#geo-level-result")!;
  const bodyInput=(name:string)=>document.querySelector<HTMLInputElement>("#geo-level-"+name)!;
  function resetLevels():void {
    const config=session.levelConfig();
    levelSelect.replaceChildren(...(config?.segments??[]).map(s=>new Option(s.id+" · "+s.kind,s.id)));
    levelPanel.hidden=!config?.segments.length;
    levelResult.textContent="Selecione um trecho e informe o volume.";
    delete levelResult.dataset.sweep;delete levelResult.dataset.route;
  }
  document.querySelector<HTMLButtonElement>("#geo-level-check")!.addEventListener("click",()=>{
    delete levelResult.dataset.sweep;delete levelResult.dataset.route;
    try{
      const config=session.levelConfig(),segment=config?.segments.find(s=>s.id===levelSelect.value);
      if(!config||!segment)return;
      const a=config.nodes.find(n=>n.id===segment.from)!,b=config.nodes.find(n=>n.id===segment.to)!;
      const length=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
      const body={width:bodyInput("width").valueAsNumber,length:bodyInput("length").valueAsNumber,height:bodyInput("height").valueAsNumber};
      const result=session.levelBodySweep(segment.id,0,length,body)!;
      const route=session.levelRoute(segment.from,segment.to,body);
      levelResult.dataset.sweep=result.kind;
      levelResult.dataset.route=route?.map(leg=>leg.id).join(",")??"none";
      const reasons={width:"largura insuficiente",clearance:"altura livre insuficiente",direction:"sentido proibido",deck:"volume intersecta tabuleiro"};
      levelResult.textContent=(result.kind==="clear"?"Travessia livre.":result.kind==="blocked"?("Travessia bloqueada: "+reasons[result.reason]+" ("+result.obstacleId+")."):"Orçamento geométrico excedido.")+
         (route?" Rota: "+route.map(leg=>leg.id).join(" → ")+".":" Sem rota geométrica confirmada.");
    }catch(cause){levelResult.textContent="Diagnóstico rejeitado: "+String(cause);}
  });
  let dirty = true, generation = 0, waterGeneration=0, elapsed = 0;
  let weather:RoadWeather={rain:0,sun:1,temperatureC:20};
  let tiles: Tile[] = [], roadCells = new Map<string, ActiveRoadCell>();
  let view: TileView = { x: 0, y: 0, scale: 1 };
  let selected: string | undefined;

  function updateSelection(): void {
    const cell = selected && roadCells.get(selected);
    const water=cell&&cell.water;
    const fixtures=cell?session.roadFixturesAt(cell.x,cell.y):[];
    const a=cell?session.vehicleRoadAt(cell.x,cell.y,"x"):undefined,b=cell?session.vehicleRoadAt(cell.x,cell.y,"y"):undefined;
    const names={pothole:"buraco","speed-bump":"lombada","speed-limit":"limite de velocidade",stop:"pare",yield:"preferência",signal:"semáforo",crosswalk:"faixa de pedestres",patch:"remendo",crack:"trinca","storm-drain":"bueiro"};
    const color={red:"vermelho",amber:"amarelo",green:"verde"};
    const details=fixtures.length?` · elementos: ${fixtures.map(f=>names[f.kind]).join(", ")}`+
      (a?.signal&&b?.signal?` · semáforo X: ${color[a.signal]}, Y: ${color[b.signal]}`:"")+
      ([a,b].map((v,i)=>v?` · ${i===0?"X":"Y"}: ${v.elevationOffsetMeters.toFixed(2)} m${v.speedLimitKmh!==null?`, ${v.speedLimitKmh} km/h`:""}`:"").join("")):"";
    selection.textContent = cell ? `Via ${cell.roadId} · célula (${cell.x}, ${cell.y}) · material ${cell.surface} · molhamento ${Math.round(cell.condition.wetness * 100)}% · aderência ${Math.round(cell.condition.grip * 100)}%${water?` · água ${(water.depth*100).toFixed(2)} cm · fator de movimento ${session.movementFactorAt(cell.x,cell.y).toFixed(2)}`:""}`+details : "Selecione uma célula de via.";
  }

  function heapBytes():number|null {
    const heap=(performance as Performance&{memory?:{usedJSHeapSize?:number}}).memory?.usedJSHeapSize;
    return typeof heap==="number"&&Number.isFinite(heap)?heap:null;
  }
  function profileContext(){
    const info=session.info()!;
    const canvas=host.querySelector("canvas");
    return {schema:1,engineVersion:__RAKA_BUILD_VERSION__,commit:__RAKA_BUILD_COMMIT__,
      scenario:"geoworld-camera-redraw",seed:info.seed,chunk:{...info.coordinate,size:info.chunkSize},
      metersPerTile:info.metersPerTile,roadCells:roadCells.size,renderedTiles:tiles.length,
      visibleLights:environment?.lights.length??0,weather:{...weather},lightingHour:session.streetLightingHour(),
      water:region?{...region,storedCubicMeters:session.waterLedger()?.stored??null}:null,drainage:session.roadDrainStatus(),vegetation:session.vegetationRegion()?.metrics()??null,simulatedSeconds:elapsed,quality:"medium",qualitySettings:{...qualityProfiles.medium},
      view:{cssWidth:host.clientWidth,cssHeight:host.clientHeight,bufferWidth:canvas?.width??null,bufferHeight:canvas?.height??null,devicePixelRatio:window.devicePixelRatio},
      browser:navigator.userAgent,logicalProcessors:navigator.hardwareConcurrency||null,heapBeforeBytes:heapBytes(),
      gpuTimeMs:null,drawCalls:null,hardwareModel:null};
  }
  function finishProfile(cancelReason?:string){
    if(cancelReason)probe.cancel();
    player.setFrameObserver(undefined);dirty=true;profileCancel.disabled=true;profileStart.disabled=!session.info();
    if(cancelReason){profileStatus.dataset.state="cancelled";profileStatus.textContent=cancelReason;profileExport.disabled=true;return;}
    const timings=probe.result();
    if(!profileScenario)return;
    profileReport={scenario:profileScenario,timings,heapAfterBytes:heapBytes()};
    profileStatus.dataset.state="complete";profileStatus.dataset.samples=String(timings.totalFrames);
    profileStatus.textContent=`${timings.estimatedFps.toFixed(1)} FPS estimados · p50 ${timings.intervals.p50Ms.toFixed(2)} ms · p95 ${timings.intervals.p95Ms.toFixed(2)} ms · p99 ${timings.intervals.p99Ms.toFixed(2)} ms · CPU do callback de render p95 ${timings.renderCallback.p95Ms.toFixed(2)} ms · ${timings.totalFrames} frames${timings.truncated?" (percentis da janela limitada)":""}. Sem homologação de hardware.`;
    profileExport.disabled=false;
  }
  function onProfileFrame(sample:PlayerFrameTiming){
    if(!probe.active)return;
    try{probe.record(sample);if(!probe.active)finishProfile();}
    catch{finishProfile("Medição cancelada: amostra de tempo inválida.");}
  }
  function update(): void {
    if(probe.active)finishProfile("Medição cancelada por mudança do cenário.");
    else if(profileReport){profileStatus.textContent="Cenário alterado. O JSON disponível contém o último diagnóstico, não esta cena.";profileStatus.dataset.state="previous";}
    const info = session.info();
    if (!info) return;
    profileStart.disabled=false;
    const active = session.activeCells();
    status.dataset.roads = String(info.roads);
    status.dataset.chunks = String(info.chunks);
    status.dataset.cells = String(info.totalCells);
    status.dataset.active = String(active.length);
    status.dataset.fallbacks = String(info.fallbacks);
    status.textContent = `${info.roads} vias/partes · ${info.chunks} chunks · ${info.totalCells} células de via · ${info.metersPerTile} m/tile · ${info.fallbacks} materiais padrão`;
    source.textContent = `${info.provenance.label} · ${info.provenance.kind === "synthetic" ? "dados sintéticos declarados" : "fonte externa"} · origem ${info.origin.lat}, ${info.origin.lon} · licença: ${info.provenance.license || "não informada"} · atribuição declarada: ${info.provenance.attribution || "não informada"}`;
    osm.hidden = !info.attribution;
    coordinate.textContent = `(${info.coordinate.x}, ${info.coordinate.y}) · ${info.selected + 1}/${info.chunks}`;
    coordinate.dataset.x = String(info.coordinate.x);
    coordinate.dataset.y = String(info.coordinate.y);
    prev.disabled = info.selected === 0;
    next.disabled = info.selected === info.chunks - 1;
    rain.disabled = sun.disabled = roadStep.disabled = waterFile.disabled = false;
    disasterTrigger.disabled=!region;disasterStep.disabled=!disasters;
    disasterStatus.dataset.elapsed=String(disasters?.director.elapsedSeconds??0);
    disasterStatus.dataset.active=String(disasters?.director.active().length??0);
    const observerFailures=disasters?.director.notificationDiagnostics().failures??0;
    disasterStatus.textContent=disasters?`${disasters.director.pendingCount} eventos na região · ${disasters.director.elapsedSeconds.toFixed(2)} s simulados. Afeta a mesma água e vias do mapa.${observerFailures?` · falhas de ouvintes: ${observerFailures}`:""}`:region?"Região pronta para agendar desastres.":"Importe a região de água antes de ativar desastres.";
    const vegetation=session.vegetationRegion(),metrics=vegetation?.metrics();
    biomeGenerate.disabled=!region;biomeStatus.dataset.plants=String(metrics?.plants??0);biomeStatus.dataset.fuel=String(metrics?.fuel??0);
    biomeStatus.textContent=metrics?vegetation!.biome().label+" · "+metrics.plants+" plantas · "+metrics.fallen+" árvores tombadas":region?"Região pronta para vegetação.":"Importe a região de água antes de gerar vegetação.";
    const drainage=session.roadDrainStatus();
    drainEnabled.checked=drainage.enabled;drainEnabled.disabled=drainage.authored===0;
    drainStatus.dataset.authored=String(drainage.authored);drainStatus.dataset.capacity=String(drainage.effectiveLitersPerSecond);
    drainStatus.dataset.removed=String(drainage.removedCubicMeters);
    drainStatus.textContent=`Bueiros: ${drainage.authored} · capacidade na região: ${drainage.effectiveLitersPerSecond.toFixed(1)} L/s · drenado: ${drainage.removedCubicMeters.toFixed(3)} m³`;
    const ledger=session.waterLedger();
    waterStatus.dataset.stored=String(ledger?.stored??0);waterStatus.dataset.balance=String(ledger?.error??0);waterStatus.dataset.rain=String(ledger?.rain??0);waterStatus.dataset.surfaceInflow=String(ledger?.surfaceInflow??0);
    waterStatus.textContent=ledger?`Água na região: ${ledger.stored.toFixed(3)} m³ · chuva acumulada ${ledger.rain.toFixed(3)} m³ · erro de balanço ${ledger.error.toExponential(1)} m³`:"Sem região de água. Importe uma grade com a mesma escala do mapa; elevações são fornecidas pelo arquivo.";
    const average = active.reduce((sum, cell) => sum + cell.condition.wetness, 0) / Math.max(1, active.length);
    climate.dataset.wetness = average.toFixed(4);
    climate.dataset.seconds = String(elapsed);
    climate.textContent = `Molhamento médio das vias do chunk: ${Math.round(average * 100)}% · ${elapsed} s simulados. Cor diagnóstica, não medição física.`;
    roadCells = new Map(active.map(cell => [cellKey(cell.x, cell.y), cell]));
    const elements=active.flatMap(cell=>session.roadFixturesAt(cell.x,cell.y));
    const signals=elements.filter(f=>f.kind==="signal");
    const labels={red:"vermelho",amber:"amarelo",green:"verde"};
    roadStatus.dataset.fixtures=String(elements.length);
    roadStatus.dataset.signalX=signals.length===1?session.vehicleRoadAt(signals[0]!.x,signals[0]!.y,"x")?.signal??"":"";
    roadStatus.textContent=elements.length?`${elements.length} elementos viários no chunk (marcas 2.5D e diagnóstico)`+
      signals.slice(0,8).map(f=>{const x=session.vehicleRoadAt(f.x,f.y,"x")?.signal,y=session.vehicleRoadAt(f.x,f.y,"y")?.signal;return ` · Semáforo (${f.x}, ${f.y}) X: ${x?labels[x]:"—"}, Y: ${y?labels[y]:"—"}`;}).join(""):"Sem elementos viários autorados neste chunk.";
    const x0 = info.coordinate.x * info.chunkSize, y0 = info.coordinate.y * info.chunkSize;
    // Local coordinates prevent loss of GPU precision far from the map origin.
    let detailCount=0, junctionPaint=0;
    tiles = Array.from({ length: info.chunkSize ** 2 }, (_, i) => {
      const x = i % info.chunkSize, y = Math.floor(i / info.chunkSize);
      const cell = roadCells.get(cellKey(x + x0, y + y0));
      const water=session.waterAt(x+x0,y+y0),impact=session.disasterAt(x+x0,y+y0);
      const fixtures=cell?session.roadFixturesAt(cell.x,cell.y):[];
      const hasSignal=fixtures.some(f=>f.kind==="signal");
      const signals=hasSignal?{x:session.vehicleRoadAt(x+x0,y+y0,"x")?.signal??null,y:session.vehicleRoadAt(x+x0,y+y0,"y")?.signal??null}:undefined;
      const links=cell?session.roadConnectionsAt(cell.x,cell.y):undefined;
      const details=cell&&links?roadArtwork(cell,cell.condition,links,fixtures,info.metersPerTile,signals):undefined;
      detailCount+=details?.length??0;
      if(links&&[links.west,links.east,links.north,links.south].filter(Boolean).length>=3)junctionPaint+=details?.filter(d=>d.kind==="centerline").length??0;
      const color=impact&&impact.disaster.fire>.2?0xe88b3f:impact&&impact.disaster.debris>.3?0x756259:impact&&impact.disaster.ice>.3?0xc0deed:cell?roadColor(cell,cell.condition):vegetation?.cell(x+x0-vegetation.originX,y+y0-vegetation.originY)?vegetation.biome().ground:0x35455a;
      return { x, y, z: 0, color, ...(details?{surfaceDetails:details}:{}), ...(water&&water.depth>.0005?{water:tileWaterStyle(water,elapsed,weather.rain,weather.sun,"urban")}: {}) };
    });
    roadStatus.dataset.surfaceDetails=String(detailCount);roadStatus.dataset.junctionPaint=String(junctionPaint);
    if(vegetation){const plants=vegetation.instances({x:x0-vegetation.originX,y:y0-vegetation.originY,width:info.chunkSize,height:info.chunkSize},384);
      tiles.push(...vegetationTiles(plants,()=>0,elapsed,weather.rain).map(p=>({...p,x:p.x+vegetation.originX-x0,y:p.y+vegetation.originY-y0})));
    }
    const halo=8,posts=session.streetLightingIn({x:x0-halo,y:y0-halo,width:info.chunkSize+halo*2,height:info.chunkSize+halo*2});
    const visible=posts.filter(p=>p.x>=x0&&p.x<x0+info.chunkSize&&p.y>=y0&&p.y<y0+info.chunkSize);
    if(visible.length&&!lampSprites){registerStreetLampSprites(renderer);lampSprites=true;}
    tiles.push(...streetLampTiles(posts,x0,y0,info.chunkSize,info.metersPerTile));
    environment=streetLampEnvironment(posts,x0,y0,info.chunkSize,info.metersPerTile,session.streetLightingHour(),qualityProfiles.medium.maxLights);
    lampClock.disabled=false;lampPower.disabled=session.streetLightingCircuits().length===0;
    lampStatus.dataset.posts=String(visible.length);lampStatus.dataset.lit=String(visible.filter(p=>p.lit).length);lampStatus.dataset.lights=String(environment?.lights.length??0);
    lampStatus.textContent=`Postes: ${visible.length} · acesos: ${lampStatus.dataset.lit} · visualização diagnóstica (luz aproximada)`;
    updateSelection();
    dirty = true;
  }

  const redraw = () => {
    if ((!dirty&&!probe.active) || !host.clientWidth || !host.clientHeight) return;
    view = fitView(tiles, host.clientWidth, host.clientHeight);
    if(probe.active){
      // Deterministic, small camera movement through the actual renderer;
      // never duplicate or advance the physical world during a benchmark.
      const angle=probe.elapsedMs/1000*Math.PI;
      view={...view,x:view.x+Math.sin(angle)*12,y:view.y+(Math.cos(angle)-1)*6};
    }
    renderer.render(tiles, environment, view);
    status.dataset.rendered = String(tiles.length);
    dirty = false;
  };
  const player = new Player(session.runtime, browserDriver, redraw);
  const resize = new ResizeObserver(() => {
    if(probe.active&&(profileScenario?.view.cssWidth!==host.clientWidth||profileScenario.view.cssHeight!==host.clientHeight))finishProfile("Medição cancelada: resolução alterada.");
    dirty = true;
  });
  resize.observe(host);
  player.start();
  profileStart.addEventListener("click",()=>{
    if(!session.info()||!host.clientWidth||!host.clientHeight||document.hidden)return;
    profileScenario=profileContext();profileReport=undefined;profileExport.disabled=true;
    profileStart.disabled=true;profileCancel.disabled=false;
    profileStatus.dataset.state="recording";profileStatus.dataset.samples="0";
    profileStatus.textContent="Medindo: aquecimento e amostra em andamento. Mantenha esta página visível.";
    probe.start();player.setFrameObserver(onProfileFrame);
  });
  profileCancel.addEventListener("click",()=>finishProfile("Medição cancelada."));
  profileExport.addEventListener("click",()=>{
    if(!profileReport)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(profileReport,null,2)],{type:"application/json"}));
    const link=document.createElement("a");link.href=url;link.download="raka-geoworld-profile.json";document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  const onVisibility=()=>{if(document.hidden&&probe.active)finishProfile("Medição cancelada: página ficou em segundo plano.");};
  document.addEventListener("visibilitychange",onVisibility);

  biomeGenerate.addEventListener("click",()=>{if(!region)return;try{if(!atlas){registerVegetationAtlas(renderer);atlas=true;}session.attachBiome(createBiomeConfig(biomePreset.value,region.width,region.height));error.textContent="";update();}catch(e){error.textContent=String(e);}});
  file.addEventListener("change", async () => {
    const id = ++generation;++waterGeneration;
    const selectedFile = file.files?.[0];
    if (!selectedFile) return;
    file.value = "";
    try {
      if (selectedFile.size > MAX_GEO_PROJECT_FILE) throw new RangeError("Arquivo excede 32 MiB");
      const json = await selectedFile.text();
      if (id !== generation) return;
      session.replaceJSON(json);resetLevels();
      selected = undefined;lampClock.value="12";lampPower.checked=true;
      elapsed = 0;disasters=null;region=null;weather={rain:0,sun:1,temperatureC:20};
      error.textContent = "";
      update();
    } catch (cause) {
      if (id === generation) error.textContent = `Falha ao importar: ${String(cause)}. O mapa anterior foi preservado.`;
    }
  });
  waterFile.addEventListener("change", async ()=>{
    const id=++waterGeneration,info=session.info(),f=waterFile.files?.[0];waterFile.value="";
    if(!f||!info)return;
    try {
      if(f.size>2_097_152)throw new RangeError("Arquivo excede 2 MiB");
      const config=validateWaterConfig(JSON.parse(await f.text()));
      if(id!==waterGeneration)return;
      const x=info.coordinate.x*info.chunkSize,y=info.coordinate.y*info.chunkSize;
      session.attachWater(config,x,y);region={x,y,width:config.width,height:config.height};disasters=null;
      error.textContent="";update();
    }catch(cause){if(id===waterGeneration)error.textContent=`Água rejeitada: ${String(cause)}. Região anterior preservada.`;}
  });
  disasterTrigger.addEventListener("click",()=>{
    if(!region)return;
    try{
      const [sx,sy]=selected?selected.split(":").map(Number):[region.x+Math.floor(region.width/2),region.y+Math.floor(region.height/2)];
      if(sx===undefined||sy===undefined||sx<region.x||sy<region.y||sx>=region.x+region.width||sy>=region.y+region.height)throw new RangeError("Selecione um tile da região de água");
      if(!disasters)disasters=session.enableDisasters();
      session.scheduleDisaster({kind:disasterKind.value as DisasterKind,x:sx,y:sy,radius:4,intensity:.85,duration:20});error.textContent="";update();
    }catch(cause){error.textContent=String(cause);}
  });
  disasterStep.addEventListener("click",()=>{
    try{session.advanceClimate(weather,5);elapsed+=5;error.textContent="";update();}catch(cause){error.textContent=String(cause);}
  });
  drainEnabled.addEventListener("change",()=>{session.setRoadDrainsEnabled(drainEnabled.checked);update();});
  lampClock.addEventListener("change",()=>{session.setStreetLightingHour(Number(lampClock.value));update();});
  lampPower.addEventListener("change",()=>{for(const circuit of session.streetLightingCircuits())session.setStreetLightingCircuit(circuit,lampPower.checked);update();});
  const navigate = (delta: number) => {
    const info = session.info();
    if (!info) return;
    session.selectChunk(info.selected + delta);
    selected = undefined;
    update();
  };
  prev.addEventListener("click", () => navigate(-1));
  next.addEventListener("click", () => navigate(1));
  const advance = (nextWeather: RoadWeather) => {
    session.advanceClimate(nextWeather, 60);weather=nextWeather;
    elapsed += 60;
    update();
  };
  roadStep.addEventListener("click",()=>{try{session.advanceClimate(weather,1);elapsed++;error.textContent="";update();}catch(cause){error.textContent=String(cause);}});
  rain.addEventListener("click", () => advance({ rain: 1, sun: 0, temperatureC: 18 }));
  sun.addEventListener("click", () => advance({ rain: 0, sun: 1, temperatureC: 26 }));
  host.addEventListener("pointerdown", event => {
    const info = session.info();
    if (!info) return;
    const rect = host.getBoundingClientRect();
    // The canvas is inside the 1px host border.
    const tile = pickTile(tiles.filter(t=>!t.billboard), view, event.clientX - rect.left - host.clientLeft, event.clientY - rect.top - host.clientTop);
    selected = tile ? cellKey(tile.x + info.coordinate.x * info.chunkSize, tile.y + info.coordinate.y * info.chunkSize) : undefined;
    updateSelection();
  });
  status.textContent = "Nenhum projeto carregado.";
  file.disabled = false;
  window.addEventListener("pagehide", () => {
    generation++;waterGeneration++;
    document.removeEventListener("visibilitychange",onVisibility);
    if(probe.active)finishProfile("Medição cancelada: fim da sessão.");
    resize.disconnect();
    player.stop();
    session.clear();
    renderer.dispose();
  }, { once: true });
}
void main().catch(cause => { document.querySelector("#geo-error")!.textContent = String(cause); });

