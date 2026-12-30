import { describe, expect, it } from "vitest";
import { moveTowardsOnGrid } from "./index";
import { CollisionGrid } from "../../physics/src/index";
import { Runtime } from "../../runtime/src/index";
import { Component } from "../../ecs/src/index";
import { surfaceMovementFactor } from "../../player/src/surface-climate";

describe("movement integrates runtime and mutable surfaces", () => {
  const start={x:0,y:0}, goal={x:4,y:0};
  it("rejects a proposed high-speed step atomically and resumes after reopening",()=>{
    const grid=new CollisionGrid(),options={isBlocked:(x:number,y:number)=>grid.isBlocked(x,y)};
    grid.setBlocked(2,0);
    const hit=moveTowardsOnGrid(start,goal,100,1,options);
    expect(hit.position).toEqual(start);expect(hit.sweep.kind).toBe("blocked");
    grid.setBlocked(2,0,false);
    expect(moveTowardsOnGrid(start,goal,100,1,options)).toEqual({position:goal,sweep:{kind:"clear"}});
  });
  it("preserves deterministic ECS state across frame partitions and respects a closure after planning",()=>{
    const run=(frames:number[])=>{
      const runtime=new Runtime(),grid=new CollisionGrid(),position=new Component<typeof start>();
      const entity=runtime.world.create();runtime.world.set(entity,position,start);
      let ticks=0;runtime.addSystem((world,dt)=>{
        if(++ticks===3)grid.setBlocked(2,0);
        const current=world.get(entity,position)!;
        const result=moveTowardsOnGrid(current,goal,18,dt,{isBlocked:(x,y)=>grid.isBlocked(x,y)});
        world.set(entity,position,result.position);
      });
      // Closure arrives before the third tick; first two steps travel only .6.
      runtime.start();for(const frame of frames)runtime.tick(frame);
      return runtime.world.get(entity,position);
    };
    // Use a closure farther down the route and identical partitions.
    expect(run([5/60,2/60])).toEqual(run(Array(7).fill(1/60)));
    expect(run([5/60,2/60])!.x).toBeCloseTo(1.2);
  });
  it("uses shared road/water movement factor and refuses a flooded destination",()=>{
    const road={wetness:0,mud:0,ice:0,grip:1,dust:0};
    const water={elevation:0,depth:.5,wetness:1,flowX:0,flowY:0,shore:false};
    const dry=moveTowardsOnGrid(start,goal,2,1,{isBlocked:()=>false});
    const wet=moveTowardsOnGrid(start,goal,2*surfaceMovementFactor(water,road),1,{isBlocked:()=>false});
    expect(wet.position.x).toBeLessThan(dry.position.x);
    expect(moveTowardsOnGrid(start,goal,4,1,{isBlocked:x=>x===4}).position).toEqual(start);
  });
  it("does not advance when the sweep budget is exhausted",()=>{
    const result=moveTowardsOnGrid(start,goal,100,1,{isBlocked:()=>false,maxCrossings:1});
    expect(result).toEqual({position:start,sweep:{kind:"budget"}});
  });
});
