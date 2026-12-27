export const MAX_DEPTH = 20;
export const WATER_PRESETS = ["beach","river","lake","urban"] as const;
export type WaterPreset = typeof WATER_PRESETS[number];
export type Boundary = "none" | "sea" | "inlet" | "outlet";
export interface WaterCellConfig {
  elevation: number; depth: number; infiltration: number; drain: number; boundary: Boundary; level: number;
  /** Manning roughness (s/m^(1/3)); older v1 maps default to 0.035. */
  roughness?: number;
}
export interface WaterConfig {
  version: 1; preset: WaterPreset; width: number; height: number; cellMeters: number;
  flowRate: number; tideAmplitude: number; tidePeriod: number; cells: WaterCellConfig[];
}
export interface WaterClimate { rainMmHour: number; evaporationMmHour: number }
export const clamp = (v: number, min=0, max=1) => Math.max(min, Math.min(max, v));
export const inRange = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v>=min && v<=max;
export function validateWaterConfig(raw: unknown): WaterConfig {
  if(!raw||typeof raw!=="object")throw new RangeError("Configuração de água inválida");
  const c=raw as Partial<WaterConfig>;
  if(c.version!==1||!WATER_PRESETS.includes(c.preset as WaterPreset)||!inRange(c.width,2,64)||!Number.isSafeInteger(c.width)||!inRange(c.height,2,64)||!Number.isSafeInteger(c.height)||!inRange(c.cellMeters,.5,100)||!inRange(c.flowRate,0,2)||!inRange(c.tideAmplitude,0,5)||!inRange(c.tidePeriod,20,100000)||!Array.isArray(c.cells)||c.cells.length!==c.width*c.height)throw new RangeError("Configuração de água inválida");
  const cells=c.cells.map((v,i)=>{
    if(!v||typeof v!=="object"||!inRange(v.elevation,-100,100)||!inRange(v.depth,0,MAX_DEPTH)||!inRange(v.infiltration,0,1000)||!inRange(v.drain,0,10000)||!["none","sea","inlet","outlet"].includes(v.boundary)||!inRange(v.level,-100,120)||(v.roughness!==undefined&&!inRange(v.roughness,.01,.2)))throw new RangeError(`Célula de água inválida: ${i}`);
    if(v.boundary!=="none"&&(v.level-v.elevation>MAX_DEPTH||(v.boundary==="sea"&&v.level+c.tideAmplitude!-v.elevation>MAX_DEPTH)))throw new RangeError("Nível de contorno excede profundidade máxima");
    return {elevation:v.elevation,depth:v.depth,infiltration:v.infiltration,drain:v.drain,boundary:v.boundary,level:v.level,roughness:v.roughness??.035};
  });
  return {version:1,preset:c.preset as WaterPreset,width:c.width,height:c.height,cellMeters:c.cellMeters,flowRate:c.flowRate,tideAmplitude:c.tideAmplitude,tidePeriod:c.tidePeriod,cells};
}
export function cellConfig(elevation=0,depth=0,overrides:Partial<WaterCellConfig>={}):WaterCellConfig {
  return {elevation,depth,infiltration:0,drain:0,boundary:"none",level:0,roughness:.035,...overrides};
}
/** Synthetic coordinates, authored profiles. The coast uses an intentionally shortened demo tide. */
export function createWaterPreset(preset:WaterPreset):WaterConfig {
  if(!WATER_PRESETS.includes(preset))throw new RangeError("Invalid water preset");
  const width=preset==="urban"?8:16,height=preset==="urban"?8:12;
  const cells:WaterCellConfig[]=[];
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    if(preset==="beach"){
      const shore=7.4+Math.sin(y*.55)*.62;
      const elevation=(x-shore)*.31;
      cells.push(cellConfig(elevation,Math.max(0,-elevation),{infiltration:x>shore?18:0,roughness:.025,...(x===0?{boundary:"sea",level:0}: {})}));
    }else if(preset==="river"){
      const center=6.4+Math.sin(y*.4)*2,dist=Math.abs(x-center);
      const elevation=(dist-2.1)*.38-y*.055;
      const level=.2-y*.055, depth=Math.max(0,level-elevation);
      const edge=y===0?"inlet":y===height-1?"outlet":"none";
      cells.push(cellConfig(elevation,depth,{infiltration:dist>2.1?10:0,roughness:.04,boundary:depth>0?edge:"none",level}));
    }else if(preset==="lake"){
      const distance=Math.hypot((x-7.6)/1.15,y-5.7);
      const elevation=(distance-4.25)*.38;
      cells.push(cellConfig(elevation,Math.max(0,-elevation),{infiltration:elevation>0?12:0}));
    }else {
      // Synthetic road demo: low intersection and storm drains; no survey data.
      const elevation=.018*(Math.abs(x-1)+Math.abs(y-5)) + (x===3&&y>0&&y<6?1:0);
      cells.push(cellConfig(elevation,0,{infiltration:x===1||y===6?0:6,roughness:x===1||y===6?.018:.06,drain:x===1&&y===6?1.5:0}));
    }
  }
  return validateWaterConfig({version:1,preset,width,height,cellMeters:preset==="urban"?10:2,flowRate:preset==="river"?.65:.45,tideAmplitude:preset==="beach"?.42:0,tidePeriod:120,cells});
}
