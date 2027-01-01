import {validateMetricBody,type MetricBody} from "../../physics/src/index";

export type RoadVehicleKind="car"|"van"|"motorcycle"|"scooter"|"bicycle"|"bus"|"minibus"|"truck"|"trailer"|"emergency"|"utility"|"agricultural"|"construction";
export interface RoadVehicleClass extends MetricBody {
  readonly id:string;readonly kind:RoadVehicleKind;readonly massKg:number;
  readonly maxSpeedMps:number;readonly accelerationMps2:number;readonly brakeMps2:number;
  readonly minGapMeters:number;readonly headwaySeconds:number;readonly maxVerticalAcceleration:number;
  readonly occupantCapacity:number;readonly cargoCapacityKg:number;
}
export interface VehicleLoad {readonly occupants:number;readonly cargoKg:number}
const kinds:readonly RoadVehicleKind[]=["car","van","motorcycle","scooter","bicycle","bus","minibus","truck","trailer","emergency","utility","agricultural","construction"];
const inRange=(v:unknown,a:number,b:number):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=a&&v<=b;
/** Immutable, validated gameplay parameters (not real-world engineering data). */
export class VehicleCatalog {
  private readonly classes=new Map<string,RoadVehicleClass>();
  constructor(raw:readonly RoadVehicleClass[]){
    if(!Array.isArray(raw)||!raw.length||raw.length>128)throw new RangeError("Invalid vehicle catalog");
    for(const c of raw){
      if(!c||typeof c.id!=="string"||!c.id.trim()||c.id.length>64||this.classes.has(c.id)||!kinds.includes(c.kind))throw new RangeError("Invalid vehicle class ID");
      validateMetricBody(c);
      if(!inRange(c.massKg,1,100000)||!inRange(c.maxSpeedMps,.1,100)||!inRange(c.accelerationMps2,.1,20)||!inRange(c.brakeMps2,.1,30)||!inRange(c.minGapMeters,.05,30)||!inRange(c.headwaySeconds,0,10)||!inRange(c.maxVerticalAcceleration,.1,50)||!Number.isSafeInteger(c.occupantCapacity)||!inRange(c.occupantCapacity,0,200)||!inRange(c.cargoCapacityKg,0,100000))
        throw new RangeError("Invalid vehicle class parameters");
      this.classes.set(c.id,Object.freeze({...c}));
    }
  }
  get(id:string):RoadVehicleClass{
    const c=this.classes.get(id);if(!c)throw new RangeError("Unknown vehicle class");return c;
  }
  list():readonly RoadVehicleClass[]{return [...this.classes.values()];}
}
export function validateVehicleLoad(c:RoadVehicleClass,load:VehicleLoad):void{
  if(!load||!Number.isSafeInteger(load.occupants)||!inRange(load.occupants,0,c.occupantCapacity)||!inRange(load.cargoKg,0,c.cargoCapacityKg))throw new RangeError("Vehicle capacity exceeded");
}
/** Sample catalog only; games supply authored classes. No physical certification. */
export const demoVehicleCatalog=new VehicleCatalog([
 {id:"car",kind:"car",width:1.8,length:4.4,height:1.5,massKg:1400,maxSpeedMps:16,accelerationMps2:2.8,brakeMps2:5,minGapMeters:1.2,headwaySeconds:.8,maxVerticalAcceleration:3,occupantCapacity:5,cargoCapacityKg:300},
 {id:"motorcycle",kind:"motorcycle",width:.8,length:2.1,height:1.4,massKg:220,maxSpeedMps:18,accelerationMps2:3.5,brakeMps2:5,minGapMeters:1,headwaySeconds:1,maxVerticalAcceleration:2.5,occupantCapacity:2,cargoCapacityKg:30},
 {id:"bicycle",kind:"bicycle",width:.7,length:1.8,height:1.6,massKg:18,maxSpeedMps:7,accelerationMps2:1.3,brakeMps2:3,minGapMeters:1,headwaySeconds:1,maxVerticalAcceleration:2,occupantCapacity:1,cargoCapacityKg:20},
 {id:"bus",kind:"bus",width:2.55,length:11,height:3.2,massKg:12000,maxSpeedMps:12,accelerationMps2:1.3,brakeMps2:3.8,minGapMeters:2,headwaySeconds:1.2,maxVerticalAcceleration:2,occupantCapacity:70,cargoCapacityKg:500},
 {id:"truck",kind:"truck",width:2.5,length:9,height:3.8,massKg:9000,maxSpeedMps:13,accelerationMps2:1.5,brakeMps2:3.5,minGapMeters:2,headwaySeconds:1.2,maxVerticalAcceleration:2,occupantCapacity:3,cargoCapacityKg:12000},
 {id:"emergency",kind:"emergency",width:2.1,length:5.3,height:2.5,massKg:2800,maxSpeedMps:20,accelerationMps2:3,brakeMps2:5,minGapMeters:1.5,headwaySeconds:1,maxVerticalAcceleration:2.5,occupantCapacity:4,cargoCapacityKg:500}
]);
/** Braking envelope for a lower target speed over a nonnegative distance. */
export function brakingSpeed(targetSpeed:number,deceleration:number,distance:number):number{
  if(![targetSpeed,deceleration,distance].every(Number.isFinite)||targetSpeed<0||deceleration<=0||distance<0)throw new RangeError("Invalid braking envelope");
  return Math.sqrt(targetSpeed*targetSpeed+2*deceleration*distance);
}
export function approachSpeed(current:number,target:number,accel:number,brake:number,dt:number):number{
  if(![current,target,accel,brake,dt].every(Number.isFinite)||current<0||target<0||accel<=0||brake<=0||dt<0||dt>.25)throw new RangeError("Invalid vehicle speed step");
  return current<target?Math.min(target,current+accel*dt):Math.max(target,current-brake*dt);
}
