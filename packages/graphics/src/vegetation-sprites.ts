import {FLORA,FLORA_BY_ID,vegetationHash,type FloraProfile,type PlantState} from "@raka/biome";
import type {PixiTileRenderer,Tile} from "./index";
const W=96,H=128,columns=8;
const rgb=(c:number,m=1)=>"#"+[16,8,0].map(s=>Math.max(0,Math.min(255,Math.round(((c>>s)&255)*m))).toString(16).padStart(2,"0")).join("");
function draw(c:CanvasRenderingContext2D,p:FloraProfile,bloom:boolean,seed:number,variant:"normal"|"fallen"|"charred"|"dormant"="normal"){
 const ellipse=(x:number,y:number,rx:number,ry:number,color:string)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
 const line=(x:number,y:number,xx:number,yy:number,width:number,color:string)=>{c.strokeStyle=color;c.lineCap="round";c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();};
 const rnd=(i:number)=>vegetationHash(seed,i,7,43),green=rgb(p.color),dark=rgb(p.color,.65),light=rgb(p.color,1.25);
 ellipse(48,118,31,5,"#122b2360");
 const flower=(x:number,y:number,r:number)=>{for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ellipse(x+Math.cos(a)*r,y+Math.sin(a)*r,r*.77,r*.77,rgb(p.flower||0xe6d7ad));}ellipse(x,y,r*.55,r*.55,"#e9ad47");};
 if(variant==="fallen"){line(18,113,78,105,14,"#654a32");line(20,109,74,101,5,"#a78253");ellipse(19,112,6,8,"#bb9467");for(let i=0;i<5;i++)line(42+i*5,107,40+i*8,95+(i%2)*19,4,"#684b36");return;}
 if(variant==="charred"||variant==="dormant"){
  const col=variant==="charred"?"#3f3934":"#81664c";line(48,117,46,34,9,col);for(let i=0;i<5;i++){const y=45+i*12,x=i%2?76:18;line(47,y+9,x,y-17,4,col);line(x,y-17,x+(i%2?7:-7),y-27,2,col);}return;
 }
 if(p.form==="canopy"||p.form==="twisted"||p.form==="mangrove"){
  line(49,115,45,52,11,"#634632");line(46,95,47,55,4,"#a17b4e");line(47,82,24,53,5,"#73543b");line(48,78,73,46,5,"#73543b");
  if(p.form==="mangrove")for(let i=0;i<7;i++)line(47,87,19+i*10,116,3,"#73543b");
  const flat=p.form==="twisted",cy=flat?46:42;
  ellipse(48,cy+9,40,flat?21:34,dark);
  for(let i=0;i<16;i++){const x=16+rnd(i)*64,y=cy-13+rnd(i+33)*(flat?26:39);ellipse(x,y,9+rnd(i+60)*10,8+rnd(i+90)*7,i%3===0?light:green);}
  if(bloom)for(let i=0;i<16;i++)flower(17+rnd(i+120)*64,cy-16+rnd(i+170)*29,3.1);
 }else if(p.form==="conifer"){
  line(48,117,48,37,7,"#785b3c");
  for(let i=0;i<4;i++){const y=13+i*20,w=12+i*7;c.fillStyle=i%2?green:dark;c.beginPath();c.moveTo(48,y);c.lineTo(48-w,y+38);c.lineTo(48+w,y+38);c.closePath();c.fill();line(48,y+3,48-w*.62,y+30,2,light);}
 }else if(p.form==="palm"){
  line(45,116,51,38,8,"#a18a5c");for(let i=0;i<8;i++)line(43,108-i*9,51,110-i*9,2,"#685c40");
  for(let i=0;i<10;i++){const a=i*2.39996,x=48+Math.cos(a)*42,y=42+Math.sin(a)*22;c.strokeStyle=i%2?green:dark;c.lineWidth=8;c.beginPath();c.moveTo(51,39);c.quadraticCurveTo((x+51)/2,10,x,y+14);c.stroke();line(x,y+5,x,y+14,2,light);}
 }else if(p.form==="cactus"){
  line(48,117,48,30,15,dark);line(46,112,46,34,9,green);line(31,67,31,48,10,green);line(31,67,48,83,10,green);line(65,87,65,59,10,green);line(65,87,48,95,10,green);line(45,36,45,112,1,light);if(bloom)flower(48,29,5);
 }else if(p.form==="lily"){
  for(let i=0;i<6;i++){const x=20+rnd(i)*54,y=95+rnd(i+33)*17;ellipse(x,y,13,6,dark);ellipse(x,y-2,12,5,green);line(x,y,x+7,y-2,1,light);}if(bloom)flower(50,95,8);
 }else if(p.form==="shrub"||p.form==="moss"){
  for(let i=0;i<13;i++){const x=18+rnd(i)*60,y=109-rnd(i+23)*(p.form==="moss"?14:40);ellipse(x,y,8+rnd(i+48)*8,7+rnd(i+76)*8,i%3?green:dark);ellipse(x-2,y-3,4,2,light);}
 }else{
  for(let i=0;i<12;i++){const x=12+rnd(i)*72,y=118-(15+rnd(i+15)*(p.form==="reed"?80:53));c.strokeStyle=i%3?green:dark;c.lineWidth=p.form==="rosette"?7:p.form==="fern"?4:2.5;c.beginPath();c.moveTo(48+(rnd(i+55)-.5)*24,116);c.quadraticCurveTo(47,y+12,x,y);c.stroke();
   if(p.form==="fern"){for(let j=0;j<4;j++)ellipse(x+(j%2?4:-5),y+j*5,6,2,light);}
   if(p.form==="reed"&&i%3===0)ellipse(x,y,3,7,"#8c693f");
   if(bloom&&(p.form==="flower"||p.form==="rosette")&&i%3===0)flower(x,y,5);
  }
 }
}
/** One procedural atlas per renderer, reused by every region and every frame. */
export function registerVegetationAtlas(renderer:PixiTileRenderer):void{
 const canvas=document.createElement("canvas"),count=FLORA.length*2+3;canvas.width=W*columns;canvas.height=H*Math.ceil(count/columns);const c=canvas.getContext("2d");if(!c)throw new Error("Canvas atlas unavailable");
 const frames:{id:string;x:number;y:number;width:number;height:number}[]=[];
 const add=(id:string,p:FloraProfile,bloom:boolean,idx:number,variant:"normal"|"fallen"|"charred"|"dormant"="normal")=>{const x=idx%columns*W,y=Math.floor(idx/columns)*H;c.save();c.translate(x,y);c.beginPath();c.rect(0,0,W,H);c.clip();draw(c,p,bloom,Math.floor(idx/2)+43,variant);c.restore();frames.push({id,x,y,width:W,height:H});};
 FLORA.forEach((p,i)=>{add("flora-"+p.id+"-0",p,false,i*2);add("flora-"+p.id+"-1",p,true,i*2+1);});
 (["fallen","charred","dormant"] as const).forEach((v,i)=>add("flora-"+v,FLORA[0]!,false,FLORA.length*2+i,v));
 renderer.registerCanvasTexture("flora-atlas",canvas);for(const {id,...frame} of frames)renderer.registerFrame(id,"flora-atlas",frame);
}
export function vegetationTiles(plants:readonly PlantState[],elevation:(x:number,y:number)=>number,time:number,wind:number):Tile[]{
 return plants.map(p=>{const f=FLORA_BY_ID.get(p.species)!;const size=f.size*(.55+.45*p.growth),tall=p.layer==="canopy",sway=p.fallen?0:Math.sin(time*3+p.phase*6.283)*(.025+.14*p.flex)*Math.max(0,Math.min(1,wind));const height=p.fallen?Math.max(55,size*91):tall?size*112:size*85;
 return {x:p.x+(p.phase-.5)*.25+sway,y:p.y+.08+(tall?0:.13),z:elevation(p.x,p.y),color:p.health<.4&&!p.charred&&!p.fallen?0xc2b79a:0xffffff,textureId:p.fallen?"flora-fallen":p.charred?"flora-charred":p.dormant?"flora-dormant":"flora-"+p.species+"-"+(p.flowering?1:0),billboard:{width:height*.75,height}};});
}
