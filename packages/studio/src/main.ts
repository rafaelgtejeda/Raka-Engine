import {BiomePanel} from "./biome-panel";
import {DisasterPanel} from "./disaster-panel";
import {WaterPanel} from "./water-panel";
import {StormPanel} from "./storm-panel";
import {createElement as h,useState} from "react";import {createRoot} from "react-dom/client";import {GeoWorldPanel} from "./geo-panel";import {BrazilianPlayPanel} from "./play-panel";import {paint,parseScene,type Scene} from "./scene";
function downloadScene(scene:Scene):void {
 const url=URL.createObjectURL(new Blob([JSON.stringify(scene,null,2)],{type:"application/json"}));
 const link=document.createElement("a");link.href=url;link.download="raka-scene.json";link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function Studio(){const [scene,setScene]=useState<Scene>({version:1,tiles:[]});const [color,setColor]=useState("#70a66d");const [json,setJson]=useState("");const [error,setError]=useState("");const [z,setZ]=useState(0);
return h("main",{style:{padding:16}},h("h1",null,"RAKA Studio"),h("label",null,"Cor ",h("input",{type:"color",value:color,onChange:e=>setColor(e.currentTarget.value)})),h("label",null," Elevação ",h("input",{type:"number",value:z,onChange:e=>setZ(Number(e.currentTarget.value))})),h("div",{style:{display:"grid",gridTemplateColumns:"repeat(8, minmax(24px,48px))",gap:3,margin:"16px 0"}},...Array.from({length:64},(_,i)=>{const x=i%8,y=Math.floor(i/8),tile=scene.tiles.find(t=>t.x===x&&t.y===y);return h("button",{key:i,title:x+","+y,style:{aspectRatio:"1",background:tile?"#"+tile.color.toString(16).padStart(6,"0"):"#35455a",border:0,color:"white"},onClick:()=>{try{setScene(paint(scene,{x,y,z:Number.isSafeInteger(z)?z:0,color:parseInt(color.slice(1),16)}));setError("");}catch(e){setError(String(e));}}},tile?.z??"");})),h("button",{onClick:()=>setJson(JSON.stringify(scene,null,2))},"Exportar JSON"),h("button",{onClick:()=>downloadScene(scene)},"Baixar cena JSON"),h("button",{onClick:()=>{try{setScene(parseScene(json));setError("");}catch(e){setError(String(e));}}},"Importar JSON"),h("div",null,h("textarea",{"aria-label":"JSON da cena",rows:10,value:json,onChange:e=>setJson((e.currentTarget as HTMLTextAreaElement).value)})),h("output",null,error),h(GeoWorldPanel),h(BrazilianPlayPanel),h(StormPanel),h(WaterPanel),h(DisasterPanel),h(BiomePanel));}
createRoot(document.getElementById("root")!).render(h(Studio));