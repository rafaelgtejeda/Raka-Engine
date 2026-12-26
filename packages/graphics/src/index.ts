import {shadeColor,shadeRGB} from "./color";
export {shadeColor,shadeRGB} from "./color";
import {SkeletalSpriteView,SkeletalPoseCache} from "./skeletal-sprite";
import type {Bone2D,SpriteAttachment2D} from "@raka/animation";
import type {SpriteAnimationLayers} from "./animation-layers";
import type {SpriteCrossfade} from "./animation-blend";
import type {SpriteAnimator} from "./sprite-animation";
import {validateFrame,type AtlasFrame} from "./atlas";
import {diffuse,type Normal} from "./normals";
import {materialColor,type Material} from "./material";
import {Application,Graphics,Assets,Texture,Rectangle,ColorMatrixFilter,NoiseFilter,BlurFilter} from "pixi.js";
import {coloredIllumination,type Light} from "@raka/lighting";
import type {Segment} from "@raka/shadows";
import {visibility} from "@raka/shadows/soft";
import {qualityProfiles,validateQuality,type GraphicsQuality} from "./quality";
export interface Tile {skeletal?:{bones:readonly Bone2D[];attachments:readonly SpriteAttachment2D[]};x:number;y:number;z:number;color:number;height?:number;material?:Material;normal?:Normal;textureId?:string;animation?:SpriteAnimator;crossfade?:SpriteCrossfade;animationLayers?:SpriteAnimationLayers;billboard?:{width:number;height:number}}
export interface VisualParticle {x:number;y:number;z:number;radius:number;color:number;alpha:number}
export interface ColorGrade {saturation:number;brightness:number}
export interface Environment {ambient:number;fog:number;fogColor:number;lights:readonly Light[];walls?:readonly Segment[];particles?:readonly VisualParticle[];grade?:ColorGrade;grain?:number;blur?:number;vignette?:number;bloom?:number;shadowSoftness?:number}
export function project(x:number,y:number,z:number,w=64,h=32){return {x:(x-y)*w/2,y:(x+y)*h/2-z};}
export class PixiTileRenderer {
 private skeletalViews:SkeletalSpriteView[]=[];
 private disposed=false;
 private textures=new Map<string,Texture>();
 private ownedFrames=new Map<string,Texture>();
 registerFrame(id:string,atlasId:string,frame:AtlasFrame):void{if(this.disposed||!id||this.textures.has(id))throw new Error("Invalid frame id");const atlas=this.textures.get(atlasId);if(!atlas||this.ownedFrames.has(atlasId))throw new Error("Unknown atlas");validateFrame(frame,atlas.width,atlas.height);const texture=new Texture({source:atlas.source,frame:new Rectangle(atlas.frame.x+frame.x,atlas.frame.y+frame.y,frame.width,frame.height)});this.textures.set(id,texture);this.ownedFrames.set(id,texture);}
 async loadTexture(id:string,url:string):Promise<void>{if(this.disposed||!id||!url||this.textures.has(id))throw new Error("Invalid texture request");const texture=await Assets.load<Texture>(url);if(!this.disposed&&!this.textures.has(id))this.textures.set(id,texture);}
 removeTexture(id:string):void{this.textures.delete(id);const frame=this.ownedFrames.get(id);if(frame){frame.destroy(false);this.ownedFrames.delete(id);}}
 private glowLayer=new Graphics();
 private glowFilter=new BlurFilter({strength:12,quality:2});
 private vignetteLayer=new Graphics();
 private vignetteKey="";
 private gradeFilter=new ColorMatrixFilter();
 private gradeKey="";
 private grainFilter=new NoiseFilter();
 private blurFilter=new BlurFilter();
 private constructor(private app:Application,private layer:Graphics,private quality:GraphicsQuality){app.stage.addChild(this.glowLayer);app.stage.addChild(this.vignetteLayer);this.glowLayer.filters=[this.glowFilter];this.glowLayer.blendMode="add";}
 static async mount(host:HTMLElement,quality:GraphicsQuality=qualityProfiles.high):Promise<PixiTileRenderer>{validateQuality(quality);const app=new Application();await app.init({resizeTo:host,background:0x182334,antialias:true,resolution:quality.resolutionScale,autoDensity:true});host.appendChild(app.canvas);const layer=new Graphics();app.stage.addChild(layer);return new PixiTileRenderer(app,layer,{...quality});}
 render(tiles:readonly Tile[],environment?:Environment):void{if(this.disposed)return;const vignette=this.quality.postEffects?environment?.vignette??0:0;if(!Number.isFinite(vignette)||vignette<0||vignette>1)throw new RangeError("Invalid vignette");const w=this.app.screen.width,h=this.app.screen.height;const vk=`${w}:${h}:${vignette}`;if(vk!==this.vignetteKey){this.vignetteLayer.clear();if(vignette>0){for(let i=0;i<24;i++){const inset=i*Math.min(w,h)/96;this.vignetteLayer.rect(inset,inset,Math.max(0,w-2*inset),Math.max(0,h-2*inset)).stroke({color:0,alpha:vignette*(1-i/24)*.18,width:Math.min(w,h)/96+1});}}this.vignetteKey=vk;}const grade=this.quality.postEffects?environment?.grade:undefined;const grain=this.quality.postEffects?environment?.grain??0:0;const blur=this.quality.postEffects?environment?.blur??0:0;if(!Number.isFinite(grain)||grain<0||grain>1||!Number.isFinite(blur)||blur<0||blur>16)throw new RangeError("Invalid effects");const key=JSON.stringify([grade,grain,blur]);if(key!==this.gradeKey){if(grade){if(![grade.saturation,grade.brightness].every(v=>Number.isFinite(v)&&v>=0&&v<=2))throw new RangeError("Invalid grade");this.gradeFilter.reset();this.gradeFilter.saturate(grade.saturation-1,false);this.gradeFilter.brightness(grade.brightness,true);}this.grainFilter.noise=grain;this.blurFilter.strength=blur;this.layer.filters=[...(grade?[this.gradeFilter]:[]),...(blur?[this.blurFilter]:[]),...(grain?[this.grainFilter]:[])];this.gradeKey=key;}const lights=environment?.lights.slice(0,this.quality.maxLights)??[];const bloom=this.quality.postEffects?environment?.bloom??0:0;if(!Number.isFinite(bloom)||bloom<0||bloom>1)throw new RangeError("Invalid bloom");this.glowLayer.clear();this.glowLayer.visible=bloom>0;this.glowLayer.position.set(this.app.screen.width/2,64);if(bloom>0){for(const light of lights){const p=project(light.x,light.y,0);this.glowLayer.ellipse(p.x,p.y+16,Math.max(2,light.radius*12),Math.max(2,light.radius*6)).fill({color:light.color??0xffffff,alpha:bloom*light.intensity*.35});}}const poseCache=new SkeletalPoseCache();let skeletalCount=0;this.layer.clear();this.layer.position.set(this.app.screen.width/2,64);for(const tile of [...tiles].sort((a,b)=>a.x+a.y-b.x-b.y||a.z-b.z)){const p=project(tile.x,tile.y,tile.z);if(tile.skeletal){let view=this.skeletalViews[skeletalCount];if(!view){view=new SkeletalSpriteView();this.skeletalViews.push(view);this.layer.addChild(view);}skeletalCount++;view.visible=true;view.position.set(p.x,p.y+16);view.updatePose(tile.skeletal.bones,tile.skeletal.attachments,id=>this.textures.get(id),poseCache);continue;}const textureId=tile.animation?.frame??tile.textureId;const surfaceLights=tile.normal?lights.map(l=>({...l,intensity:l.intensity*diffuse(tile.normal!,{x:l.x-tile.x,y:l.y-tile.y,z:1})})):lights;const color=environment?(tile.material?materialColor.bind(null,tile.material):shadeRGB.bind(null,tile.color))(coloredIllumination(tile.x,tile.y,environment.ambient,this.quality.shadows&&environment.walls?surfaceLights.map(l=>({...l,intensity:l.intensity*visibility(l,tile,environment.walls!,environment.shadowSoftness??0,this.quality.postEffects?9:1)})):surfaceLights),environment.fog,environment.fogColor):tile.material?.albedo??tile.color;if(tile.billboard){const {width,height}=tile.billboard;if(![width,height].every(v=>Number.isFinite(v)&&v>0))throw new RangeError("Invalid billboard");const texture=textureId?this.textures.get(textureId):undefined;const layers=tile.crossfade?.layers;
if(layers?.length&&layers.every(l=>this.textures.has(l.frame))){
 for(const l of layers){if(l.alpha>0)this.layer.rect(p.x-width/2,p.y+16-height,width,height).fill({texture:this.textures.get(l.frame)!,color,alpha:l.alpha});}
}else{this.layer.rect(p.x-width/2,p.y+16-height,width,height).fill(texture?{texture,color}:color);}
for(const l of tile.animationLayers?.layers??[]){const overlay=this.textures.get(l.frame);if(overlay)this.layer.rect(p.x-width/2,p.y+16-height,width,height).fill({texture:overlay,color,alpha:l.alpha});}
continue;}const h=tile.height??0;if(!Number.isFinite(h)||h<0)throw new RangeError("Invalid tile height");if(h>0){this.layer.poly([p.x-32,p.y+16,p.x,p.y+32,p.x,p.y+32+h,p.x-32,p.y+16+h]).fill(shadeColor(color,.65,0,0));this.layer.poly([p.x,p.y+32,p.x+32,p.y+16,p.x+32,p.y+16+h,p.x,p.y+32+h]).fill(shadeColor(color,.8,0,0));}this.layer.poly([p.x,p.y,p.x+32,p.y+16,p.x,p.y+32,p.x-32,p.y+16]).fill(textureId&&this.textures.has(textureId)?{texture:this.textures.get(textureId)!,color}:color).stroke({color:0x182334,width:1});}for(let i=skeletalCount;i<this.skeletalViews.length;i++)this.skeletalViews[i]!.visible=false;for(const particle of environment?.particles?.slice(0,this.quality.maxParticles)??[]){if(![particle.x,particle.y,particle.z,particle.radius,particle.alpha].every(Number.isFinite)||particle.radius<=0||particle.alpha<0||particle.alpha>1)continue;const p=project(particle.x,particle.y,particle.z);this.layer.circle(p.x,p.y,particle.radius).fill({color:particle.color,alpha:particle.alpha});}}
 dispose():void{if(this.disposed)return;this.disposed=true;for(const frame of this.ownedFrames.values())frame.destroy(false);this.ownedFrames.clear();this.textures.clear();this.layer.filters=[];this.glowLayer.filters=[];this.glowFilter.destroy();this.gradeFilter.destroy();this.grainFilter.destroy();this.blurFilter.destroy();this.app.destroy(true,{children:true});}
}

export {SkeletalSpriteView} from "./skeletal-sprite";
