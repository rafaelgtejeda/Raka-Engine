import {it,expect} from "vitest";
import {World} from "../../ecs/src/index";
import {KinematicBodySystem} from "./index";
const volume={halfWidth:.2,halfDepth:.2,bottom:0,top:1.8},environment={isBlocked:()=>false};
it("uses ECS live body and intent components; idle bodies remain solid and destruction releases them",()=>{
 const world=new World(),system=new KinematicBodySystem(),a=world.create(),b=world.create();
 world.set(a,system.pose,{position:{x:0,y:0},volume});
 world.set(b,system.pose,{position:{x:1,y:0},volume});
 world.set(a,system.intent,{target:{x:2,y:0},speed:2});
 system.step(world,1,environment);
 expect(world.get(a,system.pose)?.position).toEqual({x:0,y:0});
 expect(world.get(a,system.outcome)?.dynamic.kind).toBe("blocked");
 world.destroy(b);system.step(world,1,environment);
 expect(world.get(a,system.pose)?.position).toEqual({x:2,y:0});
 world.remove(a,system.intent);system.step(world,1,environment);
 expect(world.has(a,system.outcome)).toBe(false);
});
it("rotates decision priority on subsequent ticks and keeps different heights independent",()=>{
 const world=new World(),system=new KinematicBodySystem(),a=world.create(),b=world.create();
 const reset=(stacked=false)=>{
  world.set(a,system.pose,{position:{x:-2,y:0},volume});world.set(b,system.pose,{position:{x:0,y:-2},volume:stacked?{...volume,bottom:2,top:3.8}:volume});
  world.set(a,system.intent,{target:{x:2,y:0},speed:4});world.set(b,system.intent,{target:{x:0,y:2},speed:4});
 };
 reset();system.step(world,1,environment);
 expect(world.get(a,system.outcome)?.dynamic.kind).toBe("clear");expect(world.get(b,system.outcome)?.dynamic.kind).toBe("blocked");
 reset();system.step(world,1,environment);
 expect(world.get(a,system.outcome)?.dynamic.kind).toBe("blocked");expect(world.get(b,system.outcome)?.dynamic.kind).toBe("clear");
 reset(true);system.step(world,1,environment);
 expect(world.get(a,system.outcome)?.dynamic.kind).toBe("clear");expect(world.get(b,system.outcome)?.dynamic.kind).toBe("clear");
});
it("preflights and does not partially publish invalid tick or failed world query",()=>{
 const world=new World(),system=new KinematicBodySystem(),a=world.create(),b=world.create();
 world.set(a,system.pose,{position:{x:0,y:0},volume});world.set(b,system.pose,{position:{x:3,y:0},volume});
 world.set(a,system.intent,{target:{x:1,y:0},speed:1});world.set(b,system.intent,{target:{x:4,y:0},speed:-1});
 expect(()=>system.step(world,1,environment)).toThrow();expect(world.get(a,system.pose)?.position).toEqual({x:0,y:0});
 world.set(b,system.intent,{target:{x:4,y:0},speed:1});
 expect(()=>system.step(world,1,{isBlocked:id=>{if(id===b)throw new Error("query failed");return false;}})).toThrow();
 expect(world.get(a,system.pose)?.position).toEqual({x:0,y:0});expect(world.get(b,system.pose)?.position).toEqual({x:3,y:0});
});
