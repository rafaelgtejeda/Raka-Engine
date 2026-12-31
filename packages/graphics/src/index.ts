import {project,projectTileFootprint,type Tile,type Environment,type TileView} from "./contracts";
import {TextureManager} from "./texture-manager";
import {EffectsPipeline} from "./effects-pipeline";
import {orderTiles,prepareColor} from "./scene-preparation";
import {shadeColor,shadeRGB} from "./color";
export {shadeColor,shadeRGB} from "./color";
import {SkeletalSpriteView,SkeletalPoseCache} from "./skeletal-sprite";
import type {AtlasFrame} from "./atlas";
import {Application,Graphics} from "pixi.js";
import {qualityProfiles,validateQuality,type GraphicsQuality} from "./quality";
export * from "./contracts";
export class PixiTileRenderer {
 private skeletalViews:SkeletalSpriteView[]=[];
 private disposed=false;
 private textures=new TextureManager();
 registerCanvasTexture(id:string,canvas:HTMLCanvasElement){this.textures.registerCanvas(id,canvas);}
 registerFrame(id:string,atlasId:string,frame:AtlasFrame){this.textures.registerFrame(id,atlasId,frame);}
 loadTexture(id:string,url:string){return this.textures.loadTexture(id,url);}
 removeTexture(id:string){this.textures.removeTexture(id);}
 private effects:EffectsPipeline;
 private constructor(private app:Application,private layer:Graphics,private quality:GraphicsQuality){this.effects=new EffectsPipeline(app,layer,quality);}
 static async mount(host:HTMLElement,quality:GraphicsQuality=qualityProfiles.high):Promise<PixiTileRenderer>{validateQuality(quality);const app=new Application();await app.init({resizeTo:host,background:0x182334,antialias:true,resolution:quality.resolutionScale,autoDensity:true});host.appendChild(app.canvas);const layer=new Graphics();app.stage.addChild(layer);return new PixiTileRenderer(app,layer,{...quality});}
 render(tiles:readonly Tile[],environment?:Environment,view?:TileView):void{if(this.disposed)return;if(view&&(![view.x,view.y,view.scale].every(Number.isFinite)||view.scale<=0))throw new RangeError("Invalid tile view");const lights=this.effects.update(environment);const poseCache=new SkeletalPoseCache();let skeletalCount=0;this.layer.clear();this.layer.position.set(view?.x??this.app.screen.width/2,view?.y??64);this.layer.scale.set(view?.scale??1);for(const tile of orderTiles(tiles)){const p=project(tile.x,tile.y,tile.z);if(tile.skeletal){let view=this.skeletalViews[skeletalCount];if(!view){view=new SkeletalSpriteView();this.skeletalViews.push(view);this.layer.addChild(view);}skeletalCount++;view.visible=true;view.position.set(p.x,p.y+16);view.updatePose(tile.skeletal.bones,tile.skeletal.attachments,id=>this.textures.get(id),poseCache);continue;}const textureId=tile.animation?.frame??tile.textureId;const color=prepareColor(tile,lights,this.quality,environment);if(tile.footprint){
 const [a,b,c,d]=projectTileFootprint(tile.x,tile.y,tile.z,tile.footprint),h=tile.height??0;
 if(!Number.isFinite(h)||h<0)throw new RangeError("Invalid tile height");
 if(h>0){this.layer.poly([d.x,d.y,c.x,c.y,c.x,c.y+h,d.x,d.y+h]).fill(shadeColor(color,.65,0,0));this.layer.poly([c.x,c.y,b.x,b.y,b.x,b.y+h,c.x,c.y+h]).fill(shadeColor(color,.8,0,0));}
 this.layer.poly([a.x,a.y,b.x,b.y,c.x,c.y,d.x,d.y]).fill(color).stroke({color:0x182334,width:1});continue;
}if(tile.billboard){const {width,height}=tile.billboard;if(![width,height].every(v=>Number.isFinite(v)&&v>0))throw new RangeError("Invalid billboard");const texture=textureId?this.textures.get(textureId):undefined;const layers=tile.crossfade?.layers;
if(layers?.length&&layers.every(l=>this.textures.has(l.frame))){
 for(const l of layers){if(l.alpha>0)this.layer.setFillStyle({alpha:l.alpha}).texture(this.textures.get(l.frame)!,color,p.x-width/2,p.y+16-height,width,height);}this.layer.setFillStyle({alpha:1});
}else if(texture){this.layer.setFillStyle({alpha:1}).texture(texture,color,p.x-width/2,p.y+16-height,width,height);}else{this.layer.rect(p.x-width/2,p.y+16-height,width,height).fill(color);}
for(const l of tile.animationLayers?.layers??[]){const overlay=this.textures.get(l.frame);if(overlay)this.layer.setFillStyle({alpha:l.alpha}).texture(overlay,color,p.x-width/2,p.y+16-height,width,height);}this.layer.setFillStyle({alpha:1});
continue;}const h=tile.height??0;if(!Number.isFinite(h)||h<0)throw new RangeError("Invalid tile height");if(h>0){this.layer.poly([p.x-32,p.y+16,p.x,p.y+32,p.x,p.y+32+h,p.x-32,p.y+16+h]).fill(shadeColor(color,.65,0,0));this.layer.poly([p.x,p.y+32,p.x+32,p.y+16,p.x+32,p.y+16+h,p.x,p.y+32+h]).fill(shadeColor(color,.8,0,0));}this.layer.poly([p.x,p.y,p.x+32,p.y+16,p.x,p.y+32,p.x-32,p.y+16]).fill(textureId&&this.textures.has(textureId)?{texture:this.textures.get(textureId)!,color}:color);if(!tile.surfaceDetails)this.layer.stroke({color:0x182334,width:1});else for(const decal of tile.surfaceDetails.slice(0,32)){if(decal.points.length<3||decal.points.length>16||!Number.isInteger(decal.color)||decal.color<0||decal.color>0xffffff||!Number.isFinite(decal.alpha)||decal.alpha<=0||decal.alpha>1||!decal.points.every(q=>Number.isFinite(q.u)&&Number.isFinite(q.v)&&q.u>=0&&q.u<=1&&q.v>=0&&q.v<=1))continue;const xy=decal.points.flatMap(q=>[p.x+32*(q.u-q.v),p.y+16*(q.u+q.v)]);const decalColor=environment?prepareColor({x:tile.x,y:tile.y,z:tile.z,color:decal.color},lights,this.quality,environment):decal.color;this.layer.poly(xy).fill({color:decalColor,alpha:decal.alpha});}const water=tile.water;if(water&&[water.color,water.alpha,water.glint,water.foam,water.wave,water.lift].every(Number.isFinite)&&water.alpha>0&&water.alpha<=1&&water.glint>=0&&water.glint<=1&&water.foam>=0&&water.foam<=1&&water.lift>=0&&water.lift<=12&&water.wave>=0&&water.wave<=1){const y=p.y-water.lift;this.layer.poly([p.x,y,p.x+32,y+16,p.x,y+32,p.x-32,y+16]).fill({color:water.color,alpha:water.alpha});const dy=10+water.wave*12,dx=Math.min(dy,32-dy)*2*.8;this.layer.moveTo(p.x-dx,y+dy).lineTo(p.x+dx,y+dy).stroke({color:0xd7faff,alpha:water.glint,width:1});if(water.foam>0)this.layer.moveTo(p.x-24,y+16).lineTo(p.x,y+4).lineTo(p.x+24,y+16).stroke({color:0xf1ffff,alpha:water.foam,width:1.5});}}for(let i=skeletalCount;i<this.skeletalViews.length;i++)this.skeletalViews[i]!.visible=false;const bolt=environment?.lightning;if(bolt&&Number.isFinite(bolt.alpha)&&bolt.alpha>0&&bolt.alpha<=1&&bolt.points.length>=2&&bolt.points.length<=32&&bolt.points.every(p=>Number.isFinite(p.x)&&p.x>=0&&p.x<=1&&Number.isFinite(p.y)&&p.y>=0&&p.y<=1)){const w=this.app.screen.width,h=this.app.screen.height;const path=()=>{for(const [i,p] of bolt.points.entries()){const x=(p.x-.5)*w,y=p.y*h-64;if(i===0)this.layer.moveTo(x,y);else this.layer.lineTo(x,y);}};path();this.layer.stroke({color:0x8baaff,alpha:bolt.alpha*.55,width:7});path();this.layer.stroke({color:0xe6efff,alpha:bolt.alpha,width:2});}for(const particle of environment?.particles?.slice(0,this.quality.maxParticles)??[]){if(![particle.x,particle.y,particle.z,particle.radius,particle.alpha].every(Number.isFinite)||particle.radius<=0||particle.alpha<0||particle.alpha>1)continue;const p=project(particle.x,particle.y,particle.z);this.layer.circle(p.x,p.y,particle.radius).fill({color:particle.color,alpha:particle.alpha});}}
 dispose():void{if(this.disposed)return;this.disposed=true;this.textures.dispose();this.effects.dispose();this.app.destroy(true,{children:true});}
}

export {SkeletalSpriteView} from "./skeletal-sprite";
