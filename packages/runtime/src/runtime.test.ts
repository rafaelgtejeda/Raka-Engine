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
it("rejects recursive simulation ticks, stops, and permits explicit recovery",()=>{
 const runtime=new Runtime();let ticks=0;
 const remove=runtime.addSystem(()=>{ticks++;runtime.tick(1/60);});
 runtime.start();expect(()=>runtime.tick(1/60)).toThrow(/recursive/i);expect(ticks).toBe(1);
 expect(runtime.isRunning).toBe(false);remove();runtime.addSystem(()=>ticks++);
 runtime.tick(1/60);expect(ticks).toBe(1);runtime.start();runtime.tick(1/60);expect(ticks).toBe(2);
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
 expect(runtime.tick(1/60)).toBe(0);expect(count).toBe(0);expect(runtime.isRunning).toBe(false);
 runtime.start();expect(runtime.tick(1/60)).toBe(0);expect(count).toBe(1);
});

it("orders systems by priority, then registration, with changes applied next step",()=>{
 const r=new Runtime({step:0.1});const order:string[]=[];let changed=false;
 const removeLate=r.addSystem(()=>order.push("late"),10);
 r.addSystem(()=>{order.push("early");if(!changed){changed=true;removeLate();r.addSystem(()=>order.push("new"),-5);}},-10);
 r.addSystem(()=>order.push("middle-1"));r.addSystem(()=>order.push("middle-2"));
 r.start();r.tick(0.2);
 expect(order).toEqual(["early","middle-1","middle-2","late","early","new","middle-1","middle-2"]);
});

it("deduplicates and rejects invalid/conflicting registrations without stale disposers",()=>{
 const r=new Runtime({maxSystems:1}),fn=()=>{};
 const first=r.addSystem(fn),duplicate=r.addSystem(fn);
 expect(r.systemCount).toBe(1);expect(()=>r.addSystem(fn,1)).toThrow();
 expect(()=>r.addSystem(()=>{})).toThrow();expect(()=>r.addSystem(fn,NaN)).toThrow();
 first();const latest=r.addSystem(fn);duplicate();expect(r.systemCount).toBe(1);
 latest();expect(r.systemCount).toBe(0);
 expect(()=>new Runtime({maxSystems:0})).toThrow();
});

it("start is idempotent and stopping within a step completes only that step",()=>{
 const r=new Runtime({step:0.1});let updates=0,tail=0;
 r.addSystem(()=>{updates++;r.stop();});r.addSystem(()=>tail++);
 r.start();r.tick(0.05);r.start();r.tick(0.35);
 expect([updates,tail,r.isRunning]).toEqual([1,1,false]);r.tick(1);
 expect(updates).toBe(1);r.start();r.tick(0.1);expect([updates,tail]).toEqual([2,2]);
});

it("fails closed and propagates critical errors or recursive ticking",()=>{
 const r=new Runtime({step:0.1});let tail=0;
 const remove=r.addSystem(()=>r.tick(0.1));r.addSystem(()=>tail++);
 r.start();expect(()=>r.tick(0.1)).toThrow("Recursive runtime tick");
 expect(r.isRunning).toBe(false);expect(tail).toBe(0);
 remove();r.start();expect(r.tick(0.1)).toBe(0);expect(tail).toBe(1);
 const stop=r.addSystem(()=>{throw new Error("solver failed");},-1);
 expect(()=>r.tick(0.1)).toThrow("solver failed");expect(r.isRunning).toBe(false);
 stop();r.start();r.tick(0.1);expect(tail).toBe(2);
});

it("rejects a restart attempted by a later system after stop in the same step",()=>{
 const runtime=new Runtime({step:.1});const events:string[]=[];
 const release=runtime.addSystem(()=>{events.push("stop");runtime.stop();},-1);
 const restart=runtime.addSystem(()=>{events.push("restart");runtime.start();});
 runtime.start();expect(()=>runtime.tick(.3)).toThrow("Cannot restart runtime during tick");
 expect(events).toEqual(["stop","restart"]);expect(runtime.isRunning).toBe(false);
 release();restart();runtime.addSystem(()=>events.push("recovered"));
 runtime.start();runtime.tick(.1);expect(events).toEqual(["stop","restart","recovered"]);
});
