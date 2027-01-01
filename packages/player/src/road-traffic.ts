import {Component,World,type Entity} from "../../ecs/src/index";
import {DynamicBodyIndex,canOccupyGridVolume,type DynamicBody,type GridVolume} from "../../physics/src/index";
import {moveDynamicVolumeTowardsOnGrid} from "../../movement/src/index";
import {VehicleCatalog,validateVehicleLoad,brakingSpeed,approachSpeed,type RoadVehicleClass,type VehicleLoad} from "../../vehicle/src/index";
import type {RoadNetwork,RoadAxis} from "../../world/src/index";
import type {WaterCellState} from "../../water/src/index";
import {surfaceMovementFactor,surfaceRoadCondition} from "./surface-climate";

export interface RoadLaneSpec {
 readonly id:string;readonly from:{x:number;y:number};readonly to:{x:number;y:number};
 /** Signed offset across a raster tile; author explicitly chooses lane direction. */
 readonly offsetMeters:number;readonly widthMeters:number;readonly limitKmh:number;
}
export interface TrafficEnvironment {
 waterAt?(x:number,y:number):WaterCellState|undefined;
 blocked?(x:number,y:number):boolean;
 /** Stationary external actor snapshot for this tick, in global tile coords.
  * The caller must not advance these bodies concurrently with traffic. */
 externalBodies?():readonly DynamicBody[];
}
export interface TrafficRules {readonly stopSeconds:number;readonly stopMarginMeters:number;readonly floodClosureMeters:number}
export interface VehicleSpawn extends VehicleLoad {readonly id:string;readonly classId:string;readonly laneId:string;readonly distanceMeters:number}
export type TrafficReason="moving"|"signal"|"stop"|"crosswalk"|"intersection"|"queue"|"closure"|"collision"|"exit";
export interface RoadVehicleState extends VehicleSpawn {
 readonly speedMps:number;readonly reason:TrafficReason;readonly arrived:boolean;readonly grip:number;
 readonly verticalAcceleration:number;readonly hardStops:number;
}
export interface RoadVehicleView extends RoadVehicleState {readonly x:number;readonly y:number;readonly volume:GridVolume;readonly kind:RoadVehicleClass["kind"]}
interface LaneCell {x:number;y:number;distance:number;gate:boolean;crosswalk:boolean;stop:boolean;signal:boolean;limit:number|null;roughnessLimit:number|null}
interface Lane {spec:RoadLaneSpec;axis:RoadAxis;sign:1|-1;length:number;cells:LaneCell[]}
interface Internal extends RoadVehicleState {waitKey:string;waitSeconds:number}
const defaults:TrafficRules={stopSeconds:1,stopMarginMeters:.25,floodClosureMeters:.3};
const finite=(v:number,lo:number,hi:number)=>Number.isFinite(v)&&v>=lo&&v<=hi;
const stable=(a:string,b:string)=>a<b?-1:a>b?1:0;
const key=(x:number,y:number)=>x+":"+y;
const EPS=1e-7;
const MAX_VEHICLES=128,MAX_LANE_CELLS=4096;

/** Straight authored ground lanes over the existing RoadNetwork.
 * One owner of the ECS component and the fixed tick. Reads, never advances,
 * climate, hydrology or signal clocks. No inferred turns or lane changes. */
