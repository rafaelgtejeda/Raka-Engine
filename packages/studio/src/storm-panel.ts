import {createElement as h,useState} from "react";
import {defaultStormConfig,validateStormConfig,type StormConfig} from "@raka/weather";

/** Versioned environment preset, exported separately from a scene. */
export function StormPanel() {
 const initial=validateStormConfig(defaultStormConfig);
 const [seed,setSeed]=useState(String(initial.seed));
 const [radius,setRadius]=useState(String(initial.radiusMeters));
 const [cx,setCx]=useState(String(initial.center.x));
 const [cy,setCy]=useState(String(initial.center.y));
 const [min,setMin]=useState(String(initial.minInterval));
 const [max,setMax]=useState(String(initial.maxInterval));
 const [range,setRange]=useState(String(initial.thunderRadiusMeters));
 const [json,setJson]=useState("");const [status,setStatus]=useState("");
 function config():StormConfig { const values=[seed,radius,cx,cy,min,max,range]; if(values.some(v=>v.trim()===""))throw new RangeError("Preencha todos os campos."); return validateStormConfig({version:1,seed:Number(seed),center:{x:Number(cx),y:Number(cy)},radiusMeters:Number(radius),minInterval:Number(min),maxInterval:Number(max),thunderRadiusMeters:Number(range)}); }
 const number=(label:string,value:string,setter:(value:string)=>void,minValue:number,maxValue:number,step:number)=>h("label",{style:{display:"grid",gap:4,minWidth:0}},label,h("input",{type:"number",value,min:minValue,max:maxValue,step,"aria-label":label,style:{width:"100%",boxSizing:"border-box"},onChange:(e:{currentTarget:HTMLInputElement})=>setter(e.currentTarget.value)}));
 const exportConfig=(download:boolean)=>{try{const data=JSON.stringify(config(),null,2);setJson(data);setStatus("Configuração de tempestade válida.");if(download){const url=URL.createObjectURL(new Blob([data],{type:"application/json"}));const link=document.createElement("a");link.href=url;link.download="raka-storm.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}catch(e){setStatus(String(e));}};
 return h("section",{"aria-label":"Editor de tempestades",style:{marginTop:24,padding:16,border:"1px solid #64748b",borderRadius:8}},h("h2",null,"RAKA Weather — Tempestades"),h("p",null,"Configure eventos determinísticos de relâmpagos e trovões. Distâncias em metros e intervalos em segundos na intensidade máxima."),h("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,180px),1fr))",gap:12}},number("Seed da tempestade",seed,setSeed,0,4294967295,1),number("Centro X (m)",cx,setCx,-100000,100000,1),number("Centro Y (m)",cy,setCy,-100000,100000,1),number("Raio de incidência (m)",radius,setRadius,10,5000,10),number("Intervalo mínimo (s)",min,setMin,3,60,.5),number("Intervalo máximo (s)",max,setMax,3,120,.5),number("Alcance dos trovões (m)",range,setRange,100,20000,100)),h("div",{style:{display:"flex",flexWrap:"wrap",gap:8,marginTop:12}},h("button",{onClick:()=>exportConfig(false)},"Validar tempestade"),h("button",{onClick:()=>exportConfig(true)},"Exportar tempestade")),h("output",{id:"studio-storm-status",style:{display:"block",margin:"8px 0"}},status),h("textarea",{id:"studio-storm-json",value:json,readOnly:true,rows:10,"aria-label":"JSON da tempestade",style:{width:"100%",boxSizing:"border-box"}}),h("p",null,"Importe no Playground. A duração do trovão e o atraso dependem da distância. Flashes reduzidos e áudio desligado são os padrões do jogador."));
}
