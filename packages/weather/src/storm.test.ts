import { describe, expect, it } from "vitest";
import { defaultStormConfig, lightningPath, StormSimulation, thunderDelay, thunderSpatial, validateStormConfig, type StormEvent, type LightningEvent, type ThunderEvent } from "./storm";
const listener = { x: 35, y: 35 };
const config = { ...defaultStormConfig, minInterval: 3, maxInterval: 3, radiusMeters: 1000 };
function collect(sim: StormSimulation, steps: number, dt: number, intensity = 1) {
  return Array.from({ length: steps }, () => sim.advance(dt, intensity, listener)).flat();
}
describe("storm simulation", () => {
  it("delays thunder by distance / 343 and orders lightning before thunder", () => {
    const sim = new StormSimulation(config), events = collect(sim, 100, .1);
    const strike = events.find(e => e.type === "lightning")!;
    const thunder = events.find(e => e.type === "thunder" && e.id === strike.id) as ThunderEvent;
    expect(strike.at).toBeCloseTo(3); expect(thunder.at).toBeCloseTo(strike.at + thunderDelay(strike.distanceMeters));
    expect(thunder.at).toBeGreaterThan(strike.at); expect(thunder.gain).toBeGreaterThan(0);
    expect(thunder.pan).toBeGreaterThanOrEqual(-1); expect(thunder.pan).toBeLessThanOrEqual(1);
  });
  it("is deterministic across different fixed step sizes", () => {
    const normalize = (events: StormEvent[]) => events.map(e => ({ ...e, at: +e.at.toFixed(7), ...(e.type === "lightning" ? { thunderAt: +e.thunderAt.toFixed(7) } : { strikeAt: +e.strikeAt.toFixed(7) }) }));
    expect(normalize(collect(new StormSimulation(config), 40, .25))).toEqual(normalize(collect(new StormSimulation(config), 10, 1)));
  });
  it("changes event timing with intensity and seed", () => {
    const slow = new StormSimulation(config); expect(slow.advance(5, .5, listener)).toEqual([]);
    expect(slow.advance(1, .5, listener)[0]?.at).toBeCloseTo(6);
    expect(new StormSimulation(config).advance(3, 1, listener)).not.toEqual(new StormSimulation({ ...config, seed: 0 }).advance(3, 1, listener));
  });
  it("keeps delayed thunder after rain ends without generating new strikes", () => {
    const sim = new StormSimulation(config); const strike = sim.advance(3, 1, listener)[0] as LightningEvent;
    const events = sim.advance(10, 0, listener);
    expect(events).toHaveLength(1); expect(events[0]).toMatchObject({ type: "thunder", id: strike.id });
    expect(sim.advance(10, 0, listener)).toEqual([]); expect(sim.visual().gust).toBe(0);
  });
  it("clear conditions never generate lightning", () => {
    expect(collect(new StormSimulation(config), 100, 1, 0)).toEqual([]);
  });
  it("reduces flash and bolt to zero by default, bounded even opt-in", () => {
    const sim = new StormSimulation(config); sim.advance(3, 1, listener);
    expect(sim.visual().flash).toBe(0); expect(sim.visual().boltOpacity).toBe(0);
    expect(sim.visual(false).flash).toBeGreaterThan(0); expect(sim.visual(false).flash).toBeLessThanOrEqual(.24);
    sim.advance(.3, 1, listener); expect(sim.visual(false).flash).toBe(0);
  });
  it("attenuates and pans using source distance and cloud altitude", () => {
    expect(thunderDelay(343)).toBe(1);
    expect(thunderSpatial({ x: 500, y: 0 }, { x: 0, y: 0 }, 0, 1000)).toEqual({ distanceMeters: 500, gain: .25, pan: 1 });
    expect(thunderSpatial({ x: -500, y: 0 }, { x: 0, y: 0 }, 0, 1000).pan).toBe(-1);
    expect(thunderSpatial({ x: 0, y: 0 }, { x: 0, y: 0 }, 1000, 1000).gain).toBe(0);
  });
  it("does not queue inaudible strikes", () => {
    const sim = new StormSimulation({ ...config, thunderRadiusMeters: 100 });
    expect(sim.advance(10, 1, { x: 50000, y: 50000 }).every(e => e.type === "lightning")).toBe(true);
    expect(sim.visual().pendingThunder).toBe(0);
  });
  it("isolates configuration and returned events from caller mutation", () => {
    const c = { ...config, center: { ...listener } }; const sim = new StormSimulation(c); c.center.x = 999;
    const event = sim.advance(3, 1, listener)[0] as LightningEvent; event.position.x = 99999;
    const last = sim.visual().lastStrike!; expect(last.position.x).not.toBe(99999); last.position.x = 123456;
    expect(sim.visual().lastStrike!.position.x).not.toBe(123456);
  });
  it("generates a stable bounded monotonic sky path", () => {
    const e = new StormSimulation(config).advance(3, 1, listener)[0] as LightningEvent;
    const points = lightningPath(e, listener); expect(points).toEqual(lightningPath(e, listener));
    expect(points).toHaveLength(10); expect(points.every((p, i) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1 && (i === 0 || p.y > points[i-1]!.y))).toBe(true);
  });
  it("validates version, finite input, coordinate bounds, and safe minimum interval", () => {
    for (const bad of [null, {}, { ...config, version: 2 }, { ...config, seed: -1 }, { ...config, minInterval: 1 }, { ...config, center: { x: 100000, y: 0 } }, { ...config, maxInterval: NaN }]) expect(() => validateStormConfig(bad)).toThrow(RangeError);
    const sim = new StormSimulation(config); expect(() => sim.advance(11, 1, listener)).toThrow(); expect(() => sim.advance(1, NaN, listener)).toThrow(); expect(() => sim.advance(1, 1, { x: Infinity, y: 0 })).toThrow(); expect(sim.elapsedSeconds).toBe(0);
  });
  it("bounds queue and emits each thunder at most once for a long storm", () => {
    const sim = new StormSimulation({ ...config, radiusMeters: 5000, thunderRadiusMeters: 20000 }); const ids = new Set<number>();
    for (let i = 0; i < 2000; i++) { for (const event of sim.advance(10, 1, listener)) if (event.type === "thunder") { expect(ids.has(event.id)).toBe(false); ids.add(event.id); } expect(sim.visual().pendingThunder).toBeLessThanOrEqual(21); }
  });
});
