// Node 24+: deterministic synthetic query comparison, not a frame benchmark.
// node scripts/benchmark-ecs.mjs
import {World,Component} from "../packages/ecs/src/index.ts";
import {performance} from "node:perf_hooks";
import {availableParallelism,platform,arch} from "node:os";
import assert from "node:assert/strict";

const count=10000,iterations=200,repeats=7;
const world=new World(),position=new Component(),sparse=new Component(),dense=new Component();
const alive=new Set(),stores=new Map([[position.id,new Map()],[sparse.id,new Map()],[dense.id,new Map()]]);
for(let n=1;n<=count;n++){
 const id=world.create();alive.add(id);world.set(id,position,id);stores.get(position.id).set(id,id);
}
// Deliberately attach in reverse order to exercise creation-order restoration.
for(let id=count;id>=1;id--){
 world.set(id,dense,true);stores.get(dense.id).set(id,true);
 if(id%50===0){world.set(id,sparse,true);stores.get(sparse.id).set(id,true);}
}
// Semantics of the pre-change query, using equivalent Map/Set membership.
const scan=(...keys)=>[...alive].filter(id=>keys.every(key=>stores.get(key.id)?.has(id)));
function compare(component){
 const ref=()=>scan(position,component),candidate=()=>world.query(position,component);
 assert.deepEqual(candidate(),ref());
 let checksum=0;
 function batch(fn,n){
  const start=performance.now();
  for(let i=0;i<n;i++){const ids=fn();checksum+=ids.length+(ids[0]??0);}
  return (performance.now()-start)/n;
 }
 batch(ref,50);batch(candidate,50);
 const a=[],b=[];
 for(let i=0;i<repeats;i++){
  if(i%2){b.push(batch(candidate,iterations));a.push(batch(ref,iterations));}
  else{a.push(batch(ref,iterations));b.push(batch(candidate,iterations));}
 }
 const median=s=>[...s].sort((x,y)=>x-y)[Math.floor(s.length/2)];
 return {matched:candidate().length,referenceMsPerQuery:median(a),candidateMsPerQuery:median(b),referenceBatches:a,candidateBatches:b,checksum};
}
console.log(JSON.stringify({node:process.version,platform:platform(),arch:arch(),logicalParallelism:availableParallelism(),entities:count,iterations,repeats,sparse:compare(sparse),dense:compare(dense)},null,2));
