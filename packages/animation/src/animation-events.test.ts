import {it,expect} from "vitest";
import {sampleAnimationEvents} from "./index";
const events=[{time:0,payload:"start"},{time:.5,payload:"step"}];
it("emits events in order across loops without repeating boundaries",()=>{
 expect(sampleAnimationEvents(events,1,true,-.1,1.5).map(e=>e.elapsed)).toEqual([0,.5,1,1.5]);
 expect(sampleAnimationEvents(events,1,true,.5,1).map(e=>e.payload)).toEqual(["start"]);
});
it("does not repeat non-looping clips",()=>{
 expect(sampleAnimationEvents(events,1,false,0,3).map(e=>e.payload)).toEqual(["step"]);
});
it("rejects invalid event times",()=>{
 expect(()=>sampleAnimationEvents([{time:1,payload:"bad"}],1,true,0,2)).toThrow();
});
