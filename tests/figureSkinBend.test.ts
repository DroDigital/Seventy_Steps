/**
 * A skinned figure's joints as they fold (2026-12-06, Phase 6c): the rings laid into the parts (render/figureSlice.ts) change nothing of
 * their shape, and a folded elbow or knee stays closed: the upper ring of the forearm and of the shin lies on the sleeve and the thigh,
 * where the rigid parts' rings stood off them. (2026-12-24: the investigator's here are what stands in for him where the body he has had since
 * 2026-12-22 cannot be read: its coarsest level cut at the joints, whose rings are not level: tests/figureSkin.test.ts.)
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bonesNow } from '../src/render/figureBones';
import type { FigureSkin } from '../src/render/figureSkin';
import { slice, volume6, type Soup } from '../src/render/figureSlice';
import { skinPoint } from '../src/render/figureSkinMath';
import { buildFigure, type Figure } from '../src/render/figures';
import { loft, upperArm } from '../src/render/bodyKit';
import { partGeometry } from '../src/render/playerParts';

const soupOf = (g: THREE.BufferGeometry): Soup => {
  const geo = g.index ? g.toNonIndexed() : g;
  const size = { position: 3, normal: 3, color: 3, uv: 2 };
  return { size, data: Object.fromEntries(Object.keys(size).map((n) => [n, Array.from(geo.getAttribute(n).array as ArrayLike<number>)])) };
};

describe('rings laid into a part (render/figureSlice.ts)', () => {
  const parts: [string, THREE.BufferGeometry][] = [
    ['a sleeve', upperArm([0.4, 0.4, 0.4])],
    ['a loft', loft([{ y: -0.3, rx: 0.07, rz: 0.08 }, { y: 0, rx: 0.09, rz: 0.1, x: 0.02 }, { y: 0.2, rx: 0.05, rz: 0.05 }], [0.5, 0.4, 0.3], 9)],
    ['his thigh', partGeometry(['Investigator_legR'])],
    ['his forearm', partGeometry(['Investigator_elbowR'])],
    ['his head', partGeometry(['Investigator_head'])],
  ];

  for (const [name, geo] of parts) {
    it(`${name}: cut across, askew and through its corners, it holds what it held, wound as it was, with no corner of a piece off its face`, () => {
      const before = soupOf(geo);
      let soup = before;
      for (const [point, normal] of [[[0, -0.14, 0], [0, 1, 0]], [[0, -0.1, 0], [0, -1, 0]], [[0.01, -0.2, 0], [0.6, 0.8, 0]], [[0, 0.05, 0.01], [0, 0.6, 0.8]], [[0, -0.3, 0], [0, 1, 0]]] as const) soup = slice(soup, point, normal);
      expect(soup.data.position.length).toBeGreaterThan(before.data.position.length);
      expect(volume6(soup)).toBeCloseTo(volume6(before), 9);
      expect(volume6(before)).toBeGreaterThan(0);
      const [p, n] = [soup.data.position, soup.data.normal];
      const [a, b, c, e1, e2, face] = Array.from({ length: 6 }, () => new THREE.Vector3());
      let area = 0;
      for (let i = 0; i < p.length; i += 9) {
        face.crossVectors(e1.subVectors(b.fromArray(p, i + 3), a.fromArray(p, i)), e2.subVectors(c.fromArray(p, i + 6), a));
        area += face.length() / 2;
        if (face.length() < 1e-9) continue; // (a sliver)
        for (const k of [0, 3, 6]) expect(face.clone().normalize().dot(e1.fromArray(n, i + k)), `${name} @${i}`).toBeGreaterThan(0.2); // wound as its face was (a cylinder's cuff has smooth normals: within its facet's turn)
      }
      const was = before.data.position;
      let areaWas = 0;
      for (let i = 0; i < was.length; i += 9) areaWas += face.crossVectors(e1.subVectors(b.fromArray(was, i + 3), a.fromArray(was, i)), e2.subVectors(c.fromArray(was, i + 6), a)).length() / 2;
      expect(area).toBeCloseTo(areaWas, 9);
      for (const k of Object.keys(soup.size)) expect(soup.data[k].length / soup.size[k]).toBe(p.length / 3);
    });
  }

  it('cuts an edge two triangles share at one point for both, so no gap opens', () => {
    const soup = slice(soupOf(partGeometry(['Investigator_kneeR'])), [0, -0.2003, 0], [0.1, 0.99, 0.05]);
    const p = soup.data.position;
    const on = new Map<string, number>();
    for (let i = 0; i < p.length; i += 3) {
      const d = p[i] * 0.1 + (p[i + 1] + 0.2003) * 0.99 + p[i + 2] * 0.05;
      if (Math.abs(d) < 1e-7) on.set(`${p[i]},${p[i + 1]},${p[i + 2]}`, (on.get(`${p[i]},${p[i + 1]},${p[i + 2]}`) ?? 0) + 1);
    }
    expect(on.size).toBeGreaterThan(8);
    for (const [at, n] of on) expect(n, at).toBeGreaterThanOrEqual(4); // each new point is a corner of the pieces of both triangles on its edge, to the bit
  });
});

/** The distance from `p` to the triangle a, b, c. */
function toTriangle(p: THREE.Vector3, tri: THREE.Triangle, scratch: THREE.Vector3): number {
  return tri.closestPointToPoint(p, scratch).distanceTo(p);
}

