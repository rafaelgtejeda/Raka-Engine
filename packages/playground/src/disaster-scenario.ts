import {WaterSimulation,cellConfig,validateWaterConfig} from "@raka/water";
import {RoadNetwork} from "@raka/world";
import {DisasterWorldSession} from "@raka/player";
export const DISASTER_WIDTH=16,DISASTER_HEIGHT=12;
const w=DISASTER_WIDTH,h=DISASTER_HEIGHT,meters=10;
const point=(x:number,y:number)=>({lat:-y*meters*180/(Math.PI*6371008.8),lon:x*meters*180/(Math.PI*6371008.8)});
export function createDisasterScenario(){
 const cells=Array.from({length:w*h},(_,i)=>{
  const x=i%w,y=Math.floor(i/w);
  const elevation=x<3?(x-3)*.65:.08+(x-3)*.075+Math.max(0,x-10)*.48+Math.abs(y-6)*.025;
  return cellConfig(elevation,Math.max(0,-elevation),{roughness:x<3?.025:y===6||x===8?.018:.055,infiltration:x>=3?8:0,drain:x===5&&y===6?1.5:0,...(x===0?{boundary:"sea",level:0}: {})});
 });
 const config=validateWaterConfig({version:1,preset:"beach",width:w,height:h,cellMeters:meters,flowRate:1,tideAmplitude:0,tidePeriod:120,cells});
 const roads=new RoadNetwork([
  {id:"coastal",highway:"residential",surface:"asphalt",wear:.3,points:[point(4,6),point(14,6)]},
  {id:"upland",highway:"residential",surface:"gravel",wear:.2,points:[point(8,1),point(8,10)]},
 ],{lat:0,lon:0},meters,317);
 const buildings=[{id:"Casa A",x:5,y:3,width:2,height:2},{id:"Casa B",x:7,y:8,width:2,height:2},{id:"Mercado",x:9,y:4,width:2,height:2},{id:"Galpão",x:11,y:7,width:2,height:2}];
 const world=new DisasterWorldSession(new WaterSimulation(config),roads,{
  buildings,
  citizenFootprintMeters:{width:.6,depth:.6,height:1.8},
  fuel:cells.map((c,i)=>c.depth>0||i%w===8||Math.floor(i/w)===6||buildings.some(b=>i%w>=b.x&&i%w<b.x+b.width&&Math.floor(i/w)>=b.y&&Math.floor(i/w)<b.y+b.height)?0:i%w>9?.9:.45),
  citizens:[{id:"A",x:5,y:6},{id:"B",x:6,y:6},{id:"C",x:7,y:7},{id:"D",x:8,y:6},{id:"E",x:9,y:6},{id:"F",x:10,y:7}],
  shelters:[{x:14,y:2},{x:14,y:10}]
 });
 return {world,config,roads};
}
