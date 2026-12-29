import { createElement as h, useRef, useState, type ChangeEvent } from "react";
import { MAX_ROAD_DOCUMENT_LENGTH, MAX_GEO_PROJECT_FILE, exportGeoWorldProject, openGeoWorldProject, type GeoProvenance, type RoadSurface, type RoadFixture, type StreetLampSpec } from "@raka/world";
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
  const [provenance,setProvenance] = useState<GeoProvenance>({kind:"external",label:"Fonte não informada",attribution:"",license:""});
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
  const [fixtures, setFixtures] = useState("");
  const [lamps,setLamps]=useState("");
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
        ...(origin ? {origin} : {}),
        ...(fixtures.trim() ? {fixtures:JSON.parse(fixtures) as RoadFixture[]} : {}),
        ...(lamps.trim() ? {streetLamps:JSON.parse(lamps) as StreetLampSpec[]} : {})
      },provenance);
      const initial = next.chunks.findIndex(chunk => chunk.coordinate.x === 0 && chunk.coordinate.y === 0);
      setPreview(next);setSelected(Math.max(0,initial));setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
  };
  const downloadProject = () => {
    if (!preview) return;
    try {
      const json=exportGeoWorldProject(preview);
      const url=URL.createObjectURL(new Blob([json],{type:"application/json"}));
      const anchor=document.createElement("a");anchor.href=url;anchor.download="raka-geoworld.json";anchor.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      setError("");
    } catch (cause) { setError(String(cause)); }
  };
  const restoreProject = (next: GeoPreview) => {
    const {options,provenance} = next.project;
    setSource(next.project.source);setProvenance({...provenance});setFileName(provenance.label);
    setLatitude(String(options.origin.lat));setLongitude(String(options.origin.lon));
    setMeters(String(options.metersPerTile));setChunkSize(String(options.chunkSize));
    setFixtures(options.fixtures ? JSON.stringify(options.fixtures,null,2) : "");
    setLamps(options.streetLamps ? JSON.stringify(options.streetLamps,null,2) : "");
    setSurface(options.defaultSurface);setWear(String(options.wear));setSeed(String(options.seed));
    setPreview(next);setSelected(Math.max(0,next.chunks.findIndex(c=>c.coordinate.x===0&&c.coordinate.y===0)));setError("");
  };
  const chunk = preview?.chunks[selected];
  const cells = chunk && preview ? previewCells(chunk, preview.index.chunkSize) : null;
  const numeric = (label:string,value:string,setValue:(value:string)=>void,step:string) =>
    h("label",{style:fieldStyle},label,h("input",{"aria-label":label,style:inputStyle,type:"number",value,step,onChange:(e:ChangeEvent<HTMLInputElement>)=>{fileGeneration.current++;setValue(e.currentTarget.value);}}));

  return h("section",{"aria-labelledby":"geoworld-title",style:{marginTop:32,borderTop:"1px solid #586575",paddingTop:20,maxWidth:850}},
    h("h2",{id:"geoworld-title"},"GeoWorld — importação de vias"),
    h("p",null,"Abra um GeoJSON ou JSON do Overpass com vias highway. Os dados são processados localmente."),
    h("div",{style:{display:"flex",flexWrap:"wrap",gap:12,alignItems:"center"}},
      h("label",null,"Arquivo geográfico ",h("input",{"aria-label":"Arquivo geográfico",type:"file",ref:fileInput,style:{maxWidth:"100%"},accept:".json,.geojson,application/json,application/geo+json",onChange:async e=>{
        const file=e.currentTarget.files?.[0];if(!file)return;
        const generation=++fileGeneration.current;
        try{
          if(file.size>MAX_ROAD_DOCUMENT_LENGTH)throw new Error("Arquivo excede o limite de 8 MiB.");
          const value=await file.text();
          if(generation===fileGeneration.current){setSource(value);setFixtures("");setLamps("");setFileName(file.name);setProvenance({kind:"external",label:file.name.slice(0,256),attribution:"",license:""});setError("");}
        }catch(cause){if(generation===fileGeneration.current)setError(String(cause));}
      }})),
      h("button",{type:"button",onClick:()=>{fileGeneration.current++;if(fileInput.current)fileInput.current.value="";setSource(sampleGeoJSON);setFixtures("");setLamps("");setFileName("Exemplo sintético");setProvenance({kind:"synthetic",label:"Exemplo sintético",attribution:"RAKA (dados demonstrativos)",license:"Dados de teste sintéticos"});setError("");}},"Carregar exemplo sintético"),
      h("span",{style:{overflowWrap:"anywhere",maxWidth:"100%"}},fileName)
    ),
    h("label",{style:{...fieldStyle,marginTop:12}},"GeoJSON ou Overpass JSON",
      h("textarea",{id:"geoworld-source-json","aria-label":"GeoJSON ou Overpass JSON", rows:5,value:source,style:{width:"100%",boxSizing:"border-box",fontFamily:"monospace"},onChange:(e:ChangeEvent<HTMLTextAreaElement>)=>{fileGeneration.current++;if(fileInput.current)fileInput.current.value="";setSource(e.currentTarget.value);setFileName("");setProvenance({kind:"external",label:"Fonte não informada",attribution:"",license:""});}})),
    h("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10,marginTop:12}},
      ...(["label","attribution","license"] as const).map((key)=>h("label",{key,style:fieldStyle},
        {label:"Nome da fonte",attribution:"Atribuição da fonte",license:"Licença da fonte"}[key],
        h("input",{style:inputStyle,value:provenance[key],maxLength:{label:256,attribution:1024,license:512}[key],
          onChange:(e:ChangeEvent<HTMLInputElement>)=>{const value=e.currentTarget.value;fileGeneration.current++;setProvenance(p=>({...p,[key]:value}));}})))
    ),
    h("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(135px,1fr))",gap:10,margin:"12px 0"}},
      numeric("Latitude da origem",latitude,setLatitude,"any"),
      numeric("Longitude da origem",longitude,setLongitude,"any"),
      numeric("Metros por tile",meters,setMeters,"1"),
      numeric("Seed",seed,setSeed,"1"),
      numeric("Desgaste procedural (0–1)",wear,setWear,".05"),
      h("label",{style:fieldStyle},"Tiles por chunk",h("select",{"aria-label":"Tiles por chunk",style:inputStyle,value:chunkSize,onChange:(e:ChangeEvent<HTMLSelectElement>)=>{fileGeneration.current++;setChunkSize(e.currentTarget.value);}},...[4,8,16,32].map(n=>h("option",{key:n,value:String(n)},`${n} × ${n}`)))),
      h("label",{style:fieldStyle},"Material sem tag reconhecida",h("select",{"aria-label":"Material sem tag reconhecida",style:inputStyle,value:surface,onChange:(e:ChangeEvent<HTMLSelectElement>)=>{fileGeneration.current++;setSurface(e.currentTarget.value as RoadSurface);}},...Object.entries(surfaceLabels).map(([key,label])=>h("option",{key,value:key},label))))
    ),
    h("details",null,
      h("summary",null,"Infraestrutura viária (buracos, lombadas, placas e semáforos)"),
      h("p",{style:{fontSize:13}},"JSON opcional. Coordenadas de células globais; dimensões em metros. Use manual, surveyed ou procedural como procedência. Gere a prévia para validar. Inclui faixa de pedestres, remendos, trincas, PARE e preferência. Bueiro: storm-drain, side negative/positive, capacityLitersPerSecond (0,1–1000), clogging (0–1)."),
      h("label",{style:fieldStyle},"Elementos viários em JSON",h("textarea",{"aria-label":"Elementos viários em JSON",rows:6,value:fixtures,placeholder:'[{"id":"lombada-1","x":4,"y":0,"axis":"x","kind":"speed-bump","heightMeters":0.1,"lengthMeters":3,"provenance":"manual"}]',style:{width:"100%",boxSizing:"border-box",fontFamily:"monospace"},onChange:(e:ChangeEvent<HTMLTextAreaElement>)=>{fileGeneration.current++;setFixtures(e.currentTarget.value);}})),
      h("p",null,"Para o exemplo sintético com origem padrão e escala de 10 m:",h("button",{type:"button",onClick:()=>{fileGeneration.current++;setFixtures(JSON.stringify([
        {id:"lombada",x:4,y:0,axis:"x",kind:"speed-bump",heightMeters:.1,lengthMeters:3,provenance:"manual"},
        {id:"buraco",x:8,y:0,axis:"x",kind:"pothole",heightMeters:.08,lengthMeters:1,provenance:"manual"},
        {id:"placa",x:10,y:0,axis:"x",kind:"speed-limit",kmh:30,provenance:"manual"},
        {id:"semaforo",x:13,y:0,kind:"signal",greenSeconds:15,amberSeconds:3,clearanceSeconds:2,provenance:"manual"},
        {id:"pare",x:12,y:0,axis:"x",kind:"stop",provenance:"manual"},
        {id:"faixa",x:14,y:0,axis:"x",kind:"crosswalk",provenance:"manual"},
        {id:"remendo",x:6,y:0,axis:"x",kind:"patch",severity:.5,provenance:"manual"},
        {id:"trinca",x:7,y:0,axis:"x",kind:"crack",severity:.6,provenance:"manual"},
        {id:"preferencia",x:15,y:0,axis:"x",kind:"yield",provenance:"manual"}
      ],null,2));}},"Inserir exemplo de elementos")),
      h("button",{type:"button",onClick:()=>{
        try{
          const current:unknown=fixtures.trim()?JSON.parse(fixtures):[];
          if(!Array.isArray(current))throw new RangeError("Elementos viários devem ser uma lista.");
          if(current.some(f=>f?.id==="bueiro-sintetico"))return;
          fileGeneration.current++;
          setFixtures(JSON.stringify([...current,{id:"bueiro-sintetico",x:3,y:0,kind:"storm-drain",axis:"x",side:"positive",capacityLitersPerSecond:20,clogging:.25,provenance:"manual"}],null,2));setError("");
        }catch(e){setError(String(e));}
      }},"Acrescentar bueiro sintético")
    ),
    h("details",null,h("summary",null,"Postes e iluminação pública"),
      h("p",{style:{fontSize:13}},"Posicione em célula livre adjacente à pista. O autor deve confirmar calçadas e acessos; não é levantamento real."),
      h("label",{style:fieldStyle},"Postes em JSON",h("textarea",{"aria-label":"Postes em JSON",rows:6,value:lamps,style:{width:"100%",minWidth:0,boxSizing:"border-box"},onChange:(e:ChangeEvent<HTMLTextAreaElement>)=>{fileGeneration.current++;setLamps(e.currentTarget.value);}})),
      h("button",{type:"button",onClick:()=>{fileGeneration.current++;setLamps(JSON.stringify([
        {id:"poste-1",x:2,y:1,roadX:2,roadY:0,model:"concrete-double-t",heightMeters:9,circuit:"rua-a",provenance:"procedural"},
        {id:"poste-2",x:5,y:1,roadX:5,roadY:0,model:"concrete-round",heightMeters:8,circuit:"rua-a",provenance:"procedural"}
      ],null,2));}},"Inserir postes sintéticos")),
    h("p",{style:{fontSize:13}},"Origem vazia: primeiro ponto importado. Use uma origem fixa para combinar diferentes arquivos. Desgaste e materiais padrão são decisões de produção, não medições reais. O download representa a última prévia gerada; gere novamente após editar as opções."),
    h("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:10}},
      h("button",{type:"button",onClick:()=>{fileGeneration.current++;generate();}},"Gerar prévia geográfica"),
      h("button",{type:"button",disabled:!preview,onClick:downloadProject},"Baixar projeto GeoWorld"),
      h("label",null,"Importar projeto GeoWorld ",h("input",{"aria-label":"Importar projeto GeoWorld",type:"file",accept:".json,application/json",style:{maxWidth:"100%"},onChange:async(e:ChangeEvent<HTMLInputElement>)=>{
        const input=e.currentTarget;const file=input.files?.[0];if(!file)return;
        const generation=++fileGeneration.current;input.value="";
        try {
          if(file.size>MAX_GEO_PROJECT_FILE)throw new Error("Projeto excede o limite de 32 MiB.");
          const value=await file.text();if(generation!==fileGeneration.current)return;
          const next=openGeoWorldProject(value);
          if(fileInput.current)fileInput.current.value="";
          restoreProject(next);
        } catch(cause) {if(generation===fileGeneration.current)setError(String(cause));}
      }}))
    ),
    error?h("p",{role:"alert",style:{color:"#ffb4a9"}},error,preview?" A prévia anterior foi preservada.":""):null,
    preview&&chunk&&cells?h("div",{style:{marginTop:16}},
      h("output",{id:"geo-preview-status","data-format":preview.document.format,"data-roads":String(preview.document.roads.length),"data-chunks":String(preview.index.size),"data-fallbacks":String(preview.document.sources.filter(s=>s.surfaceSource==="project-default").length),style:{display:"block"}},
        `${preview.document.roads.length} vias/partes · ${preview.index.size} chunks · ${preview.network.roadCells().length} células · ${preview.document.sources.filter(s=>s.surfaceSource==="project-default").length} materiais padrão`),
      h("p",{style:{fontSize:13}},`Projeto da prévia: ${preview.project.provenance.label} · ${preview.project.provenance.kind==="synthetic"?"dados sintéticos declarados":"fonte externa"} · Licença: ${preview.project.provenance.license||"não informada"}`),
      preview.project.provenance.attribution?h("p",{style:{fontSize:13}},`Atribuição declarada: ${preview.project.provenance.attribution}`):null,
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
          const elements=cell?preview.network.infrastructure.at(cell.x,cell.y):[];
          const x=chunk.coordinate.x*preview.index.chunkSize+i%preview.index.chunkSize,y=chunk.coordinate.y*preview.index.chunkSize+Math.floor(i/preview.index.chunkSize);
          const lamp=preview.network.lighting.at(x,y);
          return h("span",{key:i,title:lamp?lamp.id:cell?`${cell.x},${cell.y} · ${surfaceLabels[cell.surface]} · ${cell.roadId}`:undefined,"data-road":cell?"true":undefined,style:{aspectRatio:"1",background:lamp?"#f3db9d":elements.length?"#e6b85c":cell?palette[cell.surface]:"#35455a"}});
        })),
      h("div",{style:{display:"flex",flexWrap:"wrap",gap:10,marginTop:10}},...Object.entries(surfaceLabels).map(([key,label])=>h("span",{key,style:{fontSize:13}},h("span",{style:{display:"inline-block",width:12,height:12,background:palette[key as RoadSurface],marginRight:4}}),label)))
    ):null
  );
}
