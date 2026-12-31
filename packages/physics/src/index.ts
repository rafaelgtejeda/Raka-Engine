export interface Cell { x:number; y:number }
/** Grid occupancy; callers own entity footprints and movement policy. */
export class CollisionGrid {
 private blocked = new Set<string>();
 private key(x:number,y:number):string { if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)) throw new RangeError("Invalid cell"); return x+","+y; }
 setBlocked(x:number,y:number,blocked=true):void {const k=this.key(x,y); if(blocked)this.blocked.add(k);else this.blocked.delete(k);}
 isBlocked(x:number,y:number):boolean {return this.blocked.has(this.key(x,y));}
}

export { sweepGrid, type GridPoint, type GridSweepOptions, type GridSweepResult } from "./sweep";

export { sweepGridVolume, canOccupyGridVolume, validateGridVolume, validateHeightSpan,
  heightSpansOverlap, HeightCollisionGrid, type GridVolume, type GridVolumeOptions, type HeightSpan } from "./volume";

export { intersectsSlopedDeck, validateMetricBody, type MetricBody, type MetricPoint, type SlopedDeck } from "./sloped-deck";

export { movingVolumeContact, DynamicBodyIndex, MAX_DYNAMIC_BODIES, type DynamicBody, type DynamicSweepResult } from "./dynamic-bodies";
