// Microbenchmark; Node 24+; no FPS/device claim.
import {findPath} from "../packages/pathfinding/src/index.ts";
import {performance} from "node:perf_hooks";
import assert from "node:assert/strict";
import {availableParallelism,platform,arch} from "node:os";
const width=90,height=90,start={x:0,y:0},goal={x:89,y:89};
const blocked=(x,y)=>x>0&&x<89&&y>0&&y<89&&(x%10===0&&y%11!==0);
const options={width,height,isBlocked:blocked,maxVisited:10000};
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
// Pre-change frontier algorithm, same deterministic tie rule, grid and budget.
function reference(){
 const key=p=>p.x+","+p.y,h=p=>Math.abs(p.x-goal.x)+Math.abs(p.y-goal.y);
 const open=[{p:start,g:0,f:h(start),parent:null}],best=new Map([[key(start),0]]);
 let visited=0;
 while(open.length&&visited<options.maxVisited){
  open.sort((a,b)=>b.f-a.f||b.g-a.g);
  const n=open.pop();if(n.g!==best.get(key(n.p)))continue;visited++;
  if(key(n.p)===key(goal)){const path=[];for(let cur=n;cur;cur=cur.parent)path.push(cur.p);return path.reverse();}
  for(const [dx,dy] of directions){
   const p={x:n.p.x+dx,y:n.p.y+dy};if(p.x<0||p.x>=width||p.y<0||p.y>=height||blocked(p.x,p.y))continue;
   const g=n.g+1,k=key(p);if(g>=(best.get(k)??Infinity))continue;
   best.set(k,g);open.push({p,g,f:g+h(p),parent:n});
  }
 }
 return null;
}
const candidate=()=>findPath(start,goal,options);
const route=candidate();assert.deepEqual(route,reference());assert.ok(route);
const old=[],next=[];
function measure(fn){const t=performance.now();const result=fn();assert.equal(result.length,route.length);return performance.now()-t;}
for(let i=0;i<7;i++){
 if(i%2){next.push(measure(candidate));old.push(measure(reference));}
 else{old.push(measure(reference));next.push(measure(candidate));}
}
const median=arr=>[...arr].sort((a,b)=>a-b)[Math.floor(arr.length/2)];
console.log(JSON.stringify({node:process.version,platform:platform(),arch:arch(),logicalParallelism:availableParallelism(),width,height,routeCells:route.length,repeats:7,referenceMs:old,heapMs:next,referenceMedianMs:median(old),heapMedianMs:median(next)},null,2));
