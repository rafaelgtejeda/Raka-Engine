import {describe,it,expect} from "vitest";
import {updateRoadCondition} from "./road-weather";
const dry={wetness:0,mud:0,ice:0,grip:1,dust:1};
describe("road weather",()=>{
 it("forms mud and reduces grip on dirt",()=>{const p=updateRoadCondition("dirt",dry,{rain:1,sun:0,temperatureC:20},60);expect(p.wetness).toBeGreaterThan(0);expect(p.mud).toBeGreaterThan(0);expect(p.grip).toBeLessThan(1);});
 it("dries gradually",()=>{const p=updateRoadCondition("asphalt",{...dry,wetness:1},{rain:0,sun:1,temperatureC:20},10);expect(p.wetness).toBeGreaterThan(0);expect(p.wetness).toBeLessThan(1);});
 it("forms ice below freezing",()=>expect(updateRoadCondition("asphalt",{...dry,wetness:1},{rain:0,sun:0,temperatureC:-5},30).ice).toBeGreaterThan(0));
 it("rejects negative time",()=>expect(()=>updateRoadCondition("dirt",dry,{rain:0,sun:0,temperatureC:20},-1)).toThrow(RangeError));
});
