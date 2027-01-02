import {it,expect} from "vitest";import {Runtime} from "./index";
it("updates systems only while running",()=>{const runtime=new Runtime();let count=0;const remove=runtime.addSystem(()=>count++);runtime.tick(1/60);expect(count).toBe(0);runtime.start();runtime.tick(1/60);expect(count).toBe(1);remove();runtime.tick(1/60);expect(count).toBe(1);runtime.stop();runtime.tick(1/60);expect(count).toBe(1);});
it("keeps accumulated simulation time when start is called twice",()=>{
 const runtime=new Runtime();let ticks=0;runtime.addSystem(()=>ticks++);
 runtime.start();expect(runtime.tick(1/120)).toBeCloseTo(.5);
 runtime.start();expect(runtime.tick(1/120)).toBe(0);expect(ticks).toBe(1);
});
it("finishes the current tick but discards catch-up and fractional time on stop",()=>{
 const runtime=new Runtime();const trace:string[]=[];
 const remove=runtime.addSystem(()=>{trace.push("stop");runtime.stop();});
 runtime.addSystem(()=>trace.push("second"));
 runtime.start();expect(runtime.tick(1)).toBe(0);expect(trace).toEqual(["stop","second"]);
 expect(runtime.tick(1)).toBe(0);
 remove();runtime.start();expect(runtime.tick(1/120)).toBeCloseTo(.5);
 expect(trace).toEqual(["stop","second"]);
 runtime.tick(1/120);expect(trace).toEqual(["stop","second","second"]);
});
it("rejects recursive simulation ticks and releases the guard after an error",()=>{
 const runtime=new Runtime();let ticks=0;
 const remove=runtime.addSystem(()=>{ticks++;runtime.tick(1/60);});
 runtime.start();expect(()=>runtime.tick(1/60)).toThrow(/reentrant/i);expect(ticks).toBe(1);
 remove();runtime.addSystem(()=>ticks++);runtime.tick(1/60);expect(ticks).toBe(2);
});
it("freezes system membership for each tick and applies changes on the next tick",()=>{
 const runtime=new Runtime();const trace:string[]=[];
 const late=()=>{trace.push("late");};
 let removeSecond:()=>void=()=>{};
 runtime.addSystem(()=>{trace.push("first");removeSecond();runtime.addSystem(late);});
 removeSecond=runtime.addSystem(()=>trace.push("second"));
 runtime.start();runtime.tick(2/60);expect(trace).toEqual(["first","second","first","late"]);
});
it("discards remaining elapsed time on a system failure without hiding the error",()=>{
 const runtime=new Runtime();const failure=new Error("system failure");
 const remove=runtime.addSystem(()=>{throw failure;});
 runtime.start();expect(()=>runtime.tick(1)).toThrow(failure);
 remove();let count=0;runtime.addSystem(()=>count++);
 expect(runtime.tick(0)).toBe(0);expect(count).toBe(0);
 expect(runtime.tick(1/60)).toBe(0);expect(count).toBe(1);
});
