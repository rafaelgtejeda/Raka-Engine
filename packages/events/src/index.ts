export class EventBus<Events extends object> {
 private listeners=new Map<keyof Events,Set<(value:unknown)=>void>>();
 on<K extends keyof Events>(key:K,fn:(value:Events[K])=>void):()=>void {
 const wrapped=(value:unknown)=>fn(value as Events[K]);let set=this.listeners.get(key);if(!set){set=new Set();this.listeners.set(key,set);}set.add(wrapped);return ()=>{set.delete(wrapped);};
 }
 emit<K extends keyof Events>(key:K,value:Events[K]):void {for(const fn of [...(this.listeners.get(key)??[])])fn(value);}
 clear():void{this.listeners.clear();}
}