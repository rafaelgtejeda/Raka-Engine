import type { RoadCondition } from "./road-weather";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** Non-metallic pavement parameters. Values are artistic/gameplay defaults,
 * not measurements from an actual road. Wetness comes from the road simulation. */
export interface AsphaltMaterial {
  albedo: number;
  roughness: number;
  metallic: 0;
  normalStrength: number;
  specular: number;
}
export function asphaltMaterial(wear: number, condition: Pick<RoadCondition,"wetness"|"ice">): AsphaltMaterial {
  if (![wear, condition.wetness, condition.ice].every(Number.isFinite)) throw new RangeError("Invalid asphalt material");
  wear = clamp(wear);
  const wet = clamp(condition.wetness), ice = clamp(condition.ice);
  const base = Math.round((55 + wear * 27) * (1 - wet * .43) * (1 - ice * .7) + ice * 150);
  return { albedo: (base << 16) | ((base + 2) << 8) | (base + 4),
    roughness: Math.max(.12, (.88 + wear * .08) * (1 - wet * .7) * (1 - ice * .65)),
    metallic: 0, normalStrength: (.35 + wear * .45) * (1 - wet * .4),
    specular: .04 + wet * .20 + ice * .10 };
}

/** Stable world-coordinate hash, independent of chunk loads and frame time. */
export function asphaltGrain(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/** Clip a marking interval against intersections or pedestrian crossings.
 * Preserves dash phase globally and never draws over an exclusion boundary. */
export function clipRoadMarking(start: number, end: number, exclusions: readonly (readonly [number,number])[]): [number,number][] {
  if (!Number.isFinite(start)||!Number.isFinite(end)||end<start) throw new RangeError("Invalid marking");
  let pieces: [number,number][] = end>start ? [[start,end]] : [];
  for (const [a,b] of exclusions) {
    if (!Number.isFinite(a)||!Number.isFinite(b)||b<a) throw new RangeError("Invalid marking exclusion");
    if (a===b) continue;
    pieces = pieces.flatMap(([s,e]) => b<=s||a>=e ? [[s,e]] : [
      ...(s<a ? [[s,a] as [number,number]] : []),
      ...(e>b ? [[b,e] as [number,number]] : [])
    ]);
  }
  return pieces;
}
