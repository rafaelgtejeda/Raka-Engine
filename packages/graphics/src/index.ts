import {Application,Graphics} from "pixi.js";
export interface Tile {x:number;y:number;z:number;color:number}
export function project(x:number,y:number,z:number,w=64,h=32){return {x:(x-y)*w/2,y:(x+y)*h/2-z};}
export class PixiTileRenderer {
 private constructor(private app:Application,private layer:Graphics){}
 static async mount(host:HTMLElement):Promise<PixiTileRenderer>{const app=new Application();await app.init({resizeTo:host,background:0x182334,antialias:true});host.appendChild(app.canvas);const layer=new Graphics();app.stage.addChild(layer);return new PixiTileRenderer(app,layer);}
 render(tiles:readonly Tile[]):void{this.layer.clear();this.layer.position.set(this.app.screen.width/2,64);for(const tile of [...tiles].sort((a,b)=>a.x+a.y-b.x-b.y||a.z-b.z)){const p=project(tile.x,tile.y,tile.z);this.layer.poly([p.x,p.y,p.x+32,p.y+16,p.x,p.y+32,p.x-32,p.y+16]).fill(tile.color).stroke({color:0x182334,width:1});}}
 dispose():void{this.app.destroy(true,{children:true});}
}