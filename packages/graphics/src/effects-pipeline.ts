import {Application,Graphics,ColorMatrixFilter,NoiseFilter,BlurFilter} from "pixi.js";
import {project,type Environment} from "./contracts";
import type {GraphicsQuality} from "./quality";
export class EffectsPipeline {
 private glowLayer=new Graphics();
 private glowFilter=new BlurFilter({strength:12,quality:2});
 private vignetteLayer=new Graphics();
 private vignetteKey="";
 private gradeFilter=new ColorMatrixFilter();
 private gradeKey="";
 private grainFilter=new NoiseFilter();
 private blurFilter=new BlurFilter();

 constructor(private app:Application,private layer:Graphics,private quality:GraphicsQuality){app.stage.addChild(this.glowLayer);app.stage.addChild(this.vignetteLayer);this.glowLayer.filters=[this.glowFilter];this.glowLayer.blendMode="add";}
 update(environment?:Environment){const vignette=this.quality.postEffects?environment?.vignette??0:0;if(!Number.isFinite(vignette)||vignette<0||vignette>1)throw new RangeError("Invalid vignette");const w=this.app.screen.width,h=this.app.screen.height;const vk=`${w}:${h}:${vignette}`;if(vk!==this.vignetteKey){this.vignetteLayer.clear();if(vignette>0){for(let i=0;i<24;i++){const inset=i*Math.min(w,h)/96;this.vignetteLayer.rect(inset,inset,Math.max(0,w-2*inset),Math.max(0,h-2*inset)).stroke({color:0,alpha:vignette*(1-i/24)*.18,width:Math.min(w,h)/96+1});}}this.vignetteKey=vk;}const grade=this.quality.postEffects?environment?.grade:undefined;const grain=this.quality.postEffects?environment?.grain??0:0;const blur=this.quality.postEffects?environment?.blur??0:0;if(!Number.isFinite(grain)||grain<0||grain>1||!Number.isFinite(blur)||blur<0||blur>16)throw new RangeError("Invalid effects");const key=JSON.stringify([grade,grain,blur]);if(key!==this.gradeKey){if(grade){if(![grade.saturation,grade.brightness].every(v=>Number.isFinite(v)&&v>=0&&v<=2))throw new RangeError("Invalid grade");this.gradeFilter.reset();this.gradeFilter.saturate(grade.saturation-1,false);this.gradeFilter.brightness(grade.brightness,true);}this.grainFilter.noise=grain;this.blurFilter.strength=blur;this.layer.filters=[...(grade?[this.gradeFilter]:[]),...(blur?[this.blurFilter]:[]),...(grain?[this.grainFilter]:[])];this.gradeKey=key;}const lights=environment?.lights.slice(0,this.quality.maxLights)??[];const bloom=this.quality.postEffects?environment?.bloom??0:0;if(!Number.isFinite(bloom)||bloom<0||bloom>1)throw new RangeError("Invalid bloom");this.glowLayer.clear();this.glowLayer.visible=bloom>0;this.glowLayer.position.set(this.app.screen.width/2,64);if(bloom>0){for(const light of lights){const p=project(light.x,light.y,0);this.glowLayer.ellipse(p.x,p.y+16,Math.max(2,light.radius*12),Math.max(2,light.radius*6)).fill({color:light.color??0xffffff,alpha:bloom*light.intensity*.35});}}return lights;}
 dispose(){this.layer.filters=[];this.glowLayer.filters=[];this.glowFilter.destroy();this.gradeFilter.destroy();this.grainFilter.destroy();this.blurFilter.destroy();}
}
