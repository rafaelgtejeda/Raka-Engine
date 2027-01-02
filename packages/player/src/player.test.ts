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

it("never renders or schedules a stale frame if an update stops the player",()=>{
 const callbacks:((t:number)=>void)[]=[];let renders=0;
 const driver:FrameDriver={request:cb=>callbacks.push(cb),cancel:()=>{},now:()=>0};
 const runtime=new Runtime(),player=new Player(runtime,driver,()=>renders++);
 const remove=runtime.addSystem(()=>player.stop());
 player.start();callbacks[0]!(20);expect(renders).toBe(0);expect(callbacks).toHaveLength(1);
 remove();player.start();callbacks[1]!(20);expect(renders).toBe(1);player.stop();
});

it("stops on critical runtime error, permits explicit restart, and ignores stale callbacks",()=>{
 const callbacks:((t:number)=>void)[]=[];let renders=0;
 const driver:FrameDriver={request:cb=>callbacks.push(cb),cancel:()=>{},now:()=>0};
 const runtime=new Runtime(),player=new Player(runtime,driver,()=>renders++);
 const remove=runtime.addSystem(()=>{throw new Error("solver failed");});
 player.start();expect(()=>callbacks[0]!(20)).toThrow("solver failed");
 expect(runtime.isRunning).toBe(false);expect(renders).toBe(0);expect(callbacks).toHaveLength(1);
 remove();player.start();callbacks[0]!(40);expect(renders).toBe(0);callbacks[1]!(20);
 expect(renders).toBe(1);player.stop();
});

it("does not report partial timing when an observer is registered during a tick",()=>{
 const callbacks:((t:number)=>void)[]=[];let clock=0,installed=false;
 const driver:FrameDriver={request:cb=>callbacks.push(cb),cancel:()=>{},now:()=>clock};
 const runtime=new Runtime(),samples:import("./index").PlayerFrameTiming[]=[];
 const player=new Player(runtime,driver,()=>{clock+=3;});
 runtime.addSystem(()=>{clock+=2;if(!installed){installed=true;player.setFrameObserver(sample=>samples.push(sample));}});
 player.start();clock=20;callbacks[0]!(20);expect(samples).toHaveLength(0);
 clock=40;callbacks[1]!(40);expect(samples).toEqual([{intervalMs:20,tickMs:2,renderCallbackMs:3}]);player.stop();
});

it("does not emit frame timing or queue a frame when render stops the runtime directly",()=>{
 const callbacks:((t:number)=>void)[]=[];let observed=0,renders=0;
 const driver:FrameDriver={request:cb=>callbacks.push(cb),cancel:()=>{},now:()=>0};
 const runtime=new Runtime(),player=new Player(runtime,driver,()=>{renders++;runtime.stop();},()=>observed++);
 player.start();callbacks[0]!(20);
 expect([renders,observed,runtime.isRunning,callbacks.length]).toEqual([1,0,false,1]);
 player.start();callbacks[1]!(20);expect([renders,observed,callbacks.length]).toEqual([2,0,2]);
});
