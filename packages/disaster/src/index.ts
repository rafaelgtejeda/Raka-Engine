import {EventBus} from "../../events/src/index";
export const DISASTER_KINDS=["flood","tsunami","tornado","hurricane","earthquake","volcano","wildfire","landslide","drought","blizzard","hail"] as const;
export type DisasterKind=typeof DISASTER_KINDS[number];
export const DISASTER_STEP=.25,MAX_EVENTS=8,MAX_CELLS=4096;
const clamp=(v:number,min=0,max=1)=>Math.max(min,Math.min(max,v));
const range=(v:unknown,min:number,max:number):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
export interface DisasterSpec{kind:DisasterKind;x:number;y:number;radius:number;intensity:number;duration:number;delay?:number;cascade?:boolean}
export interface DisasterPlan{format:"raka-disaster-plan";version:1;events:DisasterSpec[]}
export function validateDisasterPlan(raw:unknown,width:number,height:number):DisasterPlan{
 if(!raw||typeof raw!=="object"||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<2||height<2||width>64||height>64)throw new RangeError("Invalid disaster plan");
 const obj=raw as Partial<DisasterPlan>;
 if(obj.format!=="raka-disaster-plan"||obj.version!==1||!Array.isArray(obj.events)||obj.events.length<1||obj.events.length>MAX_EVENTS)throw new RangeError("Invalid disaster plan");
 const events=obj.events.map(spec=>{
  if(!spec||!DISASTER_KINDS.includes(spec.kind)||!Number.isSafeInteger(spec.x)||!Number.isSafeInteger(spec.y)||!range(spec.x,0,width-1)||!range(spec.y,0,height-1)||!range(spec.radius,1,64)||!range(spec.intensity,0,1)||!range(spec.duration,.25,600)||!range(spec.delay??0,0,3600)||(spec.cascade!==undefined&&typeof spec.cascade!=="boolean"))throw new RangeError("Invalid disaster event");
  return {kind:spec.kind,x:spec.x,y:spec.y,radius:spec.radius,intensity:spec.intensity,duration:spec.duration,delay:spec.delay??0,cascade:spec.cascade??true};
 });
 return {format:"raka-disaster-plan",version:1,events};
}
export interface DisasterTerrainCell{elevation:number;fuel:number;sea:boolean}
export interface DisasterClimate{rain:number;sun:number;temperatureC:number;wind:number;smoke:number;snow:number;hail:number;shake:number}
export interface DisasterCell{hazard:number;wind:number;shake:number;heat:number;fire:number;lava:number;debris:number;ice:number;damageRate:number;fuel:number}
export interface DisasterEvent extends DisasterSpec{id:number;start:number;end:number;parent?:number}
interface DisasterEvents{started:Readonly<DisasterEvent>;ended:Readonly<DisasterEvent>;chained:Readonly<DisasterEvent>}
type DisasterNotice={key:keyof DisasterEvents;event:DisasterEvent};
const clearClimate=():DisasterClimate=>({rain:0,sun:1,temperatureC:24,wind:0,smoke:0,snow:0,hail:0,shake:0});

/** Game-oriented, deterministic field solver. One quarter-second tick,
 * at most 8 scheduled/active events and 4096 cells. Persistent effects use
 * reusable arrays; no particles or per-tile physics bodies are simulated. */
