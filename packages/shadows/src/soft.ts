import {occluded,type Point,type Segment} from "./index";
export function visibility(from:Point,to:Point,walls:readonly Segment[],radius:number,samples=9):number{
 if(![from.x,from.y,to.x,to.y,radius].every(Number.isFinite)||radius<0||!Number.isSafeInteger(samples)||samples<1||samples>64)throw new RangeError("Invalid shadow sampling");
 if(radius===0||samples===1)return occluded(from,to,walls)?0:1;
 let visible=0;for(let i=0;i<samples;i++){const a=i*2.399963229728653;const r=radius*Math.sqrt((i+.5)/samples);if(!occluded({x:from.x+Math.cos(a)*r,y:from.y+Math.sin(a)*r},to,walls))visible++;}return visible/samples;
}