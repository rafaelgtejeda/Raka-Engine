import {it,expect} from "vitest";
import {Tilemap} from "./index";
it("supports sparse negative coordinates",()=>{const map=new Tilemap<string>();map.set(-2,5,"grass");expect(map.get(-2,5)).toBe("grass");expect([...map.entries()]).toEqual([{x:-2,y:5,value:"grass"}]);map.delete(-2,5);expect(map.get(-2,5)).toBeUndefined();});