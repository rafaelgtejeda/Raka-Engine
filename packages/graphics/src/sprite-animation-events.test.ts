import {it,expect} from "vitest";
import {SpriteAnimator} from "./sprite-animation";
it("dispatches markers across loops and respects pause and unsubscribe",()=>{
 const a=new SpriteAnimator();a.register("walk",["a","b"],2);
 a.setEvents("walk",[{time:0,payload:"start"},{time:.5,payload:"step"}]);
 const seen:string[]=[];const off=a.onEvent(e=>seen.push(e.payload));
 a.play("walk");a.step(1.5);a.pause();a.step(1);
 expect(seen).toEqual(["start","step","start","step"]);
 a.play("walk");a.step(.5);expect(seen.at(-1)).toBe("start");
 off();a.step(.5);expect(seen).toHaveLength(5);
});
