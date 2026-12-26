import {FixedStepClock} from "../../core/src/index";
import {World} from "../../ecs/src/index";
export type System=(world:World,dt:number)=>void;
export class Runtime {
 readonly world=new World();
 private clock=new FixedStepClock();
 private systems=new Set<System>();
 private running=false;
 addSystem(system:System):()=>void{this.systems.add(system);return ()=>{this.systems.delete(system);};}
 start():void{this.clock.reset();this.running=true;}
 stop():void{this.running=false;this.clock.reset();}
 tick(seconds:number):number{if(!this.running)return 0;return this.clock.advance(seconds,dt=>{for(const system of [...this.systems])system(this.world,dt);});}
}