import {VegetationRegion,type BiomeClimate,type VegetationImpact} from "../../biome/src/index";
import type {WaterSimulation} from "../../water/src/index";
import type {DisasterDirector} from "../../disaster/src/index";
/** Owns reusable coupling buffers, never a second biome or water simulation.
 * Update ecology once per simulated second, with conservative water accounting. */
export class VegetationSurface {
 private readonly cover:Float64Array;private readonly fuel:Float64Array;
 private readonly depth:Float64Array;private readonly impact:VegetationImpact;private readonly latest:VegetationImpact;
 private carry=0;private revision=-1;private readonly editedFuel:Float64Array;private readonly editedCover:Float64Array;
 constructor(readonly region:VegetationRegion,readonly water:WaterSimulation,readonly director?:DisasterDirector){
  if(region.width!==water.width||region.height!==water.height||(director&&(director.width!==water.width||director.height!==water.height)))throw new RangeError("Vegetation region scale mismatch");
  const n=water.width*water.height,a=()=>new Float64Array(n);
  this.cover=a();this.fuel=a();this.editedFuel=a();this.editedCover=a();this.depth=a();this.impact={fuel:a(),fire:a(),heat:a(),wind:a()};this.latest={fuel:a(),fire:a(),heat:a(),wind:a()};this.sync();
 }
 private sync(){this.region.writeFields(this.cover,this.fuel);this.water.setVegetationCover(this.cover);this.director?.setVegetationFuel(this.fuel);this.revision=this.region.revision;}
 /** Apply editor modifications before hazards consume fuel. */
 prepare(){if(this.region.revision===this.revision)return;
  this.region.writeFields(this.editedCover,this.editedFuel);
  if(this.director&&this.carry>0){
   // Preserve consumed fuel and pending damage on untouched cells.
   this.director.writeVegetationImpact(this.latest);
   for(let i=0;i<this.fuel.length;i++){
    const changed=this.fuel[i]!==this.editedFuel[i]||this.cover[i]!==this.editedCover[i];
    if(changed){this.latest.fuel[i]=this.editedFuel[i]!;this.impact.fire[i]=0;this.impact.heat[i]=0;this.impact.wind[i]=0;}
   }
   this.director.setVegetationFuel(this.latest.fuel);
  }else this.director?.setVegetationFuel(this.editedFuel);
  this.cover.set(this.editedCover);this.fuel.set(this.editedFuel);this.water.setVegetationCover(this.cover);this.revision=this.region.revision;
 }
 afterStep(seconds:number,climate:BiomeClimate){
  if(!Number.isFinite(seconds)||seconds<0||seconds>1)throw new RangeError("Invalid vegetation adapter interval");
  if(this.director){this.director.writeVegetationImpact(this.latest);this.impact.fuel.set(this.latest.fuel);for(let i=0;i<this.cover.length;i++){this.impact.fire[i]=Math.max(this.impact.fire[i]!,this.latest.fire[i]!);this.impact.heat[i]=Math.max(this.impact.heat[i]!,this.latest.heat[i]!);this.impact.wind[i]=Math.max(this.impact.wind[i]!,this.latest.wind[i]!);}}
  this.carry+=seconds;if(this.carry<1-1e-9)return;
  this.water.copyDepth(this.depth);this.region.advance(this.carry,climate,this.depth,this.director?this.impact:undefined);this.carry=0;
  this.impact.fire.fill(0);this.impact.heat.fill(0);this.impact.wind.fill(0);this.sync();
 }
}
