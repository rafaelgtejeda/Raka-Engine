/** Sparse grid supporting negative coordinates and arbitrary tile data. */
export class Tilemap<T> {
  private tiles = new Map<string,T>();
  private key(x: number,y: number): string {
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y)) throw new RangeError("Invalid tile coordinate");
    return x + "," + y;
  }
  set(x:number,y:number,value:T): void { this.tiles.set(this.key(x,y),value); }
  get(x:number,y:number): T|undefined { return this.tiles.get(this.key(x,y)); }
  delete(x:number,y:number): boolean { return this.tiles.delete(this.key(x,y)); }
  *entries(): IterableIterator<{x:number;y:number;value:T}> {
    for (const [key,value] of this.tiles) { const [x,y] = key.split(",").map(Number); yield {x:x!,y:y!,value}; }
  }
}

export * from "./scene";
