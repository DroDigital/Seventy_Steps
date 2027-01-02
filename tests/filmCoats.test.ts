/**
 * The coats of the world's people in the films (render/film/coatNets.ts, wornCoat.ts, bodies.ts), without a picture: the nets that ship are of the bodies that ship, a coat at rest lies where
 * it was modelled, a body cut finer and closed at the neck is still whole, and whoever comes twice is made once.
 */

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { armsOut, OUT } from '../src/render/film/armsOut';
import { forgetBodies } from '../src/render/film/bodies';
import { bindFaces, facing, layFaces } from '../src/render/film/clothFaces';
import { giveNets, readNets } from '../src/render/film/coatNets';
import { actor, type Actor } from '../src/render/film/filmCast';
import { cutAway } from '../src/render/film/finer';
import { giveHand, readHand } from '../src/render/film/handModel';
import { placesOf } from '../src/render/film/places';
import { tweed } from '../src/render/film/redress';
import { sleeper } from '../src/render/film/sleepers';
import { web } from '../src/render/film/yoke';
import { bonesNow } from '../src/render/figureBones';
import { loadFigureModels } from '../src/render/figureModels';
import { buildFigure } from '../src/render/figures';

const film = (name: string): ArrayBuffer => Uint8Array.from(readFileSync(`public/film/${name}.bin`)).buffer;
const NETS = readNets(film('laid/nets'));
const PEOPLE = [...NETS.keys()];

vi.mock('../src/render/film/fine', async (own) => {
  const { createWorldMaterial } = await import('../src/render/worldMaterial');
  const { DataTexture } = await import('three');
  const picture = (): THREE.Texture => new DataTexture(new Uint8Array(4).fill(128), 1, 1);
  return { ...(await own<object>()), fineMaterial: () => createWorldMaterial({ texture: 'cloth' }), finePicture: picture, grainPicture: picture, grained: () => undefined, detailed: () => undefined }; // (its pictures come to a page, and there is none)
});

beforeAll(async () => {
  giveHand('hand', readHand(film('hand')));
  giveNets(NETS);
  vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(`public/film/people/${url.split('/').pop()}`)).buffer));
  try {
    await loadFigureModels(PEOPLE);
  } finally {
    vi.unstubAllGlobals();
  }
});

const attribute = (g: THREE.BufferGeometry, name: string): THREE.BufferAttribute => g.getAttribute(name) as THREE.BufferAttribute;
/** Which of a body's joints those are, as a table by number. */
const joints = (names: readonly string[], is: RegExp): boolean[] => names.map((n) => is.test(n));
/** How far each of many places is from where it was, metres, the farthest last. */
const strayed = (now: ArrayLike<number>, was: ArrayLike<number>, of: Iterable<number>): number[] =>
  Array.from(of, (v) => Math.hypot(now[v * 3] - was[v * 3], now[v * 3 + 1] - was[v * 3 + 1], now[v * 3 + 2] - was[v * 3 + 2])).sort((a, b) => a - b);

describe('the nets that ship', () => {
  it.each(PEOPLE)('fit the body of %s that ships', (who) => {
    const net = NETS.get(who)!;
    const f = buildFigure(`npc:${who}`);
    const g = f.skin!.mesh.geometry;
    expect(net.names).toEqual(f.skin!.names);
    expect([net.share.length, net.collar.length]).toEqual([g.getAttribute('position').count, g.getAttribute('position').count]);
    expect(net.quads.reduce((a, b) => Math.max(a, b), 0)).toBeLessThan(net.count);
    expect(new Set(net.quads).size, 'points in some mesh').toBe(net.count);
    const told = net.parts.flatMap(({ points }) => [...points]);
    expect([told.length, new Set(told).size]).toEqual([net.count, net.count]);
    for (let i = 0; i < net.count; i++) expect(Math.abs(net.weights.subarray(i * 4, i * 4 + 4).reduce((a, b) => a + b, 0) - 1)).toBeLessThan(0.02);
    const pos = attribute(g, 'position');
    const its = [...net.share.keys()];
    expect(its.filter((v) => net.share[v] + net.collar[v] > 1.01).length, 'more than whole').toBe(0);
    expect(its.filter((v) => net.share[v] > 0.5 && (pos.getY(v) > 1.68 || pos.getY(v) < 0.15)).length, 'of a face or a shoe').toBe(0);
  });

  it('give back whatever is bound to them, where they rest', () => {
    const net = NETS.get('peaslee')!;
    const f = buildFigure('npc:peaslee');
    armsOut(f);
    const [pos, nrm] = ['position', 'normal'].map((n) => attribute(f.skin!.mesh.geometry, n));
    const corners = [...net.share.keys()].filter((v) => net.share[v] === 1);
    const [at, way] = [pos, nrm].map((a) => Float32Array.from({ length: corners.length * 3 }, (_, i) => a.getComponent(corners[Math.floor(i / 3)], i % 3)));
    const looks = new Float32Array(net.rest.length);
    facing(net.quads, net.rest, looks);
    const bound = bindFaces(net.quads, net.rest, looks, at, way, (_, far) => [far, 1]);
    const [to, turned] = [new Float32Array(at.length), new Float32Array(at.length)];
    layFaces(bound, net.rest, looks, to, turned);
    expect(strayed(to, at, corners.keys()).at(-1)).toBeLessThan(1e-4);
    const agree = corners.map((_, i) => new THREE.Vector3().fromArray(turned, i * 3).dot(new THREE.Vector3().fromArray(way, i * 3).normalize()));
    expect(Math.min(...agree)).toBeGreaterThan(0.999);
  });
});

