// Reproducible synthetic CPU probe. Run with modern Node TS support and
// repository's TS-aware resolver (or use equivalent tsx loader).
import {performance} from "node:perf_hooks";
import {LevelRoadNetwork} from "../packages/world/src/road-levels.ts";
const nodes=[],segments=[];
for(let i=0;i<64;i++){
  const x=i*128;
  nodes.push({id:"a"+i,x,y:0,z:0},{id:"b"+i,x:x+80,y:0,z:0},{id:"c"+i,x:x+40,y:-40,z:6},{id:"d"+i,x:x+40,y:40,z:6});
  segments.push({id:"ground"+i,from:"a"+i,to:"b"+i,kind:"ground",width:8,surface:"asphalt"},{id:"deck"+i,from:"c"+i,to:"d"+i,kind:"bridge",width:8,surface:"asphalt"});
}
const network=new LevelRoadNetwork({nodes,segments});
const car={width:1.8,length:4.5,height:1.6},truck={width:2.5,length:12,height:5.6};
const run=()=>{let blocked=0;for(let i=0;i<20000;i++)if(network.sweepBody("ground"+(i%64),0,80,i%2?car:truck).kind==="blocked")blocked++;return blocked;};
run();run();
const samples=[];let blocked=0;
for(let i=0;i<7;i++){const start=performance.now();blocked=run();samples.push(performance.now()-start);}
samples.sort((a,b)=>a-b);
console.log(JSON.stringify({node:process.version,segments:segments.length,sweepsPerBatch:20000,blocked,samplesMs:samples,medianMs:samples[3]},null,2));
