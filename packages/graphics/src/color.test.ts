import {describe,it,expect} from "vitest";
import {shadeColor,shadeRGB} from "./color";

describe("pure color calculations",()=>{
 it("preserves unmodified colors",()=>expect(shadeColor(0xabcdef,1,0,0)).toBe(0xabcdef));
 it("applies colored illumination independently",()=>expect(shadeRGB(0xffffff,{r:1,g:0,b:0},0,0)).toBe(0xff0000));
 it("replaces the surface with fully opaque fog",()=>expect(shadeColor(0xffffff,0,1,0x123456)).toBe(0x123456));
 it("rejects invalid illumination",()=>expect(()=>shadeRGB(0xffffff,{r:2,g:0,b:0},0,0)).toThrow(RangeError));
});
