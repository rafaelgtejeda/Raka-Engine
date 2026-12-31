import {FixedStepClock} from "../../core/src/index";
import {World} from "../../ecs/src/index";
export type System=(world:World,dt:number)=>void;
export interface RuntimeOptions {
 readonly step?:number;
 readonly maxSteps?:number;
 readonly maxSystems?:number;
}
interface SystemEntry { readonly system:System; readonly priority:number }

/** Serial deterministic scheduler. Lower priority numbers run first; equal
 * priorities preserve registration order. Systems share the authoritative ECS. */
export class Runtime {
 readonly world=new World();
 private readonly clock:FixedStepClock;
 private readonly maxSystems:number;
 private systems=new Map<System,SystemEntry>();
 private ordered:readonly SystemEntry[]|null=null;
 private running=false;
 private advancing=false;

 constructor(options:RuntimeOptions={}){
  this.clock=new FixedStepClock(options.step,options.maxSteps);
  this.maxSystems=options.maxSystems??4096;
  if(!Number.isSafeInteger(this.maxSystems)||this.maxSystems<1||this.maxSystems>65536)throw new RangeError("Invalid runtime system budget");
 }
 get isRunning():boolean{return this.running;}
 get systemCount():number{return this.systems.size;}

 /** The same function may be registered again at the same priority (deduped).
  * Changes during a tick take effect on the next fixed step, never mid-step. */
 addSystem(system:System,priority=0):()=>void{
  if(typeof system!=="function"||!Number.isSafeInteger(priority))throw new RangeError("Invalid runtime system");
  let entry=this.systems.get(system);
  if(entry){
   if(entry.priority!==priority)throw new Error("System already registered at another priority");
  }else{
   if(this.systems.size>=this.maxSystems)throw new RangeError("Runtime system budget exceeded");
   entry={system,priority};
   this.systems.set(system,entry);this.ordered=null;
  }
  const owned=entry;
  return ()=>{
   if(this.systems.get(system)!==owned)return;
   this.systems.delete(system);this.ordered=null;
  };
 }
 private schedule():readonly SystemEntry[]{
  // Stable sort; the Map insertion order is the tie breaker.
  return this.ordered??(this.ordered=[...this.systems.values()].sort((a,b)=>a.priority-b.priority));
 }
 start():void{
  if(this.running)return;
  if(this.advancing)throw new Error("Cannot restart runtime during tick");
  this.clock.reset();this.running=true;
 }
 /** Stop after the current step's registration snapshot completes. */
 stop():void{this.running=false;this.clock.reset();}
 tick(seconds:number):number{
  if(this.advancing)throw new Error("Recursive runtime tick");
  if(!this.running)return 0;
  this.advancing=true;
  try{
   return this.clock.advance(seconds,dt=>{
    for(const {system} of this.schedule())system(this.world,dt);
   });
  }catch(error){
   // Critical system failure is not an observer failure: stop and propagate.
   // The runtime does not provide transactional rollback of component writes.
   this.stop();throw error;
  }finally{this.advancing=false;}
 }
}
