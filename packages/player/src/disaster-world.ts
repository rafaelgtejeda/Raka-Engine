import {DisasterDirector,DISASTER_STEP,type DisasterSpec,type DisasterCell,type DisasterClimate} from "../../disaster/src/index";
import {WaterSimulation,type WaterCellState} from "../../water/src/index";
import {type RoadNetwork,type RoadWeather,type RoadCondition} from "../../world/src/index";
import {CollisionGrid,DynamicBodyIndex,canOccupyGridVolume,validateGridVolume,type GridVolume,type DynamicBody} from "../../physics/src/index";
import {BuildingGrid} from "../../building/src/index";
import {findPath,type Cell} from "../../pathfinding/src/index";
import {moveTowardsOnGrid,moveDynamicVolumeTowardsOnGrid} from "../../movement/src/index";
import {VegetationSurface} from "./vegetation-surface";
import type {VegetationRegion} from "../../biome/src/index";
import {advanceSurfaceClimate,surfaceRoadCondition,surfaceMovementFactor} from "./surface-climate";
const clamp=(n:number,min=0,max=1)=>Math.max(min,Math.min(max,n));
export interface DisasterBuilding{x:number;y:number;width:number;height:number;id:string}
export interface BuildingStatus extends DisasterBuilding{health:number}
export type EvacuationState="idle"|"evacuating"|"sheltered"|"stranded";
export interface CitizenSpec{id:string;x:number;y:number}
export interface CitizenStatus extends CitizenSpec{
 state:EvacuationState;
 /** Metric mode: sheltered inside the abstract interior, not a body on the entrance tile. */
 insideShelter?:boolean;
}
interface Citizen extends CitizenStatus{route:Cell[];retry:number;target:number;bodyWait:number}
/** Optional metric footprint shared by citizens in this scenario; legacy sessions remain point-based. */
export interface CitizenFootprintMeters{width:number;depth:number;height:number}
export interface DisasterWorldOptions{citizenFootprintMeters?:CitizenFootprintMeters;origin?:Cell;fuel?:readonly number[];vegetation?:VegetationRegion;buildings?:readonly DisasterBuilding[];citizens?:readonly CitizenSpec[];shelters?:readonly Cell[]}
export interface SurfaceImpact{water:WaterCellState;disaster:DisasterCell;road?:RoadCondition;blocked:boolean;speedFactor:number}

/** Integrates a region's existing WaterSimulation and RoadNetwork with the
 * disaster director, collision, building health and bounded evacuation.
 * All coordinates are local tiles except RoadNetwork lookups using origin. */
