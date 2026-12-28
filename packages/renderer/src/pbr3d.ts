import type {Vec3} from "./mesh3d";
/** Linear RGB factors; no implicit texture encoding. Metallic/roughness convention.
 * This first direct-light pass does not consume texture maps or IBL. */
export interface PbrFactors {
  readonly baseColor:Vec3;
  readonly metallic:number;
  readonly roughness:number;
  readonly emissive:Vec3;
}
export function validatePbrFactors(v:PbrFactors):void {
  if(v.baseColor.length!==3||v.emissive.length!==3||!v.baseColor.every(x=>Number.isFinite(x)&&x>=0&&x<=1)||!v.emissive.every(x=>Number.isFinite(x)&&x>=0&&x<=64)||![v.metallic,v.roughness].every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw new RangeError("Invalid PBR factors");
}
export function srgbHexToLinear(rgb:number):Vec3{
  if(!Number.isSafeInteger(rgb)||rgb<0||rgb>0xffffff)throw new RangeError("Invalid sRGB color");
  const decode=(x:number)=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
  return [decode((rgb>>16&255)/255),decode((rgb>>8&255)/255),decode((rgb&255)/255)];
}
