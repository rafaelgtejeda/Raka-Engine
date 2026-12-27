export interface ChunkCoordinate {x:number;y:number}
export interface WorldPosition {x:number;y:number}
export function chunkAddress(position:WorldPosition,size:number){
 if(!Number.isSafeInteger(size)||size<=0||![position.x,position.y].every(Number.isSafeInteger))throw new RangeError("Invalid chunk coordinates");
 const x=Math.floor(position.x/size),y=Math.floor(position.y/size);
 return {chunk:{x,y},local:{x:position.x-x*size,y:position.y-y*size}};
}
export class WorldRegistry<T>{
 private worlds=new Map<string,T>();
 register(id:string,world:T){if(!id.trim()||this.worlds.has(id))throw new Error("Invalid or duplicate world");this.worlds.set(id,world);}
 get(id:string):T|undefined{return this.worlds.get(id);}
 remove(id:string):boolean{return this.worlds.delete(id);}
 ids():string[]{return [...this.worlds.keys()];}
}
export class ChunkStore<T>{
 private chunks=new Map<string,T>();
 private key(p:ChunkCoordinate){if(![p.x,p.y].every(Number.isSafeInteger))throw new RangeError("Invalid chunk");return `${p.x}:${p.y}`;}
 set(p:ChunkCoordinate,value:T){this.chunks.set(this.key(p),value);}
 get(p:ChunkCoordinate){return this.chunks.get(this.key(p));}
 remove(p:ChunkCoordinate){return this.chunks.delete(this.key(p));}
 get size(){return this.chunks.size;}
 clear(){this.chunks.clear();}
}

export * from "./geoworld";
export * from "./roads";

export * from "./road-weather";

export * from "./road-network";
