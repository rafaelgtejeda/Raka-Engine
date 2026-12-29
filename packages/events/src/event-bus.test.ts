import {describe,it,expect} from "vitest";
import {EventBus} from "./index";
describe("event contracts",()=>{
 it("preserves registration order, reports observer failures and delivers to other subscribers",()=>{
  const bus=new EventBus<{tick:number}>(),seen:number[]=[];
  bus.on("tick",n=>seen.push(n));bus.on("tick",()=>{throw new Error("bad UI");});bus.on("tick",n=>seen.push(n*2));
  const result=bus.emitIsolated("tick",3);
  expect(seen).toEqual([3,6]);expect(result.delivered).toBe(2);expect(result.failed).toBe(1);
  expect(result.errors[0]).toEqual(new Error("bad UI"));
  expect(()=>bus.emit("tick",3)).toThrow("bad UI");
 });
 it("defines snapshot delivery, bounds subscriptions and makes cancellation idempotent",()=>{
  const bus=new EventBus<{tick:number}>(2),seen:number[]=[];
  let remove=()=>{};
  bus.on("tick",n=>{seen.push(n);remove();});remove=bus.on("tick",n=>seen.push(n*2));
  expect(()=>bus.on("tick",()=>{})).toThrow();bus.emitIsolated("tick",2);bus.emitIsolated("tick",3);
  expect(seen).toEqual([2,4,3]);remove();bus.on("tick",()=>{});
  bus.clear();remove();bus.on("tick",()=>{});bus.on("tick",()=>{});
  expect(()=>bus.on("tick",()=>{})).toThrow();
 });
 it("rejects recursive isolated dispatch without losing later notifications",()=>{
  const bus=new EventBus<{tick:number}>(),seen:number[]=[];
  bus.on("tick",n=>{bus.emitIsolated("tick",n);});bus.on("tick",n=>seen.push(n));
  expect(bus.emitIsolated("tick",1).failed).toBe(1);expect(seen).toEqual([1]);
 });
});
