import {it,expect} from "vitest";import {Runtime} from "./index";
it("updates systems only while running",()=>{const runtime=new Runtime();let count=0;const remove=runtime.addSystem(()=>count++);runtime.tick(1/60);expect(count).toBe(0);runtime.start();runtime.tick(1/60);expect(count).toBe(1);remove();runtime.tick(1/60);expect(count).toBe(1);runtime.stop();runtime.tick(1/60);expect(count).toBe(1);});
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
