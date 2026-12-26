import {it,expect} from "vitest";
import {FixedStepClock} from "./index";
import {IsometricProjection} from "../../isometric/src/index";
import {Camera} from "../../camera/src/index";
import {CollisionGrid} from "../../physics/src/index";
import {findPath} from "../../pathfinding/src/index";
it("preserves tile picking after camera pan and zoom",()=>{const projection=new IsometricProjection(64,32);const camera=new Camera(120,-40);camera.zoom=2;const tile={x:3,y:7};expect(projection.toWorld(camera.toWorld(camera.toScreen(projection.toScreen(tile))))).toEqual(tile);});
it("recalculates paths after an obstacle changes",()=>{const grid=new CollisionGrid();const options={width:3,height:2,isBlocked:(x:number,y:number)=>grid.isBlocked(x,y)};const start={x:0,y:0},goal={x:2,y:0};expect(findPath(start,goal,options)).toHaveLength(3);grid.setBlocked(1,0);expect(findPath(start,goal,options)).toHaveLength(5);});
it("does not retain partial time after reset",()=>{const clock=new FixedStepClock(0.125);clock.advance(0.0625,()=>{});clock.reset();let count=0;clock.advance(0.0625,()=>count++);expect(count).toBe(0);});
