import {it,expect} from "vitest";
import {resolveSkeleton} from "./skeleton";
import {resolveSpriteAttachments} from "./skeleton-attachments";
it("transforms attachments and sorts by draw order",()=>{
 const pose=resolveSkeleton([{name:"hand",parent:null,x:2,y:3,rotation:Math.PI/2}]);
 const a={bone:"hand",textureId:"lamp",x:2,y:0,rotation:.2,order:2};
 const result=resolveSpriteAttachments(pose,[a,{...a,textureId:"arm",order:1}]);
 expect(result.map(v=>v.textureId)).toEqual(["arm","lamp"]);
 expect(result[1]?.x).toBeCloseTo(2);
 expect(result[1]?.y).toBeCloseTo(5);
 expect(result[1]?.rotation).toBeCloseTo(Math.PI/2+.2);
 expect(()=>resolveSpriteAttachments(pose,[{...a,bone:"missing"}])).toThrow();
});
