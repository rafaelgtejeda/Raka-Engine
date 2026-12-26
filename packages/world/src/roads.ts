export type RoadSurface = "asphalt" | "cobblestone" | "gravel" | "dirt" | "concrete";
export type RoadDefectKind = "pothole" | "crack" | "patch" | "speed-bump";
export interface RoadDefect { kind: RoadDefectKind; distanceMeters: number; severity: number; provenance: "procedural" | "surveyed" | "manual" }
export interface RoadProfile { id: string; lengthMeters: number; surface: RoadSurface; wear: number; defects: RoadDefect[] }
const kinds: readonly RoadDefectKind[] = ["pothole","crack","patch"];
/** Seeded cosmetic defects; never implies a real-world hazard was surveyed. */
export function generateRoadProfile(id:string,lengthMeters:number,surface:RoadSurface,wear:number,seed:number):RoadProfile {
 if (!id.trim() || !Number.isFinite(lengthMeters) || lengthMeters<=0 || lengthMeters>100000 || !Number.isFinite(wear) || wear<0 || wear>1 || !Number.isSafeInteger(seed)) throw new RangeError("Invalid road profile");
 let state=seed>>>0;
 for (const c of id) state=Math.imul(state^c.charCodeAt(0),16777619)>>>0;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const defects:RoadDefect[]=[];
 const count=Math.floor(lengthMeters/10*wear);
 for(let i=0;i<count;i++){
  const kind=surface==="dirt"||surface==="gravel"?"pothole":kinds[Math.floor(random()*kinds.length)]!;
  defects.push({kind,distanceMeters:(i+random())/count*lengthMeters,severity:random()*wear,provenance:"procedural"});
 }
 return {id,lengthMeters,surface,wear,defects};
}