/**
 * How far each point of the upper ring of the part on `child` stands from the surface of the part on `parent` (metres), in the order the
 * skin has them: as the skin carries them, or as rigid parts would. Of the ring's `outer` half only, front (1) or back (-1): the outside of
 * the fold, where a rigid joint gapes (inside it the two shells crease into one another, and nothing shows). `deep`: how far below its
 * highest point the ring is read, metres.
 */
function ringGaps(f: Figure, child: string, parent: string, rigid: boolean, outer: 1 | -1, deep: number): number[] {
  const s = f.skin as FigureSkin;
  const bones = bonesNow(s);
  const [p, ix, w] = ['position', 'aSkinIndex', 'aSkinWeight'].map((n) => s.mesh.geometry.getAttribute(n) as THREE.BufferAttribute);
  const [ci, pi] = [s.names.indexOf(child), s.names.indexOf(parent)];
  const at = (i: number): THREE.Vector3 => {
    const own = s.own[i];
    const got = rigid ? skinPoint(bones, [own, own, 0, 0], [1, 0, 0, 0], [p.getX(i), p.getY(i), p.getZ(i)]) : skinPoint(bones, [ix.getX(i), ix.getY(i), 0, 0], [w.getX(i), w.getY(i), 0, 0], [p.getX(i), p.getY(i), p.getZ(i)]);
    return new THREE.Vector3(...got.at);
  };
  const tris: THREE.Triangle[] = [];
  for (let i = 0; i < s.own.length; i += 3) if (s.own[i] === pi) tris.push(new THREE.Triangle(at(i), at(i + 1), at(i + 2)));
  const blend = s.blends.find((b) => b.child === child)!;
  let top = -Infinity; // the child's ring nearest its parent: its points highest up the limb at rest
  const along = (i: number): number => -((p.getX(i) - blend.pivot[0]) * blend.line[0] + (p.getY(i) - blend.pivot[1]) * blend.line[1] + (p.getZ(i) - blend.pivot[2]) * blend.line[2]);
  const mine = (i: number): boolean => s.own[i] === ci && (p.getZ(i) - blend.pivot[2]) * outer >= 0;
  for (let i = 0; i < s.own.length; i++) if (mine(i)) top = Math.max(top, along(i));
  const out: number[] = [];
  const scratch = new THREE.Vector3();
  for (let i = 0; i < s.own.length; i++) {
    if (!mine(i) || along(i) < top - deep) continue;
    const here = at(i);
    out.push(Math.min(...tris.map((t) => toTriangle(here, t, scratch))));
  }
  return out;
}

