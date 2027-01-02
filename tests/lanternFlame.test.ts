import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { FORM_ORDER } from '../src/render/flames';
import { flameColour } from '../src/render/flameRamp';
import { wickFlame } from '../src/render/lantern';
import { createLooseFires, putOutLooseFires } from '../src/render/looseFires';
import { throatOf } from '../src/render/traps/jetModels';

/** The fire that is always in the picture, at the investigator's belt (2026-12-23: a torch's tongue made small, it was a red thread in a pale disc). */
describe("the lantern's flame", () => {
  afterEach(putOutLooseFires);
  const seen = (gain: number): { form: string; height: number } | null => {
    const scene = new THREE.Scene();
    const fires = createLooseFires(scene);
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { uEmissive: { value: 1 } } }));
    wickFlame(mesh, gain, 0.37);
    fires.update({ x: 0, y: 1, z: 3 }, 1);
    const geo = (scene.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
    return geo.instanceCount ? { form: FORM_ORDER[geo.getAttribute('aForm').getX(0)]!, height: geo.getAttribute('aFlame').getW(0) } : null;
  };

  it("is a lamp's, steady on its wick, and sinks as the mind fails until it is out", () => {
    expect(seen(1)!.form).toBe('wick');
    expect(seen(1)!.height).toBeGreaterThan(0.12); // (a dozen of the picture's pixels, over the shoulder)
    expect(seen(0.4)!.height).toBeLessThan(0.8 * seen(1)!.height);
    expect(seen(0)).toBeNull();
  });
});

describe("a nozzle's throat", () => {
  it('glows as its own fire does: pale in the middle, an ember at the rim', () => {
    for (const hue of ['warm', 'cold', 'violet'] as const) {
      const throat = throatOf(hue, 0.3);
      const [at, col] = [throat.getAttribute('position'), throat.getAttribute('color')];
      const lit = (i: number): number => col.getX(i) + col.getY(i) + col.getZ(i);
      const by = Array.from({ length: at.count }, (_, i) => i).sort((a, b) => Math.hypot(at.getX(a), at.getY(a)) - Math.hypot(at.getX(b), at.getY(b)));
      expect(lit(by[0]!)).toBeGreaterThan(3 * lit(by.at(-1)!));
      const rim = flameColour(hue, 0.16);
      [0, 1, 2].forEach((c) => expect(col.getComponent(by.at(-1)!, c)).toBeCloseTo(rim[c]!, 2));
    }
  });
});
