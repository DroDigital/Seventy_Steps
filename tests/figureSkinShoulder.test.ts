/**
 * A skinned figure's shoulders (2026-12-07, Phase 6c; render/figureSwing.ts, render/figureBones.ts): the sleeve stays whole and the chest's
 * own shell gives at the armhole through the whole of the arm's swing (156 degrees overhead in the chant, with a roll that winds right
 * round). So in every frame of every clip the sleeve holds what it held, its rim lies on the chest as it does at rest, the chest stays one
 * closed cloth, nothing jumps from one frame to the next, and what is laid on the chest (lapels, strap, collar) keeps its place. Past 120
 * degrees of swing the cloth by the armhole is wound tighter than its triangles follow: how much of it then lies reversed is bounded here.
 * 2026-12-24: read on the people. Until 2026-12-22 the investigator was sewn of parts as they are, and his clips were what was read; he has a body
 * of his own now (render/playerBody.ts), and what stands in for him is cut open at the joints, with no shell to be whole.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bonesNow } from '../src/render/figureBones';
import { weightsAt, type PlacedBlend } from '../src/render/figureJoints';
import type { FigureSkin } from '../src/render/figureSkin';
import { pieces, volume6 } from '../src/render/figureSlice';
import { BONE_FLOATS, skinPoint, turn, type Q, type V3 } from '../src/render/figureSkinMath';
import { buildFigure } from '../src/render/figures';
import { NPCS } from '../src/data/npcs';
import { personPoses, STILL } from './figureSkinPoses';
import { pose } from '../src/render/poses';

const PEOPLE = [...new Set(NPCS.filter((n) => !n.creature).map((n) => n.id))];
const attrs = (s: FigureSkin): THREE.BufferAttribute[] => ['position', 'aSkinIndex', 'aSkinWeight'].map((n) => s.mesh.geometry.getAttribute(n) as THREE.BufferAttribute);
const v = (a: ArrayLike<number>): THREE.Vector3 => new THREE.Vector3(a[0], a[1], a[2]);

/** One shoulder of a skin: its sleeve's points, its rim's, the chest's corners the swing carries, and where the skin has a point now. */
function shoulder(s: FigureSkin, j: PlacedBlend) {
  const [p, ix, w] = attrs(s);
  const rest = (i: number): V3 => [p.getX(i), p.getY(i), p.getZ(i)];
  const from = (i: number): number => v(rest(i)).distanceTo(v(j.pivot));
  const all = Array.from({ length: s.own.length }, (_, i) => i);
  const sleeve = all.filter((i) => s.own[i] === j.childIndex);
  const along = (i: number): number => v(rest(i)).sub(v(j.pivot)).dot(v(j.line));
  const rim = sleeve.filter((i) => Math.abs(along(i)) < 0.025).filter((_, k) => k % 2 === 0); // (the sleeve's top: the ring about the pivot)
  const made = (i: number): boolean => [0, 1].some((k) => (k ? w.getY(i) : w.getX(i)) > 0 && j.made!.includes(k ? ix.getY(i) : ix.getX(i)));
  const chest = all.filter((i) => i % 3 === 0 && s.own[i] === j.parentIndex && from(i) < 0.2); // (a triangle's first corner)
  const swung = chest.filter((i) => made(i) || made(i + 1) || made(i + 2));
  const at = (bones: Float32Array, i: number, by?: number): THREE.Vector3 =>
    v(skinPoint(bones, by === undefined ? [ix.getX(i), ix.getY(i), 0, 0] : [by, by, 0, 0], by === undefined ? [w.getX(i), w.getY(i), 0, 0] : [1, 0, 0, 0], rest(i)).at);
  /** How far each point of the rim lies from the chest's surface: the rim as the swing alone has it (the sleeve's roll in the armhole tells nothing). */
  const gaps = (bones: Float32Array, rigid = false): number[] => {
    const tris = chest.map((i) => new THREE.Triangle(at(bones, i, rigid ? j.parentIndex : undefined), at(bones, i + 1, rigid ? j.parentIndex : undefined), at(bones, i + 2, rigid ? j.parentIndex : undefined)));
    const to = new THREE.Vector3();
    return rim.map((i) => at(bones, i, j.made![j.made!.length - 1])).map((q) => Math.min(...tris.map((t) => t.closestPointToPoint(q, to).distanceTo(q))));
  };
  return { rest, from, sleeve, rim, swung, made, at, gaps };
}

/** The farthest any point of the rim has left the chest since rest. */
const left = (now: number[], rest: number[]): number => Math.max(...now.map((d, k) => d - rest[k]));

