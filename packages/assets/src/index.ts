/** Deduplicates concurrent loads; failed loads may be retried. */
export class AssetCache<T> {
 private entries=new Map<string,Promise<T>>();
 load(key:string,loader:()=>Promise<T>):Promise<T>{
 const existing=this.entries.get(key);if(existing)return existing;
 const pending=Promise.resolve().then(loader);this.entries.set(key,pending);
 void pending.catch(()=>{if(this.entries.get(key)===pending)this.entries.delete(key);});return pending;
 }
 evict(key:string):void{this.entries.delete(key);}
 clear():void{this.entries.clear();}
}