/** Stands somebody as they were modelled: every joint where the skin was bound to it. */
function asMade(a: Actor): void {
  const skin = a.f.skin!;
  for (const joint of skin.bones) joint?.quaternion.identity();
  for (const [side, s] of [['R', -1], ['L', 1]] as const) (side === 'R' ? a.f.armR : a.f.armL).quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), s * OUT);
  a.f.root.updateMatrixWorld(true);
}

describe('somebody in a coat', () => {
  it.each(PEOPLE)('has it lie where it was modelled, on %s', (who) => {
    const a = actor(who, who === 'willett' ? { bare: [0.7, 0.7, 0.7], worn: tweed } : {});
    const g = a.f.skin!.mesh.geometry;
    asMade(a);
    const bones = bonesNow(a.f.skin!);
    for (const name of ['armR', 'armL', 'elbowR', 'handL', 'head', 'torso']) { // the bones are as they were bound: nothing is turned
      const j = a.f.skin!.names.indexOf(name) * 8;
      expect(Math.abs(bones[j + 3]), `${name} turned`).toBeGreaterThan(0.9999);
      expect(Math.hypot(bones[j + 4], bones[j + 5], bones[j + 6]), `${name} moved`).toBeLessThan(0.002);
    }
    const pos = attribute(g, 'position');
    const was = Float32Array.from({ length: pos.count * 3 }, (_, i) => pos.getComponent(Math.floor(i / 3), i % 3));
    const now = was.slice();
    a.clothes!.lay(null);
    a.clothes!.over(now);
    const worn = attribute(g, 'aWorn');
    const far = strayed(now, was, [...Array(pos.count).keys()].filter((v) => worn.getX(v) === 1));
    expect(far.length).toBeGreaterThan(5000);
    expect(far[Math.floor(far.length * 0.9)], 'nine in ten').toBeLessThan(0.007);
  });

  it.each(['peaslee', 'willett', 'wilmarth', 'morgan'])('is whole at the neck, the shoulders and the wrists: %s', (who) => {
    const a = actor(who, who === 'willett' ? { bare: [0.7, 0.7, 0.7], worn: tweed } : {});
    const { mesh, names } = a.f.skin!;
    const g = mesh.geometry;
    const [pos, ids, weights, worn] = ['position', 'aSkinIndex', 'aSkinWeight', 'aWorn'].map((n) => attribute(g, n));
    const head = joints(names, /^(head|hat)/);
    let [most, least, mixed] = [0, 2, 0];
    for (const v of new Set(g.index!.array as Iterable<number>)) {
      let [sum, theirs] = [0, 0];
      for (let k = 0; k < 4; k++) {
        sum += weights.getComponent(v, k);
        if (head[ids.getComponent(v, k)]) theirs += weights.getComponent(v, k);
      }
      [most, least] = [Math.max(most, sum), Math.min(least, sum)];
      if (worn.getY(v) > 0.9 && theirs > 0.5) mixed++;
      if (!Number.isFinite(pos.getX(v) + pos.getY(v) + pos.getZ(v))) throw new Error('a corner nowhere');
    }
    expect([Math.abs(most - 1) < 0.02, Math.abs(least - 1) < 0.02, mixed], `${least} to ${most}`).toEqual([true, true, 0]); // (what nods with the head is none of the coat's)
    expect((g.index!.array as Uint32Array).reduce((a, b) => Math.max(a, b), 0), 'faces of corners there are').toBeLessThan(pos.count);
  });

  it('comes twice and is made once: the skin and its page are shared, what moves is their own', () => {
    forgetBodies();
    const [a, b, c] = [sleeper({ who: 'gilman' } as Parameters<typeof sleeper>[0]), sleeper({ who: 'gilman' } as Parameters<typeof sleeper>[0]), actor('gilman')];
    const skins = [a, b, c].map((x) => x.f.skin!);
    const pages = skins.map((s) => (s.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value as THREE.Texture);
    expect(skins[1].mesh.geometry).toBe(skins[0].mesh.geometry);
    expect(pages[1]).toBe(pages[0]);
    expect(skins[2].mesh.geometry, 'in other clothes').not.toBe(skins[0].mesh.geometry);
    expect(skins[1].mesh.material).not.toBe(skins[0].mesh.material);
    expect(skins[1].inverseBind.map((m) => m.toArray())).toEqual(skins[0].inverseBind.map((m) => m.toArray()));
    expect(skins[1].blends.map((j) => j.line)).toEqual(skins[0].blends.map((j) => j.line));
    const hung = (x: Actor): number[] => x.f.skin!.bones.map((o) => o?.children.length ?? 0);
    expect(hung(b)).toEqual(hung(a));
    a.f.armR.rotation.x = -1;
    a.clothes!.lay(null);
    b.clothes!.lay(null);
    const cloth = skins.map((s) => (s.mesh.material as THREE.ShaderMaterial).uniforms.uCloth.value as THREE.DataTexture);
    expect(cloth[0]).not.toBe(cloth[1]);
    expect(cloth[0].image.data).not.toEqual(cloth[1].image.data);
    const [before, after] = [bonesNow(skins[1]).slice(), bonesNow(skins[1])];
    expect(after).toEqual(before);
    forgetBodies();
    expect(sleeper({ who: 'gilman' } as Parameters<typeof sleeper>[0]).f.skin!.mesh.geometry, 'when a film is over').not.toBe(skins[0].mesh.geometry);
  });
});

describe('a coat that is cut once it is on', () => {
  /** Of every face, how long its longest side is where the cloth has it: its corners by the four points of the mesh each lies on. */
  const longest = (a: Actor): number[] => {
    const { mesh } = a.f.skin!;
    const [face, on] = ['aFace', 'aCloth'].map((n) => attribute(mesh.geometry, n));
    const page = ((mesh.material as THREE.ShaderMaterial).uniforms.uCloth.value as THREE.DataTexture).image.data as Float32Array;
    const place = (v: number): number[] | null => {
      if (on.getW(v) > 0.5) return null; // (skin)
      const [s, t] = [on.getX(v), on.getY(v)];
      const share = [(1 - s) * (1 - t), s * (1 - t), s * t, (1 - s) * t];
      return [0, 1, 2].map((e) => share.reduce((sum, w, k) => sum + w * page[face.getComponent(v, k) * 4 + e], 0));
    };
    const index = mesh.geometry.index!.array;
    const out: number[] = [];
    for (let i = 0; i < index.length; i += 3) {
      const its = [0, 1, 2].map((k) => place(index[i + k]));
      if (its.every((p) => p)) out.push(Math.max(...its.map((p, k) => Math.hypot(...p!.map((x, e) => x - its[(k + 1) % 3]![e])))));
    }
    return out;
  };
  it('ends where it was cut, and throws nothing of itself elsewhere (2027-01-01)', () => { // (the points a cut makes lay on meshes that were named by the mean of two numbers: a leaf of a sleeper's shirt stood on the sheet)
    const a = sleeper({ who: 'zamacona' });
    asMade(a);
    a.clothes!.lay(null);
    const before = longest(a).reduce((most, x) => Math.max(most, x), 0);
    const whole = a.f.skin!.mesh.geometry;
    for (const height of [1.18, 1.3, 1.41]) {
      a.f.skin!.mesh.geometry = whole;
      cutAway(a.f, (g) => (v) => attribute(g, 'position').getY(v) - height);
      const faces = longest(a);
      expect(faces.length).toBeGreaterThan(300);
      expect(faces.reduce((most, x) => Math.max(most, x), 0), `cut at ${height} m`).toBeLessThan(before + 0.025); // (an edge that was cut lies where one of its ends does)
    }
    a.f.skin!.mesh.geometry = whole;
  });
});

describe('the places of a form', () => {
  it('are one wherever its corners lie together, and know who is next to them', () => {
    const g = new THREE.BoxGeometry(1, 1, 1); // twenty-four corners at eight places
    const { of, first } = placesOf(attribute(g, 'position'));
    expect([first.length, Math.max(...of)]).toEqual([8, 7]);
    const near = web(g);
    for (let i = 0; i < 8; i++) {
      const its = [...near.to.subarray(near.from[i], near.from[i + 1])];
      expect(its.length).toBeGreaterThanOrEqual(3); // (the three edges, and what lies across a face)
      expect(its).not.toContain(i);
      for (const j of its) expect([...near.to.subarray(near.from[j], near.from[j + 1])]).toContain(i);
    }
    expect(placesOf(attribute(g, 'position'), (v) => v < 4).of.filter((x) => x < 0).length).toBe(20);
  });
});
