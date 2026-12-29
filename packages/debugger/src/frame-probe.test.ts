import {describe,it,expect} from "vitest";
import {FrameStats,FrameProbe} from "./index";
describe("bounded frame profiling",()=>{
 it("calculates nearest-rank percentiles, rolling mean, and evicts without losing order",()=>{
  const stats=new FrameStats(4);for(const ms of [1,2,3,4,100])stats.record(ms);
  expect(stats.summary()).toEqual({count:4,meanMs:27.25,minMs:2,p50Ms:3,p95Ms:100,p99Ms:100,maxMs:100});
  expect(stats.fps).toBeCloseTo(1000/27.25);
  stats.reset();expect(stats.summary().count).toBe(0);stats.record(16);expect(stats.averageMs).toBe(16);
 });
 it("validates bounds and rejects nonpositive interval samples",()=>{
  for(const n of [0,-1,65537,Infinity,1.1])expect(()=>new FrameStats(n)).toThrow();
  const s=new FrameStats(3);for(const n of [0,-1,Infinity,NaN])expect(()=>s.record(n)).toThrow();
  expect(s.count).toBe(0);
 });
 it("excludes warmup crossing, includes zero CPU time, completes and ignores late samples",()=>{
  const p=new FrameProbe(10,20,10);p.start();
  p.record({intervalMs:12,tickMs:1,renderCallbackMs:2});
  expect(p.result().totalFrames).toBe(0);
  p.record({intervalMs:10,tickMs:0,renderCallbackMs:2});p.record({intervalMs:10,tickMs:1,renderCallbackMs:4});
  expect(p.result()).toMatchObject({state:"complete",measuredMs:20,totalFrames:2,estimatedFps:100,tick:{minMs:0,p95Ms:1},renderCallback:{p95Ms:4}});
  p.record({intervalMs:100,tickMs:9,renderCallbackMs:9});expect(p.result().totalFrames).toBe(2);
 });
 it("does not claim full percentiles if the sample buffer truncates; restarts after cancellation",()=>{
  const p=new FrameProbe(0,10,2);p.start();
  for(let i=0;i<5;i++)p.record({intervalMs:2,tickMs:0,renderCallbackMs:0});
  expect(p.result()).toMatchObject({state:"complete",totalFrames:5,truncated:true,intervals:{count:2}});
  p.start();expect(p.result().totalFrames).toBe(0);p.cancel();
  p.record({intervalMs:2,tickMs:0,renderCallbackMs:0});expect(p.result().state).toBe("cancelled");
 });
 it("rejects invalid timings atomically and ignores zero elapsed frames",()=>{
  const p=new FrameProbe(0,10);p.start();
  expect(()=>p.record({intervalMs:5,tickMs:NaN,renderCallbackMs:1})).toThrow();
  p.record({intervalMs:0,tickMs:1,renderCallbackMs:2});
  expect(p.result().elapsedMs).toBe(0);
 });
});
