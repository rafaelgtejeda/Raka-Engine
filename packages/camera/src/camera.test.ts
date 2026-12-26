import {it,expect} from "vitest";
import {Camera} from "./index";
it("round trips coordinates at zoom",()=>{const c=new Camera(20,-10);c.zoom=2;const p={x:15,y:25};expect(c.toWorld(c.toScreen(p))).toEqual(p);});
it("rejects zero zoom",()=>{const c=new Camera();expect(()=>{c.zoom=0}).toThrow();});