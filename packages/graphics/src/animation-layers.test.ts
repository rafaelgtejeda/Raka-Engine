import {it,expect} from "vitest";
import {SpriteAnimator} from "./sprite-animation";
import {SpriteAnimationLayers} from "./animation-layers";
it("orders and advances independent tracks",()=>{
 const a=new SpriteAnimator();a.register("walk",["a","b"],2);a.play("walk");
 const b=new SpriteAnimator();b.register("lamp",["c","d"],1);b.play("lamp");
 const layers=new SpriteAnimationLayers();layers.add("lamp",b,2,.5);layers.add("body",a,1);
 layers.step(.5);
 expect(layers.layers).toEqual([{name:"body",frame:"b",alpha:1},{name:"lamp",frame:"c",alpha:.5}]);
 expect(layers.remove("lamp")).toBe(true);
 expect(layers.layers).toHaveLength(1);
 expect(()=>layers.add("bad",a,0,2)).toThrow();
});
