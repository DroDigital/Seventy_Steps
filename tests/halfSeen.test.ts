/**
 * A body that is only half there is laid over the land behind it and not sieved (2027-01-02; render/halfSeen.ts): the 4 x 4 dither made a screen of dots of
 * it, for as long as one looked. Its depth goes down first, its colour over the land by its share, and a depth between the two last, for the mist.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HALF_SEEN } from '../src/data/creatureFx';
import { assetsOf } from '../src/data/modelAssets';
import { ENTITIES } from '../src/data/registry';
import { VEILED } from '../src/render/blend';
import { sieved } from '../src/render/halfSeen';
import { createModelBatch } from '../src/render/models/modelBatch';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { unseenOf } from '../src/render/models/modelShows';
import { softenedIn } from '../src/render/softParticles';
import { toCombatant } from '../src/systems/creatures';
import { asks, LEAST } from './shaderUniforms';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');
const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(DIR, `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const laid = (asset: string): { scene: THREE.Scene; bodies: THREE.Mesh[] } => {
  const scene = new THREE.Scene();
  createModelBatch(scene, read(asset), 'base', 1, 'nearest');
  return { scene, bodies: scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && o.name.startsWith('creature:') && !('CREATURE_FORM' in (o.material as THREE.ShaderMaterial).defines)) };
};
const wears = (m: THREE.Object3D): THREE.ShaderMaterial => (m as THREE.Mesh).material as THREE.ShaderMaterial;

describe('a body that is only half there', () => {
  it('is every one whose maker, or whose way of hiding, leaves it never whole', () => {
    const made = readdirSync(DIR).filter((f) => f.endsWith('.s7m')).map((f) => f.slice(0, -4)).filter((asset) => {
      const u = unseenOf(read(asset));
      return u !== null && u.body < 1;
    });
    const hiding = ENTITIES.filter((d) => d.model && toCombatant(d).brain?.params.hide === 'invisible').flatMap((d) => assetsOf(d));
    for (const asset of [...made, ...hiding]) expect(HALF_SEEN.has(asset), asset).toBe(true);
    for (const asset of HALF_SEEN) expect(readdirSync(DIR), asset).toContain(`${asset}.s7m`);
  }, 60_000);

  it.each([...HALF_SEEN])('%s is laid over what is behind it: its depth, its colour by its share, and the mist\'s depth', (asset) => {
    const { scene, bodies } = laid(asset);
    expect(bodies.length).toBeGreaterThan(0);
    for (const body of bodies) {
      const m = wears(body);
      expect(m.defines).toHaveProperty('HALF_SEEN');
      expect(m).toMatchObject({ transparent: true, depthWrite: false, ...VEILED });
      const [first, last] = body.children;
      expect(wears(first!)).toMatchObject({ transparent: false, colorWrite: false, depthWrite: true }); // (what is not transparent is drawn before what is)
      expect(wears(last!)).toMatchObject({ transparent: true, colorWrite: false, depthWrite: true, depthFunc: THREE.AlwaysDepth });
      expect(first!.renderOrder).toBeLessThan(body.renderOrder);
      expect(last!.renderOrder).toBeGreaterThan(body.renderOrder);
      expect(last!.renderOrder).toBeLessThan(0); // (before the particles)
      for (const o of [first!, last!]) {
        const asked = asks(wears(o).fragmentShader, new Set(Object.keys(wears(o).defines)));
        expect(asked.vectors).toBeLessThanOrEqual(LEAST.fragmentVectors);
      }
      body.visible = true;
    }
    for (const body of bodies) expect(softenedIn(scene)).toContain(body); // (it is drawn when the world is done...)
    for (const body of bodies) for (const o of body.children) expect(softenedIn(scene)).not.toContain(o); // (...and what hangs from it with it, once)
  });

  it('is sieved still on a page, which has no land behind it', () => {
    const m = wears(laid('flying_polyp').bodies[0]!);
    sieved(m);
    expect(m.defines).not.toHaveProperty('HALF_SEEN');
    expect(m).toMatchObject({ transparent: false, depthWrite: true });
  });

  it('a veil, over a body or all there is of one, is drawn when the world is done, and over the body', () => {
    for (const asset of ['moon_bog_wraith', 'colour_out_of_space', 'flying_polyp']) {
      const { scene, bodies } = laid(asset);
      const veils = scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && 'CREATURE_FORM' in ((o.material as THREE.ShaderMaterial).defines ?? {}));
      expect(veils.length, asset).toBeGreaterThan(0);
      for (const v of veils) {
        expect(softenedIn(scene), `${asset}: among what is laid over the finished world`).toContain(v);
        for (const b of bodies) expect(v.renderOrder, asset).toBeGreaterThan(b.renderOrder === 0 ? -Infinity : b.renderOrder);
        expect(v.renderOrder, `${asset}: before the particles`).toBeLessThan(0);
      }
    }
  });

  it('is no body that is whole', () => {
    for (const body of laid('ghoul').bodies) {
      expect(wears(body).defines).not.toHaveProperty('HALF_SEEN');
      expect(wears(body).transparent).toBe(false);
      expect(body.children).toHaveLength(0);
    }
  });
});
