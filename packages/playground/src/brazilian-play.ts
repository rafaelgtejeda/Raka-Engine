import { BrazilianPlaySession,brazilianPlayCatalog,brazilianPlayIds,isBrazilianPlayId,type BrazilianPlayId,type PlayFrame } from "@raka/brazilian-play";

const get=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const select=get<HTMLSelectElement>("game-select"),seed=get<HTMLInputElement>("seed"),goal=get<HTMLInputElement>("goal"),maxTurns=get<HTMLInputElement>("max-turns"),difficulty=get<HTMLSelectElement>("difficulty");
const actionHost=get("actions"),visualHost=get("visual"),meterHost=get("meters"),configStatus=get("config-status");
const storeKey="raka-playground-brazilian-play-v1";
for(const id of brazilianPlayIds){const option=document.createElement("option");option.value=id;option.textContent=brazilianPlayCatalog[id].name;select.append(option);}
let session=new BrazilianPlaySession("amarelinha");
let importGeneration=0;
function info(message:string,error=false){configStatus.textContent=message;configStatus.dataset.error=String(error);}
function setInputs(id:BrazilianPlayId,reset=true){
 const preset=brazilianPlayCatalog[id];
 goal.max=id==="esconde-esconde"?"8":id==="cabo-de-guerra"?"5":"30";
 maxTurns.max=id==="esconde-esconde"?"8":"200";
 if(reset){goal.value=String(preset.goal);maxTurns.value=String(preset.maxTurns);}
}
function render(frame:PlayFrame){
 const preset=brazilianPlayCatalog[frame.id];
 get("game-title").textContent=frame.title;get("description").textContent=preset.description;get("setting").textContent=preset.setting;
 const status=get("game-status");status.dataset.status=frame.status;status.dataset.id=frame.id;status.textContent=frame.status==="won"?"Objetivo alcançado":frame.status==="lost"?"Partida encerrada":"Em jogo";
 get("score").textContent=`${frame.score}/${frame.goal}`;get("turns").textContent=`${frame.turns}/${frame.maxTurns}`;
 const sb=get<HTMLProgressElement>("score-bar"),tb=get<HTMLProgressElement>("turns-bar");sb.max=frame.goal;sb.value=frame.score;tb.max=frame.maxTurns;tb.value=frame.turns;
 get("prompt").textContent=frame.prompt;get("message").textContent=frame.message;
 visualHost.replaceChildren();meterHost.replaceChildren();
 if(frame.board){
  const grid=document.createElement("div");grid.className="board";grid.dataset.wide=String(frame.board.columns>6);grid.style.setProperty("--cols",String(frame.board.columns));grid.setAttribute("role","img");grid.setAttribute("aria-label",frame.board.label+": "+frame.board.cells.map(c=>c.label+" ("+c.tone+")").join(", "));
  for(const c of frame.board.cells){const div=document.createElement("div");div.className="tile "+c.tone;div.textContent=c.label;grid.append(div);}visualHost.append(grid);
 }
 for(const m of frame.meters??[]){
  const row=document.createElement("div");row.className="meter-row";const label=document.createElement("span");label.textContent=m.label;const meter=document.createElement("meter");meter.min=m.min;meter.max=m.max;meter.value=m.value;meter.setAttribute("aria-label",m.label);const value=document.createElement("span");value.textContent=String(m.value);row.append(label,meter,value);meterHost.append(row);
 }
 const focused=document.activeElement instanceof HTMLButtonElement&&actionHost.contains(document.activeElement)?document.activeElement.dataset.action:undefined;
 actionHost.replaceChildren();
 frame.actions.forEach((a,i)=>{
  const btn=document.createElement("button");btn.type="button";btn.dataset.action=a.id;btn.setAttribute("aria-label",a.label);
  if(i<9){const key=document.createElement("span");key.className="action-key";key.textContent=String(i+1);key.setAttribute("aria-hidden","true");btn.append(key);}
  btn.append(document.createTextNode(a.label));btn.addEventListener("click",()=>play(a.id));actionHost.append(btn);
 });
 if(focused){const next=Array.from(actionHost.querySelectorAll("button")).find(b=>b.dataset.action===focused)??actionHost.querySelector("button");(next??get("start")).focus({preventScroll:true});}
}
function play(id:string){if(session.act(id)){importGeneration++;render(session.frame());}}
function start(){
 importGeneration++;
 try{
  if(!isBrazilianPlayId(select.value)||!seed.value.trim()||!goal.value.trim()||!maxTurns.value.trim())throw new Error("Preencha os parâmetros da partida.");
  session=new BrazilianPlaySession(select.value,Number(seed.value),{goal:Number(goal.value),maxTurns:Number(maxTurns.value),difficulty:Number(difficulty.value) as 1|2|3});
  render(session.frame());info("Partida iniciada.");
 }catch(error){info(error instanceof Error?error.message:String(error),true);}
}
select.addEventListener("change",()=>{if(isBrazilianPlayId(select.value)){setInputs(select.value);start();}});
get("start").addEventListener("click",start);
get("save").addEventListener("click",()=>{try{localStorage.setItem(storeKey,JSON.stringify(session.save()));info("Partida salva localmente.");}catch(error){info("Não foi possível salvar: "+String(error),true);}});
function adopt(next:BrazilianPlaySession){session=next;select.value=next.id;setInputs(next.id,false);seed.value=String(next.seed);goal.value=String(next.settings.goal);maxTurns.value=String(next.settings.maxTurns);difficulty.value=String(next.settings.difficulty);render(session.frame());}
get("restore").addEventListener("click",()=>{importGeneration++;try{const raw=localStorage.getItem(storeKey);if(!raw)throw new Error("Nenhuma partida salva.");adopt(BrazilianPlaySession.restore(JSON.parse(raw)));info("Partida restaurada.");}catch(error){info(error instanceof Error?error.message:String(error),true);}});
get<HTMLInputElement>("import-play").addEventListener("change",async event=>{
 const input=event.currentTarget as HTMLInputElement;const file=input.files?.[0];input.value="";if(!file)return;
 const generation=++importGeneration;
 try{if(file.size>32768)throw new Error("O arquivo excede 32 KiB.");const text=await file.text();if(generation!==importGeneration)return;adopt(BrazilianPlaySession.restore(JSON.parse(text)));info("Configuração importada.");}catch(error){if(generation===importGeneration)info(error instanceof Error?error.message:String(error),true);}
});
document.addEventListener("keydown",event=>{
 if(event.repeat||event.ctrlKey||event.metaKey||event.altKey||event.target instanceof HTMLInputElement||event.target instanceof HTMLSelectElement||event.target instanceof HTMLTextAreaElement)return;
 const frame=session.frame();
 const arrows:Record<string,string>={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"};
 const id=frame.id==="pega-pega"&&event.key in arrows?arrows[event.key]:/^[1-9]$/.test(event.key)?frame.actions[Number(event.key)-1]?.id:undefined;
 if(id&&frame.actions.some(a=>a.id===id)){event.preventDefault();play(id);}
});
setInputs("amarelinha");render(session.frame());
