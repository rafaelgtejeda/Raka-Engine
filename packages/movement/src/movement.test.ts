import {it,expect} from "vitest";import {moveTowards} from "./index";
it("moves at the specified speed",()=>expect(moveTowards({x:0,y:0},{x:10,y:0},2,0.5)).toEqual({x:1,y:0}));
it("does not overshoot",()=>expect(moveTowards({x:0,y:0},{x:1,y:0},10,1)).toEqual({x:1,y:0}));