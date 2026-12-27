export function spatialAudio(dx:number,dy:number,radius:number):{gain:number;pan:number}{if(![dx,dy,radius].every(Number.isFinite)||radius<=0)throw new RangeError("Invalid audio position");return {gain:Math.max(0,1-Math.hypot(dx,dy)/radius),pan:Math.max(-1,Math.min(1,dx/radius))};}
export * from "./thunder-web";
