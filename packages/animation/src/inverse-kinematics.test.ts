import {it,expect} from "vitest";
import {solveTwoBoneIK} from "./inverse-kinematics";
it("reaches a target with either bend direction",()=>{
 for(const bend of [1,-1] as const){
  const p=solveTwoBoneIK(2,1,2,1,bend);
  expect(p.reached).toBe(true);
  expect(2*Math.cos(p.shoulder)+Math.cos(p.shoulder+p.elbow)).toBeCloseTo(2);
  expect(2*Math.sin(p.shoulder)+Math.sin(p.shoulder+p.elbow)).toBeCloseTo(1);
 }
});
it("clamps unreachable targets",()=>{
 const p=solveTwoBoneIK(10,0,2,1);
 expect(p.reached).toBe(false);expect(p.elbow).toBeCloseTo(0);
 expect(solveTwoBoneIK(0,0,2,1).reached).toBe(false);
 expect(()=>solveTwoBoneIK(1,1,0,1)).toThrow();
});
