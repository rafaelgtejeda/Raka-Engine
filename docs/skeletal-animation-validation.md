# Skeletal animation acceptance

The automated tests do not establish visual correctness. Run the following browser demo using a Vite entry point in a workspace with PixiJS and access to the graphics source.

```ts
import {Application,Texture} from "pixi.js";
import {SkeletalSpriteView} from "../packages/graphics/src/skeletal-sprite";
import {applySkeletonIK} from "../packages/animation/src/skeleton-ik";
const app=new Application();
await app.init({width:640,height:480,background:0x202030});
document.body.appendChild(app.canvas);
const view=new SkeletalSpriteView();
view.position.set(320,240);
app.stage.addChild(view);
const bones=[
 {name:"arm",parent:null,x:0,y:0,rotation:0},
 {name:"elbow",parent:"arm",x:80,y:0,rotation:0},
 {name:"hand",parent:"elbow",x:60,y:0,rotation:0}
];
const attachments=bones.map((b,order)=>({bone:b.name,textureId:"marker",x:0,y:0,rotation:0,order}));
let time=0;
app.ticker.add(t=>{
 time+=t.deltaMS/1000;
 const pose=applySkeletonIK(bones,"arm","elbow","hand",90*Math.cos(time),90*Math.sin(time));
 view.updatePose(pose.bones,attachments,()=>Texture.WHITE);
 for(const part of view.children){part.scale.set(12);}
});
```

## Acceptance checklist (pending manual execution)
- Verify smooth motion, both bend directions and unreachable targets.
- Verify sprite order, pivot and texture changes.
- In the main tile renderer, walk behind and in front of tall scenery; verify occlusion.
- Compare skeletal actor tint with adjacent billboards under colored lights and fog.
- Measure frame times and memory with 1, 10 and 100 actors on target hardware.
- Remove actors and dispose the renderer; verify resources are released.

Known risk: skeletal views are children of the tile Graphics layer, so interleaving with tile draw commands and per-actor lighting require explicit verification. Do not mark visual acceptance complete solely on CI success.