describe('a folded joint stays closed (render/figureSkin.ts)', () => {
  const LEVEL = 1e-4;
  const cases: [string, string, string, string, 1 | -1, (f: Figure, a: number) => void, deep: number, least: number][] = [
    ['player', 'the investigator’s elbow', 'elbowR', 'armR', -1, (f, a) => void (f.elbowR.rotation.x = -a), 0.015, 5],
    ['player', 'the investigator’s knee', 'kneeL', 'legL', 1, (f, a) => void (f.kneeL.rotation.x = a), 0.015, 1], // (his stand-in's shin comes to one point before the knee)
    ['npc:peaslee', 'a person’s elbow', 'elbowL', 'armL', -1, (f, a) => void (f.elbowL.rotation.x = -a), LEVEL, 5],
    ['npc:morgan', 'a person’s knee', 'kneeR', 'legR', 1, (f, a) => void (f.kneeR.rotation.x = a), LEVEL, 5],
  ];
  for (const [id, name, child, parent, outer, fold, deep, least] of cases) {
    it(`${name}: at 90 and at 140 degrees its upper ring is within 12 mm of where it lay on the part above at rest, nearer than the rigid ring`, () => {
      const rest = ringGaps(buildFigure(id), child, parent, false, outer, deep); // (at rest the ring lies a little inside the part above: the shells overlap)
      expect(rest.length).toBeGreaterThanOrEqual(least);
      for (const degrees of [90, 140]) {
        const f = buildFigure(id);
        fold(f, (degrees * Math.PI) / 180);
        const moved = (rigid: boolean): number => Math.max(...ringGaps(f, child, parent, rigid, outer, deep).map((d, i) => Math.abs(d - rest[i])));
        const [skin, rigid] = [moved(false), moved(true)];
        console.log(`${name} at ${degrees}: the ring is ${(skin * 1000).toFixed(1)} mm from where it lay as skin, ${(rigid * 1000).toFixed(1)} mm as rigid parts`);
        expect(skin, `${name} at ${degrees}`).toBeLessThan(0.012);
        expect(skin, `${name} at ${degrees}`).toBeLessThan(rigid * 0.5);
      }
    });
  }
});

describe('a patch rides a fold whole (render/figureJoints.ts `patchAt`)', () => {
  it('the investigator’s elbow patches: every point of one takes the same joints in the same shares, and at 140 degrees no two of them have drawn apart', () => {
    for (const [side, fold] of [['R', (f: Figure) => void (f.elbowR.rotation.x = -2.44)], ['L', (f: Figure) => void (f.elbowL.rotation.x = -2.44)]] as const) {
      const f = buildFigure('player');
      const s = f.skin as FigureSkin;
      const [p, ix, w] = ['position', 'aSkinIndex', 'aSkinWeight'].map((n) => s.mesh.geometry.getAttribute(n) as THREE.BufferAttribute);
      const j = s.blends.find((b) => b.child === `elbow${side}`)!;
      // the patch: the forearm's points behind the elbow's own line, off it, that a blend of the two joints carries all alike
      const shares = new Map<string, number[]>();
      for (let i = 0; i < s.own.length; i++) {
        if (s.own[i] !== j.childIndex || w.getY(i) === 0) continue;
        const key = `${ix.getX(i)}:${w.getX(i)}`;
        (shares.get(key) ?? shares.set(key, []).get(key)!).push(i);
      }
      const patch = [...shares.values()].sort((a, b) => b.length - a.length)[0]; // (a ring of the sleeve shares its weights among a dozen points; the patch among all of its own)
      expect(patch.length, side).toBeGreaterThan(100);
      const rest = patch.map((i) => new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)));
      expect(new THREE.Box3().setFromPoints(rest).getSize(new THREE.Vector3()).length(), side).toBeGreaterThan(0.04); // (a thing with a size: not one ring)
      fold(f);
      const bones = bonesNow(s);
      const now = patch.map((i) => new THREE.Vector3(...skinPoint(bones, [ix.getX(i), ix.getY(i), 0, 0], [w.getX(i), w.getY(i), 0, 0], [p.getX(i), p.getY(i), p.getZ(i)]).at));
      let worst = 0;
      for (let a = 0; a < now.length; a += 7) for (let b = 0; b < now.length; b += 11) worst = Math.max(worst, Math.abs(now[a].distanceTo(now[b]) - rest[a].distanceTo(rest[b])));
      expect(worst, side).toBeLessThan(1e-6);
    }
  });
});

