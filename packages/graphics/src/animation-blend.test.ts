import {it,expect} from "vitest";
import {SpriteCrossfade} from "./animation-blend";
it("crossfades deterministically and releases the old frame",()=>{
 const blend=new SpriteCrossfade();
 blend.transition("idle","walk",.2);
 blend.step(.1);
 expect(blend.layers).toEqual([{frame:"idle",alpha:.5},{frame:"walk",alpha:.5}]);
 blend.step(.1);
 expect(blend.layers).toEqual([{frame:"walk",alpha:1}]);
});
it("supports instant transitions and rejects invalid timing",()=>{
 const blend=new SpriteCrossfade();
 blend.transition("idle","walk",0);
 expect(blend.layers).toEqual([{frame:"walk",alpha:1}]);
 expect(()=>blend.step(-1)).toThrow();
 expect(()=>blend.transition("idle","walk",NaN)).toThrow();
});
