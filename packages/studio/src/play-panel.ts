import {createElement as h,useState,type ChangeEvent} from "react";
import {BrazilianPlaySession,brazilianPlayCatalog,brazilianPlayIds,isBrazilianPlayId,type BrazilianPlayId} from "@raka/brazilian-play";

const field={display:"flex",flexDirection:"column" as const,gap:4,minWidth:0};
const input={width:"100%",boxSizing:"border-box" as const,padding:6};
export function BrazilianPlayPanel(){
 const [id,setId]=useState<BrazilianPlayId>("amarelinha");
 const [seed,setSeed]=useState("317"),[goal,setGoal]=useState("8"),[turns,setTurns]=useState("16"),[difficulty,setDifficulty]=useState("2");
 const [json,setJson]=useState(""),[error,setError]=useState("");
 const preset=brazilianPlayCatalog[id];
 function exportConfig(){
  try{
   if(!seed.trim()||!goal.trim()||!turns.trim())throw new Error("Informe os parâmetros.");
   const session=new BrazilianPlaySession(id,Number(seed),{goal:Number(goal),maxTurns:Number(turns),difficulty:Number(difficulty) as 1|2|3});
   const text=JSON.stringify(session.save(),null,2);setJson(text);setError("");
   const url=URL.createObjectURL(new Blob([text],{type:"application/json"}));
   const link=document.createElement("a");link.href=url;link.download=`raka-${id}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(cause){setError(cause instanceof Error?cause.message:String(cause));}
 }
 const numeric=(label:string,value:string,set:(s:string)=>void,min?:number,max?:number)=>h("label",{style:field},label,h("input",{type:"number",step:1,value,min,max,style:input,onChange:(e:ChangeEvent<HTMLInputElement>)=>{set(e.currentTarget.value);setJson("");}}));
 return h("section",{"aria-labelledby":"play-studio-title",style:{borderTop:"1px solid #586575",paddingTop:20,marginTop:32,maxWidth:850}},
  h("h2",{id:"play-studio-title"},"Brazilian Play — brincadeiras brasileiras"),
  h("p",null,`${brazilianPlayIds.length} modelos de minijogos por turnos. Configure a partida e exporte para o Playground.`),
  h("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(135px,1fr))",gap:10,margin:"12px 0"}},
   h("label",{style:field},"Modelo de brincadeira",h("select",{id:"studio-play-template","aria-label":"Modelo de brincadeira",value:id,style:input,onChange:(e:ChangeEvent<HTMLSelectElement>)=>{const next=e.currentTarget.value;if(isBrazilianPlayId(next)){setId(next);setGoal(String(brazilianPlayCatalog[next].goal));setTurns(String(brazilianPlayCatalog[next].maxTurns));setJson("");setError("");}}},...brazilianPlayIds.map(key=>h("option",{key,value:key},brazilianPlayCatalog[key].name)))),
   numeric("Seed da brincadeira",seed,setSeed),
   numeric("Objetivo da brincadeira",goal,setGoal,1,id==="esconde-esconde"?8:id==="cabo-de-guerra"?5:30),
   numeric("Turnos da brincadeira",turns,setTurns,1,id==="esconde-esconde"?8:200),
   h("label",{style:field},"Dificuldade da brincadeira",h("select",{style:input,value:difficulty,onChange:(e:ChangeEvent<HTMLSelectElement>)=>{setDifficulty(e.currentTarget.value);setJson("");}},h("option",{value:"1"},"Leve"),h("option",{value:"2"},"Equilibrada"),h("option",{value:"3"},"Desafiadora")))
  ),
  h("p",null,preset.description),
  h("button",{type:"button",onClick:exportConfig},"Baixar configuração da brincadeira"),
  error?h("p",{role:"alert",style:{color:"#ffb4a9"}},error):null,
  json?h("label",{style:{...field,marginTop:10}},"Configuração exportada",h("textarea",{id:"studio-play-json","aria-label":"Configuração exportada",rows:6,readOnly:true,value:json,style:input})):null
 );
}
