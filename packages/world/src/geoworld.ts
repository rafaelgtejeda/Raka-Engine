/** Local metric projection for bounded geographic regions (not global maps). */
export interface GeoPoint { lat: number; lon: number }
export interface GeoRoad { id: string; highway: string; points: readonly GeoPoint[] }
export interface ImportedRoad { id: string; highway: string; points: {x:number;y:number}[] }
const radians = Math.PI / 180;
function validate(p: GeoPoint): void {
  if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon) || Math.abs(p.lat)>85 || Math.abs(p.lon)>180) throw new RangeError("Invalid geographic coordinate");
}
export function projectGeoPoint(point: GeoPoint, origin: GeoPoint): {x:number;y:number} {
  validate(point); validate(origin);
  const delta = ((point.lon-origin.lon+540)%360)-180;
  return {x:6371008.8*delta*radians*Math.cos(origin.lat*radians),y:6371008.8*(origin.lat-point.lat)*radians};
}
/** Imports road geometry into editable local coordinates; source data is not mutated. */
export function importGeoRoads(roads: readonly GeoRoad[], origin: GeoPoint): ImportedRoad[] {
  validate(origin);
  const ids = new Set<string>();
  return roads.map(road => {
    if (!road.id.trim() || ids.has(road.id) || !road.highway.trim() || road.points.length<2) throw new Error("Invalid or duplicate road");
    ids.add(road.id);
    return {id:road.id,highway:road.highway,points:road.points.map(p=>projectGeoPoint(p,origin))};
  });
}
