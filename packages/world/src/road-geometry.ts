/** Smooth longitudinal fixture profile in metres. Positive height is a bump,
 * negative height a depression. Curvature is the second derivative (1/m).
 * This is a surface sample, not suspension or a hydraulic terrain deformation. */
export function sampleRoadIrregularity(offset: number, length: number, signedHeight: number) {
  if (![offset,length,signedHeight].every(Number.isFinite)||length<=0) throw new RangeError("Invalid irregularity profile");
  if (Math.abs(offset)>=length/2) return { elevationOffsetMeters:0, curvature:0 };
  const k=2*Math.PI/length,c=Math.cos(k*offset);
  return { elevationOffsetMeters:signedHeight*(1+c)/2, curvature:-signedHeight*k*k*c/2 };
}
/** Circular quarter-turn with a tangent straight exit. Distance along path
 * and radius are metres. Heading uses the screen/world XY convention.
 * A kinematic primitive, not a route planner or priority decision. */
export function sampleQuarterTurn(distance:number,radius:number,direction:1|-1) {
  if (!Number.isFinite(distance)||distance<0||!Number.isFinite(radius)||radius<=0||(direction!==1&&direction!==-1)) throw new RangeError("Invalid circular turn");
  const t=Math.min(Math.PI/2,distance/radius),extra=Math.max(0,distance-radius*Math.PI/2);
  return { x:radius*Math.sin(t), y:direction*(radius*(1-Math.cos(t))+extra), heading:direction*t };
}
