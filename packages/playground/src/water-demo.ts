import "./water-demo.css";
import {createWaterPreset,validateWaterConfig,WaterSimulation,WaterRipples,WATER_PRESETS,type WaterPreset,type WaterConfig} from "@raka/water";
import {WaterPreviewRenderer,type WaterPreviewFrame} from "../../graphics/src/water-preview";
const by=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const host=by<HTMLElement>("water-view"),preset=by<HTMLSelectElement>("preset"),wind=by<HTMLInputElement>("wind"),light=by<HTMLInputElement>("light"),rain=by<HTMLInputElement>("rain"),tide=by<HTMLInputElement>("tide-amplitude"),speed=by<HTMLSelectElement>("speed"),quality=by<HTMLSelectElement>("quality"),fallback=by<HTMLInputElement>("fallback"),feedback=by<HTMLOutputElement>("feedback"),status=by<HTMLOutputElement>("water-status"),pause=by<HTMLButtonElement>("pause"),file=by<HTMLInputElement>("water-import");
const amplitude=by<HTMLInputElement>("wave-amplitude"),waveSpeed=by<HTMLInputElement>("wave-speed");
const names:Record<WaterPreset,[string,string]>={beach:["Praia / oceano","Ondas, espuma, areia molhada e maré dinâmica"],river:["Rio","Canal sinuoso, correnteza e entrada/saída de água"],lake:["Lago","Água profunda, margens rasas e ondulações"],urban:["Chuva urbana","Poças, escoamento e drenagem"]};
let config=createWaterPreset("beach"),sim=new WaterSimulation(config),field=sim.renderField(),ripples=new WaterRipples(),renderer:WaterPreviewRenderer|null=null,visualTime=0,waveTime=0,paused=false,disposed=false,token=0,raf=0,last=performance.now(),lastUi=0,simCarry=0;
function configure(c:unknown){
 const parsed=validateWaterConfig(c),next=new WaterSimulation(parsed);
 config=parsed;sim=next;field=sim.renderField();ripples=new WaterRipples();simCarry=0;preset.value=config.preset;tide.max=String(Math.max(1.5,config.tideAmplitude));tide.value=String(config.tideAmplitude);
 tide.disabled=config.preset!=="beach";by("scene-name").textContent=names[config.preset][0];by("scene-desc").textContent=names[config.preset][1];refresh();
}
function mount(force=false){
 renderer?.dispose();renderer=new WaterPreviewRenderer(host,force);
 by("backend").textContent=renderer.backend;status.dataset.backend=renderer.backend;
 if(renderer.diagnostic)feedback.value="Modo simplificado: "+renderer.diagnostic;
 renderer.canvas.addEventListener("pointerdown",event=>{
  if(!renderer)return;const r=renderer.canvas.getBoundingClientRect(),x=(event.clientX-r.left)/r.width*sim.width,y=(event.clientY-r.top)/r.height*sim.height;
  if((sim.cell(Math.floor(x),Math.floor(y))?.depth??0)>.001){ripples.add(x,y,visualTime);status.dataset.ripples=String(ripples.active(visualTime).length);}
 });
}
const percent=(n:number)=>Math.round(n*100)+"%";const decimal=(n:number)=>n.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
function refresh(){
 by("wind-value").textContent=percent(Number(wind.value));by("light-value").textContent=percent(Number(light.value));by("rain-value").textContent=rain.value+" mm/h";by("tide-value").textContent=decimal(Number(tide.value))+" m";by("wave-amplitude-value").textContent=percent(Number(amplitude.value));by("wave-speed-value").textContent=decimal(Number(waveSpeed.value))+"×";
 const ledger=sim.ledger();let depth=0;for(let i=0;i<field.length;i+=4)depth=Math.max(depth,field[i]!);
 by("tide").textContent=decimal(sim.tideMeters)+" m";by("depth").textContent=decimal(depth)+" m";by("volume").textContent=decimal(ledger.stored)+" m³";
 Object.assign(status.dataset,{preset:config.preset,volume:String(ledger.stored),tide:String(sim.tideMeters),depth:String(depth),rain:String(ledger.rain),drained:String(ledger.drained),balance:String(ledger.error),ripples:String(ripples.active(visualTime).length),elapsed:String(sim.elapsedSeconds),backend:renderer?.backend??"",rainRate:rain.value,waveAmplitude:amplitude.value,waveSpeed:waveSpeed.value,waveTime:String(waveTime),textureUploads:String(renderer?.textureUploads??0)});
 status.value="Drenagem: "+decimal(ledger.drained)+" m³ · Chuva acumulada: "+decimal(ledger.rain)+" m³ · Erro de balanço: "+ledger.error.toExponential(1)+" m³";
}
function frame(now:number){
 if(disposed)return;
 const dt=Math.min(.08,Math.max(0,(now-last)/1000));last=now;
 if(!paused){
  visualTime+=dt;waveTime+=dt*Number(waveSpeed.value);
  // Limit face work per frame; sustained overload slows accelerated time,
  // rather than accumulating an unbounded catch-up queue.
  const budget=Math.max(1,Math.min(16,Math.floor(16384/(sim.width*sim.height))));
  simCarry=Math.min(simCarry+dt*Number(speed.value),budget*.25+.249999);
  const steps=Math.min(budget,Math.floor(simCarry/.25));
  if(steps>0){sim.advance(steps*.25,{rainMmHour:Number(rain.value),evaporationMmHour:.4+Number(light.value)*1.2});simCarry-=steps*.25;sim.renderField(field);}
 }
 if(renderer?.contextLost)mount(true);
 const f:WaterPreviewFrame={width:sim.width,height:sim.height,field,fieldRevision:sim.elapsedSeconds,waveTime,waveAmplitude:Number(amplitude.value),preset:WATER_PRESETS.indexOf(config.preset) as 0|1|2|3,time:visualTime,wind:Number(wind.value),light:Number(light.value),rain:Number(rain.value)/300,tide:sim.tideMeters,quality:quality.value as WaterPreviewFrame["quality"],ripples:ripples.active(visualTime)};
 renderer?.render(f);
 if(now-lastUi>=100){refresh();lastUi=now;}
 raf=requestAnimationFrame(frame);
}
preset.addEventListener("change",()=>{++token;configure(createWaterPreset(preset.value as WaterPreset));feedback.value="";rain.value=preset.value==="urban"?"220":"0";});
tide.addEventListener("change",()=>{try{++token;configure({...config,tideAmplitude:Number(tide.value)});feedback.value="Maré atualizada; simulação reiniciada.";}catch(e){feedback.value=String(e);}});
pause.addEventListener("click",()=>{paused=!paused;pause.textContent=paused?"Continuar":"Pausar";pause.setAttribute("aria-pressed",String(paused));});
by("reset").addEventListener("click",()=>{++token;configure(config);feedback.value="Simulação reiniciada.";});
fallback.addEventListener("change",()=>mount(fallback.checked));
file.addEventListener("change",async()=>{const f=file.files?.[0];file.value="";if(!f)return;const current=++token;try{if(f.size>2_097_152)throw new RangeError("Arquivo excede 2 MiB");const c=JSON.parse(await f.text());if(disposed||current!==token)return;configure(c);feedback.value="Configuração importada."; }catch(e){if(!disposed&&current===token)feedback.value="Importação rejeitada: "+String(e);}});
try{mount();configure(config);raf=requestAnimationFrame(frame);}catch(e){feedback.value=String(e);}
window.addEventListener("pagehide",()=>{disposed=true;++token;cancelAnimationFrame(raf);renderer?.dispose();},{once:true});
