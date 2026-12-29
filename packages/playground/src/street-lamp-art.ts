import {STREET_LAMP_MODELS,type StreetLampModel,type StreetLampSample} from "@raka/world";
import type {Tile,Environment} from "../../graphics/src/contracts";
import type {PixiTileRenderer} from "../../graphics/src/index";

/** Original, cached 2D illustrative sprites (not reproductions of real assets). */
export function registerStreetLampSprites(renderer:PixiTileRenderer):void{
  for(const model of Object.keys(STREET_LAMP_MODELS) as StreetLampModel[])for(const facing of [-1,1])for(const lit of [false,true]){
    const c=document.createElement("canvas");c.width=64;c.height=96;
    const g=c.getContext("2d")!;g.save();g.translate(32,0);g.scale(facing,1);
    g.fillStyle="#222a31";g.beginPath();g.ellipse(0,93,7,2.5,0,0,Math.PI*2);g.fill();
    const metal=model==="metal-curved",double=model==="concrete-double-t";
    const grad=g.createLinearGradient(-5,0,5,0);
    grad.addColorStop(0,metal?"#64737d":"#9e9a91");grad.addColorStop(.4,metal?"#c7d4d9":"#d9d4c9");grad.addColorStop(1,metal?"#43515d":"#777770");
    g.fillStyle=grad;g.beginPath();g.moveTo(-4,91);g.lineTo(-2,16);g.lineTo(2,16);g.lineTo(4,91);g.closePath();g.fill();
    if(double){g.fillStyle="#666960";g.fillRect(-1,29,2,57);g.fillStyle="#b6b1a5";for(let yy=31;yy<85;yy+=9)g.fillRect(-1,yy,2,3);}
    g.strokeStyle=metal?"#aebcc2":"#a9b0b1";g.lineWidth=3;g.lineCap="round";g.beginPath();g.moveTo(0,20);g.quadraticCurveTo(3,11,18,12);g.stroke();
    g.fillStyle="#424b50";g.beginPath();g.roundRect(15,8,13,5,2);g.fill();
    g.fillStyle=lit?"#fff2c9":"#a7b3b0";g.fillRect(17,13,10,2);
    if(lit){const glow=g.createRadialGradient(22,15,1,22,15,11);glow.addColorStop(0,"rgba(255,230,174,.85)");glow.addColorStop(1,"rgba(255,230,174,0)");g.fillStyle=glow;g.fillRect(11,4,22,22);}
    g.restore();renderer.registerCanvasTexture(textureId(model,facing,lit),c);
  }
}
const textureId=(model:StreetLampModel,facing:number,lit:boolean)=>"street-lamp:"+model+":"+facing+":"+(lit?"on":"off");
export function streetLampTiles(posts:readonly StreetLampSample[],x0:number,y0:number,size:number,metersPerTile:number):Tile[]{
  return posts.filter(p=>p.x>=x0&&p.y>=y0&&p.x<x0+size&&p.y<y0+size).slice(0,128).map(p=>{
    const facing=p.roadX-p.x-(p.roadY-p.y)>0?1:-1;
    const height=Math.max(12,Math.min(96,p.heightMeters/metersPerTile*32));
    return {x:p.x-x0,y:p.y-y0,z:0,color:0xffffff,textureId:textureId(p.model,facing,p.lit),billboard:{width:height*64/96,height}};
  });
}
export function streetLampEnvironment(posts:readonly StreetLampSample[],x0:number,y0:number,size:number,metersPerTile:number,hour:number,maxLights:number):Environment|undefined{
  if(hour>=6&&hour<18)return;
  const centerX=x0+size/2,centerY=y0+size/2;
  const lights=posts.filter(p=>p.lit).sort((a,b)=>Math.hypot(a.roadX-centerX,a.roadY-centerY)-Math.hypot(b.roadX-centerX,b.roadY-centerY)||a.id.localeCompare(b.id)).slice(0,maxLights).map(p=>({x:p.roadX-x0,y:p.roadY-y0,radius:Math.max(.5,Math.min(8,p.radiusMeters/metersPerTile)),intensity:.84,color:p.color}));
  return {ambient:.25,fog:0,fogColor:0x182334,lights};
}
