import {it,expect} from "vitest";
import {VehicleCatalog,demoVehicleCatalog,validateVehicleLoad,brakingSpeed,approachSpeed} from "./index";
it("validates immutable class and capacity without changing the catalog",()=>{
 const car=demoVehicleCatalog.get("car");
 expect(()=>new VehicleCatalog([{...car,width:0}])).toThrow();
 expect(()=>new VehicleCatalog([car,car])).toThrow();
 expect(()=>validateVehicleLoad(car,{occupants:6,cargoKg:0})).toThrow();
 expect(()=>validateVehicleLoad(car,{occupants:1,cargoKg:301})).toThrow();
 validateVehicleLoad(car,{occupants:5,cargoKg:300});
 expect(demoVehicleCatalog.list()).toHaveLength(6);
});
it("accelerates and brakes by configured rates and uses a distance envelope",()=>{
 expect(approachSpeed(0,10,2,4,.25)).toBe(.5);
 expect(approachSpeed(5,0,2,4,.25)).toBe(4);
 expect(brakingSpeed(0,4,8)).toBe(8);
 expect(()=>approachSpeed(0,1,2,3,.5)).toThrow();
});
