import {it,expect} from "vitest";
import {DynamicBodyIndex,type DynamicBody} from "../../physics/src/index";
import {moveDynamicVolumeTowardsOnGrid} from "./index";
const body=(id:string,x:number,y:number):DynamicBody=>({id,position:{x,y},volume:{halfWidth:.2,halfDepth:.2,bottom:0,top:1.8}});
it("movement commits only after static and dynamic sweeps pass",()=>{
 const index=new DynamicBodyIndex([body("a",0,0),body("b",3,0)]);
 const staticHit=moveDynamicVolumeTowardsOnGrid(index,"a",{x:4,y:0},10,1,{isBlocked:x=>x===1});
 expect(staticHit.sweep.kind).toBe("blocked");expect(staticHit.dynamic.kind).toBe("not-checked");
 const bodyHit=moveDynamicVolumeTowardsOnGrid(index,"a",{x:4,y:0},10,1,{isBlocked:()=>false,canEscapeStart:()=>true});
 expect(bodyHit.sweep.kind).toBe("clear");expect(bodyHit.dynamic.kind).toBe("blocked");
 expect(bodyHit.position).toEqual({x:0,y:0});
 index.beginStep();const success=moveDynamicVolumeTowardsOnGrid(index,"a",{x:1,y:0},1,1,{isBlocked:()=>false});
 expect(success.position).toEqual({x:1,y:0});expect(index.body("a")?.position).toEqual(success.position);
});
