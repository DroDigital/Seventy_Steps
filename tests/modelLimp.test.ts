/**
 * A severed limb with no bone in it (2026-12-22, Phase 17a; render/models/modelLimp.ts): a star-spawn's arm, cut off at its body, falls
 * limp, lies along the ground, draws itself back in pulls until it is wound up where its body lies, and goes only then; its skin holds
 * together at every joint all the way.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CREEPS } from '../src/data/gore';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { cordGone, cordOf, layCord, LIMP, stepCord, type Cord } from '../src/render/models/modelLimp';
import { partJoints } from '../src/render/models/modelParts';
import { boneMatrices, createPose, createScratch, sampleClip, skinTexels, swells } from '../src/render/models/modelPose';
import { SKIN_BONE } from '../src/render/shaders/skin';

const load = (id: string): CreatureModel => {
  const b = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', `${id}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const spawn = load('star_spawn');
const DT = 1 / 60;

/** An arm of the star-spawn's cut off at (3, 40, 2) as it stands in a clip, thrown along +x. */
function severed(name: string, clip = 'idle', frame = 40): { cord: Cord; texels: Float32Array; step: number; bones: readonly number[] } {
  const n = spawn.bones.length;
  const [pose, scratch, mats] = [createPose(n), createScratch(n), new Float32Array(n * 12)];
  const place = { x: 3, y: 40, z: 2, yaw: 0.4, scale: 1 };
  sampleClip(spawn.clips.get(clip)!, frame, pose);
  boneMatrices(spawn, pose, place, scratch, mats, 0);
  const step = (swells(spawn) ? SKIN_BONE.swollen : SKIN_BONE.plain) * 4;
  const texels = new Float32Array(n * step);
  skinTexels(spawn, scratch, place, texels, 0);
  const part = spawn.parts.findIndex((p) => p.name === name);
  const cord = cordOf(spawn, part, mats, [place.x, place.y, place.z], 1, { vel: [1.4, 1.6, 0], axis: [0, 0, -1], rate: 7 })!;
  return { cord, texels, step, bones: spawn.parts[part].bones };
}

const point = (c: Cord, i: number): number[] => [...c.at.subarray(i * 3, i * 3 + 3)];
const apart = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const long = (c: Cord): number => c.far.reduce((a, b) => a + b, 0);

