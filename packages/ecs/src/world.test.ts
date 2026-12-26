import {it,expect} from "vitest";
import {World,Component} from "./index";
it("queries components and removes destroyed entities",()=>{
 const world=new World(); const position=new Component<{x:number}>(); const id=world.create();
 world.set(id,position,{x:3}); expect(world.get(id,position)).toEqual({x:3});
 expect(world.query(position)).toEqual([id]); world.destroy(id); expect(world.query(position)).toEqual([]);
 expect(()=>world.set(id,position,{x:4})).toThrow();
});