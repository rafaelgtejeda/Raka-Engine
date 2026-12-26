export interface Point {x:number;y:number}
export interface Segment {a:Point;b:Point}
export function occluded(from:Point,to:Point,walls:readonly Segment[]):boolean{
 const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const on=(a:Point,b:Point,p:Point)=>p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y);
 if(from.x===to.x&&from.y===to.y)return false;
 return walls.some(w=>{const a=cross(from,to,w.a),b=cross(from,to,w.b),c=cross(w.a,w.b,from),d=cross(w.a,w.b,to);return (a===0&&on(from,to,w.a))||(b===0&&on(from,to,w.b))||(c===0&&on(w.a,w.b,from))||(d===0&&on(w.a,w.b,to))||(((a>0&&b<0)||(a<0&&b>0))&&((c>0&&d<0)||(c<0&&d>0)));});
}