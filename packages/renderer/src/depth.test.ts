import {it,expect} from "vitest";
import {depthSort} from "./index";
it("orders by layer then depth without mutating input",()=>{const items=[{id:1,x:4,y:3,layer:0,asset:"a"},{id:2,x:1,y:1,layer:0,asset:"b"},{id:3,x:0,y:0,layer:1,asset:"c"}];expect(depthSort(items).map(i=>i.id)).toEqual([2,1,3]);expect(items.map(i=>i.id)).toEqual([1,2,3]);});