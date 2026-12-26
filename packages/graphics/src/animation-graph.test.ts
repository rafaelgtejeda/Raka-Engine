import {it,expect} from "vitest";import {SpriteAnimator} from "./sprite-animation";import {SpriteAnimationGraph} from "./animation-graph";it("switches atlas frames when the state changes",()=>{const a=new SpriteAnimator();a.register("idle",["i"],1);a.register("attack",["a","b"],2,false);const g=new SpriteAnimationGraph<{attack:boolean}>(a,"idle",["idle","attack"],[{from:"idle",to:"attack",when:c=>c.attack}]);g.update(.5,{attack:true});expect(a.frame).toBe("a");g.update(.5,{attack:false});expect(a.frame).toBe("b");});
it("blends state entry while destination playback advances",()=>{
 const a=new SpriteAnimator();a.register("idle",["i"],1);a.register("walk",["w1","w2"],4);
 const g=new SpriteAnimationGraph<{walk:boolean}>(a,"idle",["idle","walk"],[{from:"idle",to:"walk",when:c=>c.walk}],0.5);
 g.update(0,{walk:true});
 expect(g.crossfade.layers).toEqual([{frame:"i",alpha:1},{frame:"w1",alpha:0}]);
 g.update(0.25,{walk:true});
 expect(g.crossfade.layers).toEqual([{frame:"i",alpha:0.5},{frame:"w2",alpha:0.5}]);
 g.update(0.25,{walk:true});
 expect(g.crossfade.layers).toEqual([{frame:"w1",alpha:1}]);
});