describe('a severed limb with no bone in it', () => {
  it('is a cord of its own joints and its end, lying as it lay; a limb whose bones fork is none', () => {
    for (const name of ['armL', 'armR', 'sideL']) {
      const { cord, bones } = severed(name);
      expect(cord.at.length / 3, name).toBe(bones.length + 1);
      expect(long(cord), `${name} is as long as it was`).toBeGreaterThan(name === 'sideL' ? 1.5 : 2.5);
      expect(bones.map((b) => cord.of[b])).toEqual(bones.map((_, i) => i));
    }
    const mats = new Float32Array(spawn.bones.length * 12);
    expect(cordOf(spawn, partJoints(spawn).findIndex((j) => j.parent < 0), mats, [0, 0, 0], 1, { vel: [0, 0, 0], axis: [0, 0, 1], rate: 0 })).toBeNull();
  });

  it('falls limp and lies along the ground, however that slopes, no shorter and never under it', () => {
    for (const [name, clip, frame] of [['armL', 'idle', 40], ['armR', 'spawn_lash', 30], ['armL', 'spawn_fall', 34], ['sideL', 'walk', 20]] as const) {
      for (const ground of [() => 0, (x: number, z: number) => 0.25 * x - 0.15 * z]) {
        const { cord } = severed(name, clip, frame);
        const top = Math.max(...cord.thick.map((_, i) => cord.at[i * 3 + 1]));
        for (let f = 0; f < 70 && cord.lay === Infinity; f++) {
          stepCord(cord, DT, ground, 1.5);
          for (let i = 0; i < cord.thick.length; i++) expect(cord.at[i * 3 + 1], `${name} in ${clip} is not flung up, joint ${i}`).toBeLessThan(Math.max(top, ground(cord.at[i * 3], cord.at[i * 3 + 2])) + 0.8);
        }
        expect(cord.age, `${name} in ${clip} is soon down`).toBeLessThanOrEqual(LIMP.lies[1] + DT);
        for (let f = 0; f < 40; f++) stepCord(cord, DT, ground, 0); // (it lies: what was still bowed comes down)
        for (let i = 0; i < cord.thick.length; i++) {
          const [x, y, z] = point(cord, i);
          expect(y - ground(x, z), `${name} in ${clip}, joint ${i}`).toBeGreaterThan(0.5 * cord.thick[i]);
          expect(y - ground(x, z), `${name} in ${clip}, joint ${i} lies, or is bowed over a fold of its own`).toBeLessThan(cord.thick[i] + 0.45);
          if (i > 0) expect(apart(point(cord, i), point(cord, i - 1)) / cord.far[i - 1], `${name} in ${clip}, joint ${i}`).toBeCloseTo(1, 1);
        }
      }
    }
  });

  it('draws itself back in pulls, its cut end first, winds up where its body lies, and only then goes', () => {
    for (const name of ['armL', 'armR', 'sideL']) {
      const { cord } = severed(name);
      const end = cord.thick.length - 1;
      const speeds: number[] = [];
      let was = point(cord, 0);
      while (cord.done === Infinity && cord.age < 6) {
        stepCord(cord, DT, () => 0, CREEPS.star_spawn);
        if (cord.age > cord.lay + 0.1) speeds.push(apart(point(cord, 0), was) / DT);
        was = point(cord, 0);
        expect(cordGone(cord), 'it is whole till it is home').toBeLessThan(DT / LIMP.goes);
      }
      expect(Math.max(...speeds), 'it pulls').toBeGreaterThan(1.6 * CREEPS.star_spawn);
      expect(Math.min(...speeds), 'and rests').toBeLessThan(0.3 * CREEPS.star_spawn);
      expect(cord.age, `${name} is home in good time`).toBeLessThan(LIMP.most);
      expect(Math.hypot(cord.at[0], cord.at[2]), 'its cut end').toBeLessThan(LIMP.beside + 0.3);
      expect(Math.hypot(cord.at[end * 3], cord.at[end * 3 + 2]), 'and the other').toBeLessThan(LIMP.wound + 0.01);
      for (let f = 0; f <= LIMP.goes * 60; f++) stepCord(cord, DT, () => 0, CREEPS.star_spawn);
      expect(cordGone(cord)).toBe(1);
    }
  });

  it('goes to its body wherever that is, and is let go in the end if it cannot reach it', () => {
    const { cord } = severed('armL');
    cord.home = { x: 60, z: 0 };
    for (let f = 0; f < 60 * (LIMP.most + LIMP.goes) + 4; f++) stepCord(cord, DT, () => 0, CREEPS.star_spawn);
    expect(cord.at[0], 'it went that way').toBeGreaterThan(2);
    expect(cordGone(cord)).toBe(1);
  });

  it('its skin holds together at every joint, whatever the length of a picture', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 24, 0.1]) {
      const { cord, texels, step, bones } = severed('armR', 'spawn_fall', 34);
      const rows = new Float32Array(texels.length);
      /** Where bone `b` as drawn has a point that was at `q` on the living body at the cut. */
      const drawn = (b: number, q: readonly number[]): number[] => {
        const back = (t: Float32Array, v: readonly number[], way: 1 | -1): number[] => {
          const [x, y, z, w] = [way * t[b * step], way * t[b * step + 1], way * t[b * step + 2], t[b * step + 3]];
          const c = [y * v[2] - z * v[1] + w * v[0], z * v[0] - x * v[2] + w * v[1], x * v[1] - y * v[0] + w * v[2]];
          return [v[0] + 2 * (y * c[2] - z * c[1]), v[1] + 2 * (z * c[0] - x * c[2]), v[2] + 2 * (x * c[1] - y * c[0])];
        };
        const rest = back(texels, q.map((v, i) => v - texels[b * step + 4 + i]), -1);
        return back(rows, rest, 1).map((v, i) => v + rows[b * step + 4 + i]);
      };
      for (let t = 0; t < LIMP.most; t += dt) {
        stepCord(cord, dt, () => 0, CREEPS.star_spawn);
        layCord(cord, texels, step, rows, 0);
        bones.forEach((b, i) => {
          const q = [...cord.from.subarray(i * 3, i * 3 + 3)];
          expect(apart(drawn(b, q), point(cord, i)), `joint ${i} is where the cord has it`).toBeLessThan(1e-3);
          if (i > 0) expect(apart(drawn(bones[i - 1], q), drawn(b, q)), `at ${t.toFixed(2)} s of ${dt.toFixed(3)}, the skin at joint ${i}`).toBeLessThan(0.05);
        });
        for (const v of rows) expect(Number.isFinite(v)).toBe(true);
      }
    }
  });
});
