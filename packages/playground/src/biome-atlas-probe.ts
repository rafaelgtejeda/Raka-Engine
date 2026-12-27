import {PixiTileRenderer} from "../../graphics/src/index";
import {qualityProfiles} from "../../graphics/src/quality";
/** Browser test fixture: contrasting frames make wrong atlas UVs observable. */
export async function createAtlasProbe():Promise<boolean>{
 const host=document.createElement("div");host.id="atlas-regression";Object.assign(host.style,{position:"fixed",top:"0",left:"0",width:"160px",height:"160px",zIndex:"1000"});document.body.append(host);
 const renderer=await PixiTileRenderer.mount(host,qualityProfiles.medium);
 const atlas=document.createElement("canvas");atlas.width=64;atlas.height=32;const ctx=atlas.getContext("2d")!;
 ctx.fillStyle="#ff0000";ctx.fillRect(0,0,32,32);ctx.fillStyle="#0000ff";ctx.fillRect(32,0,32,32);
 renderer.registerCanvasTexture("probe-atlas",atlas);renderer.registerFrame("red-frame","probe-atlas",{x:0,y:0,width:32,height:32});
 renderer.render([{x:0,y:0,z:0,color:0xffffff,textureId:"red-frame",billboard:{width:100,height:100}}],undefined,{x:80,y:120,scale:1});
 window.addEventListener("dispose-atlas-probe",()=>{renderer.dispose();host.remove();},{once:true});
 await new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));return true;
}
