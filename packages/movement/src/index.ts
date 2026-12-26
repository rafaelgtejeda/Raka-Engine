export interface Point {x:number;y:number}
/** Advance toward a waypoint without overshooting, using world units per second. */
export function moveTowards(from:Point,to:Point,speed:number,dt:number):Point {
 if(![from.x,from.y,to.x,to.y,speed,dt].every(Number.isFinite)||speed<0||dt<0)throw new RangeError("Invalid movement");
 const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy),step=speed*dt;
 if(d===0||step>=d)return {...to};
 return {x:from.x+dx/d*step,y:from.y+dy/d*step};
}
