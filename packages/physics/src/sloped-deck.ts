/** Metric, renderer-independent body following a straight support surface.
 * Horizontal rectangle stays aligned to its road; height stays vertical. */
export interface MetricBody { readonly width:number; readonly length:number; readonly height:number }
export interface MetricPoint { readonly x:number; readonly y:number; readonly z:number }
export interface SlopedDeck { readonly a:MetricPoint; readonly b:MetricPoint; readonly width:number; readonly thickness:number }
export function validateMetricBody(body:MetricBody):void {
  if(!body||![body.width,body.length,body.height].every(Number.isFinite)||
     body.width<=0||body.width>20||body.length<=0||body.length>40||body.height<=0||body.height>20)
    throw new RangeError("Invalid metric body");
}
type Interval=[number,number];
/** Intersect an interval of normalized simulation time with a linear inequality. */
function clip(t:Interval,a:number,b:number,lo:number,hi:number):boolean {
  const d=b-a;
  if(d===0)return a>=lo&&a<=hi;
  const p=(lo-a)/d,q=(hi-a)/d;
  t[0]=Math.max(t[0],Math.min(p,q));t[1]=Math.min(t[1],Math.max(p,q));
  return t[0]<=t[1];
}
/** Conservative continuous prism/deck query. The deck's rounded footprint is
 * bounded by a rectangle with half-width end caps; projection of the body
 * into deck axes bounds its footprint. Z uses the full projected body extent
 * and the deck grade, not just the centre. No discrete time sampling.
 * Height contact alone is permitted (within a 1 nm numerical tolerance).
 * The conservative bounds may reject tight corner passes. */
export function intersectsSlopedDeck(
  from:MetricPoint,to:MetricPoint,heading:{x:number;y:number},body:MetricBody,deck:SlopedDeck
):boolean {
  validateMetricBody(body);
  const dx=deck.b.x-deck.a.x,dy=deck.b.y-deck.a.y,L=Math.hypot(dx,dy),h=Math.hypot(heading.x,heading.y);
  if(![from.x,from.y,from.z,to.x,to.y,to.z,deck.a.x,deck.a.y,deck.a.z,deck.b.x,deck.b.y,deck.b.z,
    L,h,deck.width,deck.thickness].every(v=>Number.isFinite(v)&&Math.abs(v)<=1e9)||L<=0||h<=0||deck.width<=0||deck.thickness<=0)
    throw new RangeError("Invalid sloped deck");
  const ux=dx/L,uy=dy/L,hx=heading.x/h,hy=heading.y/h;
  const along=Math.abs(hx*ux+hy*uy)*body.length/2+Math.abs(-hy*ux+hx*uy)*body.width/2;
  const across=Math.abs(-hx*uy+hy*ux)*body.length/2+Math.abs(hy*uy+hx*ux)*body.width/2;
  const project=(p:MetricPoint)=>({u:(p.x-deck.a.x)*ux+(p.y-deck.a.y)*uy,v:-(p.x-deck.a.x)*uy+(p.y-deck.a.y)*ux});
  const a=project(from),b=project(to),r=deck.width/2,t:Interval=[0,1];
  if(!clip(t,a.u,b.u,-r-along,L+r+along)||!clip(t,a.v,b.v,-r-across,r+across))return false;
  // Split wherever the extremal longitudinal projections reach a deck end.
  // Each remaining interval has affine upper/lower height envelopes.
  const cuts=[t[0],t[1]],du=b.u-a.u;
  if(du!==0)for(const u of [-along,along,L-along,L+along]){
    const s=(u-a.u)/du;if(s>t[0]&&s<t[1])cuts.push(s);
  }
  cuts.sort((x,y)=>x-y);
  const zAt=(u:number)=>deck.a.z+(deck.b.z-deck.a.z)*Math.max(0,Math.min(1,u/L));
  const envelope=(s:number)=>{
    const u=a.u+du*s,z=from.z+(to.z-from.z)*s;
    const p=zAt(u-along),q=zAt(u+along);
    return {upper:Math.max(p,q)-z,lower:z+body.height-(Math.min(p,q)-deck.thickness)};
  };
  for(let i=1;i<cuts.length;i++){
    const a=envelope(cuts[i-1]!),b=envelope(cuts[i]!),local:Interval=[0,1];
    if(clip(local,a.upper,b.upper,1e-9,Infinity)&&clip(local,a.lower,b.lower,1e-9,Infinity))return true;
  }
  return false;
}
