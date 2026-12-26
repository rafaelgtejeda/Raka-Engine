export interface Normal {x:number;y:number;z:number}
export function normalize(n:Normal):Normal{const length=Math.hypot(n.x,n.y,n.z);if(!Number.isFinite(length)||length===0)throw new RangeError("Invalid normal");return {x:n.x/length,y:n.y/length,z:n.z/length};}
export function decodeNormal(r:number,g:number,b:number):Normal{if(![r,g,b].every(v=>Number.isInteger(v)&&v>=0&&v<=255))throw new RangeError("Invalid normal texel");return normalize({x:r/127.5-1,y:g/127.5-1,z:b/127.5-1});}
export function diffuse(normal:Normal,direction:Normal):number{const n=normalize(normal),d=normalize(direction);return Math.max(0,Math.min(1,n.x*d.x+n.y*d.y+n.z*d.z));}