export class DisasterDirector{
 readonly events=new EventBus<DisasterEvents>();
 private tick=0;private nextId=1;
 private notices:DisasterNotice[]=[];
 private dispatching=false;
 private notificationFailures=0;
 private lastNotificationFailure:{id:number;notice:keyof DisasterEvents;message:string}|null=null;
 private queue:DisasterEvent[]=[];
 private readonly terrain:readonly DisasterTerrainCell[];
 private readonly hazard:Float64Array;private readonly wind:Float64Array;
 private readonly shake:Float64Array;private readonly heat:Float64Array;
 private readonly damage:Float64Array;private readonly exchange:Float64Array;
 private readonly fire:Float64Array;private readonly nextFire:Float64Array;
 private readonly lava:Float64Array;private readonly nextLava:Float64Array;
 private readonly debris:Float64Array;private readonly ice:Float64Array;
 private readonly fuel:Float64Array;
 private weather=clearClimate();
 constructor(readonly width:number,readonly height:number,terrain:readonly DisasterTerrainCell[]){
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<2||height<2||width>64||height>64||width*height>MAX_CELLS||!Array.isArray(terrain)||terrain.length!==width*height||terrain.some(c=>!c||!range(c.elevation,-100,100)||!range(c.fuel,0,1)||typeof c.sea!=="boolean"))throw new RangeError("Invalid disaster terrain");
  this.terrain=terrain.map(c=>({...c}));const n=terrain.length,a=()=>new Float64Array(n);
  this.hazard=a();this.wind=a();this.shake=a();this.heat=a();this.damage=a();this.exchange=a();this.fire=a();this.nextFire=a();this.debris=a();this.ice=a();this.lava=a();this.nextLava=a();this.fuel=Float64Array.from(terrain,c=>c.fuel);
 }
 get elapsedSeconds(){return this.tick*DISASTER_STEP;}
 get pendingCount(){return this.queue.length;}
 climate():DisasterClimate{return {...this.weather};}
 active():DisasterEvent[]{return this.queue.filter(e=>e.start<=this.elapsedSeconds&&e.end>this.elapsedSeconds).map(e=>({...e}));}
 private index(x:number,y:number):number{return Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&x<this.width&&y>=0&&y<this.height?y*this.width+x:-1;}
 cell(x:number,y:number):DisasterCell|undefined{
  const i=this.index(x,y);if(i<0)return;
  return {hazard:this.hazard[i]!,wind:this.wind[i]!,shake:this.shake[i]!,heat:this.heat[i]!,fire:this.fire[i]!,lava:this.lava[i]!,debris:this.debris[i]!,ice:this.ice[i]!,damageRate:this.damage[i]!,fuel:this.fuel[i]!};
 }
 schedule(spec:DisasterSpec):number{return this.enqueue(spec).id;}
 schedulePlan(raw:unknown):number[]{
  const plan=validateDisasterPlan(raw,this.width,this.height);
  if(this.queue.length+plan.events.length>MAX_EVENTS||!Number.isSafeInteger(this.nextId+plan.events.length))throw new RangeError("Disaster event budget exceeded");
  return plan.events.map(e=>this.enqueue(e).id);
 }
 /** Atomic scheduling; elapsed times are quantized up to the next fixed tick. */
 private enqueue(spec:DisasterSpec,parent?:number):DisasterEvent{
  spec=validateDisasterPlan({format:"raka-disaster-plan",version:1,events:[spec]},this.width,this.height).events[0]!;
  if(this.queue.length>=MAX_EVENTS||!Number.isSafeInteger(this.nextId))throw new RangeError("Disaster event budget exceeded");
  const start=(this.tick+Math.ceil((spec.delay??0)/DISASTER_STEP))*DISASTER_STEP;
  const event:DisasterEvent={kind:spec.kind,x:spec.x,y:spec.y,radius:spec.radius,intensity:spec.intensity,duration:spec.duration,cascade:spec.cascade??true,id:this.nextId++,start,end:start+Math.ceil(spec.duration/DISASTER_STEP)*DISASTER_STEP,...(parent===undefined?{}:{parent})};
  this.queue.push(event);return event;
 }
 /** Shared vegetation owns biomass; the director consumes its working fuel
  * between ecology ticks. The adapter feeds back the remaining amount. */
 setVegetationFuel(fuel:Float64Array):void{
  if(!(fuel instanceof Float64Array)||fuel.length!==this.fuel.length||!fuel.every(v=>range(v,0,1)))throw new RangeError("Invalid vegetation fuel");
  this.fuel.set(fuel);
 }
 writeVegetationImpact(target:{fuel:Float64Array;fire:Float64Array;heat:Float64Array;wind:Float64Array}):void{
  const fields=[target.fuel,target.fire,target.heat,target.wind];
  if(fields.some(a=>!(a instanceof Float64Array)||a.length!==this.fuel.length))throw new RangeError("Invalid vegetation impact buffers");
  target.fuel.set(this.fuel);target.fire.set(this.fire);target.heat.set(this.heat);target.wind.set(this.wind);
 }
 /** A detached exchange field; caller owns the shared hydraulic simulation. */
 writeWaterExchange(target:Float64Array):void{if(target.length!==this.exchange.length)throw new RangeError("Invalid exchange buffer");target.set(this.exchange);}
 /** Physical depth input is the same grid used by RAKA Water; no duplicate water calculation. */
 step(depth:Float64Array,notificationMode:"immediate"|"deferred"="immediate"):void{
  if(this.dispatching||this.notices.length)throw new Error("Disaster notifications must finish before next tick");
  if(notificationMode!=="immediate"&&notificationMode!=="deferred")throw new RangeError("Invalid notification mode");
  if(!(depth instanceof Float64Array)||depth.length!==this.terrain.length||!depth.every(d=>range(d,0,20)))throw new RangeError("Invalid disaster depth field");
  const time=this.elapsedSeconds,dt=DISASTER_STEP,n=this.terrain.length,w=this.width;
  this.hazard.fill(0);this.wind.fill(0);this.shake.fill(0);this.heat.fill(0);this.damage.fill(0);this.exchange.fill(0);
  const climate=clearClimate(),notices:DisasterNotice[]=[];
  // Only events with positive overlap in this tick contribute. New chain
  // events are queued for a future tick, never recursively evaluated.
  for(const e of this.queue){
   if(e.start>time||e.end<=time)continue;
   if(e.start===time)notices.push({key:"started",event:{...e}});
   const progress=clamp((time+dt-e.start)/(e.end-e.start));
   const strength=e.intensity*Math.min(1,.35+progress*5,(1-progress)*5+.25);
   this.apply(e,strength,progress,climate);
   if(e.end===time+dt)notices.push({key:"ended",event:{...e}});
  }
  // Hot material follows the lowest adjacent surface. One signed transfer
  // per donor per tick; cooling leaves persistent obstruction. Unlike water,
  // this normalized lava field is a gameplay approximation, not a volume ledger.
  this.nextLava.set(this.lava);
  for(let i=0;i<n;i++){
   const amount=this.lava[i]!;if(amount<.0001)continue;
   const x=i%w,head=this.terrain[i]!.elevation+amount;let to=i,low=head;
   if(x>0&&this.terrain[i-1]!.elevation+this.lava[i-1]!<low){to=i-1;low=this.terrain[to]!.elevation+this.lava[to]!;}
   if(x+1<w&&this.terrain[i+1]!.elevation+this.lava[i+1]!<low){to=i+1;low=this.terrain[to]!.elevation+this.lava[to]!;}
   if(i>=w&&this.terrain[i-w]!.elevation+this.lava[i-w]!<low){to=i-w;low=this.terrain[to]!.elevation+this.lava[to]!;}
   if(i+w<n&&this.terrain[i+w]!.elevation+this.lava[i+w]!<low){to=i+w;low=this.terrain[to]!.elevation+this.lava[to]!;}
   if(to!==i){const moved=Math.min(amount*.2,(head-low)*dt*.18);this.nextLava[i]=this.nextLava[i]!-moved;this.nextLava[to]=this.nextLava[to]!+moved;}
  }
  for(let i=0;i<n;i++){
   const before=Math.max(0,this.nextLava[i]!),cooled=Math.min(before,before*dt*(.035+clamp(depth[i]!/.1)*.35));
   const after=before-cooled;
   this.lava[i]=clamp(after);this.debris[i]=clamp(this.debris[i]!+cooled+Math.max(0,after-1));
   this.heat[i]=Math.max(this.heat[i]!,this.lava[i]!);
   this.hazard[i]=Math.max(this.hazard[i]!,this.lava[i]!);
   this.damage[i]=clamp(this.damage[i]!+this.lava[i]!*.075,0,.2);
  }
  // Fire spread reads only the previous tick; water suppresses ignition.
  for(let i=0;i<n;i++){
   const x=i%w,own=this.fire[i]!, fuel=this.fuel[i]!;
   const nearby=Math.max(x>0?this.fire[i-1]!:0,x+1<w?this.fire[i+1]!:0,i>=w?this.fire[i-w]!:0,i+w<n?this.fire[i+w]!:0);
   const wet=clamp(depth[i]!/.08+climate.rain*.8);
   const ignition=Math.max(0,this.heat[i]!-.38)*fuel*.9;
   const spread=nearby>.24?nearby*fuel*(.12+this.wind[i]!*.16):0;
   const f=clamp(own+dt*(ignition+spread-(.075+wet*.9+(1-fuel)*.5)*own));
   this.nextFire[i]=fuel>.01?f*(1-wet*.12):0;
   this.fuel[i]=clamp(fuel-f*dt*.025);
   this.hazard[i]=Math.max(this.hazard[i]!,f,clamp(depth[i]!/.55),this.debris[i]!*.9,this.ice[i]!*.45);
   this.damage[i]=clamp(this.damage[i]!+f*.045+clamp(depth[i]!/.8)*.018,0,.2);
   if(climate.temperatureC>0)this.ice[i]=clamp(this.ice[i]!-dt*.006*(1+climate.sun));
   climate.smoke=Math.max(climate.smoke,f);
   this.exchange[i]=clamp(this.exchange[i]!,-.5,.5);
  }
  this.fire.set(this.nextFire);this.weather=climate;this.tick++;
  const started=notices.filter(n=>n.key==="started").map(n=>n.event);
  this.queue=this.queue.filter(e=>e.end>this.elapsedSeconds);
  for(const e of started)if(e.cascade&&e.intensity>=.7&&this.queue.length<MAX_EVENTS){
   const chained=this.chain(e);
   if(chained)notices.push({key:"chained",event:{...chained}});
  }
  this.notices=notices;
  if(notificationMode==="immediate")this.flushNotifications();
 }
 /** Consumers of an integrated world call this only once its entire tick
  * (water, weather, structures, agents) has committed. Listener failures
  * are observable and cannot interrupt a completed authoritative tick. */
 flushNotifications():void{
  if(this.dispatching)throw new Error("Recursive disaster notification dispatch");
  const notices=this.notices;this.notices=[];
  this.dispatching=true;
  try{
    for(const notice of notices){
      const result=this.events.emitIsolated(notice.key,Object.freeze({...notice.event}));
      if(result.failed){
        this.notificationFailures=Math.min(Number.MAX_SAFE_INTEGER,this.notificationFailures+result.failed);
        let message="Unknown listener error";
        try{message=String(result.errors[result.errors.length-1]).slice(0,256);}catch{/* non-stringifiable thrown value */}
        this.lastNotificationFailure={id:notice.event.id,notice:notice.key,message};
      }
    }
  }finally{this.dispatching=false;}
 }
 notificationDiagnostics(){return {failures:this.notificationFailures,last:this.lastNotificationFailure?{...this.lastNotificationFailure}:null};}

 private apply(e:DisasterEvent,s:number,progress:number,c:DisasterClimate){
  if(s<=0)return;const dt=DISASTER_STEP,w=this.width,h=this.height;
  if(e.kind==="flood"||e.kind==="hurricane"){c.rain=Math.max(c.rain,s);c.sun=Math.min(c.sun,1-s*.9);}
  if(e.kind==="hurricane"||e.kind==="tornado"||e.kind==="blizzard")c.wind=Math.max(c.wind,s);
  if(e.kind==="earthquake")c.shake=Math.max(c.shake,s);
  if(e.kind==="drought"){c.temperatureC=Math.max(c.temperatureC,24+18*s);}
  if(e.kind==="blizzard"||e.kind==="hail"){c.snow=Math.max(c.snow,e.kind==="blizzard"?s:s*.2);c.hail=Math.max(c.hail,e.kind==="hail"?s:0);c.temperatureC=Math.min(c.temperatureC,e.kind==="blizzard"?-12*s:2);c.sun=Math.min(c.sun,1-s);}
  const cx=e.kind==="tornado"?e.x+(progress-.5)*e.radius:e.x,cy=e.y;
  for(let y=Math.max(0,Math.floor(cy-e.radius));y<=Math.min(h-1,Math.ceil(cy+e.radius));y++)for(let x=Math.max(0,Math.floor(cx-e.radius));x<=Math.min(w-1,Math.ceil(cx+e.radius));x++){
   const i=y*w+x,falloff=1-Math.hypot(x-cx,y-cy)/e.radius;if(falloff<=0)continue;
   const strength=s*falloff,terrain=this.terrain[i]!;
   let hazard=0,damage=0;
   switch(e.kind){
    case "flood": this.exchange[i]=this.exchange[i]!+dt*.065*strength;hazard=strength*.45;break;
    case "tsunami": // Source at authored sea cells; gravity and banking are RAKA Water's responsibility.
     if(terrain.sea)this.exchange[i]=this.exchange[i]!+dt*.7*strength;
     hazard=strength*.2;break;
    case "hurricane":this.wind[i]=Math.max(this.wind[i]!,strength);if(terrain.sea)this.exchange[i]=this.exchange[i]!+dt*.15*strength;
     hazard=strength*.9;damage=strength*.045;break;
    case "tornado":this.wind[i]=Math.max(this.wind[i]!,strength);hazard=strength;damage=strength*.13;this.debris[i]=clamp(this.debris[i]!+dt*strength*.05);break;
    case "earthquake":this.shake[i]=Math.max(this.shake[i]!,strength);hazard=strength;damage=strength*.11;this.debris[i]=clamp(this.debris[i]!+dt*strength*.025);break;
    case "volcano":if(falloff>.72)this.lava[i]=clamp(this.lava[i]!+dt*.16*strength);this.heat[i]=Math.max(this.heat[i]!,strength);hazard=strength;damage=strength*.09;this.debris[i]=clamp(this.debris[i]!+dt*strength*.035);this.exchange[i]=this.exchange[i]!-dt*.025*strength;break;
    case "wildfire":this.heat[i]=Math.max(this.heat[i]!,strength);hazard=strength*.45;break;
    case "landslide":{const slope=this.slope(i);const slide=strength*clamp(slope/.35);hazard=slide;damage=slide*.12;this.debris[i]=clamp(this.debris[i]!+dt*slide*.1);break;}
    case "drought":this.exchange[i]=this.exchange[i]!-dt*.004*strength;hazard=strength*.15;break;
    case "blizzard":this.wind[i]=Math.max(this.wind[i]!,strength);this.ice[i]=clamp(this.ice[i]!+dt*strength*.045);hazard=strength*.65;break;
    case "hail":this.ice[i]=clamp(this.ice[i]!+dt*strength*.018);hazard=strength*.55;damage=strength*.028;break;
   }
   this.hazard[i]=Math.max(this.hazard[i]!,hazard);this.damage[i]=clamp(this.damage[i]!+damage,0,.2);
  }
 }
 private slope(i:number):number{const w=this.width,x=i%w,z=this.terrain[i]!.elevation;let max=0;if(x>0)max=Math.max(max,Math.abs(z-this.terrain[i-1]!.elevation));if(x+1<w)max=Math.max(max,Math.abs(z-this.terrain[i+1]!.elevation));if(i>=w)max=Math.max(max,Math.abs(z-this.terrain[i-w]!.elevation));if(i+w<this.terrain.length)max=Math.max(max,Math.abs(z-this.terrain[i+w]!.elevation));return max;}
 private chain(e:DisasterEvent):DisasterEvent|undefined{
  let kind:DisasterKind|undefined,x=e.x,y=e.y;
  if(e.kind==="hurricane")kind="flood";
  if(e.kind==="earthquake"){
   // Prefer a nearby sea source, otherwise a steep slope. No arbitrary
   // tsunami inland and no slide on flat terrain.
   let best=-1,distance=Infinity;
   for(let i=0;i<this.terrain.length;i++){const d=Math.hypot(i%this.width-e.x,Math.floor(i/this.width)-e.y);if(d<=e.radius&&d<distance&&this.terrain[i]!.sea){best=i;distance=d;}}
   if(best>=0){kind="tsunami";x=best%this.width;y=Math.floor(best/this.width);}
   else{let slope=.35;for(let i=0;i<this.terrain.length;i++){const d=Math.hypot(i%this.width-e.x,Math.floor(i/this.width)-e.y),s=this.slope(i);if(d<=e.radius&&s>slope){best=i;slope=s;}}if(best>=0){kind="landslide";x=best%this.width;y=Math.floor(best/this.width);}}
  }
  return kind?this.enqueue({kind,x,y,radius:Math.max(1,e.radius*.65),intensity:e.intensity*.75,duration:Math.max(2,e.duration*.6),delay:1,cascade:false},e.id):undefined;
 }
 /** Explicit recovery removes debris only where the immediate hazard has passed. */
 recover(seconds:number):void{if(!range(seconds,0,60))throw new RangeError("Invalid recovery interval");for(let i=0;i<this.debris.length;i++){if(this.hazard[i]!<=Math.max(.4,this.debris[i]!*.9)&&this.fire[i]!<.1&&this.wind[i]!<.25&&this.shake[i]!<.25&&this.heat[i]!<.25&&this.damage[i]!<.01)this.debris[i]=clamp(this.debris[i]!-seconds*.03);}}
}
