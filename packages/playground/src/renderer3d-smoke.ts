import {LevelRoadNetwork,asphaltMaterial} from "@raka/world";
import {buildRoadDeckMeshes,WebGL2MeshRenderer,srgbHexToLinear,type Frame3D,type PbrFactors} from "../../renderer/src/index";
const canvas=document.querySelector<HTMLCanvasElement>("#gpu")!,result=document.querySelector<HTMLElement>("#result")!;
function run(){
 const gl=canvas.getContext("webgl2",{antialias:false,preserveDrawingBuffer:true});if(!gl)throw new Error("WebGL2 unavailable");
 const network=new LevelRoadNetwork({nodes:[{id:"w",x:-40,y:0,z:0},{id:"e",x:40,y:0,z:0},{id:"n",x:0,y:-25,z:6},{id:"s",x:0,y:25,z:6}],segments:[{id:"road",from:"w",to:"e",kind:"ground",width:8,surface:"asphalt"},{id:"viaduct",from:"n",to:"s",kind:"viaduct",width:8,surface:"asphalt",deckThickness:.65}]});
 const [road,upper]=buildRoadDeckMeshes(network.config);
 if(!road||!upper)throw new Error("Road mesh missing");
 const renderer=new WebGL2MeshRenderer(gl);
 const low=renderer.upload(road.top),high=renderer.upload(upper.top);
 const frame:Frame3D={viewProjection:new Float32Array([.023,0,0,0,0,.035,0,0,0,0,-.08,0,0,0,0,1]),eye:[0,0,30],lightDirection:[0,0,1],lightRadiance:[3,3,3],ambient:[.12,.12,.12],clearColor:[.11,.16,.18]};
 const material=(color:number):PbrFactors=>({baseColor:srgbHexToLinear(color),roughness:.8,metallic:0,emissive:[0,0,0]});
 const lower={mesh:low,material:material(0x35c46e)},higher={mesh:high,material:material(0xf0643c)};
 const pixel=(x:number,y:number)=>{const p=new Uint8Array(4);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);return [...p];};
 const center=()=>pixel(canvas.width/2,canvas.height/2);
 renderer.render(frame,[lower,higher]);const forward=center();
 renderer.render(frame,[higher,lower]);const reverse=center(),lowerOnly=pixel(70,150),upperOnly=pixel(200,220);
 const asphalt=(condition:ReturnType<LevelRoadNetwork["sample"]>):PbrFactors=>{if(!condition)throw new Error("Missing road state");const v=asphaltMaterial(.4,condition.condition);return {baseColor:srgbHexToLinear(v.albedo),roughness:v.roughness,metallic:v.metallic,emissive:[0,0,0]};};
 const dry=asphalt(network.sample("road",40));network.step({rain:1,sun:0,temperatureC:22},30);const wet=asphalt(network.sample("road",40));
 // Exercise actual climate-derived factors on GPU, then restore diagnostic colors for screenshot.
 renderer.render(frame,[{mesh:low,material:dry}]);const dryPixel=center();
 renderer.render(frame,[{mesh:low,material:wet}]);const wetPixel=center();
 renderer.render(frame,[higher,lower]);
 const error=gl.getError();renderer.dispose();
 return {forward,reverse,lowerOnly,upperOnly,dryPixel,wetPixel,dryRoughness:dry.roughness,wetRoughness:wet.roughness,levels:network.at(0,0).map(v=>v.z),error};
}
try{const metrics=run();result.textContent=JSON.stringify(metrics,null,2);result.dataset.status="ready";}catch(e){result.textContent=String(e);result.dataset.status="error";throw e;}
