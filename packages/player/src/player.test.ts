import {it,expect} from "vitest";import {Player,type FrameDriver} from "./index";import {Runtime} from "../../runtime/src/index";
it("does not duplicate loops and ignores stale callbacks after stop",()=>{const callbacks:((t:number)=>void)[]=[];const driver:FrameDriver={request:cb=>callbacks.push(cb),cancel:()=>{},now:()=>0};let renders=0;const player=new Player(new Runtime(),driver,()=>renders++);player.start();player.start();expect(callbacks).toHaveLength(1);callbacks[0]!(20);expect(renders).toBe(1);player.stop();callbacks[1]!(40);expect(renders).toBe(1);});
it("reports opt-in timings from the real runtime/render callback, not the simulation step",()=>{
 const callbacks:((t:number)=>void)[]=[];let clock=0;
 const driver:FrameDriver={request:cb=>callbacks.push(cb),cancel:()=>{},now:()=>clock};
 const runtime=new Runtime();runtime.addSystem(()=>{clock+=2;});
 const samples:import("./index").PlayerFrameTiming[]=[];
 const player=new Player(runtime,driver,()=>{clock+=3;},sample=>samples.push(sample));
 player.start();clock=20;callbacks[0]!(20);
 expect(samples).toEqual([{intervalMs:20,tickMs:2,renderCallbackMs:3}]);
 player.stop();callbacks[1]!(40);expect(samples).toHaveLength(1);
});
it("preserves the no-observer path without per-frame clock reads",()=>{
 let reads=0;const callbacks:((t:number)=>void)[]=[];
 const driver:FrameDriver={request:cb=>callbacks.push(cb),cancel:()=>{},now:()=>{reads++;return 0;}};
 const player=new Player(new Runtime(),driver,()=>{});player.start();callbacks[0]!(20);
 expect(reads).toBe(1);player.stop();
});
