import {Assets,Texture,Rectangle} from "pixi.js";
import {validateFrame,type AtlasFrame} from "./atlas";
export class TextureManager {
 private disposed=false;
 private textures=new Map<string,Texture>();
 private ownedFrames=new Map<string,Texture>();
 private ownedSources=new Map<string,Texture>();
 registerCanvas(id:string,canvas:HTMLCanvasElement):void{if(this.disposed||!id||this.textures.has(id)||!canvas.width||!canvas.height)throw new Error("Invalid canvas texture");const texture=Texture.from(canvas);this.textures.set(id,texture);this.ownedSources.set(id,texture);}
 registerFrame(id:string,atlasId:string,frame:AtlasFrame):void{if(this.disposed||!id||this.textures.has(id))throw new Error("Invalid frame id");const atlas=this.textures.get(atlasId);if(!atlas||this.ownedFrames.has(atlasId))throw new Error("Unknown atlas");validateFrame(frame,atlas.width,atlas.height);const texture=new Texture({source:atlas.source,frame:new Rectangle(atlas.frame.x+frame.x,atlas.frame.y+frame.y,frame.width,frame.height)});this.textures.set(id,texture);this.ownedFrames.set(id,texture);}
 async loadTexture(id:string,url:string):Promise<void>{if(this.disposed||!id||!url||this.textures.has(id))throw new Error("Invalid texture request");const texture=await Assets.load<Texture>(url);if(!this.disposed&&!this.textures.has(id))this.textures.set(id,texture);}
 removeTexture(id:string):void{const source=this.ownedSources.get(id);if(source){for(const [key,frame] of this.ownedFrames)if(frame.source===source.source){frame.destroy(false);this.ownedFrames.delete(key);this.textures.delete(key);}source.destroy(true);this.ownedSources.delete(id);}this.textures.delete(id);const frame=this.ownedFrames.get(id);if(frame){frame.destroy(false);this.ownedFrames.delete(id);}}

 get(id:string){return this.textures.get(id);}
 has(id:string){return this.textures.has(id);}
 dispose(){if(this.disposed)return;this.disposed=true;for(const frame of this.ownedFrames.values())frame.destroy(false);this.ownedFrames.clear();for(const source of this.ownedSources.values())source.destroy(true);this.ownedSources.clear();this.textures.clear();}
}
