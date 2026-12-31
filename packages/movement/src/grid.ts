import { sweepGrid, sweepGridVolume, type DynamicBodyIndex, type DynamicSweepResult, type GridSweepOptions, type GridVolumeOptions, type GridSweepResult } from "../../physics/src/index";

export interface Point {x:number;y:number}
/** Advance toward a waypoint without overshooting, using world units per second. */
export function moveTowards(from:Point,to:Point,speed:number,dt:number):Point {
 if(![from.x,from.y,to.x,to.y,speed,dt].every(Number.isFinite)||speed<0||dt<0)throw new RangeError("Invalid movement");
 const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy),step=speed*dt;
 if(d===0||step>=d)return {...to};
 return {x:from.x+dx/d*step,y:from.y+dy/d*step};
}


export interface GridMovementResult {
  position: Point;
  sweep: GridSweepResult;
}

/**
 * Advance using the existing speed contract and revalidate every crossed cell
 * against current occupancy. Reject the entire proposed step on a collision
 * or budget exhaustion: callers can safely replan without entering a wall.
 */
export function moveTowardsOnGrid(from: Point, to: Point, speed: number, dt: number, options: GridSweepOptions): GridMovementResult {
  const candidate = moveTowards(from, to, speed, dt);
  const sweep = sweepGrid(from, candidate, options);
  return { position: sweep.kind === "clear" ? candidate : { x: from.x, y: from.y }, sweep };
}

/** Same atomic speed/step contract as point movement, with a finite body. */
export function moveVolumeTowardsOnGrid(from: Point, to: Point, speed: number, dt: number, options: GridVolumeOptions): GridMovementResult {
  const candidate = moveTowards(from, to, speed, dt);
  const sweep = sweepGridVolume(from, candidate, options);
  return { position: sweep.kind === "clear" ? candidate : {x:from.x,y:from.y}, sweep };
}


export interface DynamicGridMovementResult extends GridMovementResult {
  readonly dynamic: DynamicSweepResult | {readonly kind:"not-checked"};
}
/** Static occupancy and finite-body reservation form one atomic movement
 * decision. The dynamic index owns the body pose, and no hazard escape
 * option can bypass body/body collision. Caller shares one index per tick. */
export function moveDynamicVolumeTowardsOnGrid(index:DynamicBodyIndex,id:string,to:Point,speed:number,dt:number,
  options:Omit<GridVolumeOptions,"volume">):DynamicGridMovementResult {
  const body=index.body(id);
  if(!body)throw new RangeError("Unknown moving body");
  const move=moveVolumeTowardsOnGrid(body.position,to,speed,dt,{...options,volume:body.volume});
  if(move.sweep.kind!=="clear")return {...move,dynamic:{kind:"not-checked"}};
  const dynamic=index.tryMove(id,move.position);
  return {position:dynamic.kind==="clear"?move.position:{...body.position},sweep:move.sweep,dynamic};
}
