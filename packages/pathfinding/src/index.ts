export interface Cell {x:number;y:number}
export interface SearchOptions {
 width:number;
 height:number;
 isBlocked:(x:number,y:number)=>boolean;
 maxVisited?:number;
 /** Relative cost of entering an unblocked cell, 1..1000. Default 1. */
 costAt?:(x:number,y:number)=>number;
}
type Node={p:Cell;g:number;f:number;parent:Node|null;seq:number};
// Prefer lower f, then lower g, then newer insertion; preserves the previous
// unit-cost stable-sort/pop tie policy without sorting the entire frontier.
const before=(a:Node,b:Node)=>a.f<b.f||(a.f===b.f&&(a.g<b.g||(a.g===b.g&&a.seq>b.seq)));
class Frontier {
 private data:Node[]=[];
 get size(){return this.data.length;}
 push(node:Node){
  let i=this.data.length;this.data.push(node);
  while(i>0){
   const parent=(i-1)>>1;if(!before(node,this.data[parent]!))break;
   this.data[i]=this.data[parent]!;i=parent;
  }
  this.data[i]=node;
 }
 pop():Node{
  const root=this.data[0]!,tail=this.data.pop()!;
  if(!this.data.length)return root;
  let i=0;
  while(i*2+1<this.data.length){
   let child=i*2+1;
   if(child+1<this.data.length&&before(this.data[child+1]!,this.data[child]!))child++;
   if(!before(this.data[child]!,tail))break;
   this.data[i]=this.data[child]!;i=child;
  }
  this.data[i]=tail;return root;
 }
}

const directions=[[1,0],[-1,0],[0,1],[0,-1]] as const;
/**
 * Bounded four-direction A*; returns detached endpoints or null if no route
 * exists within the expansion budget. Manhattan distance is admissible because
 * every traversable step costs at least one. Inputs/callbacks must be stable
 * during a synchronous search; callers replan when authoritative state changes.
 */
export function findPath(start:Cell,goal:Cell,options:SearchOptions):Cell[]|null {
 const {width,height,isBlocked,maxVisited=10000,costAt}=options;
 if(![width,height,maxVisited].every(v=>Number.isSafeInteger(v)&&v>0)||!Number.isSafeInteger(width+height)||maxVisited>1000000||typeof isBlocked!=="function"||(costAt!==undefined&&typeof costAt!=="function"))throw new RangeError("Invalid search bounds");
 const valid=(p:Cell)=>Number.isSafeInteger(p.x)&&Number.isSafeInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<width&&p.y<height&&!isBlocked(p.x,p.y);
 if(!valid(start)||!valid(goal))return null;
 const key=(p:Cell)=>p.x+","+p.y;
 const h=(p:Cell)=>Math.abs(p.x-goal.x)+Math.abs(p.y-goal.y);
 const open=new Frontier(),first={x:start.x,y:start.y};let seq=0;
 open.push({p:first,g:0,f:h(first),parent:null,seq:seq++});
 const best=new Map<string,number>([[key(first),0]]);
 const costs=new Map<string,number>();
 let visited=0;
 while(open.size&&visited<maxVisited){
  const n=open.pop();
  if(n.g!==best.get(key(n.p)))continue;
  visited++;
  if(n.p.x===goal.x&&n.p.y===goal.y){const path:Cell[]=[];let cur:Node|null=n;while(cur){path.push(cur.p);cur=cur.parent;}return path.reverse();}
  for(const [dx,dy] of directions){
   const p={x:n.p.x+dx,y:n.p.y+dy};if(!valid(p))continue;
   const k=key(p);let cost=1;
   if(costAt){
    const known=costs.get(k);
    if(known!==undefined)cost=known;
    else{
     cost=costAt(p.x,p.y);
     if(!Number.isFinite(cost)||cost<1||cost>1000)throw new RangeError("Invalid path traversal cost");
     costs.set(k,cost);
    }
   }
   const g=n.g+cost;if(g>=(best.get(k)??Infinity))continue;
   best.set(k,g);open.push({p,g,f:g+h(p),parent:n,seq:seq++});
  }
 }
 return null;
}
