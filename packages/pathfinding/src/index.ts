export interface Cell {x:number;y:number}
export interface SearchOptions { width:number;height:number;isBlocked:(x:number,y:number)=>boolean;maxVisited?:number }
/** Bounded four-direction A*; returns both endpoints or null if no route is found within the budget. */
export function findPath(start:Cell,goal:Cell,options:SearchOptions):Cell[]|null {
 const {width,height,isBlocked,maxVisited=10000}=options;
 if(![width,height,maxVisited].every(v=>Number.isSafeInteger(v)&&v>0))throw new RangeError("Invalid search bounds");
 const valid=(p:Cell)=>Number.isSafeInteger(p.x)&&Number.isSafeInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<width&&p.y<height&&!isBlocked(p.x,p.y);
 if(!valid(start)||!valid(goal))return null;
 const key=(p:Cell)=>p.x+","+p.y;
 const h=(p:Cell)=>Math.abs(p.x-goal.x)+Math.abs(p.y-goal.y);
 type Node={p:Cell;g:number;f:number;parent:Node|null};
 const open:Node[]=[{p:start,g:0,f:h(start),parent:null}];
 const best=new Map<string,number>([[key(start),0]]);
 let visited=0;
 while(open.length&&visited<maxVisited){
  open.sort((a,b)=>b.f-a.f||b.g-a.g);
  const n=open.pop()!;
  if(n.g!==best.get(key(n.p)))continue;
  visited++;
  if(key(n.p)===key(goal)){const path:Cell[]=[];let cur:Node|null=n;while(cur){path.push(cur.p);cur=cur.parent;}return path.reverse();}
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]] as const){
   const p={x:n.p.x+dx,y:n.p.y+dy};if(!valid(p))continue;
   const g=n.g+1,k=key(p);if(g>=(best.get(k)??Infinity))continue;
   best.set(k,g);open.push({p,g,f:g+h(p),parent:n});
  }
 }
 return null;
}
