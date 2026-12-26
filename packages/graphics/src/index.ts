import {Application,Graphics} from "pixi.js";
import {illumination,type Light} from "../../lighting/src/index";
import {occluded,type Segment} from "../../shadows/src/index";
import {qualityProfiles,validateQuality,type GraphicsQuality} from "./quality";
export interface Tile {x:number;y:number;z:number;color:number;height?:number}
export interface Environment {ambient:number;fog:number;fogColor:number;lights:readonly Light[];walls?:readonly Segment[]}
export function project(x:number,y:number,z:number,w=64,h=32){return {x:(x-y)*w/2,y:(x+y)*h/2-z};}
export function shadeColor(color:number,light:number,fog:number,fogColor:number):number{if(![light,fog].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||![color,fogColor].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=0xffffff))throw new RangeError("Invalid color");const channel=(shift:number)=>Math.round(((color>>shift)&255)*light*(1-fog)+((fogColor>>shift)&255)*fog);return (channel(16)<<16)|(channel(8)<<8)|channel(0);}
export class PixiTileRenderer {
 private disposed=false;
 private constructor(private app:Application,private layer:Graphics,private quality:GraphicsQuality){}
 static async mount(host:HTMLElement,quality:GraphicsQuality=qualityProfiles.high):Promise<PixiTileRenderer>{validateQuality(quality);const app=new Application();await app.init({resizeTo:host,background:0x182334,antialias:true,resolution:quality.resolutionScale,autoDensity:true});host.appendChild(app.canvas);const layer=new Graphics();app.stage.addChild(layer);return new PixiTileRenderer(app,layer,{...quality});}
 render(tiles:readonly Tile[],environment?:Environment):void{if(this.disposed)return;const lights=environment?.lights.slice(0,this.quality.maxLights)??[];this.layer.clear();this.layer.position.set(this.app.screen.width/2,64);for(const tile of [...tiles].sort((a,b)=>a.x+a.y-b.x-b.y||a.z-b.z)){const p=project(tile.x,tile.y,tile.z);const color=environment?shadeColor(tile.color,illumination(tile.x,tile.y,environment.ambient,this.quality.shadows&&environment.walls?lights.filter(l=>!occluded(l,tile,environment.walls!)):lights),environment.fog,environment.fogColor):tile.color;const h=tile.height??0;if(!Number.isFinite(h)||h<0)throw new RangeError("Invalid tile height");if(h>0){this.layer.poly([p.x-32,p.y+16,p.x,p.y+32,p.x,p.y+32+h,p.x-32,p.y+16+h]).fill(shadeColor(color,.65,0,0));this.layer.poly([p.x,p.y+32,p.x+32,p.y+16,p.x+32,p.y+16+h,p.x,p.y+32+h]).fill(shadeColor(color,.8,0,0));}this.layer.poly([p.x,p.y,p.x+32,p.y+16,p.x,p.y+32,p.x-32,p.y+16]).fill(color).stroke({color:0x182334,width:1});}}
 dispose():void{if(this.disposed)return;this.disposed=true;this.app.destroy(true,{children:true});}
}