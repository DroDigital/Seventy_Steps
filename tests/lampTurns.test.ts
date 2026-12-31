import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { LAMP_SLOTS } from '../src/render/shaders/common';
import { createLampTurns, TURN, type Waiting } from '../src/render/lampTurns';
import { createWorldLights, type LightSpot } from '../src/render/worldLights';
import { worldUniforms } from '../src/render/worldMaterial';

// 2026-12-31, asked: "the volumetric light abruptly disappearing when traversing the area": a light that came into line at once put out the others at once.
const HERE = { x: 0, y: 0, z: 0 };
const FRAME = 1 / 60;

describe('whose turn it is among the lamps (render/lampTurns.ts)', () => {
  const spots = Array.from({ length: 6 }, (_, i) => ({ kind: 'torch', x: i, y: 2, z: 0 }));
  const line = (...of: number[]): Waiting[] => of.map((i) => ({ s: spots[i]! }));

  it('lights what is there at once where one is set down, and after that by and by', () => {
    const turns = createLampTurns();
    const first = line(0, 1);
    turns.take(first, () => 0.8, 3, 5, HERE);
    expect(first.map((n) => n.w)).toEqual([0.8, 0.8]);
    const more = line(0, 1, 2);
    turns.take(more, () => 1, 3, 5 + FRAME, HERE);
    expect(more[0]!.w).toBeCloseTo(0.8 + FRAME / TURN.comes, 6);
    expect(more[2]!.w).toBeCloseTo(FRAME / TURN.comes, 6);
    const far = line(3, 4);
    turns.take(far, () => 1, 3, 5 + 2 * FRAME, { x: TURN.jump + 1, y: 0, z: 0 });
    expect(far.map((n) => n.w), 'a journey').toEqual([1, 1]);
  });

  it('keeps the place of one that is going out till it is out, and has the next wait for it', () => {
    const turns = createLampTurns();
    turns.take(line(0, 1), () => 1, 2, 0, HERE);
    let handed = -1;
    for (let k = 1; k < 90; k++) {
      const now = line(2, 0, 1); // (a nearer one has come into line: the farthest has no place any more)
      turns.take(now, (_, i) => (i < 2 ? 1 : 0), 2, k * FRAME, HERE);
      const of = (i: number): number => now.find((n) => n.s === spots[i])!.w!;
      expect(now.filter((n) => n.w! > 0).length).toBeLessThanOrEqual(2);
      expect(now.slice(0, 2).every((n) => n.w! > 0), 'those that shine stand first').toBe(true);
      if (of(1) > 0) expect(of(2)).toBe(0);
      else if (handed < 0) handed = k * FRAME;
    }
    expect(handed).toBeGreaterThan(TURN.goes - 0.05);
    expect(handed).toBeLessThan(TURN.goes + 0.05);
  });
});

describe('a list of lights told anew', () => {
  it('leaves what stands where it stood as bright as it was, and has only the new one come in', () => {
    const lights = createWorldLights();
    const sign = (x: number): LightSpot => ({ x, y: 2, z: 3, kind: 'sigil' });
    const eye = new THREE.Vector3();
    const strength = (x: number): number => {
      const i = worldUniforms.uLamps.value.findIndex((l: THREE.Vector4) => l.w > 0 && l.x === x);
      return i < 0 ? 0 : worldUniforms.uLampColors.value[i]!.length();
    };
    lights.add(1, [sign(1)]);
    lights.update(eye, 0, null);
    const whole = strength(1);
    lights.add(1, [sign(1), sign(4)]); // (render/signViews.ts, as another sign comes near)
    lights.update(eye, FRAME, null);
    expect(whole).toBeGreaterThan(0);
    expect(strength(1) / whole).toBeGreaterThan(0.9);
    expect(strength(4) / whole).toBeLessThan(0.1);
  });
});

describe('the lights of a hall as one walks through it', () => {
  it("a window's moon neither goes out nor comes in between two pictures as a corner lets in a row of torches", () => {
    const moon: LightSpot = { x: 0, y: 3, z: 9, kind: 'moon', slight: true, halo: 0, haloGain: 0, walled: true, home: { x: 0, z: 0, y: 0, half: 9 }, pour: { in: [0, -1], aside: 0, half: [0.8, 1.9], round: true, slats: false, share: 1 } };
    const lights = createWorldLights();
    lights.add(1, [moon]);
    const row = Array.from({ length: LAMP_SLOTS }, (_, i): LightSpot => ({ x: -3 + i * 0.5, y: 2, z: -6, kind: 'torch' }));
    const eye = new THREE.Vector3(0, 1.25, -3);
    const shown = (): number => {
      const i = worldUniforms.uLamps.value.findIndex((l: THREE.Vector4) => l.w > 0 && l.x === moon.x && l.z === moon.z);
      return i < 0 ? 0 : worldUniforms.uLampColors.value[i]!.length();
    };
    lights.update(eye, 0, null);
    const whole = shown();
    expect(whole).toBeGreaterThan(0.5);
    let last = whole, most = 0;
    for (let k = 1; k < 240; k++) {
      if (k === 30) lights.add(2, row);
      if (k === 140) lights.remove(2);
      lights.update(eye, k * FRAME, null);
      most = Math.max(most, Math.abs(shown() - last));
      last = shown();
      if (k === 100) expect(last, 'they have the nearer places').toBeLessThan(0.2 * whole);
    }
    expect(most / whole).toBeLessThan(0.05);
    expect(last).toBeCloseTo(whole, 5);
  });

  it("holds a window's moon by where its light falls, and not by the window", () => {
    const moon: LightSpot = { x: 0, y: 5, z: 0, kind: 'moon', slight: true, halo: 0, haloGain: 0, walled: true, home: { x: 0, z: 0, y: 0, half: 12 }, pour: { in: [0, 1], aside: 0, half: [0.8, 1.9], round: true, slats: false, share: 1 } };
    const lights = createWorldLights();
    lights.add(1, [moon, ...Array.from({ length: LAMP_SLOTS }, (_, i): LightSpot => ({ x: 7, y: 1.2, z: 5 + i * 0.3, kind: 'torch' }))]);
    lights.update(new THREE.Vector3(0, 1.2, 7), 0, null); // (in the midst of its light, eight metres from the glass)
    expect(worldUniforms.uLamps.value[0]!.x).toBe(moon.x);
    expect(worldUniforms.uLamps.value[0]!.z).toBe(moon.z);
  });
});
