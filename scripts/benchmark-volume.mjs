// Node 24+: node --experimental-transform-types scripts/benchmark-volume.mjs
// Synthetic collision microbenchmark; not a frame or GPU qualification.
import {sweepGridVolume} from "../packages/physics/src/volume.ts";
import assert from "node:assert/strict";
import {performance} from "node:perf_hooks";
const volume={halfWidth:.22,halfDepth:.23,bottom:0,top:1.8};
const n=20000,repeats=7;
let calls=0,hits=0;
const options={volume,isBlocked:(x,y)=>{calls++;return x%13===0&&y%7===0}};
const batch=()=>{let local=0;const start=performance.now();for(let i=0;i<n;i++){
 const x=(i%100)+.15,y=(Math.floor(i/100)%100)+.25;
 const r=sweepGridVolume({x,y},{x:x+.15,y:y+.21},options);
 if(r.kind==="blocked")local++;
 }hits=local;assert.equal(hits,870);return performance.now()-start};
batch();calls=0;const samples=Array.from({length:repeats},batch);
console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,n,repeats,samples,medianMs:[...samples].sort((a,b)=>a-b)[3],callsPerSweep:calls/(n*repeats),hits},null,2));
