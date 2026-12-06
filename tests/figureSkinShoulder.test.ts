/**
 * A skinned figure's shoulders (2026-12-06, Phase 6c; render/figureJoints.ts `swing`, render/figureBones.ts): the sleeve's top bends through
 * the arm's swing, up to 64 degrees of it, so an arm overhead (the chant: 156 degrees of swing, with a roll that winds right round) neither
 * collapses, nor folds over itself, nor jumps from one frame to the next, and at a lesser raise its rim keeps its place on the chest.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bonesNow } from '../src/render/figureBones';
import type { FigureSkin } from '../src/render/figureSkin';
import { volume6 } from '../src/render/figureSlice';
import { skinPoint } from '../src/render/figureSkinMath';
import { buildFigure } from '../src/render/figures';
import { armedMoves } from '../src/data/weapons';
import { pose } from '../src/render/poses';
import { playerPoses, STILL } from './figureSkinPoses';

const attrs = (s: FigureSkin): THREE.BufferAttribute[] => ['position', 'aSkinIndex', 'aSkinWeight'].map((n) => s.mesh.geometry.getAttribute(n) as THREE.BufferAttribute);

/** The points of the part on `joint`, and where the skin (or the joint alone, `rigid`) has point `i` now. */
function sleeve(s: FigureSkin, joint: string): { points: number[]; at: (bones: Float32Array, i: number, by?: number) => [number, number, number] } {
  const [p, ix, w] = attrs(s);
  const b = s.names.indexOf(joint);
  const points = Array.from({ length: s.own.length }, (_, i) => i).filter((i) => s.own[i] === b);
  const at = (bones: Float32Array, i: number, by?: number): [number, number, number] =>
    skinPoint(bones, by === undefined ? [ix.getX(i), ix.getY(i), 0, 0] : [by, by, 0, 0], by === undefined ? [w.getX(i), w.getY(i), 0, 0] : [1, 0, 0, 0], [p.getX(i), p.getY(i), p.getZ(i)]).at;
  return { points, at };
}

