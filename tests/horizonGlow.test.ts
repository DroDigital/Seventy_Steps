import { describe, expect, it } from 'vitest';
import { BEAM, DOME, LAMPS } from '../src/data/horizonLife';
import { SKYLINES } from '../src/data/skylines';
import { beamAt, domeStrength, lampsOn, nightGlow, overcastOf } from '../src/render/horizonGlow';
import { FAR_BODY_FRAG } from '../src/render/shaders/farBody';
import { HOUR_FROM } from '../src/systems/clock';

const GLOAMING = 0.05;
const WANING = 0.88;
const [TOWN, SEED] = [1, 21];

describe("round 80: the far towns' glow (render/horizonGlow.ts)", () => {
  it('belongs to what has lights of its own and to no other far body', () => {
    const all = Object.values(SKYLINES).flatMap((r) => r.bodies);
    for (const b of all) if (b.dome) expect(b.glow, b.id).toBeDefined();
    expect(all.filter((b) => b.dome).length).toBeGreaterThanOrEqual(10); // Arkham, Providence, Kingsport, K'n-yan's towers, Celephais...
    for (const b of all) if (b.town) expect(b.dome, b.id).toBeGreaterThan(0);
  });

  it('is strongest in the gloaming and fades as the windows go out, but never to nothing', () => {
    const at = (phase: number): number => domeStrength(TOWN, SEED, 500, phase);
    expect(at(GLOAMING)).toBeGreaterThan(at(0.4));
    expect(at(0.4)).toBeGreaterThan(at(WANING));
    expect(at(WANING)).toBeGreaterThan(at(GLOAMING) * DOME.night * 0.9); // a few lights are left
    expect(at(0.99)).toBeGreaterThan(at(WANING)); // and the lamps are lit anew as the night turns
    expect(nightGlow(HOUR_FROM.gloaming)).toBe(1);
    expect(nightGlow(0.96)).toBeCloseTo(DOME.night + (1 - DOME.night) * 0.3, 5);
  });

  it('is more where there are more lights, never negative, and never more than its weight', () => {
    expect(domeStrength(1, 1, 500, GLOAMING)).toBeGreaterThan(domeStrength(0.3, 1, 500, GLOAMING));
    for (const d of [1, 100, 300, 1200, 9000]) for (const p of [0, 0.3, 0.8]) for (const o of [0, 1]) {
      const v = domeStrength(TOWN, SEED, d, p, o, 17);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(DOME.strength * 1.1 * (1 + DOME.overcast));
    }
  });

  it('does not glow over a town walked up to, and grows as the town is left, then thins with the air between', () => {
    const at = (d: number): number => domeStrength(TOWN, SEED, d, GLOAMING);
    expect(at(40)).toBe(0);
    expect(at(DOME.near[0])).toBe(0);
    expect(at(250)).toBeGreaterThan(0);
    expect(at(DOME.near[1])).toBeGreaterThan(at(250));
    expect(at(6000)).toBeLessThan(at(500));
  });

  it('lies on the cloud: a closed sky brightens it, a clear one leaves it', () => {
    expect(domeStrength(TOWN, SEED, 500, GLOAMING, 1)).toBeGreaterThan(domeStrength(TOWN, SEED, 500, GLOAMING, 0) * 1.5);
    expect(overcastOf(undefined)).toBe(0);
    expect(overcastOf({ kind: 'clear', amount: 1 })).toBe(0);
    expect(overcastOf({ kind: 'motes', amount: 1 })).toBe(0);
    expect(overcastOf({ kind: 'rain', amount: 0.4 })).toBeCloseTo(0.4);
    expect(overcastOf({ kind: 'storm', amount: 3 })).toBe(1);
  });
});

describe('round 80: the far lamps (data/horizonLife.ts LAMPS; where each stands: tests/farLand.test.ts)', () => {
  it('turn slowly, each in its own time, and are found by the body they stand on', () => {
    for (const l of LAMPS) {
      expect(lampsOn(l.region, l.body)).toContain(l);
      expect(l.period).toBeGreaterThan(4);
      expect(l.phase).toBeGreaterThanOrEqual(0);
      expect(l.phase).toBeLessThan(1);
    }
    expect(lampsOn('hub', 'kadath')).toEqual([]);
  });

  it('flash as the beam comes round to the eye, briefly, once a period, and its shaft stands out to one side then the other', () => {
    const lamp = { period: 10, phase: 0 };
    expect(beamAt(lamp, 0).flash).toBeCloseTo(1);
    expect(beamAt(lamp, 10).flash).toBeCloseTo(1);
    expect(beamAt(lamp, 5).flash).toBe(0); // turned away
    const flashing = Array.from({ length: 200 }, (_, i) => beamAt(lamp, i * 0.05).flash).filter((f) => f > 0.5).length;
    expect(flashing * 0.05).toBeLessThan(1.5); // a flash, not a glow
    expect(flashing).toBeGreaterThan(0);
    expect(beamAt(lamp, 2.5).sweep).toBeCloseTo(1); // a quarter turn: out to one side...
    expect(beamAt(lamp, 7.5).sweep).toBeCloseTo(-1); // ...and, three quarters, the other
    for (let t = 0; t < 30; t += 0.37) {
      const b = beamAt({ period: 11, phase: 0.3 }, t);
      expect(b.flash).toBeGreaterThanOrEqual(0);
      expect(b.flash).toBeLessThanOrEqual(1);
      expect(Math.abs(b.sweep)).toBeLessThanOrEqual(1);
      expect(b.shaft).toBeGreaterThanOrEqual(0.3);
      expect(b.shaft).toBeLessThanOrEqual(1);
    }
    expect(BEAM.reach).toBeGreaterThan(BEAM.thick * 20);
  });

  it("the shader's far windows follow the night: the pane rules and the clock are in it", () => {
    expect(FAR_BODY_FRAG).toContain('paneLit(');
    expect(FAR_BODY_FRAG).toContain('uHurried');
    expect(FAR_BODY_FRAG).toContain('uNerves');
  });
});
