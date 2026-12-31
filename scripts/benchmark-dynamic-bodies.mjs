// Synthetic ECS CPU microbenchmark, no renderer. Run with a TS-aware loader.
import {performance} from "node:perf_hooks";
import {World} from "../packages/ecs/src/index.ts";
import {KinematicBodySystem} from "../packages/movement/src/index.ts";
function probe(count){
 const world=new World(),system=new KinematicBodySystem(),ids=[];
 const volume={halfWidth:.2,halfDepth:.2,bottom:0,top:1.8};
 for(let i=0;i<count;i++){
  const id=world.create(),x=(i%16)*3,y=Math.floor(i/16)*3;ids.push({id,x,y});
  world.set(id,system.pose,{position:{x,y},volume});
 }
 const run=()=>{
  let blocked=0;
  for(let tick=0;tick<120;tick++){
   for(const {id,x,y} of ids)world.set(id,system.intent,{target:{x:x+(tick%2),y},speed:4});
   system.step(world,.25,{isBlocked:()=>false});
   for(const {id} of ids)if(world.get(id,system.outcome)?.dynamic.kind!=="clear")blocked++;
  }
  return blocked;
 };
 run();run();
 const times=[];let blocked=0;
 for(let i=0;i<7;i++){const start=performance.now();blocked=run();times.push(performance.now()-start);}
 times.sort((a,b)=>a-b);
 return {bodies:count,ticksPerBatch:120,medianBatchMs:times[3],medianMsPerTick:times[3]/120,blocked,samplesMs:times};
}
console.log(JSON.stringify({node:process.version,results:[probe(32),probe(100),probe(256)]},null,2));
