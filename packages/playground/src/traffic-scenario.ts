import {RoadNetwork,type RoadFixture} from "../../world/src/index";
import {WaterSimulation,cellConfig} from "../../water/src/index";
import {demoVehicleCatalog} from "../../vehicle/src/index";
import {RoadTrafficSession, type RoadLaneSpec} from "../../player/src/road-traffic";
import {advanceSurfaceClimate} from "../../player/src/surface-climate";
import {movingVolumeContact,type DynamicBody} from "../../physics/src/index";

export const trafficWidth=13,trafficHeight=11,trafficMeters=10;
const point=(x:number,y:number)=>({lat:-y*trafficMeters*180/(Math.PI*6371008.8),lon:x*trafficMeters*180/(Math.PI*6371008.8)});
const laneSpecs:RoadLaneSpec[]=[
 {id:"east",from:{x:1,y:5},to:{x:11,y:5},offsetMeters:1.8,widthMeters:3.2,limitKmh:36},
 {id:"south",from:{x:6,y:1},to:{x:6,y:9},offsetMeters:-1.8,widthMeters:3.2,limitKmh:36}
];
const fixtures:RoadFixture[]=[
 {id:"signals",x:6,y:5,kind:"signal",greenSeconds:4,amberSeconds:2,clearanceSeconds:1,provenance:"manual"},
 {id:"cross-east",x:6,y:5,axis:"x",kind:"crosswalk",provenance:"manual"},
 {id:"cross-south",x:6,y:5,axis:"y",kind:"crosswalk",provenance:"manual"},
 {id:"bump",x:8,y:5,axis:"x",kind:"speed-bump",lengthMeters:3,heightMeters:.1,provenance:"manual"}
];
const pedestrian:DynamicBody={id:"pedestrian",position:{x:6,y:5},volume:{halfWidth:.035,halfDepth:.035,bottom:0,top:1.7}};
/** Synthetic fixture, not real traffic geography. The UI only consumes shared engine state. */
export function createTrafficScenario(){
 const roads=new RoadNetwork([
  {id:"east",points:[point(0,5),point(12,5)],highway:"residential",surface:"asphalt",wear:0},
  {id:"south",points:[point(6,0),point(6,10)],highway:"residential",surface:"asphalt",wear:0}
 ],{lat:0,lon:0},trafficMeters,317,fixtures);
 const water=new WaterSimulation({version:1,preset:"urban",width:trafficWidth,height:trafficHeight,cellMeters:trafficMeters,flowRate:0,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:trafficWidth*trafficHeight},()=>cellConfig(0,0))});
 let rain=false,closed=false,exitClosed=false,crossing=false,elapsed=0;
 // The first tile beyond the junction leaves no room to clear it. The
 // original closure is one tile farther away, enough for a car but not a bus.
 const blocked=(x:number,y:number)=>y===5&&((exitClosed&&x===7)||(closed&&x===8));
 const traffic=new RoadTrafficSession(roads,demoVehicleCatalog,laneSpecs,{waterAt:(x,y)=>water.cell(x,y),blocked,externalBodies:()=>crossing?[pedestrian]:[]});
 for(const [id,laneId,distanceMeters,classId] of [
  ["east-car","east",15,"car"],["east-bus","east",2,"bus"],["south-car","south",22,"car"],["south-truck","south",5,"truck"]
 ] as const)traffic.spawn({id,laneId,distanceMeters,classId,occupants:1,cargoKg:0});
 return {roads,water,traffic,blocked,
  get elapsed(){return elapsed;}, get rain(){return rain;},get closed(){return closed;},get crossing(){return crossing;},
  setRain(value:boolean){rain=value;},
  setClosed(value:boolean){closed=value;},
  setExitClosed(value:boolean){exitClosed=value;},
  setCrossing(value:boolean){
   if(value&&traffic.vehicles().some(v=>!v.arrived&&movingVolumeContact({id:v.id,position:v,volume:v.volume},v,pedestrian,pedestrian.position)!==null))return false;
   crossing=value;return true;
  },
  advance(seconds:number){
   if(!Number.isFinite(seconds)||seconds<0||seconds>5||seconds*4%1!==0)throw new RangeError("Use passos de .25 até 5 segundos");
   for(let i=0;i<seconds*4;i++){advanceSurfaceClimate(roads,water,{rain:rain?1:0,sun:rain?0:1,temperatureC:24},.25);traffic.step(.25);elapsed+=.25;}
  },
  dispose(){traffic.dispose();}
 };
}
