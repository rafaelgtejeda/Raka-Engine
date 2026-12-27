import {BIOME_BY_ID,VegetationRegion,validateBiomeConfig,createBiomeConfig,vegetationHash} from "@raka/biome";
import {WaterSimulation,cellConfig,validateWaterConfig} from "@raka/water";
import {RoadNetwork} from "@raka/world";
import {DisasterWorldSession} from "@raka/player";
export function createBiomeScenario(raw:unknown=createBiomeConfig()){
 const config=validateBiomeConfig(raw),profile=BIOME_BY_ID.get(config.preset)!,w=config.width,h=config.height,meters=10;
 const roadY=h-1,point=(x:number,y:number)=>({lat:-y*meters*180/(Math.PI*6371008.8),lon:x*meters*180/(Math.PI*6371008.8)});
 const roads=new RoadNetwork([{id:"trilha",highway:"track",surface:"gravel",wear:.15,points:[point(0,roadY),point(w-1,roadY)]}],{lat:0,lon:0},meters,config.seed);
 const cells=Array.from({length:w*h},(_,i)=>{const x=i%w,y=Math.floor(i/w),road=!!roads.cellAt(x,y),basin=Math.hypot((x-w*.27)/Math.max(1,w*.38),(y-h*.37)/Math.max(1,h*.47));
 const level=profile.water>.65?.15:profile.water>.28?-.18:-.65;
 const elevation=road?.85:profile.id==="mangrove"?(x/w-.36)*1.5:basin*.65-profile.water*.85+(vegetationHash(config.seed,x,y,42)-.5)*.13;
 return cellConfig(elevation,road?0:Math.max(0,level-elevation),{roughness:road?.025:profile.roughness,infiltration:road?2:profile.infiltration,...(profile.id==="mangrove"&&x===0&&!road?{boundary:"sea",level}: {})});});
 const waterConfig=validateWaterConfig({version:1,preset:profile.id==="mangrove"?"beach":"lake",width:w,height:h,cellMeters:meters,flowRate:1,tideAmplitude:0,tidePeriod:120,cells});
 const water=new WaterSimulation(waterConfig),vegetation=new VegetationRegion(config,cells.map((c,i)=>({elevation:c.elevation,waterDepth:c.depth,blocked:!!roads.cellAt(i%w,Math.floor(i/w))})));
 const world=new DisasterWorldSession(water,roads,{vegetation});
 return {world,vegetation,config,waterConfig,roads};
}
