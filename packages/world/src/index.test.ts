import {describe,it,expect} from "vitest";
import {chunkAddress,ChunkStore,WorldRegistry} from "./index";
describe("world foundation",()=>{
 it("maps negative positions correctly",()=>expect(chunkAddress({x:-1,y:-33},32)).toEqual({chunk:{x:-1,y:-2},local:{x:31,y:31}}));
 it("rejects invalid chunk sizes",()=>expect(()=>chunkAddress({x:0,y:0},0)).toThrow(RangeError));
 it("isolates chunks",()=>{const store=new ChunkStore<string>();store.set({x:0,y:0},"a");store.set({x:-1,y:0},"b");expect(store.get({x:0,y:0})).toBe("a");expect(store.remove({x:-1,y:0})).toBe(true);expect(store.size).toBe(1);});
 it("registers distinct worlds",()=>{const worlds=new WorldRegistry<number>();worlds.register("a",1);worlds.register("b",2);expect(worlds.get("b")).toBe(2);expect(()=>worlds.register("a",3)).toThrow();});
});
