/** Storm simulation: seconds and metres, independent of renderer/audio backend. */
export interface StormPoint { x: number; y: number }
export interface StormConfig {
  version: 1; seed: number; center: StormPoint; radiusMeters: number;
  minInterval: number; maxInterval: number; thunderRadiusMeters: number;
}
export const defaultStormConfig: Readonly<StormConfig> = Object.freeze({
  version: 1, seed: 317, center: Object.freeze({ x: 35, y: 35 }), radiusMeters: 1800,
  minInterval: 3, maxInterval: 7, thunderRadiusMeters: 5000
});
export interface LightningEvent {
  type: "lightning"; id: number; at: number; position: StormPoint; altitudeMeters: number;
  kind: "ground" | "cloud"; strength: number; distanceMeters: number; thunderAt: number;
}
export interface ThunderEvent {
  type: "thunder"; id: number; at: number; strikeAt: number; distanceMeters: number;
  gain: number; pan: number; duration: number;
}
export type StormEvent = LightningEvent | ThunderEvent;
export interface StormVisual {
  intensity: number; gust: number; flash: number; boltOpacity: number;
  lastStrike: LightningEvent | null; pendingThunder: number;
}
const SPEED_OF_SOUND = 343; // approximation at around 20°C, game-world units
const MAX_COORD = 100_000;
const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const range = (v: unknown, lo: number, hi: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
function validPoint(p: unknown): p is StormPoint {
  if (p === null || typeof p !== "object") return false;
  const v = p as Partial<StormPoint>;
  return range(v.x, -MAX_COORD, MAX_COORD) && range(v.y, -MAX_COORD, MAX_COORD);
}
export function validateStormConfig(raw: unknown): StormConfig {
  if (!raw || typeof raw !== "object") throw new RangeError("Configuração de tempestade inválida");
  const c = raw as Partial<StormConfig>;
  if (c.version !== 1 || !range(c.seed, 0, 0xffffffff) || !Number.isSafeInteger(c.seed) ||
      !validPoint(c.center) || !range(c.radiusMeters, 10, 5_000) ||
      Math.abs(c.center.x) + c.radiusMeters > MAX_COORD || Math.abs(c.center.y) + c.radiusMeters > MAX_COORD ||
      !range(c.minInterval, 3, 60) || !range(c.maxInterval, c.minInterval, 120) ||
      !range(c.thunderRadiusMeters, 100, 20_000)) throw new RangeError("Configuração de tempestade inválida");
  return { version: 1, seed: c.seed, center: { ...c.center }, radiusMeters: c.radiusMeters,
    minInterval: c.minInterval, maxInterval: c.maxInterval, thunderRadiusMeters: c.thunderRadiusMeters };
}
export function thunderDelay(distanceMeters: number): number {
  if (!range(distanceMeters, 0, 300_000)) throw new RangeError("Invalid thunder distance");
  return distanceMeters / SPEED_OF_SOUND;
}
export function thunderSpatial(source: StormPoint, listener: StormPoint, altitudeMeters: number, radiusMeters: number) {
  if (!validPoint(source) || !validPoint(listener) || !range(altitudeMeters, 0, 10_000) || !range(radiusMeters, 100, 20_000)) throw new RangeError("Invalid thunder position");
  const dx = source.x - listener.x, dy = source.y - listener.y;
  const distanceMeters = Math.hypot(dx, dy, altitudeMeters);
  const gain = Math.pow(1 - clamp(distanceMeters / radiusMeters), 2);
  return { distanceMeters, gain, pan: clamp(dx / Math.max(200, Math.hypot(dx, dy)), -1, 1) };
}
/** Fixed seed PRNG. Zero seed is valid. No frame-rate dependent randomness. */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
function cloneStrike(e: LightningEvent): LightningEvent { return { ...e, position: { ...e.position } }; }
export class StormSimulation {
  private readonly config: StormConfig;
  private readonly random: () => number;
  private time = 0;
  private charge = 0;
  private threshold: number;
  private serial = 0;
  private intensity = 0;
  private latest: LightningEvent | null = null;
  private pending: LightningEvent[] = [];
  constructor(config: unknown = defaultStormConfig) {
    this.config = validateStormConfig(config); this.random = seeded(this.config.seed); this.threshold = this.interval();
  }
  get elapsedSeconds() { return this.time; }
  private interval() { return this.config.minInterval + this.random() * (this.config.maxInterval - this.config.minInterval); }
  /** Intensity is held constant over this step. Steps are bounded; no duplicate or retroactive events. */
  advance(seconds: number, intensity: number, listener: StormPoint): StormEvent[] {
    if (!range(seconds, 0, 10) || !range(intensity, 0, 1) || !validPoint(listener)) throw new RangeError("Invalid storm step");
    const end = this.time + seconds, events: StormEvent[] = [];
    let cursor = this.time;
    this.intensity = intensity;
    if (intensity === 0) this.charge = 0;
    else {
      while ((end - cursor) * intensity + this.charge >= this.threshold - 1e-10) {
        cursor = Math.min(end, cursor + Math.max(0, this.threshold - this.charge) / intensity);
        const angle = this.random() * Math.PI * 2, radius = Math.sqrt(this.random()) * this.config.radiusMeters;
        const position = { x: this.config.center.x + Math.cos(angle) * radius, y: this.config.center.y + Math.sin(angle) * radius };
        const kind = this.random() < .7 ? "ground" : "cloud";
        const altitudeMeters = kind === "ground" ? 0 : 600 + this.random() * 1600;
        const distance = thunderSpatial(position, listener, altitudeMeters, this.config.thunderRadiusMeters);
        const strike: LightningEvent = { type: "lightning", id: ++this.serial, at: cursor, position, altitudeMeters, kind,
          strength: (.55 + this.random() * .45) * intensity, distanceMeters: distance.distanceMeters,
          thunderAt: cursor + thunderDelay(distance.distanceMeters) };
        this.latest = strike; events.push(cloneStrike(strike));
        // Inaudible strikes do not allocate a delayed audio event. At minimum interval 3s,
        // a radius capped at 20 km bounds the queue even for long-running storms.
        if (distance.gain > 0) this.pending.push(strike);
        this.charge = 0; this.threshold = this.interval();
      }
      this.charge += (end - cursor) * intensity;
    }
    const waiting: LightningEvent[] = [];
    for (const strike of this.pending) {
      if (strike.thunderAt > end + 1e-10) { waiting.push(strike); continue; }
      const spatial = thunderSpatial(strike.position, listener, strike.altitudeMeters, this.config.thunderRadiusMeters);
      events.push({ type: "thunder", id: strike.id, at: strike.thunderAt, strikeAt: strike.at, distanceMeters: strike.distanceMeters,
        gain: spatial.gain * strike.strength, pan: spatial.pan, duration: clamp(1.4 + strike.distanceMeters / 1600, 1.4, 5) });
    }
    this.pending = waiting; this.time = end;
    return events.sort((a, b) => a.at - b.at || (a.type === b.type ? a.id - b.id : a.type === "lightning" ? -1 : 1));
  }
  visual(reduceFlashing = true): StormVisual {
    const age = this.latest ? this.time - this.latest.at : Infinity;
    const envelope = reduceFlashing ? 0 : clamp(1 - age / .28) * (this.latest?.strength ?? 0);
    const gust = this.intensity * (0.5 + 0.35 * Math.sin(this.time * 1.3 + this.config.seed % 101) + .15 * Math.sin(this.time * 3.1));
    return { intensity: this.intensity, gust: clamp(gust), flash: envelope * .24, boltOpacity: envelope,
      lastStrike: this.latest ? cloneStrike(this.latest) : null, pendingThunder: this.pending.length };
  }
}
/** Stylised sky-space path, not a geographic projection. All coordinates are in [0,1]. */
export function lightningPath(event: LightningEvent, listener: StormPoint): StormPoint[] {
  if (!validPoint(listener) || !validPoint(event.position) || !Number.isSafeInteger(event.id) || event.id < 1) throw new RangeError("Invalid lightning path");
  const random = seeded(event.id + Math.round(event.position.x * 17) + Math.round(event.position.y * 31));
  const bearing = thunderSpatial(event.position, listener, 0, 20_000).pan;
  const center = .5 + bearing * .31;
  const top = .02, bottom = event.kind === "ground" ? .6 : .26;
  return Array.from({ length: 10 }, (_, i) => ({ x: clamp(center + (random() - .5) * .14, .03, .97), y: top + (bottom - top) * i / 9 }));
}
