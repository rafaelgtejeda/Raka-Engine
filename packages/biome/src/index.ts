export * from "./catalog";
import {BIOME_BY_ID,FLORA,FLORA_BY_ID,SEASONS,type Season,type FloraProfile,type BiomeProfile} from "./catalog";
const clamp=(v:number,min=0,max=1)=>Math.max(min,Math.min(max,v));
const range=(v:unknown,min:number,max:number):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
const ids=new Map(FLORA.map((p,i)=>[p.id,i+1]));
export const MAX_BIOME_CELLS=4096,MAX_PLANT_INSTANCES=8192,MAX_VISIBLE_PLANTS=768;
export interface BiomeTerrainCell{elevation:number;waterDepth:number;blocked:boolean}
export interface PlantEdit{x:number;y:number;layer:"canopy"|"ground";species:string|null}
export interface BiomeConfig{format:"raka-biome";version:1;preset:string;width:number;height:number;seed:number;density:number;season:Season;edits:PlantEdit[]}
export interface BiomeClimate{rain:number;sun:number;temperatureC:number;wind:number}
export interface VegetationImpact{fuel:Float64Array;fire:Float64Array;heat:Float64Array;wind:Float64Array}
export interface PlantState{x:number;y:number;layer:PlantEdit["layer"];species:string;growth:number;health:number;flowering:boolean;dormant:boolean;charred:boolean;fallen:boolean;flex:number;phase:number}
export interface VegetationCell{soilMoisture:number;cover:number;fuel:number;blocked:boolean;canopy?:PlantState;ground?:PlantState}
export interface VegetationMetrics{plants:number;canopy:number;flowers:number;charred:number;fallen:number;cover:number;fuel:number;soilMoisture:number}
export function vegetationHash(seed:number,x:number,y:number,salt=0):number{
 let h=(seed^Math.imul(x,0x9e3779b1)^Math.imul(y,0x85ebca77)^Math.imul(salt,0xc2b2ae3d))>>>0;
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return ((h^(h>>>16))>>>0)/4294967296;
}
export function validateBiomeConfig(raw:unknown):BiomeConfig{
 if(!raw||typeof raw!=="object")throw new RangeError("Configuração de bioma inválida");
 const c=raw as Partial<BiomeConfig>;
 if(c.format!=="raka-biome"||c.version!==1||!BIOME_BY_ID.has(c.preset??"")||!range(c.width,2,64)||!range(c.height,2,64)||!Number.isSafeInteger(c.width)||!Number.isSafeInteger(c.height)||!range(c.seed,-2147483648,2147483647)||!Number.isSafeInteger(c.seed)||!range(c.density,0,2)||!SEASONS.includes(c.season as Season)||!Array.isArray(c.edits)||c.edits.length>c.width*c.height*2)throw new RangeError("Configuração de bioma inválida");
 const seen=new Set<number>();
 const edits=c.edits.map(e=>{
  if(!e||!Number.isSafeInteger(e.x)||!Number.isSafeInteger(e.y)||!range(e.x,0,c.width!-1)||!range(e.y,0,c.height!-1)||!["canopy","ground"].includes(e.layer)||(e.species!==null&&FLORA_BY_ID.get(e.species)?.layer!==e.layer))throw new RangeError("Edição de vegetação inválida");
  const key=(e.y*c.width!+e.x)*2+(e.layer==="ground"?1:0);if(seen.has(key))throw new RangeError("Edição duplicada");seen.add(key);
  return {x:e.x,y:e.y,layer:e.layer,species:e.species};
 });
 return {format:"raka-biome",version:1,preset:c.preset!,width:c.width,height:c.height,seed:c.seed,density:c.density,season:c.season!,edits};
}
export const createBiomeConfig=(preset="amazonia",width=20,height=16,seed=317):BiomeConfig=>validateBiomeConfig({format:"raka-biome",version:1,preset,width,height,seed,density:1,season:"spring",edits:[]});
/** Two plant slots per tile. Deterministic global-coordinate generation and
 * persistent numerical ecology state; no per-plant rigid bodies. */