export class DisasterWorldSession{
 readonly director:DisasterDirector;
 readonly width:number;readonly height:number;
 private readonly collision=new CollisionGrid();
 private readonly structures:BuildingStatus[]=[];
 private readonly agents:Citizen[]=[];
 private readonly shelters:Cell[];
 private readonly origin:Cell;
 private readonly citizenVolume:GridVolume|null;
 private readonly depth:Float64Array;
 private readonly exchange:Float64Array;
 private weather:RoadWeather={rain:0,sun:1,temperatureC:24};
 private cursor=0;
 private advancing=false;
 private bodyConflicts=0;
 private bodyBudgetRejects=0;
 private vegetation:VegetationSurface|null=null;
 constructor(readonly water:WaterSimulation,readonly roads:RoadNetwork,options:DisasterWorldOptions={}){
  this.width=water.width;this.height=water.height;
  const config=water.config(),n=config.cells.length;
  if(roads.metersPerTile!==config.cellMeters)throw new RangeError("Disaster region scale mismatch");
  const footprint=options.citizenFootprintMeters;
  this.citizenVolume=footprint===undefined?null:Object.freeze({
    halfWidth:footprint.width/(2*config.cellMeters),halfDepth:footprint.depth/(2*config.cellMeters),bottom:0,top:footprint.height
  });
  if(this.citizenVolume)validateGridVolume(this.citizenVolume);
  this.origin={...(options.origin??{x:0,y:0})};
  if(![this.origin.x,this.origin.y,this.origin.x+64,this.origin.y+64].every(Number.isSafeInteger))throw new RangeError("Invalid region origin");
  if(options.fuel&&(options.fuel.length!==n||!options.fuel.every(v=>Number.isFinite(v)&&v>=0&&v<=1)))throw new RangeError("Invalid fuel field");
  this.director=new DisasterDirector(this.width,this.height,config.cells.map((c,i)=>({elevation:c.elevation,sea:c.boundary==="sea"||(config.preset==="beach"&&c.depth>.1&&c.elevation<0),fuel:options.fuel?.[i]??(c.depth>.1?0:.4)})));
  this.depth=new Float64Array(n);this.exchange=new Float64Array(n);water.copyDepth(this.depth);
  const buildingGrid=new BuildingGrid(),ids=new Set<string>();
  for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(roads.lighting.at(x+this.origin.x,y+this.origin.y))this.collision.setBlocked(x,y);
  if((options.buildings?.length??0)>64||(options.citizens?.length??0)>32||(options.shelters?.length??0)>8)throw new RangeError("Disaster entity budget exceeded");
  for(const b of options.buildings??[]){
   if(!b.id||ids.has(b.id)||!Number.isSafeInteger(b.width)||!Number.isSafeInteger(b.height)||b.width<1||b.height<1||b.width>8||b.height>8||!this.inside(b.x,b.y)||!this.inside(b.x+b.width-1,b.y+b.height-1)||!buildingGrid.place(b.x,b.y,b.width,b.height))throw new RangeError("Invalid disaster building");
   for(let y=b.y;y<b.y+b.height;y++)for(let x=b.x;x<b.x+b.width;x++)if(roads.lighting.at(x+this.origin.x,y+this.origin.y))throw new RangeError("Building overlaps street lamp");
   ids.add(b.id);this.structures.push({...b,health:1});
   for(let y=b.y;y<b.y+b.height;y++)for(let x=b.x;x<b.x+b.width;x++)this.collision.setBlocked(x,y);
  }
  this.shelters=(options.shelters??[]).map(p=>{if(!this.inside(p.x,p.y)||this.footprintBlocked(p.x,p.y))throw new RangeError("Invalid disaster shelter");return {...p};});
  for(const c of options.citizens??[]){
   if(!c.id||ids.has(c.id)||!this.inside(c.x,c.y)||this.footprintBlocked(c.x,c.y))throw new RangeError("Invalid disaster citizen");
   ids.add(c.id);this.agents.push({...c,state:"idle",route:[],retry:0,target:0,bodyWait:0});
  }
  // Reject overlapping physical spawns before exposing a usable region.
  if(this.citizenVolume)new DynamicBodyIndex(this.agents.map(a=>this.body(a)));
  if(options.vegetation)this.attachVegetation(options.vegetation);
 }
 attachVegetation(region:VegetationRegion):void{
  if(region.width!==this.width||region.height!==this.height||region.originX!==this.origin.x||region.originY!==this.origin.y)throw new RangeError("Vegetation origin mismatch");
  for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(this.roads.cellAt(x+this.origin.x,y+this.origin.y)||this.roads.lighting.at(x+this.origin.x,y+this.origin.y)){const c=region.cell(x,y);if(c?.canopy||c?.ground)throw new RangeError("Vegetation on road");}
  for(const b of this.structures)for(let y=b.y;y<b.y+b.height;y++)for(let x=b.x;x<b.x+b.width;x++)if(region.cell(x,y)?.canopy||region.cell(x,y)?.ground)throw new RangeError("Vegetation on structure");
  for(const p of [...this.agents,...this.shelters]){
   const blocked=this.citizenVolume?!canOccupyGridVolume(p,{volume:this.citizenVolume,isBlocked:(x,y)=>!this.inside(x,y)||region.isBlocked(x,y)}):region.isBlocked(Math.round(p.x),Math.round(p.y));
   if(blocked)throw new RangeError("Vegetation blocks citizen or shelter");
  }
  this.vegetation=new VegetationSurface(region,this.water,this.director);
 }
 vegetationRegion():VegetationRegion|null{return this.vegetation?.region??null;}
 private inside(x:number,y:number){return Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<this.width&&y<this.height;}
 schedule(spec:DisasterSpec){return this.director.schedule(spec);}
 buildings():BuildingStatus[]{return this.structures.map(b=>({...b}));}
 citizens():CitizenStatus[]{return this.agents.map(({id,x,y,state,insideShelter})=>({id,x,y,state,...(this.citizenVolume?{insideShelter:!!insideShelter}:{})}));}
 /** Cumulative diagnostics, not a claim that an interior is physically modeled. */
 citizenOccupancy():{enabled:boolean;outside:number;inside:number;waitingExit:number;bodyConflicts:number;budgetRejects:number}{
  const inside=this.agents.filter(a=>a.insideShelter).length;
  return {enabled:!!this.citizenVolume,outside:this.agents.length-inside,inside,
    waitingExit:this.agents.filter(a=>a.insideShelter&&a.state!=="sheltered").length,
    bodyConflicts:this.bodyConflicts,budgetRejects:this.bodyBudgetRejects};
 }
 private body(a:CitizenSpec,position:Cell=a):DynamicBody {
  return {id:a.id,position:{x:position.x,y:position.y},volume:this.citizenVolume!};
 }
 private safeShelter(x:number,y:number):boolean{
  const impact=this.surfaceAt(x,y);
  return !!impact&&this.shelters.some(p=>p.x===x&&p.y===y)&&
    !this.footprintBlocked(x,y)&&Math.max(impact.disaster.hazard,clamp(impact.water.depth/.3))<.2;
 }
 safePoints():Cell[]{return this.shelters.map(s=>({...s}));}
 climate():RoadWeather{return {...this.weather};}
 effects():DisasterClimate{return this.director.climate();}
 private roadAt(x:number,y:number){const cell=this.roads.cellAt(x+this.origin.x,y+this.origin.y);return cell?this.roads.condition(cell.roadId):undefined;}
 private staticBlocked(x:number,y:number):boolean{
  return !this.inside(x,y)||this.collision.isBlocked(x,y)||!!this.vegetation?.region.isBlocked(x,y);
 }
 private blocked(x:number,y:number):boolean{
  if(this.staticBlocked(x,y))return true;
  const d=this.director.cell(x,y)!;
  return this.depth[y*this.width+x]!>.30||d.debris>.55||d.fire>.42||d.lava>.3||d.heat>.78||d.hazard>.82;
 }
 private footprintBlocked(x:number,y:number):boolean{
  return this.citizenVolume?!canOccupyGridVolume({x,y},{volume:this.citizenVolume,isBlocked:(px,py)=>this.blocked(px,py)}):this.blocked(x,y);
 }
 surfaceAt(x:number,y:number):SurfaceImpact|undefined{
  const water=this.water.cell(x,y),disaster=this.director.cell(x,y);if(!water||!disaster)return;
  const base=this.roadAt(x,y);
  const road=base?surfaceRoadCondition(base,water):undefined;
  if(road){road.ice=Math.max(road.ice,disaster.ice);road.grip=Math.min(road.grip,1-road.ice*.65);}
  const speedFactor=surfaceMovementFactor(water,base)*Math.max(.15,1-disaster.ice*.65-disaster.debris*.5-disaster.wind*.4)*(this.vegetation?.region.movementFactor(x,y)??1);
  return {water,disaster,...(road?{road}:{}),blocked:this.blocked(x,y),speedFactor};
 }
 /** World systems advance in a fixed order: hazards -> water exchange and
  * shared climate -> buildings/collision -> bounded NPC route planning. */
 advance(seconds:number,baseline:RoadWeather&{wind?:number}={rain:0,sun:1,temperatureC:24}):void{
  if(!Number.isFinite(seconds)||seconds<0||seconds>10||!Number.isInteger(seconds/DISASTER_STEP)||!baseline||![baseline.rain,baseline.sun,baseline.temperatureC,baseline.wind??0].every(Number.isFinite)||Math.abs(baseline.temperatureC)>100)throw new RangeError("Invalid disaster world interval");
  if(this.advancing)throw new Error("Recursive disaster world advance");
  this.advancing=true;
  try{for(let steps=seconds/DISASTER_STEP;steps>0;steps--)this.step(baseline);}
  finally{this.advancing=false;}
 }
 private step(base:RoadWeather&{wind?:number}){
  this.vegetation?.prepare();this.water.copyDepth(this.depth);this.director.step(this.depth,"deferred");
  this.director.writeWaterExchange(this.exchange);this.water.applySurfaceExchange(this.exchange);
  const effect=this.director.climate();
  // Shared weather for both pavements and water. Calibrated game values.
  this.weather={rain:Math.max(clamp(base.rain),effect.rain),sun:Math.min(clamp(base.sun),effect.sun),temperatureC:effect.temperatureC===24?base.temperatureC:effect.temperatureC};
  advanceSurfaceClimate(this.roads,this.water,this.weather,DISASTER_STEP);
  this.water.copyDepth(this.depth);this.vegetation?.afterStep(DISASTER_STEP,{...this.weather,wind:Math.max(clamp(base.wind??0),effect.wind)});
  for(const b of this.structures){
   let rate=0;
   for(let y=b.y;y<b.y+b.height;y++)for(let x=b.x;x<b.x+b.width;x++)rate=Math.max(rate,this.director.cell(x,y)!.damageRate+clamp(this.depth[y*this.width+x]!/.8)*.015);
   b.health=clamp(b.health-rate*DISASTER_STEP);
  }
  const n=this.agents.length;let budget=2;
  const dynamic=this.citizenVolume?new DynamicBodyIndex(this.agents.filter(a=>!a.insideShelter).map(a=>this.body(a))):null;
  // Release an unsafe shelter's occupants through its entrance only when
  // a full body can spawn there. Waiting occupants stay accounted for inside;
  // no teleportation, and no overlapping materialization at one entrance.
  if(dynamic)for(let j=0;j<n;j++){
   const a=this.agents[(this.cursor+j)%n]!;
   if(!a.insideShelter)continue;
   if(a.state==="sheltered"&&this.safeShelter(a.x,a.y))continue;
   a.state="evacuating";a.route=[];
   if(!canOccupyGridVolume(a,{volume:this.citizenVolume!,isBlocked:(px,py)=>this.staticBlocked(px,py)}))continue;
   const spawned=dynamic.tryAdd(this.body(a));
   if(spawned.kind==="clear"){a.insideShelter=false;a.retry=0;}
   else if(spawned.kind==="blocked")this.bodyConflicts++;
   else this.bodyBudgetRejects++;
  }
  for(let j=0;j<n;j++){
   const a=this.agents[(this.cursor+j)%n]!,x=Math.round(a.x),y=Math.round(a.y),local=this.surfaceAt(x,y)!;
   if(a.insideShelter)continue;
   const occupied=(px:number,py:number)=>this.footprintBlocked(px,py)||!!dynamic&&!dynamic.canOccupy(this.body(a,{x:px,y:py}));
   const risk=Math.max(local.disaster.hazard,clamp(local.water.depth/.3));
   const bodyBlocked=this.citizenVolume?this.footprintBlocked(a.x,a.y):local.blocked;
   if(a.state==="idle"&&(risk>=.2||(this.citizenVolume!==null&&bodyBlocked)))a.state="evacuating";
   if(a.state==="sheltered"&&(risk>=.2||bodyBlocked)){a.state="evacuating";a.route=[];}
   if(a.state==="idle"||a.state==="sheltered")continue;
   const next=a.route[0];if(next&&this.footprintBlocked(next.x,next.y)){a.route=[];a.retry=0;a.bodyWait=0;}
   if(!a.route.length&&this.safeShelter(a.x,a.y)){
    a.state="sheltered";if(dynamic)a.insideShelter=true;continue;
   }
   if(!a.route.length&&budget>0&&a.retry<=this.director.elapsedSeconds){
    budget--;const candidates=this.shelters.filter(p=>!occupied(p.x,p.y)&&this.director.cell(p.x,p.y)!.hazard<.2);
    // In metric mode prefer the nearest entrance rather than sending every
    // agent to the first authored shelter. Deterministic tie uses author order;
    // failed attempts rotate alternatives. Successful plans reset the rotation.
    if(dynamic)candidates.sort((p,q)=>Math.abs(p.x-x)+Math.abs(p.y-y)-Math.abs(q.x-x)-Math.abs(q.y-y));
    const target=candidates.length?candidates[a.target++%candidates.length]:undefined;
    const path=target?findPath({x,y},target,{width:this.width,height:this.height,maxVisited:512,isBlocked:(px,py)=>(px!==x||py!==y)&&occupied(px,py),
      costAt:(px,py)=>{
       const impact=this.surfaceAt(px,py)!;
       // Relative walking cost from the same authoritative state used by
       // movement. Risk and speed are game-tuned, not a human safety model.
       const risk=Math.max(impact.disaster.hazard,clamp(impact.water.depth/.3));
       return (1+2*risk)/Math.max(.15,Math.min(1,impact.speedFactor));
      }}):null;
    // Route from exact rounded cell to maintain collision consistency.
    if(path){a.route=path.slice(a.x===x&&a.y===y?1:0);a.state="evacuating";if(dynamic)a.target=0;a.bodyWait=0;}
    else{a.state="stranded";a.retry=this.director.elapsedSeconds+1;}
   }
   const goal=a.route[0];
   if(goal){
    a.state="evacuating";
    // A hazard can appear under an agent after route planning. Allow it to
    // escape its current cell, but recheck all newly entered cells.
    const speed=2.5*Math.max(.15,local.speedFactor);
    const dynamicMove=dynamic
      ?moveDynamicVolumeTowardsOnGrid(dynamic,a.id,goal,speed,DISASTER_STEP,{
        isBlocked:(px,py)=>this.blocked(px,py),
        // Allow leaving an already intersecting environmental hazard, never geometry.
        canEscapeStart:(px,py)=>!this.staticBlocked(px,py)
      })
      :null;
    const move=dynamicMove??moveTowardsOnGrid(a,goal,speed,DISASTER_STEP,{isBlocked:(px,py)=>this.blocked(px,py),allowBlockedStart:true});
    a.x=move.position.x;a.y=move.position.y;
    const contact=dynamicMove?.dynamic??null;
    if(contact?.kind==="blocked")this.bodyConflicts++;
    else if(contact?.kind==="budget")this.bodyBudgetRejects++;
    if(move.sweep.kind!=="clear"||contact?.kind==="budget"){a.route=[];a.retry=this.director.elapsedSeconds;a.bodyWait=0;}
    else if(contact?.kind==="blocked"){
     // Wait briefly for the preceding body before discarding a valid path.
     // A persistent jam invalidates the route and permits bounded replanning.
     if(++a.bodyWait>=4){a.route=[];a.retry=this.director.elapsedSeconds;a.bodyWait=0;}
    }else{
     a.bodyWait=0;
     if(a.x===goal.x&&a.y===goal.y){
      a.route.shift();
     if(dynamic&&!a.route.length&&this.safeShelter(a.x,a.y)){
      a.state="sheltered";a.insideShelter=true;
     }
     }
    }
   }
  }
  if(n)this.cursor=(this.cursor+(dynamic?1:2))%n;
  this.director.flushNotifications();
 }
 /** Explicit post-event repair; never repairs an actively damaged structure. */
 recover(seconds:number):void{
  if(!Number.isFinite(seconds)||seconds<0||seconds>60)throw new RangeError("Invalid recovery interval");
  this.director.recover(seconds);
  for(const b of this.structures){
   let safe=true;for(let y=b.y;y<b.y+b.height;y++)for(let x=b.x;x<b.x+b.width;x++){const d=this.director.cell(x,y)!;if(d.damageRate>.001||d.fire>.1||this.depth[y*this.width+x]!>.1)safe=false;}
   if(safe)b.health=clamp(b.health+seconds*.015);
  }
 }
}
