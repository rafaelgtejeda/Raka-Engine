import {clamp,inRange,type WaterPreset} from "./config";
import type {WaterCellState} from "./simulation";
export interface WaterTileStyle{color:number;alpha:number;glint:number;foam:number;wave:number;lift:number;}
export interface WaterRipple {x:number;y:number;at:number;}
export function tileWaterStyle(cell:WaterCellState,time:number,wind:number,light:number,preset:WaterPreset):WaterTileStyle{
  if(!inRange(time,0,1e9)||!inRange(wind,0,1)||!inRange(light,0,1))throw new RangeError("Invalid visual water input");
  const deep=clamp(cell.depth/2.2), wave=.5+.5*Math.sin(time*(1.2+wind*2)+cell.flowX+cell.flowY+cell.elevation*3);
  const channel=(a:number,b:number)=>Math.round((a+(b-a)*deep)*(.45+.55*light));
  const color=(channel(0x42,0x08)<<16)|(channel(0xc2,0x49)<<8)|channel(0xcc,0x76);
  return {color,alpha:clamp(.18+Math.sqrt(cell.depth)*.72,.15,.94),glint:clamp(wave*.28*light+wind*.05),foam:cell.shore?clamp((preset==="beach"?.65:.25)*(.3+.7*wind)*wave):0,wave,lift:Math.min(12,cell.depth*4)};
}
export class WaterRipples{
  private entries:WaterRipple[]=[];
  add(x:number,y:number,time:number){if(![x,y,time].every(Number.isFinite)||time<0)throw new RangeError("Invalid ripple");this.entries.push({x,y,at:time});if(this.entries.length>8)this.entries.shift();}
  active(time:number){if(!Number.isFinite(time)||time<0)throw new RangeError("Invalid ripple time");this.entries=this.entries.filter(r=>time-r.at>=0&&time-r.at<3);return this.entries.map(r=>({...r}));}
}
