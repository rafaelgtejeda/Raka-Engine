import {Component,type Entity,type World} from "../../ecs/src/index";
import {DynamicBodyIndex,MAX_DYNAMIC_BODIES,validateGridVolume,type GridVolume,type HeightSpan,type GridPoint} from "../../physics/src/index";
import {moveDynamicVolumeTowardsOnGrid,type DynamicGridMovementResult} from "./grid";

export interface KinematicPose { readonly position:GridPoint; readonly volume:GridVolume }
export interface KinematicIntent { readonly target:GridPoint; readonly speed:number }
export interface KinematicEnvironment {
  /** Pure authoritative world query for this fixed tick. */
  isBlocked(entity:Entity,x:number,y:number,span:HeightSpan):boolean;
}
/** One shared region system per runtime. The ECS pose is authoritative between
 * ticks; reservation index is derived once per step from all live bodies.
 * Intent is optional (idle bodies remain solid). Input poses/intents are
 * prevalidated before movement and outputs committed after all decisions.
 * This is not a rigid-body solver or a traffic controller. */
export class KinematicBodySystem {
  readonly pose=new Component<KinematicPose>();
  readonly intent=new Component<KinematicIntent>();
  readonly outcome=new Component<DynamicGridMovementResult>();
  private cursor=0;
  step(world:World,dt:number,environment:KinematicEnvironment):void{
    if(!Number.isFinite(dt)||dt<0||dt>60||!environment||typeof environment.isBlocked!=="function")throw new RangeError("Invalid kinematic step");
    const ids=world.query(this.pose);
    if(ids.length>MAX_DYNAMIC_BODIES)throw new RangeError("Kinematic body budget exceeded");
    const inputs=ids.map(entity=>{
      const pose=world.get(entity,this.pose)!;
      validateGridVolume(pose.volume);
      const intent=world.get(entity,this.intent);
      if(intent&&(![intent.target?.x,intent.target?.y,intent.speed].every(v=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<=2**30)||intent.speed<0))
        throw new RangeError("Invalid kinematic intent");
      return {entity,pose:{position:{...pose.position},volume:{...pose.volume}},intent:intent?{target:{...intent.target},speed:intent.speed}:null};
    });
    const index=new DynamicBodyIndex(inputs.map(({entity,pose})=>({id:String(entity),...pose})));
    const outputs:{entity:Entity;pose:KinematicPose;move:DynamicGridMovementResult}[]=[];
    for(let i=0;i<inputs.length;i++){
      const {entity,pose,intent}=inputs[(this.cursor+i)%inputs.length]!;
      if(!intent)continue;
      const move=moveDynamicVolumeTowardsOnGrid(index,String(entity),intent.target,intent.speed,dt,{
        isBlocked:(x,y,span)=>environment.isBlocked(entity,x,y,span)
      });
      outputs.push({entity,pose:{position:move.position,volume:pose.volume},move});
    }
    // Callbacks must not mutate ECS during the synchronous query. A bad
    // callback fails before any pose writes; no partial step is published.
    if(ids.some(id=>!world.isAlive(id)||!world.has(id,this.pose)))throw new Error("Kinematic world changed during step");
    for(const {entity,pose,move} of outputs){
      world.set(entity,this.pose,pose);world.set(entity,this.outcome,{...move,position:{...move.position}});
    }
    for(const {entity,intent} of inputs)if(!intent)world.remove(entity,this.outcome);
    if(ids.length)this.cursor=(this.cursor+1)%ids.length;else this.cursor=0;
  }
}
