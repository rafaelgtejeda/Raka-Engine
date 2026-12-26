import {describe,it,expect} from "vitest";
import {orderTiles,prepareColor} from "./scene-preparation";
import {qualityProfiles} from "./quality";
describe("scene preparation",()=>{
 it("orders by depth and elevation without mutating input",()=>{
  const tiles=[{x:2,y:2,z:0,color:0},{x:0,y:0,z:2,color:0},{x:0,y:0,z:0,color:0}];
  expect(orderTiles(tiles)).toEqual([tiles[2],tiles[1],tiles[0]]);
  expect(tiles[0]?.x).toBe(2);
 });
 it("preserves base color without environment",()=>{
  expect(prepareColor({x:0,y:0,z:0,color:0xabcdef},[],qualityProfiles.high)).toBe(0xabcdef);
 });
});
