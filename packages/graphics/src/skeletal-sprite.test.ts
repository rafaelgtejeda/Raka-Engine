import {it,expect} from "vitest";
import {Texture} from "pixi.js";
import {SkeletalSpriteView} from "./skeletal-sprite";
it("updates skeletal parts without recreating sprites",()=>{
 const view=new SkeletalSpriteView();
 const bones=[{name:"root",parent:null,x:3,y:4,rotation:Math.PI/2}];
 const attachments=[{bone:"root",textureId:"part",x:2,y:0,rotation:0,order:0}];
 view.updatePose(bones,attachments,()=>Texture.EMPTY);
 const part=view.children[0]!;
 expect(part.x).toBeCloseTo(3);expect(part.y).toBeCloseTo(6);
 view.updatePose([{...bones[0]!,rotation:0}],attachments,()=>Texture.EMPTY);
 expect(view.children[0]).toBe(part);expect(part.x).toBeCloseTo(5);
 view.updatePose(bones,[],()=>Texture.EMPTY);
 expect(view.children).toHaveLength(0);
 view.destroy({children:true});
});
