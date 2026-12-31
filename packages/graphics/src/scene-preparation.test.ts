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

it("preserves flat ground behind moving footprint overlays while keeping their depth order",()=>{
 const background={x:6,y:5,z:0,color:0};
 const first={x:5.82,y:4.7,z:8,color:1,renderLayer:1 as const,footprint:{halfWidth:.09,halfDepth:.22}};
 const second={x:6.4,y:5,z:6,color:2,renderLayer:1 as const,footprint:{halfWidth:.22,halfDepth:.09}};
 expect(orderTiles([second,first,background])).toEqual([background,first,second]);
});