describe('a skinned shoulder (render/figureJoints.ts, render/figureBones.ts)', () => {
  it('the sleeve holds nine tenths of what it held in every frame of every clip, and no point of it jumps from a frame to the next', () => {
    const f = buildFigure('player');
    const s = f.skin!;
    for (const joint of ['armR', 'armL']) {
      const { points, at } = sleeve(s, joint);
      const b = s.names.indexOf(joint);
      const [p] = attrs(s);
      const rest = volume6({ size: { position: 3 }, data: { position: points.flatMap((i) => [p.getX(i), p.getY(i), p.getZ(i)]) } });
      const [least, jump] = [{ r: 9, what: '' }, { d: 0, what: '' }];
      let [was, wasWhat]: [number[][] | null, string] = [null, ''];
      playerPoses(f, (what) => {
        const bones = bonesNow(s);
        const now = points.map((i) => [...at(bones, i), ...at(bones, i, b)]);
        const r = volume6({ size: { position: 3 }, data: { position: now.flatMap((x) => x.slice(0, 3)) } }) / rest;
        if (r < least.r) [least.r, least.what] = [r, what];
        const [m, pm] = [/^(\S+ \S+) @(\d+)$/.exec(what), /^(\S+ \S+) @(\d+)$/.exec(wasWhat)];
        if (was && m && pm && m[1] === pm[1] && +m[2] === +pm[2] + 1) {
          let [skin, rigid] = [0, 0]; // the farthest a point of the sleeve went since the last frame: as skin, and as the rigid sleeve
          now.forEach((x, k) => {
            skin = Math.max(skin, Math.hypot(x[0] - was![k][0], x[1] - was![k][1], x[2] - was![k][2]));
            rigid = Math.max(rigid, Math.hypot(x[3] - was![k][3], x[4] - was![k][4], x[5] - was![k][5]));
          });
          if (skin - rigid * 1.25 > jump.d) [jump.d, jump.what] = [skin - rigid * 1.25, `${what}: ${skin.toFixed(3)} m as skin, ${rigid.toFixed(3)} m rigid`];
        }
        [was, wasWhat] = [now, what];
      });
      expect(least.r, `${joint} ${least.what}`).toBeGreaterThan(0.9);
      expect(jump.d, `${joint} ${jump.what}`).toBeLessThan(0.01);
    }
  }, 240_000);

  it('raised 60 degrees the sleeve’s rim is where the chest holds it; overhead in the chant it is nearer than the rigid rim, and the cloth between is one bend', () => {
    const f = buildFigure('player');
    const s = f.skin!;
    const [p, ix, w] = attrs(s);
    for (const [how, most] of [['raised', 0.004], ['chant', 0.03]] as const) {
      if (how === 'chant') pose(f, { ...STILL, move: 'chant', def: armedMoves('cane').chant, frame: 120, weapon: 'cane' });
      else (pose(f, STILL), f.armR.rotation.set(0, 0, -Math.PI / 3), f.armL.rotation.set(-Math.PI / 3, 0, 0));
      const bones = bonesNow(s);
      for (const joint of how === 'chant' ? ['armR'] : ['armR', 'armL']) {
        const { points, at } = sleeve(s, joint);
        const j = s.blends.find((x) => x.child === joint && x.made)!;
        const along = (i: number): number => (p.getX(i) - j.pivot[0]) * j.line[0] + (p.getY(i) - j.pivot[1]) * j.line[1] + (p.getZ(i) - j.pivot[2]) * j.line[2];
        const mid = (list: number[], by?: number): THREE.Vector3 => list.reduce((sum, i) => sum.add(new THREE.Vector3(...at(bones, i, by)).divideScalar(list.length)), new THREE.Vector3());
        const rim = points.filter((i) => along(i) < j.at! - j.radius + 0.02); // (its top two centimetres)
        expect(rim.length).toBeGreaterThan(20);
        const [skin, rigid] = [mid(rim).distanceTo(mid(rim, j.parentIndex)), mid(rim, j.childIndex).distanceTo(mid(rim, j.parentIndex))];
        expect(skin, `${joint} ${how}: the rim`).toBeLessThan(most);
        expect(skin, `${joint} ${how}: the rim, to the rigid rim’s ${rigid.toFixed(3)}`).toBeLessThan(rigid * 0.75);
        const lower = points.filter((i) => along(i) >= j.at! + j.radius);
        for (const i of lower.filter((_, k) => k % 7 === 0)) expect([ix.getX(i), ix.getY(i)].filter((_, k) => (k ? w.getY(i) : w.getX(i)) > 0).every((o) => o < s.bones.length), `${joint} below the shoulder`).toBe(true);
        const between = points.filter((i) => Math.abs(along(i) - j.at!) < j.radius - 0.002);
        expect(between.length).toBeGreaterThan(100);
        for (const i of between) expect([j.made![0], j.made![1], j.childIndex]).toContain(w.getX(i) >= w.getY(i) ? ix.getX(i) : ix.getY(i));
      }
    }
  });

  it('no triangle of a sleeve is turned inside out by its bend, in any frame of the chant, the throw or a heavy blow', () => {
    const f = buildFigure('player');
    const s = f.skin!;
    const [p, ix, w] = attrs(s);
    const n = s.mesh.geometry.getAttribute('normal');
    const arms = new Set(['armR', 'armL'].map((x) => s.names.indexOf(x)));
    const moves = armedMoves('cane');
    let [seen, inside, what] = [0, 0, ''];
    for (const move of ['chant', 'throw', 'heavy1', 'heavy2', 'roll']) {
      for (let frame = 0; frame < moves[move].frames; frame += 3) {
        pose(f, { ...STILL, move, def: moves[move], frame, weapon: 'cane' });
        const bones = bonesNow(s);
        let turned = 0;
        for (let i = 0; i < s.own.length; i += 3) {
          if (!arms.has(s.own[i]) || ix.getY(i) < s.bones.length) continue; // (of the shoulder's bend: a point one of its made joints carries)
          const q = [0, 1, 2].map((k) => skinPoint(bones, [ix.getX(i + k), ix.getY(i + k), 0, 0], [w.getX(i + k), w.getY(i + k), 0, 0], [p.getX(i + k), p.getY(i + k), p.getZ(i + k)], [n.getX(i + k), n.getY(i + k), n.getZ(i + k)]));
          const [a, b, c] = q.map((x) => new THREE.Vector3(...x.at));
          const face = b.sub(a).cross(c.sub(a));
          if (face.length() < 1e-9) continue; // (a sliver)
          seen++;
          if (face.normalize().dot(new THREE.Vector3(...q[0].normal)) < 0) turned++;
        }
        if (turned > inside) [inside, what] = [turned, `${move} @${frame}`];
      }
    }
    expect(seen).toBeGreaterThan(20_000);
    expect(inside, what).toBe(0);
  }, 120_000);
});
