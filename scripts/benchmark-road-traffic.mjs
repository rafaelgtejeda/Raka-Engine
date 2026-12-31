// CPU-only deterministic scenario. Execute with a TypeScript-aware module resolver.
import {performance} from "node:perf_hooks";
import {createTrafficScenario} from "../packages/playground/src/traffic-scenario.ts";
const samples=[];
for(let batch=0;batch<9;batch++){
 const s=createTrafficScenario();s.setCrossing(true);s.setRain(true);
 const start=performance.now();
 for(let i=0;i<120;i++)s.advance(.25);
 const msPerTick=(performance.now()-start)/120;
 if(batch>=2)samples.push(msPerTick);
 s.dispose();
}
samples.sort((a,b)=>a-b);
console.log(JSON.stringify({scenario:"four vehicles, crossing occupied, climate+water+traffic, 120 ticks/batch",node:process.version,batches:samples.length,medianMsPerTick:samples[3],min:samples[0],max:samples.at(-1)},null,2));
