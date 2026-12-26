import {it,expect} from "vitest";
import {resolveSkeleton,blendBonePose} from "./skeleton";
it("inherits parent rotation and translation",()=>{
 const pose=resolveSkeleton([{name:"root",parent:null,x:2,y:3,rotation:Math.PI/2},{name:"hand",parent:"root",x:4,y:0,rotation:.2}]);
 expect(pose.get("hand")?.x).toBeCloseTo(2);
 expect(pose.get("hand")?.y).toBeCloseTo(7);
 expect(pose.get("hand")?.rotation).toBeCloseTo(Math.PI/2+.2);
});
it("rejects invalid hierarchy",()=>{
 expect(()=>resolveSkeleton([{name:"a",parent:"a",x:0,y:0,rotation:0}])).toThrow();
});
it("blends across the angular wrap",()=>{
 const p=blendBonePose({x:0,y:0,rotation:170*Math.PI/180},{x:4,y:2,rotation:-170*Math.PI/180},.5);
 expect(p.x).toBe(2);expect(p.y).toBe(1);expect(p.rotation).toBeCloseTo(Math.PI);
});
