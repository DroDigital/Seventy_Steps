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
import { globesOf, layEchoes } from '../src/render/models/modelGlobes';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { unseenOf } from '../src/render/models/modelShows';
import { softenedIn } from '../src/render/softParticles';
import { toCombatant } from '../src/systems/creatures';
import { asks, LEAST, linesLeft } from './shaderUniforms';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');
const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(DIR, `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const rows = (asset: string, farOff: readonly number[]): { lens: THREE.Vector3; bodies: THREE.Mesh[]; veils: THREE.Mesh[] } => { // so many of it drawn at once, each so many metres before the lens
  const scene = new THREE.Scene();
  const batch = createModelBatch(scene, read(asset), 'base', 8, 'nearest');
  const lens = batch.material.uniforms.uCamPos!.value as THREE.Vector3;
  batch.begin();
  for (const z of farOff) {
    const o = batch.put(0) * batch.stride;
    [batch.rows[o + 12], batch.rows[o + 13], batch.rows[o + 14]] = [lens.x, lens.y, lens.z + z];
  }
  batch.finish();
  const made = (of: string): THREE.Mesh[] => scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && o.visible && of in ((o.material as THREE.ShaderMaterial).defines ?? {}));
  return { lens, bodies: made('HALF_SEEN'), veils: made('CREATURE_FORM') };
};
const laid = (asset: string): { scene: THREE.Scene; bodies: THREE.Mesh[] } => {
  const scene = new THREE.Scene();
  createModelBatch(scene, read(asset), 'base', 1, 'nearest');
  return { scene, bodies: scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && o.name.startsWith('creature:') && !('CREATURE_FORM' in (o.material as THREE.ShaderMaterial).defines)) };
};
const wears = (m: THREE.Object3D): THREE.ShaderMaterial => (m as THREE.Mesh).material as THREE.ShaderMaterial;

/** They are one shape, cut once: a second mesh over the same vertices, and not the veils made soft over again. */
const oneShape = (meshes: readonly THREE.Mesh[]): void => {
  for (const name of ['position', 'aForm']) expect(new Set(meshes.map((m) => m.geometry.getAttribute(name))).size, name).toBe(1);
  expect(new Set(meshes.map((m) => m.geometry.index)).size, 'index').toBe(1);
};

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
      const [first, clear, last] = body.children;
      expect(wears(first!)).toMatchObject({ transparent: true, colorWrite: false, depthWrite: true }); // (or it would be drawn before every colour, and not only before its own)
      expect(wears(clear!)).toMatchObject({ transparent: true, colorWrite: false, depthWrite: true, depthFunc: THREE.AlwaysDepth });
      expect(wears(last!)).toMatchObject({ transparent: true, colorWrite: false, depthWrite: true, depthFunc: THREE.LessEqualDepth }); // (of two, the nearer stands)
      expect(first!.renderOrder).toBeLessThan(body.renderOrder);
      expect(clear!.renderOrder).toBeGreaterThan(body.renderOrder);
      expect(last!.renderOrder).toBeGreaterThan(clear!.renderOrder);
      expect(last!.renderOrder).toBeLessThan(0); // (before the particles)
      for (const o of [first!, clear!, last!]) {
        const asked = asks(wears(o).fragmentShader, new Set(Object.keys(wears(o).defines)));
        expect(asked.vectors).toBeLessThanOrEqual(LEAST.fragmentVectors);
      }
      body.visible = true;
    }
    for (const body of bodies) expect(softenedIn(scene)).toContain(body); // (it is drawn when the world is done...)
    for (const body of bodies) for (const o of body.children) expect(softenedIn(scene)).not.toContain(o); // (...and what hangs from it with it, once)
  });

  it('one body after another, the farthest first: one just coming into view does not put out the one that stands behind it', () => {
    const { lens, bodies, veils } = rows('flying_polyp_boss', [6, 19, 11]);
    expect(bodies).toHaveLength(3);
    const rowsOf = (m: THREE.Mesh): THREE.BufferAttribute => m.geometry.getAttribute('aRow') as THREE.BufferAttribute;
    for (const b of bodies) expect((b.geometry as THREE.InstancedBufferGeometry).instanceCount).toBe(1);
    const inOrder = [...bodies].sort((a, b) => a.renderOrder - b.renderOrder);
    expect(inOrder.map((b) => rowsOf(b).getX(0))).toEqual([1, 2, 0]);
    for (let i = 0; i < 2; i++) expect(inOrder[i + 1]!.children[0]!.renderOrder, 'its depth goes down after the colour of the one behind it').toBeGreaterThan(inOrder[i]!.renderOrder);
    const verts = new Set(bodies.map((b) => b.geometry.getAttribute('position')));
    expect(verts.size, 'they share their vertices').toBe(1);
    expect(lens).toBeDefined();
    expect(veils, 'and the winds of each with it').toHaveLength(3);
    oneShape(veils);
    const windsOf = new Map(veils.map((v) => [rowsOf(v).getX(0), v]));
    for (let i = 0; i < 3; i++) {
      const its = windsOf.get(rowsOf(inOrder[i]!).getX(0))!;
      expect(its.renderOrder, 'over its own body').toBeGreaterThan(inOrder[i]!.renderOrder);
      if (i < 2) expect(its.renderOrder, 'and under the depth of the next one before it, which would put them out').toBeLessThan(inOrder[i + 1]!.children[0]!.renderOrder);
    }
  });

  it('nor does what is nothing but veils: each of several in a mesh of its own, the farthest first', () => {
    const { veils } = rows('moon_bog_wraith', [6, 19, 11]);
    expect(veils).toHaveLength(3);
    oneShape(veils);
    const inOrder = [...veils].sort((a, b) => a.renderOrder - b.renderOrder);
    expect(inOrder.map((v) => (v.geometry.getAttribute('aRow') as THREE.BufferAttribute).getX(0))).toEqual([1, 2, 0]);
  });

  it('is not sieved where it, or a veil, is only part there: by that much it is laid', () => {
    for (const asset of ['flying_polyp', 'moon_bog_wraith']) {
      for (const m of laid(asset).scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && o.name.startsWith('creature:')).map(wears)) {
        const code = linesLeft(m.fragmentShader, new Set(Object.keys(m.defines))).join('\n');
        expect(code, asset).not.toMatch(/uGhost > ghostBayer/);
        expect(code, asset).toMatch(/1\.0 - uGhost/);
      }
    }
  });

  it('so are the after-images of a body that is whole: laid by themselves, and only while there are any', () => {
    const scene = new THREE.Scene();
    const model = read('yog_sothoth');
    const batch = createModelBatch(scene, model, 'base', 1, 'nearest');
    const globes = globesOf(model)!;
    const shown = (stage: number): THREE.Mesh[] => {
      batch.begin();
      const o = batch.put(0) * batch.stride;
      layEchoes(globes, stage, 1, batch.rows, o);
      batch.finish();
      return scene.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh && c.visible && c.geometry.getAttribute('aRow') !== undefined && (c.geometry as THREE.InstancedBufferGeometry).instanceCount > 0);
    };
    const [whole] = shown(globes.from - 1);
    expect(shown(globes.from - 1)).toHaveLength(1);
    expect(wears(whole!).defines).toMatchObject({ SKIN_ECHO: 0 }); // (and leaves them to the other)
    expect(wears(whole!).defines).not.toHaveProperty('HALF_SEEN');
    const both = shown(globes.from);
    expect(both).toHaveLength(2);
    const echo = both.find((m) => m !== whole)!;
    expect(wears(echo).defines).toMatchObject({ SKIN_ECHO: 1, HALF_SEEN: '' });
    expect(wears(echo)).toMatchObject({ transparent: true, depthWrite: false, ...VEILED });
    expect(softenedIn(scene)).toContain(echo);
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