export class RoadTrafficSession {
 readonly world:World;
 private readonly state=new Component<Internal>();
 private readonly lanes=new Map<string,Lane>();
 private readonly byId=new Map<string,Entity>();
 private readonly rules:TrafficRules;
 private cursor=0;
 private stepping=false;
 private disposed=false;
 constructor(readonly roads:RoadNetwork,readonly catalog:VehicleCatalog,laneSpecs:readonly RoadLaneSpec[],
   private readonly environment:TrafficEnvironment={},rules:Partial<TrafficRules>={},world=new World()){
  this.world=world;this.rules={...defaults,...rules};
  if(!finite(this.rules.stopSeconds,.1,10)||!finite(this.rules.stopMarginMeters,.05,5)||!finite(this.rules.floodClosureMeters,.05,2)||
     !Array.isArray(laneSpecs)||!laneSpecs.length||laneSpecs.length>128)throw new RangeError("Invalid traffic configuration");
  let work=0;
  for(const raw of laneSpecs){
   if(!raw||typeof raw.id!=="string"||!raw.id.trim()||raw.id.length>64||this.lanes.has(raw.id)||
      ![raw.from?.x,raw.from?.y,raw.to?.x,raw.to?.y].every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=1e7)||
      !finite(raw.widthMeters,.5,roads.metersPerTile)||!finite(raw.limitKmh,5,130)||
      !finite(Math.abs(raw.offsetMeters),0,(roads.metersPerTile-raw.widthMeters)/2))throw new RangeError("Invalid lane");
   const dx=raw.to.x-raw.from.x,dy=raw.to.y-raw.from.y;
   if((dx===0)===(dy===0))throw new RangeError("Lane must be straight and nonempty");
   const axis=dx!==0?"x":"y",sign=(dx+dy>0?1:-1) as 1|-1,count=Math.abs(dx+dy)+1;
   work+=count;if(count>256||work>MAX_LANE_CELLS)throw new RangeError("Lane cell budget exceeded");
   const spec=Object.freeze({...raw,from:Object.freeze({...raw.from}),to:Object.freeze({...raw.to})});
   const cells:LaneCell[]=[];
   for(let i=0;i<count;i++){
    const x=spec.from.x+(axis==="x"?sign*i:0),y=spec.from.y+(axis==="y"?sign*i:0);
    if(!roads.cellAt(x,y))throw new RangeError("Lane leaves authored road");
    const f=roads.infrastructure.sample(x,y,axis),links=roads.connectionsAt(x,y)!;
    const junction=[links.west,links.east,links.north,links.south].filter(Boolean).length>=3;
    cells.push({x,y,distance:i*roads.metersPerTile,gate:junction||f.signal!==null||f.stopRequired||f.yieldRequired||f.crosswalk,
      crosswalk:f.crosswalk,stop:f.stopRequired,signal:f.signal!==null,limit:f.speedLimitKmh,roughnessLimit:f.curvature===0?null:Math.abs(f.curvature)});
   }
   const lane:Lane={spec,axis,sign,length:(count-1)*roads.metersPerTile,cells};
   // Parallel corridors must not overlap laterally when their longitudinal
   // extents intersect (perpendicular corridors meet at authored junctions).
   for(const other of this.lanes.values())if(other.axis===axis){
    const u=axis==="x"?"y":"x",v=axis==="x"?"x":"y";
    const lateral=Math.abs((spec.from[u]-other.spec.from[u])*roads.metersPerTile+spec.offsetMeters-other.spec.offsetMeters);
    const overlaps=Math.max(Math.min(spec.from[v],spec.to[v]),Math.min(other.spec.from[v],other.spec.to[v]))<=Math.min(Math.max(spec.from[v],spec.to[v]),Math.max(other.spec.from[v],other.spec.to[v]));
    if(overlaps&&lateral<(spec.widthMeters+other.spec.widthMeters)/2-EPS)throw new RangeError("Overlapping lane corridors");
   }
   this.lanes.set(spec.id,lane);
  }
 }
 private lane(id:string):Lane{const l=this.lanes.get(id);if(!l)throw new RangeError("Unknown lane");return l;}
 private pose(l:Lane,d:number){const m=this.roads.metersPerTile;return {x:l.spec.from.x+(l.axis==="x"?l.sign*d:l.spec.offsetMeters)/m,y:l.spec.from.y+(l.axis==="y"?l.sign*d:l.spec.offsetMeters)/m};}
 private volume(l:Lane,c:RoadVehicleClass):GridVolume{const m=2*this.roads.metersPerTile;return {halfWidth:(l.axis==="x"?c.length:c.width)/m,halfDepth:(l.axis==="y"?c.length:c.width)/m,bottom:0,top:c.height};}
 private body(s:RoadVehicleState):DynamicBody{const l=this.lane(s.laneId),c=this.catalog.get(s.classId);return {id:"vehicle:"+s.id,position:this.pose(l,s.distanceMeters),volume:this.volume(l,c)};}
 private prune():void{for(const [id,e] of this.byId)if(!this.world.isAlive(e))this.byId.delete(id);}
 private snapshot():Internal[]{return [...this.byId.values()].map(e=>this.world.get(e,this.state)!).filter(s=>!!s);}
 private external():DynamicBody[]{const raw=this.environment.externalBodies?.()??[];if(!Array.isArray(raw)||raw.length>128)throw new RangeError("External body budget exceeded");return raw.map(b=>({...b,id:"external:"+b.id}));}
 private closed(x:number,y:number):boolean{return !this.roads.cellAt(x,y)||!!this.environment.blocked?.(x,y)||(this.environment.waterAt?.(x,y)?.depth??0)>=this.rules.floodClosureMeters;}
 private stopAt(cell:LaneCell,c:RoadVehicleClass){return cell.distance-this.roads.metersPerTile/2-c.length/2-this.rules.stopMarginMeters;}
 private exitAt(cell:LaneCell,c:RoadVehicleClass){return cell.distance+this.roads.metersPerTile/2+c.length/2;}
 /** Work backwards from the first closure. If the rear cannot clear a
  * gate, its stop line becomes the new boundary for the previous gate.
  * Never pull a committed vehicle back across a line. */
 private closureStop(l:Lane,c:RoadVehicleClass,s:number,blockedIndex:number):number{
  let stop=this.stopAt(l.cells[blockedIndex]!,c);
  for(let i=blockedIndex-1;i>=0;i--){
   const cell=l.cells[i]!;
   if(this.exitAt(cell,c)<=stop+EPS)break;
   if(!cell.gate)continue;
   const line=this.stopAt(cell,c);
   if(s>line+EPS)break;
   stop=line;
  }
  return stop;
 }
 spawn(spec:VehicleSpawn):Entity{
  if(this.stepping||this.disposed)throw new Error("Traffic lifecycle unavailable");this.prune();
  if(!spec||typeof spec.id!=="string"||!spec.id.trim()||spec.id.length>96||this.byId.has(spec.id)||this.byId.size>=MAX_VEHICLES)throw new RangeError("Invalid vehicle spawn");
  const l=this.lane(spec.laneId),c=this.catalog.get(spec.classId);validateVehicleLoad(c,spec);
  if(c.width>l.spec.widthMeters||!finite(spec.distanceMeters,0,l.length-EPS))throw new RangeError("Vehicle does not fit lane");
  if(l.cells.some(cell=>cell.gate&&(this.stopAt(cell,c)<0||this.exitAt(cell,c)>l.length)))throw new RangeError("Lane entrance/exit too close to controlled crossing");
  // A spawn is an explicit entrance outside controlled intersections.
  if(l.cells.some(cell=>cell.gate&&spec.distanceMeters>this.stopAt(cell,c)&&spec.distanceMeters<this.exitAt(cell,c)))throw new RangeError("Spawn inside controlled crossing");
  const s:Internal={...spec,speedMps:0,reason:"moving",arrived:false,grip:1,verticalAcceleration:0,hardStops:0,waitKey:"",waitSeconds:0};
  const b=this.body(s),index=new DynamicBodyIndex([...this.snapshot().filter(a=>!a.arrived).map(a=>this.body(a)),...this.external()]);
  if(!canOccupyGridVolume(b.position,{volume:b.volume,isBlocked:(x,y)=>this.closed(x,y)})||index.tryAdd(b).kind!=="clear")throw new RangeError("Occupied/closed vehicle spawn");
  for(const a of this.snapshot())if(!a.arrived&&a.laneId===s.laneId){
   const other=this.catalog.get(a.classId),gap=(c.length+other.length)/2+(a.distanceMeters>s.distanceMeters?c.minGapMeters:other.minGapMeters);
   if(Math.abs(a.distanceMeters-s.distanceMeters)<gap-EPS)throw new RangeError("Vehicle spawn violates following gap");
  }
  const entity=this.world.create();this.world.set(entity,this.state,s);this.byId.set(s.id,entity);return entity;
 }
 despawn(id:string):void{if(this.stepping||this.disposed)throw new Error("Traffic lifecycle unavailable");const e=this.byId.get(id);if(e!==undefined){this.world.destroy(e);this.byId.delete(id);}}
 setLoad(id:string,load:VehicleLoad):void{
  if(this.stepping||this.disposed)throw new Error("Traffic lifecycle unavailable");
  const e=this.byId.get(id),s=e===undefined?undefined:this.world.get(e,this.state);if(!s||e===undefined)throw new RangeError("Unknown vehicle");
  validateVehicleLoad(this.catalog.get(s.classId),load);this.world.set(e,this.state,{...s,occupants:load.occupants,cargoKg:load.cargoKg});
 }
 dispose():void{
  if(this.stepping)throw new Error("Traffic lifecycle during tick");
  for(const e of this.byId.values())this.world.destroy(e);
  this.byId.clear();this.disposed=true;
 }
 vehicles():RoadVehicleView[]{return this.snapshot().map(({waitKey,waitSeconds,...s})=>{const b=this.body(s);return {...s,...b.position,volume:b.volume,kind:this.catalog.get(s.classId).kind};});}
 laneSpecs():readonly RoadLaneSpec[]{return [...this.lanes.values()].map(l=>l.spec);}
 /** Fixed dt up to .25 s. Front-to-back on a lane, rotating lane priority.
  * Commit only after all decisions. New red/closure may require a hard cap
  * (counted), never drive through a stop line just to preserve acceleration. */
 step(dt:number):void{
  if(!finite(dt,0,.25)||this.stepping||this.disposed)throw new RangeError("Invalid traffic tick");if(dt===0)return;
  this.stepping=true;try{this.prune();this.advance(dt);}finally{this.stepping=false;}
 }
 private advance(dt:number):void{
  const active=this.snapshot().filter(s=>!s.arrived),external=this.external();
  const index=new DynamicBodyIndex([...active.map(s=>this.body(s)),...external]),externalIndex=new DynamicBodyIndex(external),reservations=new Map<string,string>(),crosswalkCache=new Map<string,boolean>();
  const lanes=[...this.lanes.values()],groups=new Map<string,Internal[]>(),outputs:Internal[]=[];
  for(const s of active){
   const l=this.lane(s.laneId),c=this.catalog.get(s.classId),list=groups.get(l.spec.id)??[];list.push(s);groups.set(l.spec.id,list);
   for(const p of l.cells)if(p.gate&&s.distanceMeters>this.stopAt(p,c)+EPS&&s.distanceMeters<this.exitAt(p,c)-EPS){
    const k=key(p.x,p.y);if(reservations.has(k)&&reservations.get(k)!==s.id)throw new Error("Conflicting initial intersection reservation");reservations.set(k,s.id);
   }
  }
  const closedCache=new Map<string,boolean>();
  const closed=(x:number,y:number)=>{const k=key(x,y);if(!closedCache.has(k))closedCache.set(k,this.closed(x,y));return closedCache.get(k)!;};
  for(let j=0;j<lanes.length;j++){
   const l=lanes[(j+this.cursor)%lanes.length]!,m=this.roads.metersPerTile;
   const queue=(groups.get(l.spec.id)??[]).sort((a,b)=>b.distanceMeters-a.distanceMeters||stable(a.id,b.id));
   let leader:Internal|undefined;
   for(const old of queue){
    const c=this.catalog.get(old.classId),s=old.distanceMeters,pose=this.pose(l,s),x=Math.round(pose.x),y=Math.round(pose.y);
    const road=this.roads.cellAt(x,y)!,water=this.environment.waterAt?.(x,y),condition=this.roads.condition(road.roadId)!;
    const grip=Math.max(.05,surfaceRoadCondition(condition,water).grip),brake=c.brakeMps2*grip;
    let target=c.maxSpeedMps*surfaceMovementFactor(water,condition),maxDistance=l.length,reason:TrafficReason="moving",limit=l.spec.limitKmh/3.6;
    let waitKey=old.waitKey,waitSeconds=old.waitSeconds;
    const cap=(d:number,why:TrafficReason,speed=0)=>{
     const bound=Math.max(s,d);if(bound<maxDistance){maxDistance=bound;reason=why;}
     target=Math.min(target,brakingSpeed(speed,brake,Math.max(0,bound-s)));
    };
    let foundClosure=false;
    for(let i=0;i<l.cells.length;i++){
     const p=l.cells[i]!;
     if(p.limit!==null){
      if(p.distance<=s+EPS)limit=p.limit/3.6;
      else target=Math.min(target,brakingSpeed(p.limit/3.6,brake,Math.max(0,p.distance-s-old.speedMps*dt-.5*c.accelerationMps2*dt*dt)));
     }
     if(p.roughnessLimit!==null&&p.distance+m/2>=s)target=Math.min(target,brakingSpeed(Math.sqrt(c.maxVerticalAcceleration/p.roughnessLimit),brake,Math.max(0,p.distance-m/2-s)));
     // Closures stop the front before entering the blocked cell; if a
     // hazard appears underneath, remain stationary until reopened.
     if(!foundClosure&&this.exitAt(p,c)>=s&&closed(p.x,p.y)){
      foundClosure=true;
      cap(this.closureStop(l,c,s,i),"closure");
     }
     if(!p.gate)continue;
     const line=this.stopAt(p,c);
     if(s>line+EPS||this.exitAt(p,c)<=s)continue; // already committed or passed
     const k=key(p.x,p.y);
     if(p.stop&&Math.abs(s-line)<=EPS&&old.speedMps<=EPS){if(waitKey!==k){waitKey=k;waitSeconds=0;}waitSeconds+=dt;}
     const held=reservations.get(k);
     const crossingKey=k+":"+c.height;
     if(p.crosswalk&&!crosswalkCache.has(crossingKey))crosswalkCache.set(crossingKey,!externalIndex.canOccupy({id:"crossing-query",position:{x:p.x,y:p.y},volume:{halfWidth:.5,halfDepth:.5,bottom:0,top:c.height}}));
     const pedestrian=p.crosswalk&&crosswalkCache.get(crossingKey);
     const occupiedExit=leader&&leader.distanceMeters-this.catalog.get(leader.classId).length/2<this.exitAt(p,c)+c.minGapMeters;
     if(p.signal&&this.roads.infrastructure.signalAt(p.x,p.y,l.axis)!=="green")cap(line,"signal");
     else if(p.stop&&(waitKey!==k||waitSeconds+EPS<this.rules.stopSeconds))cap(line,"stop");
     else if(pedestrian)cap(line,"crosswalk");
     else if((held&&held!==old.id)||occupiedExit)cap(line,"intersection");
    }
    target=Math.min(target,limit,brakingSpeed(0,brake,Math.max(0,l.length-s)));
    if(leader){
     const front=leader.distanceMeters-(c.length+this.catalog.get(leader.classId).length)/2-c.minGapMeters;
     cap(front,"queue",leader.speedMps);
     target=Math.min(target,brakingSpeed(leader.speedMps,brake,Math.max(0,front-s-old.speedMps*c.headwaySeconds)));
    }
    const speed=approachSpeed(old.speedMps,target,c.accelerationMps2*grip,brake,dt);
    const raw=s+(old.speedMps+speed)*dt/2,candidate=Math.min(raw,maxDistance);
    const delta=Math.max(0,candidate-s);
    const move=moveDynamicVolumeTowardsOnGrid(index,"vehicle:"+old.id,this.pose(l,s+delta),delta/m/dt+1e-9,dt,{isBlocked:closed});
    const accepted=move.sweep.kind==="clear"&&move.dynamic.kind==="clear";
    const distance=accepted?s+delta:s,arrived=distance>=l.length-EPS;
    let hard=(!accepted&&old.speedMps>EPS)||(candidate<raw-EPS&&speed>EPS);
    let newSpeed=arrived||!accepted?0:candidate<raw-EPS?Math.min(speed,delta/dt):speed;
    // A discrete tick crossing a sign must publish a speed no greater than
    // the new zone. The predictive envelope normally avoids this last cap.
    let finalLimit=l.spec.limitKmh/3.6;
    for(const p of l.cells)if(p.limit!==null&&p.distance<=distance+EPS)finalLimit=p.limit/3.6;
    if(newSpeed-finalLimit>brake*dt+EPS)hard=true;
    newSpeed=Math.min(newSpeed,finalLimit);
    const at=this.pose(l,distance),cx=Math.round(at.x),cy=Math.round(at.y),offset=(l.axis==="x"?at.x-cx:at.y-cy)*m;
    const fixture=this.roads.infrastructure.sample(cx,cy,l.axis,Math.max(-m/2,Math.min(m/2,offset)));
    const next:Internal={...old,distanceMeters:arrived?l.length:distance,speedMps:newSpeed,arrived,
      reason:arrived?"exit":!accepted?(move.sweep.kind==="clear"?"collision":"closure"):reason,grip,
      verticalAcceleration:fixture.curvature*newSpeed*newSpeed,hardStops:old.hardStops+(hard?1:0),waitKey,waitSeconds};
    // Hold any newly traversed zone for the entire tick, including a fast
    // traversal whose endpoints lie outside it. Other lanes cannot enter.
    for(const p of l.cells)if(p.gate&&s<=this.exitAt(p,c)&&distance>this.stopAt(p,c)+EPS)reservations.set(key(p.x,p.y),old.id);
    outputs.push(next);leader=next;
   }
  }
  for(const s of outputs)this.world.set(this.byId.get(s.id)!,this.state,s);
  this.cursor=(this.cursor+1)%lanes.length;
 }
}
