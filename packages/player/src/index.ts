import {Runtime} from "../../runtime/src/index";
export interface FrameDriver {request(callback:(time:number)=>void):number;cancel(id:number):void;now():number}
export class Player {
 private frame:number|null=null;private generation=0;
 constructor(readonly runtime:Runtime,private driver:FrameDriver,private render:(alpha:number)=>void){}
 start():void{if(this.frame!==null)return;this.runtime.start();const generation=++this.generation;let last=this.driver.now();const loop=(now:number)=>{if(generation!==this.generation)return;const alpha=this.runtime.tick(Math.max(0,now-last)/1000);last=now;this.render(alpha);if(generation===this.generation)this.frame=this.driver.request(loop);};this.frame=this.driver.request(loop);}
 stop():void{this.generation++;if(this.frame!==null)this.driver.cancel(this.frame);this.frame=null;this.runtime.stop();}
}
export const browserDriver:FrameDriver={request:callback=>requestAnimationFrame(callback),cancel:id=>cancelAnimationFrame(id),now:()=>performance.now()};
export { SceneSession } from "./scene";

export { GeoWorldSession, type GeoWorldInfo, type ActiveRoadCell, type VehicleRoadSample, type LevelVehicleSample } from "./geoworld";

export { advanceSurfaceClimate, waterClimateFromWeather, surfaceMovementFactor, surfaceRoadCondition } from "./surface-climate";
export { DisasterWorldSession, type DisasterWorldOptions, type SurfaceImpact, type BuildingStatus, type CitizenStatus } from "./disaster-world";

export { VegetationSurface } from "./vegetation-surface";