describe('a skinned shoulder (render/figureSwing.ts, render/figureBones.ts)', () => {
  it('the chest gives in its own shell alone, within the reach of each armhole, and wholly by the armhole', () => {
    for (const id of PEOPLE.map((x) => `npc:${x}`)) {
      const s = buildFigure(id).skin!;
      const [p, ix, w] = attrs(s);
      const torso = s.names.indexOf('torso');
      const mine = Array.from({ length: s.own.length }, (_, i) => i).filter((i) => s.own[i] === torso);
      const parts = pieces({ size: { position: 3 }, data: { position: mine.flatMap((i) => [p.getX(i), p.getY(i), p.getZ(i)]) } });
      const shell = new Set(parts.reduce((a, c) => (c.length > a.length ? c : a)).map((k) => mine[k]));
      expect(parts.length, id).toBeGreaterThan(2); // (lapels, a strap, a collar: laid on the shell)
      // the shell is still one closed cloth: every edge of a triangle is its neighbour's, end to end (no corner left within another's edge)
      const key = (i: number): string => `${Math.round(p.getX(i) * 1e6)},${Math.round(p.getY(i) * 1e6)},${Math.round(p.getZ(i) * 1e6)}`; // (a micron: the two halves of a chest meet no nearer down its middle)
      const edges = new Map<string, number>();
      for (const i of shell) if (i % 3 === 0) for (let k = 0; k < 3; k++) if (key(i + k) !== key(i + ((k + 1) % 3))) edges.set(`${key(i + k)}>${key(i + ((k + 1) % 3))}`, (edges.get(`${key(i + k)}>${key(i + ((k + 1) % 3))}`) ?? 0) + 1);
      let open = 0;
      for (const [e, n] of edges) if ((edges.get(e.split('>').reverse().join('>')) ?? 0) !== n) open++;
      expect(open, `${id}: edges of the chest's shell with no neighbour`).toBe(0);
      for (const j of s.blends.filter((b) => b.made)) {
        const sh = shoulder(s, j);
        const carried = mine.filter((i) => sh.made(i));
        expect(carried.length, `${id} ${j.child}`).toBeGreaterThan(300);
        for (const i of carried) {
          expect(shell.has(i), `${id} ${j.child}: a point laid on the chest`).toBe(true);
          expect(sh.from(i), `${id} ${j.child}`).toBeLessThan(j.swing!.chest[1]);
          if (sh.from(i) < j.swing!.chest[0]) expect(w.getX(i) >= w.getY(i) ? ix.getX(i) : ix.getY(i)).toBe(j.made![j.made!.length - 1]);
        }
        for (const i of sh.sleeve.filter((_, k) => k % 5 === 0)) expect(Math.max(ix.getX(i), ix.getY(i)), `${id} ${j.child}: the sleeve is the arm's`).toBeLessThan(s.bones.length);
      }
    }
  }, 120_000);

  it.each(['peaslee', 'zadok', 'wilmarth'])('%s: in every stride, act and fall the rim lies on the chest as at rest, little of the chest’s cloth lies reversed, the sleeve holds what it held and nothing jumps', (id) => {
    const f = buildFigure(`npc:${id}`);
    const s = f.skin!;
    const [p] = attrs(s);
    for (const j of s.blends.filter((b) => b.made)) {
      const sh = shoulder(s, j);
      expect(sh.rim.length).toBeGreaterThan(20);
      expect(sh.swung.length).toBeGreaterThan(300);
      pose(f, STILL);
      const restGaps = sh.gaps(bonesNow(s));
      const restVolume = volume6({ size: { position: 3 }, data: { position: sh.sleeve.flatMap((i) => [p.getX(i), p.getY(i), p.getZ(i)]) } });
      // the chest as the bend has it everywhere, not at its corners alone: where a point of it and two near it go
      const smooth = (bones: Float32Array, x: THREE.Vector3): THREE.Vector3 => {
        const at: V3 = [x.x, x.y, x.z];
        const wt = weightsAt(j.parentIndex, at, s.blends);
        return v(skinPoint(bones, [wt.index[0], wt.index[1], 0, 0], [wt.weight[0], wt.weight[1], 0, 0], at).at);
      };
      const [gap, rigidGap, inside, mild, least, jump] = [{ d: 0, what: '' }, { d: 0, what: '' }, { n: 0, what: '' }, { n: 0, what: '' }, { r: 9, what: '' }, { d: 0, what: '' }];
      const line = (bones: Float32Array, b: number): THREE.Vector3 => v(turn(Array.from(bones.subarray(b * BONE_FLOATS, b * BONE_FLOATS + 4)) as unknown as Q, j.line));
      const carried = sh.swung.flatMap((i) => [i, i + 1, i + 2]).filter((_, k) => k % 4 === 0);
      let [was, wasWhat, seen, k]: [THREE.Vector3[] | null, string, number, number] = [null, '', 0, 0];
      personPoses(f, id, (what) => {
        const bones = bonesNow(s);
        const r = volume6({ size: { position: 3 }, data: { position: sh.sleeve.flatMap((i) => sh.at(bones, i).toArray()) } }) / restVolume;
        if (r < least.r) [least.r, least.what] = [r, what];
        const now = [...carried.map((i) => sh.at(bones, i)), ...sh.rim.map((i) => sh.at(bones, i))];
        const [m, pm] = [/^(\S+ \S+) @(\d+)$/.exec(what), /^(\S+ \S+) @(\d+)$/.exec(wasWhat)];
        if (was && m && pm && m[1] === pm[1] && +m[2] === +pm[2] + 2) { // (a fall is read every other frame)
          const moved = now.map((x, n) => x.distanceTo(was![n]));
          const [skin, arm] = [Math.max(...moved.slice(0, carried.length)), Math.max(...moved.slice(carried.length))]; // (the chest's cloth goes no faster than the sleeve it follows)
          if (skin - arm * 1.5 > jump.d) [jump.d, jump.what] = [skin - arm * 1.5, `${what}: ${skin.toFixed(3)} m the chest, ${arm.toFixed(3)} m the rim`];
        }
        [was, wasWhat] = [now, what];
        if (k++ % 2) return; // (the costly looks: every other pose)
        const d = left(sh.gaps(bones), restGaps);
        if (d > gap.d) [gap.d, gap.what] = [d, what];
        const dr = left(sh.gaps(bones, true), restGaps);
        if (dr > rigidGap.d) [rigidGap.d, rigidGap.what] = [dr, what];
        let [turned, whole] = [0, 0]; // (square metres of the chest's swung cloth: what lies reversed, and all of it)
        for (const i of sh.swung) {
          const [a, b, c] = [0, 1, 2].map((n) => v(sh.rest(i + n)));
          const [e1, e2] = [b.clone().sub(a), c.clone().sub(a)];
          if (e1.clone().cross(e2).length() < 2e-6) continue; // (a sliver: under two square millimetres)
          const mid = a.clone().add(b).add(c).divideScalar(3);
          const [m0, m1, m2] = [mid, mid.clone().addScaledVector(e1.normalize(), 5e-4), mid.clone().addScaledVector(e2.normalize(), 5e-4)].map((x) => smooth(bones, x));
          const truly = m1.sub(m0).cross(m2.sub(m0));
          const [qa, qb, qc] = [0, 1, 2].map((n) => sh.at(bones, i + n));
          const face = qb.sub(qa).cross(qc.sub(qa));
          seen++;
          whole += face.length() / 2;
          if (face.dot(truly) < 0) turned += face.length() / 2;
        }
        if (turned / whole > inside.n) [inside.n, inside.what] = [turned / whole, what];
        if (line(bones, j.parentIndex).angleTo(line(bones, j.childIndex)) < 2 && turned / whole > mild.n) [mild.n, mild.what] = [turned / whole, what]; // (short of 115 degrees of swing)
      });
      console.log(`${j.child}: rim from the chest ${(gap.d * 1000).toFixed(1)} mm (${gap.what}); with a rigid chest ${(rigidGap.d * 1000).toFixed(1)} mm (${rigidGap.what}); reversed ${(inside.n * 100).toFixed(1)}% of the swung cloth (${inside.what}), ${(mild.n * 100).toFixed(1)}% short of 115 degrees (${mild.what}); sleeve ${least.r.toFixed(3)}; jump ${(jump.d * 1000).toFixed(1)} mm ${jump.what}`);
      expect(gap.d, `${j.child} ${gap.what}`).toBeLessThan(0.015);
      expect(rigidGap.d, `${j.child}: the rigid chest leaves the rim`).toBeGreaterThan(gap.d * 2);
      expect(seen).toBeGreaterThan(100_000);
      expect(inside.n, `${j.child} ${inside.what}`).toBeLessThan(0.2);
      expect(mild.n, `${j.child} ${mild.what}`).toBeLessThan(0.1);
      expect(least.r, `${j.child} ${least.what}`).toBeGreaterThan(0.9);
      expect(jump.d, `${j.child} ${jump.what}`).toBeLessThan(0.01);
    }
  }, 600_000);
});
