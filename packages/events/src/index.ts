export interface IsolatedDispatchResult {readonly delivered:number;readonly failed:number;readonly errors:readonly unknown[]}
/** Synchronous registration-order event delivery. Notifications are optional;
 * use emitIsolated for post-commit observation, emit for strict propagation.
 * This does not authorize subscribers to mutate authoritative domain state. */
export class EventBus<Events extends object> {
 private listeners=new Map<keyof Events,Set<(value:unknown)=>void>>();
 private isolatedDispatching=false;
 private subscriptions=0;
 constructor(readonly maxSubscriptions=4096){
  if(!Number.isSafeInteger(maxSubscriptions)||maxSubscriptions<1||maxSubscriptions>65536)throw new RangeError("Invalid subscription budget");
 }
 on<K extends keyof Events>(key:K,fn:(value:Events[K])=>void):()=>void {
  if(typeof fn!=="function"||this.subscriptions>=this.maxSubscriptions)throw new RangeError("Event subscription budget exceeded or invalid listener");
  const wrapped=(value:unknown)=>fn(value as Events[K]);let set=this.listeners.get(key);
  if(!set){set=new Set();this.listeners.set(key,set);}set.add(wrapped);this.subscriptions++;
  const owned=set;
  return ()=>{
   if(this.listeners.get(key)!==owned||!owned.delete(wrapped))return;
   this.subscriptions--;if(!owned.size)this.listeners.delete(key);
  };
 }
 /** Existing strict API: caller controls failure handling. Snapshot semantics. */
 emit<K extends keyof Events>(key:K,value:Events[K]):void {for(const fn of [...(this.listeners.get(key)??[])])fn(value);}
 /** Post-commit notifications: finish delivery even when a listener fails.
  * Recursive isolated emission is rejected (not queued/reordered). Callers
  * receive all synchronous failures; never use this to hide critical errors. */
 emitIsolated<K extends keyof Events>(key:K,value:Events[K]):IsolatedDispatchResult{
  if(this.isolatedDispatching)throw new Error("Recursive isolated event dispatch");
  this.isolatedDispatching=true;
  let delivered=0;const errors:unknown[]=[];
  try{for(const listener of [...(this.listeners.get(key)??[])]){
    try{listener(value);delivered++;}catch(error){errors.push(error);}
  }}finally{this.isolatedDispatching=false;}
  return {delivered,failed:errors.length,errors};
 }
 clear():void{this.listeners.clear();this.subscriptions=0;}
}
