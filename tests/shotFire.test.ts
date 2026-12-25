/**
 * 2026-12-23, the shots that burn (render/shotFire.ts): a thing aflame was a bald ball in a flat disc of glow with one small flame behind it, for its other
 * flames began inside the ball, which hid them. A burning thing is wreathed now: its flames begin on its own faces, ahead of its middle and all about it,
 * and one streams out behind; its glow is its fire's.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FIRE_BOOK } from '../src/data/fireIndex';
import { SHOT_FORMS } from '../src/data/shotForms';
import { ELEMENTS, trail } from '../src/render/fxKit';
import type { ParticleSpec } from '../src/render/particles';
import { flameSeats, fireOf } from '../src/render/shotFire';
import { shotLook } from '../src/render/shotLook';
import { SHAPES } from '../src/render/shotShapes';
import { lookOf } from '../src/render/attackLook';

/** How many times the faces of `g` close about `p` (1 and more: inside), and how far its nearest face is. */
function within(g: THREE.BufferGeometry, p: THREE.Vector3): { wound: number; off: number } {
  const pos = g.getAttribute('position');
  const [a, b, c, near, tri] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Triangle()];
  let [solid, off] = [0, Infinity];
  for (let i = 0; i < pos.count; i += 3) {
    tri.set(a.fromBufferAttribute(pos, i), b.fromBufferAttribute(pos, i + 1), c.fromBufferAttribute(pos, i + 2));
    off = Math.min(off, tri.closestPointToPoint(p, near).distanceTo(p));
    const [u, v, w] = [a.clone().sub(p), b.clone().sub(p), c.clone().sub(p)];
    const [lu, lv, lw] = [u.length(), v.length(), w.length()];
    solid += 2 * Math.atan2(u.dot(v.clone().cross(w)), lu * lv * lw + u.dot(v) * lw + v.dot(w) * lu + w.dot(u) * lv);
  }
  return { wound: solid / (4 * Math.PI), off };
}

describe('a shot that burns', () => {
  it('wears its flames on its faces, not in them: about it, and ahead of its middle', () => {
    for (const form of SHOT_FORMS) {
      const g = SHAPES[form]().toNonIndexed(); // (its faces one by one)
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      const seats = flameSeats(g);
      const [mantle, ...more] = seats.filter((s) => s.form === 'mantle');
      const wreath = seats.filter((s) => s.form === 'lick');
      expect(more, form).toEqual([]);
      expect(wreath.length, form).toBeGreaterThanOrEqual(4);
      for (const s of wreath) {
        const at = within(g, new THREE.Vector3(...s.at));
        expect(at.wound < 0.5 || at.off < 0.06, `${form}: a flame begins ${at.off.toFixed(2)} inside it`).toBe(true);
        expect(at.off, `${form}: a flame begins off it`).toBeLessThan(0.2);
        expect(s.at[2], `${form}: ahead of its middle`).toBeGreaterThan((min.z + max.z) / 2);
      }
      const mid = [(min.x + max.x) / 2, 0, (min.z + max.z) / 2] as const;
      const pos = g.getAttribute('position');
      const has = (side: number): boolean => Array.from({ length: pos.count }, (_, i) => i).some((i) => pos.getZ(i) > mid[2] + 0.1 && (pos.getX(i) - mid[0]) * side > 0.1);
      for (const side of [1, -1]) if (has(side)) expect(wreath.some((s) => (s.at[0] - mid[0]) * side > 0), `${form}: to both its sides`).toBe(true); // (a hook has one, ahead of its middle)
      const broad = Math.max(max.x - min.x, max.y - min.y);
      const tip = mantle.at[2] - mantle.tall;
      expect(tip < min.z - 0.4 || (max.z - min.z > 1.9 * broad && tip < mid[2] - 0.4), `${form}: one body of flame streams out behind it (a torch's stick is clear of it): to ${tip.toFixed(2)} of ${min.z.toFixed(2)}`).toBe(true);
      expect(mantle.tall * mantle.wide * FIRE_BOOK.fires.hearth.aspect, `${form}: broader than it is`).toBeGreaterThan(broad);
    }
  });

  it('burns in its thrower’s hue, but for a torch, which burns as wood does', () => {
    for (const [id, move] of [['being_of_ib', 'ib_flame'], ['nasht_kaman_thah', 'nasht_flame']]) { // a tongue of flame, whoever tips it out
      const { form, color } = shotLook(id, false, move);
      expect([form, fireOf(form, color, false)], id).toEqual(['flame', 'warm']);
    }
    expect(fireOf('brand', shotLook('man_of_leng', true).color, false)).toBe('warm');
    expect(fireOf('coin', [0.4, 0.6, 1], true)).toBe('cold'); // a horror's whose matter is flame, whatever it throws
    expect(fireOf('coin', [0.4, 0.6, 1], false)).toBeNull();
  });

  it('but not the alchemist’s phial, which is glass and "colourless liquid" until it bursts', () => {
    const { form, color } = shotLook('charles_le_sorcier');
    expect(form).toBe('phial');
    expect(fireOf(form, color, true)).toBeNull();
  });

  it('wears no disc of light: its glow is its fire’s', () => {
    const look = lookOf('charles_le_sorcier');
    for (let i = 0; i < 40; i++) {
      const out: ParticleSpec[] = [];
      trail({ spawn: (p: ParticleSpec) => void out.push(p) } as never, ELEMENTS.flame, { x: 0, y: 1, z: 0 }, { x: 9, y: 0, z: 0 }, 0.3, look, true);
      expect(out.length).toBeGreaterThanOrEqual(2); // its embers are shed still
      for (const p of out) expect(p.shape === 'wisp' && (p.size ?? 0) > 0.6, 'a disc about it').toBe(false);
    }
  });
});
