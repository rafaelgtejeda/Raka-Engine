import {it,expect} from "vitest";
import {findPath} from "./index";
it("routes around obstacles",()=>{const path=findPath({x:0,y:0},{x:2,y:0},{width:3,height:2,isBlocked:(x,y)=>x===1&&y===0});expect(path).toHaveLength(5);expect(path?.at(-1)).toEqual({x:2,y:0});});
it("returns null for blocked goal",()=>expect(findPath({x:0,y:0},{x:1,y:0},{width:2,height:1,isBlocked:x=>x===1})).toBeNull());
it("takes a longer but cheaper route through a weighted grid",()=>{
 const start={x:0,y:1},goal={x:4,y:1},options={width:5,height:3,isBlocked:()=>false};
 const simple=findPath(start,goal,options)!;expect(simple).toHaveLength(5);
 const weighted=findPath(start,goal,{...options,costAt:(x,y)=>x>0&&x<4&&y===1?5:1})!;
 expect(weighted).toHaveLength(7);
 expect(weighted.slice(1,-1).every(p=>p.y!==1||p.x===0||p.x===4)).toBe(true);
 expect(findPath(start,goal,{...options,costAt:(x,y)=>x>0&&x<4&&y===1?5:1})).toEqual(weighted);
});

it("retains detached paths and respects blocked cells, visitor limits and cost bounds",()=>{
 const start={x:0,y:0},goal={x:3,y:0},options={width:4,height:2,isBlocked:(x:number,y:number)=>x===1&&y===0};
 expect(findPath(start,goal,{...options,maxVisited:2})).toBeNull();
 const path=findPath(start,goal,options)!;path[0]!.x=999;expect(start.x).toBe(0);
 expect(()=>findPath(start,goal,{...options,costAt:()=>.5})).toThrow();
 expect(()=>findPath(start,goal,{...options,costAt:()=>Infinity})).toThrow();
 expect(()=>findPath(start,goal,{...options,maxVisited:1000001})).toThrow();
});

it("matches a small deterministic Dijkstra oracle on obstacles and weighted costs",()=>{
 const width=7,height=6,n=width*height;
 for(let seed=1;seed<=30;seed++){
  const blocked=(i:number)=>i!==0&&i!==n-1&&((Math.imul(i+7,seed*31)^Math.imul(i,7919))>>>0)%11<2;
  const cost=(i:number)=>1+((Math.imul(i+3,seed*13)^Math.imul(i,1237))>>>0)%6;
  const dist=Array.from({length:n},()=>Infinity);dist[0]=0;
  const done=new Set<number>();
  for(let j=0;j<n;j++){
   let current=-1;for(let i=0;i<n;i++)if(!done.has(i)&&!blocked(i)&&(current<0||dist[i]!<dist[current]!))current=i;
   if(current<0||!Number.isFinite(dist[current]))break;done.add(current);
   const x=current%width,y=Math.floor(current/width);
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]] as const){
    const nx=x+dx,ny=y+dy,next=ny*width+nx;if(nx<0||nx>=width||ny<0||ny>=height||blocked(next))continue;
    dist[next]=Math.min(dist[next]!,dist[current]!+cost(next));
   }
  }
  const path=findPath({x:0,y:0},{x:width-1,y:height-1},{width,height,isBlocked:(x,y)=>blocked(y*width+x),costAt:(x,y)=>cost(y*width+x)});
  if(!Number.isFinite(dist[n-1]))expect(path).toBeNull();
  else expect(path?.slice(1).reduce((sum,p)=>sum+cost(p.y*width+p.x),0)).toBe(dist[n-1]);
 }
});
