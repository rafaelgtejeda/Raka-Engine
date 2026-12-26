import {it,expect} from "vitest";
import {findPath} from "./index";
it("routes around obstacles",()=>{const path=findPath({x:0,y:0},{x:2,y:0},{width:3,height:2,isBlocked:(x,y)=>x===1&&y===0});expect(path).toHaveLength(5);expect(path?.at(-1)).toEqual({x:2,y:0});});
it("returns null for blocked goal",()=>expect(findPath({x:0,y:0},{x:1,y:0},{width:2,height:1,isBlocked:x=>x===1})).toBeNull());