import {it,expect} from "vitest";
import {WaterSimulation,cellConfig} from "../../water/src/index";
import {RoadNetwork} from "../../world/src/index";
import {DisasterWorldSession} from "./disaster-world";

it("evacuation avoids a passable but flooded corridor using the shared hydraulic state",()=>{
 const width=5,height=3,meters=10;
 const cells=Array.from({length:width*height},(_,i)=>{
  const x=i%width,y=Math.floor(i/width),depth=y===1?(x===0?.09:x<4?.25:0):0;
  return cellConfig(-depth,depth);
 });
 const water=new WaterSimulation({version:1,preset:"urban",width,height,cellMeters:meters,flowRate:0,tideAmplitude:0,tidePeriod:120,cells});
 const roads=new RoadNetwork([],{lat:0,lon:0},meters,317);
 const world=new DisasterWorldSession(water,roads,{citizens:[{id:"agent",x:0,y:1}],shelters:[{x:4,y:1}]});
 expect(world.surfaceAt(1,1)?.blocked).toBe(false);
 world.advance(.25,{rain:0,sun:0,temperatureC:24});
 const agent=world.citizens()[0]!;
 expect(agent.state).toBe("evacuating");expect(agent.x).toBe(0);expect(agent.y).not.toBe(1);
 world.advance(5,{rain:0,sun:0,temperatureC:24});
 expect(world.citizens()[0]).toMatchObject({x:4,y:1,state:"sheltered"});
 expect(Math.abs(water.ledger().error)).toBeLessThan(1e-6);
});
