import {describe,expect,it} from "vitest";
import {disasterParticles} from "./disaster-fx";
describe("bounded local disaster graphics",()=>{
 it("shares a fixed particle budget and is deterministic without a physics body per particle",()=>{
  const events=Array.from({length:8},(_,i)=>({id:i+1,kind:"tornado" as const,x:6,y:6,radius:5,intensity:1,duration:10,start:0,end:10}));
  const a=disasterParticles(events,2,32,16,12);expect(a.length).toBeGreaterThan(0);expect(a.length).toBeLessThanOrEqual(32);expect(disasterParticles(events,2,32,16,12)).toEqual(a);expect(disasterParticles(events,3,32,16,12)).not.toEqual(a);
 });
});
