import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { bodyFlameNow, bodyFlames } from '../src/render/bodyFire';
import { DEATHS } from '../src/data/bossDeaths';
import { createLooseFires, kindled, putOutLooseFires } from '../src/render/looseFires';
import { createPoolFire } from '../src/render/poolFire';
import { createGame } from '../src/systems/game';

describe('a body that burns (render/bodyFire.ts)', () => {
  const flames = bodyFlames(0.37);
  const behind = flames.filter((f) => f.front < 0);
  const before = flames.filter((f) => f.front > 0);

  it('stands about him: taller than he is behind him, so that he is dark within it, and only licks of it before him', () => {
    expect(Math.max(...behind.map((f) => f.up + f.height)), 'over his head').toBeGreaterThan(1.4);
    expect(behind.some((f) => f.side < -0.3) && behind.some((f) => f.side > 0.3), 'on both sides of him').toBe(true);
    expect(before.length).toBeGreaterThanOrEqual(5);
    for (const f of before) expect(Math.abs(f.side) > 0.45 || f.up < 0.2, `one before him at ${f.up.toFixed(2)} up, ${f.side.toFixed(2)} aside hides him`).toBe(true);
    for (const f of flames) {
      expect(f.up).toBeGreaterThanOrEqual(0);
      expect(f.up).toBeLessThan(0.9);
      expect(Math.abs(f.side)).toBeLessThanOrEqual(1);
    }
    expect(new Set(flames.map((f) => f.own)).size, 'no two of them beat together').toBe(flames.length);
  });

  it('takes from his feet up, and burns whole', () => {
    const share = (of: typeof flames, t: number): number => of.reduce((n, f) => n + bodyFlameNow(f, t, 1).height / f.height, 0) / of.length;
    expect(share(flames, 0)).toBe(0);
    expect(share(flames, 1)).toBe(0);
    expect(share(flames, 0.5)).toBeGreaterThan(0.95);
    const [low, high] = [flames.filter((f) => f.up < 0.2), flames.filter((f) => f.up > 0.45)];
    expect(share(low, 0.12), 'the fire is at his feet first').toBeGreaterThan(share(high, 0.12) + 0.3);
    for (const f of flames) for (let t = 0; t < 1; t += 0.01) expect(Math.abs(bodyFlameNow(f, t + 0.01, 1).height - bodyFlameNow(f, t, 1).height) / f.height, 'it leaps nowhere').toBeLessThan(0.2);
  });

  it('comes down with him as he goes: no flame stands in the air where there is no body left', () => {
    let last = Infinity;
    for (let left = 1; left >= 0; left -= 0.05) {
      const now = flames.map((f) => bodyFlameNow(f, 0.6, Math.max(0, left)));
      expect(Math.max(...now.map((f) => f.up)), `${left.toFixed(2)} of him left`).toBeLessThanOrEqual(0.9 * left + 1e-6);
      const top = Math.max(...now.map((f) => f.up + f.height));
      expect(top).toBeLessThanOrEqual(last + 1e-9);
      last = top;
    }
    expect(last, 'a low fire over what is left').toBeLessThan(0.7);
    expect(last).toBeGreaterThan(0.2);
  });

  it('is laid the same for the same number', () => {
    expect(bodyFlames(0.37)).toEqual(flames);
    expect(bodyFlames(0.61)).not.toEqual(flames);
  });

  it('is how the Alchemist dies, and what is left of him burns on where he fell; and Hutchinson goes up in a body of fire', () => {
    expect(DEATHS.charles_le_sorcier!.cues.some((c) => 'burning' in c)).toBe(true);
    expect(DEATHS.charles_le_sorcier!.cues.some((c) => 'heap' in c)).toBe(true);
    expect(DEATHS.edward_hutchinson!.cues.some((c) => 'blaze' in c)).toBe(true);
  });
});

describe('what is left of it burning (render/poolFire.ts)', () => {
  afterEach(putOutLooseFires);

  it('burns on by itself for its seconds, on ground it leaves black, and is out', () => {
    const scene = new THREE.Scene();
    const fires = createLooseFires(scene);
    const burnt: number[] = [];
    const pools = createPoolFire(createGame(), { spawn: () => undefined, update: () => undefined }, { burn: (_k, _at, radius) => void burnt.push(radius), scorch: () => undefined, marks: 0, update: () => undefined });
    const seen = (time: number): [number, number] => {
      pools.update(time);
      fires.update({ x: 0, y: 1.6, z: 0 }, time);
      return [((scene.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry).instanceCount, [...kindled()].length];
    };
    pools.heap({ x: 3, y: 0, z: 2 }, 0.6, 2.5);
    seen(10);
    const whole = seen(11);
    expect(whole[0]).toBeGreaterThanOrEqual(5);
    expect(whole[1], 'its light').toBe(1);
    expect(burnt.length).toBe(2);
    expect(burnt[1]).toBeGreaterThan(0.5);
    expect(seen(12.6)).toEqual([0, 0]);
    expect(burnt.length, 'no longer said to burn: it cools').toBe(2);
  });
});
