import {it,expect} from "vitest";
import {resolveSkeleton,type Bone2D} from "./skeleton";
import {applySkeletonIK} from "./skeleton-ik";
it("reaches a world target under a rotated parent without mutating the input",()=>{
 const bones:Bone2D[]=[{name:"body",parent:null,x:5,y:3,rotation:Math.PI/2},{name:"arm",parent:"body",x:1,y:0,rotation:0},{name:"elbow",parent:"arm",x:2,y:0,rotation:0},{name:"hand",parent:"elbow",x:1,y:0,rotation:0}];
 const result=applySkeletonIK(bones,"arm","elbow","hand",4,6);
 expect(result.reached).toBe(true);
 const hand=resolveSkeleton(result.bones).get("hand")!;
 expect(hand.x).toBeCloseTo(4);expect(hand.y).toBeCloseTo(6);
 expect(bones[2]?.rotation).toBe(0);
});