export class VegetationRegion{
 readonly width:number;readonly height:number;readonly originX:number;readonly originY:number;
 private readonly profile:BiomeProfile;private readonly settings:BiomeConfig;
 private readonly terrain:readonly BiomeTerrainCell[];
 private readonly species:Uint16Array;private readonly growth:Float64Array;private readonly health:Float64Array;
 private readonly soil:Float64Array;private readonly cover:Float64Array;private readonly fuel:Float64Array;
 private readonly charred:Uint8Array;private readonly fallen:Uint8Array;private readonly strain:Float64Array;private readonly flex:Float64Array;private readonly depth:Float64Array;
 private readonly edits=new Map<number,PlantEdit>();
 private revisionValue=0;private time=0;
 constructor(raw:unknown,terrain:readonly BiomeTerrainCell[],originX=0,originY=0){
  const c=validateBiomeConfig(raw);const n=c.width*c.height;
  if(!Number.isSafeInteger(originX)||!Number.isSafeInteger(originY)||!Number.isSafeInteger(originX+64)||!Number.isSafeInteger(originY+64)||!Array.isArray(terrain)||terrain.length!==n||terrain.some(t=>!t||!range(t.elevation,-100,100)||!range(t.waterDepth,0,20)||typeof t.blocked!=="boolean"))throw new RangeError("Terreno de vegetação inválido");
  this.settings=c;this.width=c.width;this.height=c.height;this.originX=originX;this.originY=originY;this.profile=BIOME_BY_ID.get(c.preset)!;this.terrain=terrain.map(t=>({...t}));
  this.species=new Uint16Array(n*2);this.growth=new Float64Array(n*2);this.health=new Float64Array(n*2);this.charred=new Uint8Array(n*2);this.fallen=new Uint8Array(n*2);this.strain=new Float64Array(n*2);this.flex=new Float64Array(n*2);this.soil=new Float64Array(n);this.cover=new Float64Array(n);this.fuel=new Float64Array(n);this.depth=Float64Array.from(terrain,t=>t.waterDepth);
  for(let i=0;i<n;i++){
   const x=i%c.width,y=Math.floor(i/c.width),gx=x+originX,gy=y+originY;
   this.soil[i]=clamp(this.profile.moisture+(vegetationHash(c.seed,gx,gy,33)-.5)*.20+clamp(this.depth[i]!/.15)*.3);
   if(!terrain[i]!.blocked)for(let layer=0;layer<2;layer++){
    const base=layer===0?this.profile.canopyDensity:this.profile.groundDensity;
    const cluster=.65+.7*vegetationHash(c.seed,Math.floor(gx/4),Math.floor(gy/4),layer+13);
    if(vegetationHash(c.seed,gx,gy,layer+1)>clamp(base*c.density*cluster))continue;
    const list=(layer===0?this.profile.canopy:this.profile.understory).filter(id=>this.compatible(FLORA_BY_ID.get(id)!,i));
    if(list.length){const id=list[Math.floor(vegetationHash(c.seed,gx,gy,layer+6)*list.length)]!;this.setSlot(i*2+layer,id,.48+vegetationHash(c.seed,gx,gy,layer+9)*.48);}
   }
  }
  for(const edit of c.edits)this.paint(edit);
  this.recalculate();
 }
 get revision(){return this.revisionValue;}
 get elapsedSeconds(){return this.time;}
 biome():BiomeProfile{return {...this.profile,canopy:[...this.profile.canopy],understory:[...this.profile.understory]};}
 config():BiomeConfig{return validateBiomeConfig({...this.settings,edits:[...this.edits.values()]});}
 private index(x:number,y:number){return Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<this.width&&y<this.height?y*this.width+x:-1;}
 private compatible(p:FloraProfile,i:number){const d=this.depth[i]!;return p.aquatic?d>=.035&&d<=2.5:d<=.035+p.flood*.6;}
 private setSlot(slot:number,kind:string|null,growth=.35){this.species[slot]=kind?ids.get(kind)!:0;this.growth[slot]=kind?growth:0;this.health[slot]=kind?1:0;this.charred[slot]=0;this.fallen[slot]=0;this.flex[slot]=0;this.strain[slot]=0;}
 paint(edit:PlantEdit):void{
  const validated=validateBiomeConfig({...this.settings,edits:[edit]}).edits[0]!,i=this.index(validated.x,validated.y),slot=i*2+(validated.layer==="ground"?1:0);
  if(this.terrain[i]!.blocked&&validated.species!==null)throw new RangeError("Tile ocupado por via ou construção");
  if(validated.species&&!this.compatible(FLORA_BY_ID.get(validated.species)!,i))throw new RangeError("Planta incompatível com a profundidade");
  this.edits.set(slot,validated);this.setSlot(slot,validated.species);this.recalculateCell(i);this.revisionValue++;
 }
 setSeason(season:Season){if(!SEASONS.includes(season))throw new RangeError("Estação inválida");if(this.settings.season!==season){this.settings.season=season;}}
 private state(slot:number):PlantState|undefined{
  const p=FLORA[this.species[slot]!-1];if(!p)return;
  const i=Math.floor(slot/2),x=i%this.width,y=Math.floor(i/this.width),health=this.health[slot]!,growth=this.growth[slot]!;
  const dormant=p.deciduous&&this.settings.season==="winter";
  return {x,y,layer:p.layer,species:p.id,growth,health,flowering:p.flower!==0&&p.flowerSeason.includes(this.settings.season)&&health>.45&&growth>.32&&!dormant&&this.fallen[slot]===0,dormant,charred:this.charred[slot]===1,fallen:this.fallen[slot]===1,flex:this.flex[slot]!,phase:vegetationHash(this.settings.seed,this.originX+x,this.originY+y,slot%2+23)};
 }
 cell(x:number,y:number):VegetationCell|undefined{
  const i=this.index(x,y);if(i<0)return;const canopy=this.state(i*2),ground=this.state(i*2+1);
  return {soilMoisture:this.soil[i]!,cover:this.cover[i]!,fuel:this.fuel[i]!,blocked:this.isBlocked(x,y),...(canopy?{canopy}:{}),...(ground?{ground}:{})};
 }
 isBlocked(x:number,y:number):boolean{
  const i=this.index(x,y);if(i<0)return false;const p=FLORA[this.species[i*2]!-1];
  return !!p&&(this.fallen[i*2]===1||(this.growth[i*2]!>.67&&this.health[i*2]!>.18));
 }
 movementFactor(x:number,y:number):number{
  const i=this.index(x,y);if(i<0)return 1;return this.isBlocked(x,y)?0:Math.max(.45,1-this.cover[i]!* .48);
 }
 private recalculateCell(i:number){
  let cover=0,fuel=0;
  for(let s=i*2;s<i*2+2;s++){const p=FLORA[this.species[s]!-1];if(!p)continue;const mass=this.growth[s]!*this.health[s]!;cover+=mass*(this.fallen[s]===1?.25:s%2===0?.65:.45);fuel+=mass*p.fuel*(s%2===0?.72:.38);}
  this.cover[i]=clamp(cover);this.fuel[i]=clamp(fuel);
 }
 private recalculate(){for(let i=0;i<this.width*this.height;i++)this.recalculateCell(i);}
 writeFields(cover:Float64Array,fuel:Float64Array){if(cover.length!==this.cover.length||fuel.length!==this.fuel.length)throw new RangeError("Invalid vegetation buffers");cover.set(this.cover);fuel.set(this.fuel);}
 /** Accelerated ecology for games: soil saturation, stress, growth and
  * fuel actually consumed by the disaster director. Not a species growth prediction. */
 advance(seconds:number,climate:BiomeClimate,depth:Float64Array,impact?:VegetationImpact):void{
  if(!range(seconds,0,10)||!climate||!range(climate.rain,0,1)||!range(climate.sun,0,1)||!range(climate.temperatureC,-100,100)||!range(climate.wind,0,1)||!(depth instanceof Float64Array)||depth.length!==this.depth.length||!depth.every(v=>range(v,0,20)))throw new RangeError("Invalid vegetation step");
  if(impact&&[impact.fuel,impact.fire,impact.heat,impact.wind].some(a=>!(a instanceof Float64Array)||a.length!==depth.length||!a.every(v=>range(v,0,1))))throw new RangeError("Invalid vegetation impact");
  if(!seconds)return;this.depth.set(depth);
  for(let i=0;i<this.depth.length;i++){
   const d=depth[i]!,heat=impact?.heat[i]??0,fire=impact?.fire[i]??0,wind=Math.max(climate.wind,impact?.wind[i]??0);
   this.soil[i]=clamp(this.soil[i]!+seconds*(climate.rain*.024+clamp(d/.1)*.05-(.004+climate.sun*.009+Math.max(0,climate.temperatureC-25)*.00045+heat*.03)));
   const ratio=impact&&this.fuel[i]!>1e-8?clamp(impact.fuel[i]!/this.fuel[i]!):1;
   for(let s=i*2;s<i*2+2;s++){
    const p=FLORA[this.species[s]!-1];if(!p)continue;
    if(ratio<1){this.growth[s]=this.growth[s]!*ratio;if(ratio<.95)this.charred[s]=1;}
    // Simplified cantilever load: drag grows with wind squared and crown
    // size; saturated soil reduces anchorage. Accumulated overload topples
    // mature canopy plants in their own tile, not a rigid-body solver.
    const load=wind*wind*p.size*this.growth[s]!,anchor=(.48+.28*this.health[s]!)*(1-.46*this.soil[i]!);
    this.flex[s]=clamp(load/Math.max(.1,anchor));
    this.strain[s]=clamp(this.strain[s]!+seconds*(Math.max(0,load-anchor)*.9-.075),0,2);
    if(s%2===0&&p.form!=="cactus"&&this.growth[s]!>.53&&this.strain[s]!>=.9){this.fallen[s]=1;this.health[s]=Math.min(this.health[s]!,.38);}
    if(this.fallen[s]===1){this.health[s]=clamp(this.health[s]!-seconds*(.003+fire*.04));continue;}
    const drought=Math.max(0,.43-this.soil[i]!)*(1-p.dry)*1.8;
    const flood=p.aquatic?clamp((.035-d)*8):clamp((d-(.035+p.flood*.6))*.8);
    const cold=clamp((7-climate.temperatureC)/24)*(1-p.cold);
    const burn=clamp(fire*.9+heat*.65),stress=clamp(drought+flood+cold+burn+Math.max(0,wind-.65)*(p.layer==="canopy"?.7:.2));
    const gain=.006*(1-stress)*(this.soil[i]!*.7+.3);
    this.health[s]=clamp(this.health[s]!+seconds*(gain-stress*.038));
    if(burn>.3||ratio<.98)this.charred[s]=1;
    this.growth[s]=clamp(this.growth[s]!+seconds*(.0035*(1-stress)*this.health[s]!-stress*.014));
    if(this.charred[s]===1&&this.health[s]!>.7&&this.growth[s]!>.45&&burn<.05)this.charred[s]=0;
   }
   this.recalculateCell(i);
  }
  this.time+=seconds;this.revisionValue++;
 }
 /** Stable spatial culling plus deterministic density LOD. Returned objects are
  * snapshots; a view need not allocate/render every plant in the region. */
 instances(bounds={x:0,y:0,width:this.width,height:this.height},budget=MAX_VISIBLE_PLANTS):PlantState[]{
  if(![bounds.x,bounds.y,bounds.width,bounds.height,budget].every(Number.isSafeInteger)||bounds.width<0||bounds.height<0||budget<0||budget>MAX_VISIBLE_PLANTS)throw new RangeError("Invalid vegetation view");
  const candidates:PlantState[]=[];
  for(let y=Math.max(0,bounds.y);y<Math.min(this.height,bounds.y+bounds.height);y++)for(let x=Math.max(0,bounds.x);x<Math.min(this.width,bounds.x+bounds.width);x++)for(let layer=0;layer<2;layer++){
   const state=this.state((y*this.width+x)*2+layer);if(state&&(state.growth>.025||state.charred||state.fallen))candidates.push(state);
  }
  if(candidates.length<=budget)return candidates;
  candidates.sort((a,b)=>(a.layer==="canopy"?0:1)-(b.layer==="canopy"?0:1)||a.phase-b.phase);
  return candidates.slice(0,budget);
 }
 metrics():VegetationMetrics{
  let plants=0,canopy=0,flowers=0,charred=0,fallen=0,cover=0,fuel=0,soilMoisture=0;
  for(let i=0;i<this.depth.length;i++){cover+=this.cover[i]!;fuel+=this.fuel[i]!;soilMoisture+=this.soil[i]!;for(let s=i*2;s<i*2+2;s++){const state=this.state(s);if(!state)continue;if(state.growth>.025&&state.health>.02){plants++;if(state.layer==="canopy")canopy++;if(state.flowering)flowers++;}if(state.charred)charred++;if(state.fallen)fallen++;}}
  return {plants,canopy,flowers,charred,fallen,cover:cover/this.depth.length,fuel,soilMoisture:soilMoisture/this.depth.length};
 }
}
