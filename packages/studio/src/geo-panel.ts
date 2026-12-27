import { createElement as h, useRef, useState, type ChangeEvent } from "react";
import { MAX_ROAD_DOCUMENT_LENGTH, type RoadSurface } from "@raka/world";
import { prepareGeoPreview, previewCells, sampleGeoJSON, type GeoPreview } from "./geo-preview";

const palette: Record<RoadSurface, string> = {
  asphalt:"#7f899b", cobblestone:"#c3b9a9", gravel:"#ceb987", dirt:"#a56f44", concrete:"#dbdfe3"
};
const surfaceLabels: Record<RoadSurface, string> = {
  asphalt:"Asfalto", cobblestone:"Pedras", gravel:"Cascalho", dirt:"Terra", concrete:"Concreto"
};
const fieldStyle = { display:"flex", flexDirection:"column" as const, gap:4, minWidth:0, justifyContent:"space-between" as const };
const inputStyle = { width:"100%", boxSizing:"border-box" as const, padding:6 };
export function GeoWorldPanel() {
  const [source, setSource] = useState("");
  const [preview, setPreview] = useState<GeoPreview | null>(null);
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [meters, setMeters] = useState("10");
  const [chunkSize, setChunkSize] = useState("16");
  const [surface, setSurface] = useState<RoadSurface>("gravel");
  const [wear, setWear] = useState(".3");
  const [seed, setSeed] = useState("317");
  const fileGeneration = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);

  const generate = () => {
    try {
      if ((latitude.trim() === "") !== (longitude.trim() === "")) throw new Error("Informe as duas coordenadas da origem ou deixe ambas vazias.");
      if (!meters.trim() || !seed.trim() || !wear.trim()) throw new Error("Informe escala, seed e desgaste.");
      const origin = latitude.trim() === "" ? undefined : { lat:Number(latitude),lon:Number(longitude) };
      const next = prepareGeoPreview(source, {
        defaultSurface:surface,wear:Number(wear),metersPerTile:Number(meters),chunkSize:Number(chunkSize),seed:Number(seed),
        ...(origin ? {origin} : {})
      });
      const initial = next.chunks.findIndex(chunk => chunk.coordinate.x === 0 && chunk.coordinate.y === 0);
      setPreview(next);setSelected(Math.max(0,initial));setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
  };
  const chunk = preview?.chunks[selected];
  const cells = chunk && preview ? previewCells(chunk, preview.index.chunkSize) : null;
  const numeric = (label:string,value:string,setValue:(value:string)=>void,step:string) =>
    h("label",{style:fieldStyle},label,h("input",{style:inputStyle,type:"number",value,step,onChange:(e:ChangeEvent<HTMLInputElement>)=>setValue(e.currentTarget.value)}));

  return h("section",{"aria-labelledby":"geoworld-title",style:{marginTop:32,borderTop:"1px solid #586575",paddingTop:20,maxWidth:850}},
    h("h2",{id:"geoworld-title"},"GeoWorld — importação de vias"),
    h("p",null,"Abra um GeoJSON ou JSON do Overpass com vias highway. Os dados são processados localmente."),
    h("div",{style:{display:"flex",flexWrap:"wrap",gap:12,alignItems:"center"}},
      h("label",null,"Arquivo geográfico ",h("input",{type:"file",ref:fileInput,style:{maxWidth:"100%"},accept:".json,.geojson,application/json,application/geo+json",onChange:async e=>{
        const file=e.currentTarget.files?.[0];if(!file)return;
        const generation=++fileGeneration.current;
        try{
          if(file.size>MAX_ROAD_DOCUMENT_LENGTH)throw new Error("Arquivo excede o limite de 8 MiB.");
          const value=await file.text();
          if(generation===fileGeneration.current){setSource(value);setFileName("");setError("");}
        }catch(cause){if(generation===fileGeneration.current)setError(String(cause));}
      }})),
      h("button",{type:"button",onClick:()=>{fileGeneration.current++;if(fileInput.current)fileInput.current.value="";setSource(sampleGeoJSON);setFileName("Exemplo sintético");setError("");}},"Carregar exemplo sintético"),
      h("span",null,fileName)
    ),
    h("label",{style:{...fieldStyle,marginTop:12}},"GeoJSON ou Overpass JSON",
      h("textarea",{id:"geoworld-source-json","aria-label":"GeoJSON ou Overpass JSON", rows:5,value:source,style:{width:"100%",boxSizing:"border-box",fontFamily:"monospace"},onChange:(e:ChangeEvent<HTMLTextAreaElement>)=>{fileGeneration.current++;if(fileInput.current)fileInput.current.value="";setSource(e.currentTarget.value);setFileName("");}})),
    h("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(135px,1fr))",gap:10,margin:"12px 0"}},
      numeric("Latitude da origem",latitude,setLatitude,"any"),
      numeric("Longitude da origem",longitude,setLongitude,"any"),
      numeric("Metros por tile",meters,setMeters,"1"),
      numeric("Seed",seed,setSeed,"1"),
      numeric("Desgaste procedural (0–1)",wear,setWear,".05"),
      h("label",{style:fieldStyle},"Tiles por chunk",h("select",{style:inputStyle,value:chunkSize,onChange:(e:ChangeEvent<HTMLSelectElement>)=>setChunkSize(e.currentTarget.value)},...[4,8,16,32].map(n=>h("option",{key:n,value:String(n)},`${n} × ${n}`)))),
      h("label",{style:fieldStyle},"Material sem tag reconhecida",h("select",{style:inputStyle,value:surface,onChange:(e:ChangeEvent<HTMLSelectElement>)=>setSurface(e.currentTarget.value as RoadSurface)},...Object.entries(surfaceLabels).map(([key,label])=>h("option",{key,value:key},label))))
    ),
    h("p",{style:{fontSize:13}},"Origem vazia: primeiro ponto importado. Use uma origem fixa para combinar diferentes arquivos. Desgaste e materiais padrão são decisões de produção, não medições reais."),
    h("button",{type:"button",onClick:generate},"Gerar prévia geográfica"),
    error?h("p",{role:"alert",style:{color:"#ffb4a9"}},error,preview?" A prévia anterior foi preservada.":""):null,
    preview&&chunk&&cells?h("div",{style:{marginTop:16}},
      h("output",{id:"geo-preview-status","data-format":preview.document.format,"data-roads":String(preview.document.roads.length),"data-chunks":String(preview.index.size),"data-fallbacks":String(preview.document.sources.filter(s=>s.surfaceSource==="project-default").length),style:{display:"block"}},
        `${preview.document.roads.length} vias/partes · ${preview.index.size} chunks · ${preview.network.roadCells().length} células · ${preview.document.sources.filter(s=>s.surfaceSource==="project-default").length} materiais padrão`),
      h("p",{style:{fontSize:13}},`Origem: ${preview.origin.lat.toFixed(6)}, ${preview.origin.lon.toFixed(6)} · ${preview.network.metersPerTile} m/tile`),
      preview.document.attribution?h("p",null,h("a",{href:"https://www.openstreetmap.org/copyright",target:"_blank",rel:"noreferrer",style:{color:"#b8d9ff"}},preview.document.attribution)):h("p",{style:{fontSize:13}},"Verifique a licença do GeoJSON; se veio do OpenStreetMap, mantenha sua atribuição."),
      h("div",{style:{display:"flex",gap:12,alignItems:"center",margin:"12px 0",flexWrap:"wrap"}},
        h("button",{type:"button",disabled:selected===0,onClick:()=>setSelected(value=>Math.max(0,value-1))},"Chunk anterior"),
        h("output",{id:"geo-chunk-coordinate","data-x":String(chunk.coordinate.x),"data-y":String(chunk.coordinate.y)},`${chunk.coordinate.x}, ${chunk.coordinate.y} · ${selected+1}/${preview.chunks.length}`),
        h("button",{type:"button",disabled:selected>=preview.chunks.length-1,onClick:()=>setSelected(value=>Math.min(preview.chunks.length-1,value+1))},"Próximo chunk")
      ),
      h("div",{"aria-label":"Prévia do chunk de vias",role:"img",style:{display:"grid",gridTemplateColumns:`repeat(${preview.index.chunkSize}, minmax(0,1fr))`,gap:1,maxWidth:480,width:"100%",background:"#243344",border:"1px solid #586575"}},
        ...Array.from({length:preview.index.chunkSize**2},(_,i)=>{
          const cell=cells.get(i);
          return h("span",{key:i,title:cell?`${cell.x},${cell.y} · ${surfaceLabels[cell.surface]} · ${cell.roadId}`:undefined,"data-road":cell?"true":undefined,style:{aspectRatio:"1",background:cell?palette[cell.surface]:"#35455a"}});
        })),
      h("div",{style:{display:"flex",flexWrap:"wrap",gap:10,marginTop:10}},...Object.entries(surfaceLabels).map(([key,label])=>h("span",{key,style:{fontSize:13}},h("span",{style:{display:"inline-block",width:12,height:12,background:palette[key as RoadSurface],marginRight:4}}),label)))
    ):null
  );
}
