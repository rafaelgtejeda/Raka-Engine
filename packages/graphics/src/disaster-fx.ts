import type {DisasterEvent} from "../../disaster/src/index";
import type {VisualParticle} from "./contracts";
/** Deterministic diagnostic motion/ash/debris, independent of physics. All events
 * share a hard particle budget; no extra simulation bodies or flashing. */
export function disasterParticles(events:readonly DisasterEvent[],time:number,budget:number,width:number,height:number):VisualParticle[]{
 if(!Number.isFinite(time)||time<0||!Number.isSafeInteger(budget)||budget<0||budget>256||!Number.isFinite(width)||width<=0||!Number.isFinite(height)||height<=0)throw new RangeError("Invalid disaster visual budget");
 const out:VisualParticle[]=[];
 const visual=events.filter(e=>["tornado","earthquake","volcano","wildfire","hail"].includes(e.kind)&&e.intensity>0);
 const per=Math.floor(budget/Math.max(1,visual.length));
 for(const e of visual){
  const progress=Math.max(0,Math.min(1,(time-e.start)/(e.end-e.start)));
  for(let i=0;i<Math.floor(per*e.intensity);i++){
   const phase=(i*.61803398875+time*.5)%1,angle=i*2.39996323+time*(e.kind==="tornado"?5:.65);
   const radius=e.kind==="tornado"?.15+phase*Math.min(2,e.radius*.45):Math.min(4,e.radius)*Math.sqrt(phase);
   const cx=e.kind==="tornado"?e.x+(progress-.5)*e.radius:e.x;
   const x=cx+Math.cos(angle)*radius,y=e.y+Math.sin(angle)*radius;
   if(x<0||x>=width||y<0||y>=height)continue;
   const z=e.kind==="tornado"?phase*125:(e.kind==="volcano"||e.kind==="wildfire")?phase*85:e.kind==="hail"?(1-phase)*100:phase*18;
   const color=e.kind==="hail"?0xe5f2ff:(e.kind==="volcano"||e.kind==="wildfire")?0xec9b50:0xb09c89;
   out.push({x,y,z,color,radius:e.kind==="tornado"?3+phase*3:2,alpha:.15+.45*(1-phase)});
  }
 }
 return out;
}
