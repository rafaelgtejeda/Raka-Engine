/** Analytic planar IK. Angles are radians; elbow rotation is relative to shoulder. */
export interface TwoBoneIKResult { shoulder:number; elbow:number; reached:boolean; }
/** Solve a target relative to the root, clamping unreachable targets to the reach envelope. */
export function solveTwoBoneIK(x:number,y:number,upper:number,lower:number,bend:1|-1=1):TwoBoneIKResult {
 if(![x,y,upper,lower].every(Number.isFinite)||upper<=0||lower<=0||(bend!==1&&bend!==-1))throw new RangeError("Invalid IK input");
 const scale=Math.max(upper,lower,Math.abs(x),Math.abs(y));
 const a=upper/scale,b=lower/scale,d=Math.hypot(x/scale,y/scale);
 const min=Math.abs(a-b),max=a+b;
 const r=Math.max(min,Math.min(max,d));
 const cosine=Math.max(-1,Math.min(1,(r*r-a*a-b*b)/(2*a*b)));
 const elbow=bend*Math.acos(cosine);
 const direction=Math.atan2(y,x);
 const shoulder=r===0?direction:direction-Math.atan2(b*Math.sin(elbow),a+b*Math.cos(elbow));
 return {shoulder,elbow,reached:d>=min&&d<=max};
}
