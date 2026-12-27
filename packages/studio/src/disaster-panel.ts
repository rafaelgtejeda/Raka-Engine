import {createElement as h,useState} from "react";
import {DISASTER_KINDS,MAX_EVENTS,validateDisasterPlan,type DisasterKind,type DisasterSpec} from "@raka/disaster";
const labels:Record<DisasterKind,string>={flood:"Enchente",tsunami:"Tsunami",tornado:"Tornado",hurricane:"Furacão",earthquake:"Terremoto",volcano:"Vulcão",wildfire:"Incêndio florestal",landslide:"Deslizamento",drought:"Seca",blizzard:"Nevasca",hail:"Granizo"};
export function DisasterPanel(){
 const [kind,setKind]=useState<DisasterKind>("flood"),[x,setX]=useState(6),[y,setY]=useState(6),[radius,setRadius]=useState(6),[intensity,setIntensity]=useState(.85),[duration,setDuration]=useState(24),[delay,setDelay]=useState(0),[cascade,setCascade]=useState(true),[width,setWidth]=useState(16),[height,setHeight]=useState(12),[events,setEvents]=useState<DisasterSpec[]>([]),[json,setJson]=useState(""),[status,setStatus]=useState("");
 const plan=(list:DisasterSpec[])=>validateDisasterPlan({format:"raka-disaster-plan",version:1,events:list},width,height);
 const numeric=(label:string,value:number,change:(n:number)=>void,min:number,max:number,step=1)=>h("label",{style:{display:"grid",gap:4,minWidth:0}},label,h("input",{type:"number","aria-label":label,value,min,max,step,style:{width:"100%",boxSizing:"border-box"},onChange:(e:{currentTarget:HTMLInputElement})=>{if(e.currentTarget.value!=="")change(Number(e.currentTarget.value));}}));
 const add=()=>{try{const next=plan([...events,{kind,x,y,radius,intensity,duration,delay,cascade}]);setEvents(next.events);setStatus("Evento adicionado.");}catch(e){setStatus(String(e));}};
 const exportPlan=()=>{try{const payload=JSON.stringify(plan(events),null,2);setJson(payload);const url=URL.createObjectURL(new Blob([payload],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="raka-disaster-plan.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus("Roteiro exportado.");}catch(e){setStatus(String(e));}};
 return h("section",{"aria-label":"Editor de desastres",style:{marginTop:24,padding:16,border:"1px solid #64748b",borderRadius:8}},
  h("h2",null,"RAKA Disaster — roteiro de eventos"),h("p",null,"Defina eventos em coordenadas locais de uma grade; exporte o roteiro para o Playground. O laboratório usa 16 × 12 tiles."),
  h("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,180px),1fr))",gap:12}},
   h("label",null,"Tipo de desastre ",h("select",{"aria-label":"Tipo de desastre",value:kind,onChange:(e:{currentTarget:HTMLSelectElement})=>setKind(e.currentTarget.value as DisasterKind)},...DISASTER_KINDS.map(k=>h("option",{key:k,value:k},labels[k])))),
   numeric("Largura da região",width,setWidth,2,64),numeric("Altura da região",height,setHeight,2,64),numeric("Origem X do evento",x,setX,0,width-1),numeric("Origem Y do evento",y,setY,0,height-1),
   numeric("Raio do evento",radius,setRadius,1,64),numeric("Intensidade do evento",intensity,setIntensity,0,1,.05),numeric("Duração do evento (s)",duration,setDuration,.25,600,.25),numeric("Atraso do evento (s)",delay,setDelay,0,3600,.25),
   h("label",null,h("input",{type:"checkbox",checked:cascade,onChange:(e:{currentTarget:HTMLInputElement})=>setCascade(e.currentTarget.checked)})," Reações em cadeia")),
  h("button",{onClick:add,disabled:events.length>=MAX_EVENTS},"Adicionar desastre"),h("p",null,`${events.length}/${MAX_EVENTS} eventos`),
  h("ol",null,...events.map((e,i)=>h("li",{key:i},`${labels[e.kind]} · (${e.x}, ${e.y}) · ${e.duration}s · atraso ${e.delay??0}s `,h("button",{onClick:()=>setEvents(old=>old.filter((_,j)=>j!==i)),"aria-label":"Remover evento "+(i+1)},"Remover")))),
  h("button",{onClick:exportPlan,disabled:!events.length},"Exportar roteiro de desastres"),h("output",{style:{display:"block"},id:"studio-disaster-status"},status),
  h("textarea",{readOnly:true,id:"studio-disaster-json","aria-label":"JSON do roteiro de desastres",rows:6,style:{width:"100%",boxSizing:"border-box"},value:json}));
}
