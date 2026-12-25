import { describe, expect, it } from 'vitest';
import { AOE_MOTIFS } from '../src/render/aoeLook';
import { lookOf } from '../src/render/attackLook';
import { burst, column, ELEMENTS, flash } from '../src/render/fxKit';
import { PARTICLE_SHAPES, type ParticleSpec, type Particles } from '../src/render/particles';

const rig = () => {
  const out: ParticleSpec[] = [];
  return { out, fx: { spawn: (p: ParticleSpec) => void out.push(p), update: () => undefined } as Particles };
};
const at = { x: 3, y: 1, z: -2 };
const look = { ...lookOf('cthulhu'), sig: null }; // the element alone (its signature, round 60, is tests/attackSignatures.test.ts's)

function valid(list: ParticleSpec[], label: string): void {
  for (const p of list) {
    for (const n of [p.x, p.y, p.z, p.vx ?? 0, p.vy ?? 0, p.vz ?? 0, p.life, p.size]) expect(Number.isFinite(n), label).toBe(true);
    expect(p.life, label).toBeGreaterThan(0);
    expect(p.life, label).toBeLessThan(3);
    expect(p.size, label).toBeGreaterThan(0);
    expect(p.size, label).toBeLessThan(12);
    expect(p.alpha ?? 1, label).toBeLessThanOrEqual(1);
    if (p.shape) expect(PARTICLE_SHAPES, label).toContain(p.shape);
    for (const c of [p.color, p.colorEnd ?? p.color]) for (const n of c) expect(n, label).toBeGreaterThanOrEqual(0);
  }
}

describe('a blow\'s particles by element (round 51)', () => {
  it('has an element for every mark, and they are not all alike', () => {
    expect(Object.keys(ELEMENTS).sort()).toEqual([...AOE_MOTIFS].sort());
    const sig = new Set(Object.values(ELEMENTS).map((e) => `${e.chunk}|${e.glow}|${e.gravity}|${e.mist}|${e.glint}|${e.halo}`));
    expect(sig.size).toBeGreaterThanOrEqual(10);
  });

  it('a burst is made of the element\'s matter, scaled to the radius, in every element', () => {
    for (const motif of AOE_MOTIFS) {
      const el = ELEMENTS[motif];
      for (const radius of [1, 4, 14]) {
        const { fx, out } = rig();
        burst(fx, el, at, radius, look);
        valid(out, `${motif} r${radius}`);
        expect(out.length, `${motif} r${radius}`).toBeGreaterThan(20);
        expect(out.some((p) => p.shape === el.chunk), motif).toBe(true);
      }
      const small = rig();
      const big = rig();
      burst(small.fx, el, at, 1, look);
      burst(big.fx, el, at, 14, look);
      expect(big.out.length).toBeGreaterThan(small.out.length * 2);
      expect(Math.max(...big.out.map((p) => p.size))).toBeGreaterThan(Math.max(...small.out.map((p) => p.size)));
    }
  });

  it('a flash is brief and bright; a halo opens only for the elements of light', () => {
    for (const motif of AOE_MOTIFS) {
      const { fx, out } = rig();
      flash(fx, ELEMENTS[motif], at, 2, look);
      expect(out.every((p) => p.glow && p.life < 0.5), motif).toBe(true);
      expect(out.some((p) => p.shape === 'ring'), motif).toBe(ELEMENTS[motif].halo);
    }
  });

  it('a column rises', () => {
    const col = rig();
    column(col.fx, ELEMENTS.eye, at, 1, 4, look);
    valid(col.out, 'column');
    expect(col.out.filter((p) => (p.vy ?? 0) > 3).length).toBeGreaterThan(8);
  });
});
