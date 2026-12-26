import type {VisualParticle} from "./index";
export type WeatherMode="clear"|"rain"|"snow"|"storm"|"smoke"|"fog";
export interface WeatherSettings {mode:WeatherMode;intensity:number;wind:number;hour:number;reduceFlashing:boolean}
export function weatherFrame(s:WeatherSettings,time:number,budget:number,width=8,height=8){
 if(!["clear","rain","snow","storm","smoke","fog"].includes(s.mode)||![s.intensity,s.wind,s.hour,time,width,height].every(Number.isFinite)||s.intensity<0||s.intensity>1||Math.abs(s.wind)>10||width<=0||height<=0||!Number.isSafeInteger(budget)||budget<0||budget>100000)throw new RangeError("Invalid weather");
 const wrap=(n:number,m:number)=>((n%m)+m)%m;
 const daylight=.12+.88*Math.max(0,Math.sin((wrap(s.hour,24)-6)*Math.PI/12));
 const flash=s.mode==="storm"&&!s.reduceFlashing&&wrap(time,11)<.12?.25*s.intensity:0;
 const fog=(s.mode==="fog"?.8:s.mode==="smoke"?.45:s.mode==="storm"?.3:s.mode==="rain"?.15:s.mode==="snow"?.12:0)*s.intensity;
 const particles:VisualParticle[]=[];const active=["rain","snow","storm","smoke"].includes(s.mode);
 const count=active?Math.floor(Math.min(budget,256)*s.intensity):0;
 for(let i=0;i<count;i++){const snow=s.mode==="snow",smoke=s.mode==="smoke";const phase=wrap(i*.61803398875+time*(smoke?.18:snow?.25:1.8),1);particles.push({x:wrap(i*.754877666*width+time*s.wind*.1,width),y:wrap(i*.569840291*height,height),z:(smoke?phase:1-phase)*120,radius:smoke?3+phase*5:snow?2:1,color:smoke?0x9ca3af:snow?0xffffff:0x9ecbff,alpha:smoke?(1-phase)*.3:.7});}
 return {ambient:Math.min(1,daylight*(1-(s.mode==="storm"?.5:s.mode==="rain"?.25:0)*s.intensity)+flash),fog,particles};
}