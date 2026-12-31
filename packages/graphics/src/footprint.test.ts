import {it,expect} from "vitest";
import {project,projectTileFootprint} from "./contracts";
it("projects finite body around the actual isometric tile centre and preserves full tile corners",()=>{
 const corners=projectTileFootprint(2,1,8,{halfWidth:.5,halfDepth:.5});
 const p=project(2,1,8);
 expect(corners).toEqual([{x:p.x,y:p.y},{x:p.x+32,y:p.y+16},{x:p.x,y:p.y+32},{x:p.x-32,y:p.y+16}]);
 const smaller=projectTileFootprint(2,1,8,{halfWidth:.25,halfDepth:.25});
 expect(smaller[1]).toEqual({x:p.x+16,y:p.y+16});
 expect(()=>projectTileFootprint(0,0,0,{halfWidth:0,halfDepth:1})).toThrow(RangeError);
});
