import {Runtime} from "../../runtime/src/index";
export interface FrameDriver {request(callback:(time:number)=>void):number;cancel(id:number):void;now():number}
/** Actual inter-frame interval and CPU-side tick/render callback durations, in milliseconds. */
export interface PlayerFrameTiming {readonly intervalMs:number;readonly tickMs:number;readonly renderCallbackMs:number}
export class Player {
 private frame:number|null=null;private generation=0;
 constructor(readonly runtime:Runtime,private driver:FrameDriver,private render:(alpha:number)=>void,private observe?:(sample:PlayerFrameTiming)=>void){}
 /** Enable or disable instrumentation without restarting the runtime. */
 setFrameObserver(observer?: (sample:PlayerFrameTiming)=>void):void{this.observe=observer;}
 start():void{
  if(this.frame!==null)return;
  this.runtime.start();const generation=++this.generation;let last=this.driver.now();
  const loop=(now:number)=>{
   if(generation!==this.generation)return;
   const intervalMs=Math.max(0,now-last);last=now;
   try{
    const observer=this.observe;
    const tickStart=observer?this.driver.now():0;
    const alpha=this.runtime.tick(intervalMs/1000);
    if(generation!==this.generation)return;
    if(!this.runtime.isRunning){this.stop();return;}
    if(observer&&this.observe===observer){
      const renderStart=this.driver.now();
      this.render(alpha);
      if(generation===this.generation&&this.runtime.isRunning&&this.observe===observer)observer({intervalMs,tickMs:Math.max(0,renderStart-tickStart),renderCallbackMs:Math.max(0,this.driver.now()-renderStart)});
    }else this.render(alpha);
    if(generation===this.generation){
      if(this.runtime.isRunning)this.frame=this.driver.request(loop);
      else this.stop();
    }
   }catch(error){
    if(generation===this.generation)this.stop();
    throw error;
   }
  };
  this.frame=this.driver.request(loop);
 }
 stop():void{this.generation++;if(this.frame!==null)this.driver.cancel(this.frame);this.frame=null;this.runtime.stop();}
}
export const browserDriver:FrameDriver={request:callback=>requestAnimationFrame(callback),cancel:id=>cancelAnimationFrame(id),now:()=>performance.now()};
export { SceneSession } from "./scene";

export { GeoWorldSession, type GeoWorldInfo, type ActiveRoadCell, type VehicleRoadSample, type LevelVehicleSample, type LevelBodyMotion } from "./geoworld";

export { advanceSurfaceClimate, waterClimateFromWeather, surfaceMovementFactor, surfaceRoadCondition } from "./surface-climate";
export { DisasterWorldSession, type DisasterWorldOptions, type CitizenFootprintMeters, type SurfaceImpact, type BuildingStatus, type CitizenStatus } from "./disaster-world";

export { VegetationSurface } from "./vegetation-surface";

export { RoadTrafficSession, type RoadLaneSpec, type RoadVehicleView, type RoadVehicleState, type VehicleSpawn, type TrafficRules, type TrafficEnvironment, type TrafficReason } from "./road-traffic";
