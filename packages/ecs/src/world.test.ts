import {it,expect} from "vitest";
import {World,Component} from "./index";
it("queries components and removes destroyed entities",()=>{
 const world=new World(); const position=new Component<{x:number}>(); const id=world.create();
 world.set(id,position,{x:3}); expect(world.get(id,position)).toEqual({x:3});
 expect(world.query(position)).toEqual([id]); world.destroy(id); expect(world.query(position)).toEqual([]);
 expect(()=>world.set(id,position,{x:4})).toThrow();
});
it("preserves creation order with sparse components attached out of order",()=>{
 const world=new World(),position=new Component<number>(),vehicle=new Component<string>();
 const ids=Array.from({length:10000},()=>world.create());
 for(const id of ids)world.set(id,position,id);
 for(const index of [9999,51,4,800])world.set(ids[index]!,vehicle,"car");
 expect(world.query(position,vehicle)).toEqual([5,52,801,10000]);
 expect(world.query(vehicle,position)).toEqual([5,52,801,10000]);
 expect(world.query(new Component<number>())).toEqual([]);
 expect(world.size).toBe(10000);
});

it("detaches independently, distinguishes undefined presence and releases empty stores",()=>{
 const world=new World(),position=new Component<number>(),optional=new Component<undefined>();
 const id=world.create();world.set(id,position,9);world.set(id,optional,undefined);
 expect(world.has(id,optional)).toBe(true);
 expect(world.remove(id,optional)).toBe(true);
 expect(world.remove(id,optional)).toBe(false);
 expect(world.query(optional)).toEqual([]);
 expect(world.isAlive(id)).toBe(true);expect(world.get(id,position)).toBe(9);
 world.set(id,optional,undefined);expect(world.query(optional)).toEqual([id]);
 world.destroy(id);world.destroy(id);
 expect(world.has(id,position)).toBe(false);expect(world.query(optional)).toEqual([]);
 expect(world.isAlive(id)).toBe(false);expect(world.size).toBe(0);
 expect(world.create()).toBeGreaterThan(id);
});

it("query snapshots remain detached when components and entities change",()=>{
 const world=new World(),tag=new Component<boolean>();
 const a=world.create(),b=world.create();world.set(a,tag,true);world.set(b,tag,true);
 const snapshot=world.query(tag);world.destroy(a);world.remove(b,tag);
 expect(snapshot).toEqual([a,b]);expect(world.query(tag)).toEqual([]);
 expect(world.query()).toEqual([b]);
});
