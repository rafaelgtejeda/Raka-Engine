import {weatherFrame,type WeatherSettings} from "./weather-fx";
export type WeatherFrame=ReturnType<typeof weatherFrame>;
export function blendWeather(a:WeatherFrame,b:WeatherFrame,t:number,budget:number):WeatherFrame{if(!Number.isFinite(t)||t<0||t>1||!Number.isSafeInteger(budget)||budget<0)throw new RangeError("Invalid transition");const w=t*t*(3-2*t);const mix=(x:number,y:number)=>x+(y-x)*w;const n=Math.floor(budget*(1-w));return {ambient:mix(a.ambient,b.ambient),fog:mix(a.fog,b.fog),particles:[...a.particles.slice(0,n).map(p=>({...p,alpha:p.alpha*(1-w)})),...b.particles.slice(0,budget-n).map(p=>({...p,alpha:p.alpha*w}))]};}
export class WeatherTransition{
 private from:WeatherSettings;private to:WeatherSettings;private started=0;private duration=0;
 constructor(initial:WeatherSettings){this.from={...initial};this.to={...initial};}
 change(next:WeatherSettings,time:number,duration:number):boolean{if(!Number.isFinite(time)||!Number.isFinite(duration)||duration<0)throw new RangeError("Invalid transition");if(time<this.started+this.duration)return false;this.from=this.to;this.to={...next};this.started=time;this.duration=duration;return true;}
 sample(time:number,budget:number):WeatherFrame{const t=this.duration===0?1:Math.max(0,Math.min(1,(time-this.started)/this.duration));return blendWeather(weatherFrame(this.from,time,budget),weatherFrame(this.to,time,budget),t,budget);}
}