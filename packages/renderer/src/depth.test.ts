import {it,expect} from "vitest";
import {depthSort} from "./index";
it("orders by layer then depth without mutating input",()=>{const items=[{id:1,x:4,y:3,layer:0,asset:"a"},{id:2,x:1,y:1,layer:0,asset:"b"},{id:3,x:0,y:0,layer:1,asset:"c"}];expect(depthSort(items).map(i=>i.id)).toEqual([2,1,3]);expect(items.map(i=>i.id)).toEqual([1,2,3]);});

it("keeps equal-depth overlap deterministic regardless of submission order",()=>{
 const a={id:7,x:3,y:1,layer:0,asset:"character"};
 const b={id:2,x:1,y:3,layer:0,asset:"prop"};
 expect(depthSort([a,b]).map(i=>i.id)).toEqual([2,7]);
 expect(depthSort([b,a]).map(i=>i.id)).toEqual([2,7]);
});
it("changes single-tile occlusion order when a character crosses a prop",()=>{
 const prop={id:1,x:2,y:2,layer:0,asset:"prop"};
 const character={id:2,x:1,y:2,layer:0,asset:"character"};
 expect(depthSort([prop,character]).map(i=>i.id)).toEqual([2,1]);
 expect(depthSort([prop,{...character,x:3}]).map(i=>i.id)).toEqual([1,2]);
});
