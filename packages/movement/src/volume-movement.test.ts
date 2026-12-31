import {describe,it,expect} from "vitest";
import {moveVolumeTowardsOnGrid} from "./index";
import {CollisionGrid,canOccupyGridVolume,type GridVolume} from "../../physics/src/index";
import {findPath} from "../../pathfinding/src/index";
import {Runtime} from "../../runtime/src/index";
import {Component} from "../../ecs/src/index";

const volume:GridVolume={halfWidth:.22,halfDepth:.23,bottom:0,top:1.8};
describe("finite-body movement integrates actual occupancy",()=>{
 it("rejects the whole step on impact or budget, and resumes when an obstacle is gone",()=>{
  const grid=new CollisionGrid();grid.setBlocked(2,3);
  const from={x:1.35,y:1},to={x:1.35,y:5},isBlocked=(x:number,y:number)=>grid.isBlocked(x,y);
  expect(moveVolumeTowardsOnGrid(from,to,100,1,{volume,isBlocked}).position).toEqual(from);
  expect(moveVolumeTowardsOnGrid(from,to,100,1,{volume,isBlocked,maxCells:1}).sweep).toEqual({kind:"budget"});
  grid.setBlocked(2,3,false);
  expect(moveVolumeTowardsOnGrid(from,to,100,1,{volume,isBlocked})).toEqual({position:to,sweep:{kind:"clear"}});
 });
 it("shared footprint rejects narrow path for wide agent but allows smaller one",()=>{
  const isBlocked=(x:number,y:number)=>x<0||x>=7||y<0||y>=5||(x===3&&y!==2);
  const start={x:1,y:2},goal={x:5,y:2};
  const search=(size:GridVolume)=>findPath(start,goal,{width:7,height:5,isBlocked:(x,y)=>!canOccupyGridVolume({x,y},{volume:size,isBlocked})});
  expect(search({...volume,halfDepth:.6})).toBeNull();
  const path=search(volume)!;expect(path).toHaveLength(5);
  for(let i=1;i<path.length;i++)expect(moveVolumeTowardsOnGrid(path[i-1]!,path[i]!,100,1,{volume,isBlocked}).sweep.kind).toBe("clear");
 });
 it("uses fixed-step ECS positions consistently when a lateral obstruction arrives mid-route",()=>{
  const run=(frames:number[])=>{
   const runtime=new Runtime(),grid=new CollisionGrid(),key=new Component<{x:number;y:number}>(),id=runtime.world.create();
   runtime.world.set(id,key,{x:1.35,y:1});let ticks=0;
   runtime.addSystem((world,dt)=>{
    if(++ticks===5)grid.setBlocked(2,3);
    const pos=world.get(id,key)!;
    world.set(id,key,moveVolumeTowardsOnGrid(pos,{x:1.35,y:5},12,dt,{volume,isBlocked:(x,y)=>grid.isBlocked(x,y)}).position);
   });
   runtime.start();for(const frame of frames)runtime.tick(frame);
   return runtime.world.get(id,key)!;
  };
  const a=run(Array(20).fill(1/60)),b=run(Array(4).fill(5/60));
  expect(a).toEqual(b);expect(a.y).toBeGreaterThan(2);expect(a.y).toBeLessThan(2.27);
 });
});
