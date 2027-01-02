/**
 * Strands over painted hair (render/film/strands.ts): they grow where hair is painted or close before its edge, out of the skin and along it; no eye, no nose and no spectacles have any, and nobody whose
 * face is bare; and whoever is only seen from afar has fewer, and takes none from anybody else.
 */

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { forgetBodies } from '../src/render/film/bodies';
import { actor, type Actor } from '../src/render/film/filmCast';
import { giveHand, readHand } from '../src/render/film/handModel';
import { giveMoves, readMoves } from '../src/render/film/moves';
import { thinned } from '../src/render/film/strands';
import { boundTo, loadFigureModels } from '../src/render/figureModels';

vi.mock('../src/render/film/fine', async (own) => {
  const { createWorldMaterial } = await import('../src/render/worldMaterial');
  const { DataTexture } = await import('three');
  const picture = (): THREE.Texture => new DataTexture(new Uint8Array(4).fill(128), 1, 1);
  return { ...(await own<object>()), fineMaterial: () => createWorldMaterial({ texture: 'cloth' }), finePicture: picture, grainPicture: picture, grained: () => undefined, detailed: () => undefined }; // (its pictures come with a page)
});

beforeAll(async () => {
  const film = (name: string): ArrayBuffer => Uint8Array.from(readFileSync(`public/film/${name}.bin`)).buffer;
  for (const kind of ['hand', 'glove'] as const) giveHand(kind, readHand(film(kind)));
  giveMoves(readMoves(film('motion')));
  vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(`public/film/people/${url.split('/').pop()}`)).buffer));
  try {
    await loadFigureModels(['zamacona', 'peaslee', 'willett', 'gilman']);
  } finally {
    vi.unstubAllGlobals();
  }
});

const ROW = 12; // corners of one strand
const GREY = [0.6, 0.58, 0.54] as const;
const strandsOf = (a: Actor): THREE.Mesh | undefined => a.f.skin!.bones[a.f.skin!.names.indexOf('head')].children.find((o) => o.name === 'strands') as THREE.Mesh | undefined;
const grown = (a: Actor): number => strandsOf(a)!.geometry.index!.count / 30;

/** The middles of somebody's strands, from root to end, in the frame their body was made in. */
function laid(a: Actor): THREE.Vector3[][] {
  const { skin } = a.f;
  const back = skin!.inverseBind[skin!.names.indexOf('head')].clone().invert();
  const p = strandsOf(a)!.geometry.getAttribute('position');
  return Array.from({ length: p.count / ROW }, (_, n) => Array.from({ length: ROW / 2 }, (_s, s) => {
    const v = n * ROW + s * 2;
    return new THREE.Vector3().fromBufferAttribute(p, v).add(new THREE.Vector3().fromBufferAttribute(p, v + 1)).multiplyScalar(0.5).applyMatrix4(back);
  }));
}
/** How far a place is from somebody's head, metres. */
function farFrom(a: Actor): (p: THREE.Vector3) => number {
  const g = a.f.skin!.mesh.geometry;
  const [pos, head] = [g.getAttribute('position'), boundTo(a.f, (name) => name === 'head')(g)];
  const faces: THREE.Triangle[] = [];
  const corner = (v: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(pos, v);
  for (let i = 0; i < g.index!.count; i += 3) {
    const face = [0, 1, 2].map((k) => g.index!.getX(i + k));
    if (face.every((v) => head(v) > 0.5)) faces.push(new THREE.Triangle(...(face.map(corner) as [THREE.Vector3, THREE.Vector3, THREE.Vector3])));
  }
  const on = new THREE.Vector3();
  return (p) => faces.reduce((least, t) => Math.min(least, t.closestPointToPoint(p, on).distanceTo(p)), Infinity);
}

/** Whether a strand is one of a brow's: it stands over the middle of an eye, clear of its lid. */
const browOf = (a: Actor): ((root: THREE.Vector3) => boolean) => {
  const eyes = (a.f.skin!.mesh.material as THREE.ShaderMaterial).uniforms.uEyes.value as THREE.Vector4;
  return ({ x, y, z }) => z > 0.05 && [[eyes.x, eyes.y], [eyes.z, eyes.w]].some(([ex, ey]) => Math.abs(x - ex) < 0.03 && y > ey + 0.0075 && y < ey + 0.024);
};

describe('strands over painted hair', () => {
  it.each([['as it is', undefined], ['dyed', GREY]] as const)('lie on the head they grow from, from the skin outwards, %s', (_, bare) => {
    const a = actor('zamacona', { bare });
    const all = laid(a);
    expect(all.length).toBeGreaterThan(8000);
    const far = farFrom(a);
    for (const one of all.filter((_s, n) => n % 97 === 0)) {
      expect(far(one[0])).toBeLessThan(0.0015);
      for (const p of one) expect(far(p)).toBeLessThan(0.008);
      const long = one.slice(1).reduce((sum, p, i) => sum + p.distanceTo(one[i]), 0);
      expect(long).toBeGreaterThan(0.0015); // (a brow's are short, and the farthest before a beard hardly more than down)
      expect(long).toBeLessThan(0.05);
    }
  });

  it('leave the eyes and the nose alone', () => {
    const a = actor('zamacona');
    const eyes = (a.f.skin!.mesh.material as THREE.ShaderMaterial).uniforms.uEyes.value as THREE.Vector4;
    const middle = (eyes.x + eyes.z) / 2;
    const brow = browOf(a);
    for (const [root] of laid(a)) {
      if (root.z < 0.02 || brow(root)) continue;
      for (const [x, y] of [[eyes.x, eyes.y], [eyes.z, eyes.w]]) expect(Math.hypot((root.x - x) / 0.026, (root.y - y) / 0.014)).toBeGreaterThan(1);
      expect(Math.abs(root.x - middle) < 0.025 && root.y < eyes.y && root.y > eyes.y - 0.03).toBe(false);
    }
  });

  it('are of the colour he was given, and his own where he was given none', () => {
    const middling = (a: Actor): number => {
      const tone = strandsOf(a)!.geometry.getAttribute('color').array as Float32Array;
      return tone.reduce((sum, c) => sum + c, 0) / tone.length;
    };
    expect(middling(actor('zamacona'))).toBeLessThan(0.2);
    expect(middling(actor('zamacona', { bare: GREY }))).toBeGreaterThan(0.4);
  });

  it('are nobody’s whose head is as the world has it, or who was given hair', () => {
    for (const [who, look] of [['peaslee', {}], ['willett', { bare: GREY }], ['gilman', { bare: GREY }]] as const) expect(strandsOf(actor(who, look)), who).toBeUndefined();
  });

  it('are fewer on one who is seen from afar, and none the fewer on another of them', () => {
    forgetBodies();
    const [near, afar] = [actor('zamacona'), actor('zamacona')];
    const all = grown(near);
    expect(grown(afar)).toBe(all);
    thinned(near.f, 0.3);
    expect(grown(near) / all).toBeCloseTo(0.3, 2);
    expect(grown(afar)).toBe(all);
    expect(grown(actor('zamacona'))).toBe(all);
  });
});
