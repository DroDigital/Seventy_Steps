/**
 * The built robes hung as cloth (render/models/modelDrape.ts; tools/creatures/drape.py): every model that wears one, played through
 * each of its clips with its cloth solved as the game solves it, keeps its legs inside the cloth (pressing it no further than the baked
 * clips' own gate lets them: selfHitGate.ts); and run ahead, and back, and stopped short, has every fold on its own side of the legs, and
 * hangs again as it hung.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { clipBase } from '../src/data/modelStages';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { boneMatrices, createChains, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';
import { constant, names } from './selfHitGate';

const along = (a: number[], b: number[], t: number): number[] => a.map((v, i) => v + (b[i] - v) * t);
/** How near a point comes to the segment a-b. */
function toSegment(p: number[], a: number[], b: number[]): number {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
  return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t);
}

const DIR = join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models');
const robed = readdirSync(DIR).filter((f) => f.endsWith('.s7m')).map((f) => {
  const bytes = readFileSync(join(DIR, f));
  return parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
}).filter((m) => m.drapes.length);

// as the baked clips' gate judges them (tools/creatures/hitsay.py `brief`): a limb may press cloth 4 cm, and past it only too briefly and
// shallowly to be seen in play, or so little deeper that it but grazes it, however long (the author, 2026-12-21: "a graze or brief touch
// should never count as a hit"; until 2026-12-22 the gate's first rule was held here, two frames and twice as deep)
const PRESS = constant('CLOTH_DEPTH');
const unseen = (deep: number, past: number): boolean =>
  deep <= PRESS * constant('GRAZE_DEPTH') || (past <= constant('BRIEF') && deep <= PRESS * constant('BRIEF_DEPTH'));
const SAID = [...names('ADVISORY'), ...names('OPENS')]; // (a death and a change of phase are said there, and not held)

/** On frame after frame of `clip` at 60 a second, how deep any leg comes into its own cloth at the most (metres), and on how many frames it
 * comes in past PRESS: over every garment the model hangs (the priests of the flame are two robed men in one). */
function deepest(m: CreatureModel, clip: string): { deep: number; past: number } {
  const n = m.bones.length;
  const [s, chains, out, pose] = [createScratch(n), createChains(m, 0.4), new Float32Array(n * 12), createPose(n)];
  let base = 0; // (the garments' folds and hems lie one garment after the other)
  const worn = m.drapes.map((d) => {
    const garment = { d, base, caps: m.parts.flatMap((p) => p.capsules).filter((c) => d.legs.includes(c[0])) };
    base += d.columns.length * 2;
    return garment;
  });
  const c = m.clips.get(clip)!;
  const [a, b] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
  let [deep, past] = [0, 0];
  for (let f = 0; f < c.frames + 60; f++) { // (the first second the clip's first frame held: the cloth settles, as the game would have it)
    sampleClip(c, Math.max(0, f - 60), pose);
    boneMatrices(m, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, s, out, 0, chains, 1 / 60, f / 60);
    if (f < 60) continue;
    const p = chains.drape.p;
    let worst = Infinity;
    for (const { d, base, caps } of worn) {
      const legs = caps.map((cap) => {
        pointOn(out, 0, cap[0], [cap[1], cap[2], cap[3]], a);
        pointOn(out, 0, cap[0], [cap[4], cap[5], cap[6]], b);
        return [[a.x, a.y, a.z], [b.x, b.y, b.z], cap[7]] as [number[], number[], number];
      });
      for (let k = 0; k < d.columns.length; k++) {
        const o = (base + k * 2) * 3;
        pointOn(out, 0, d.columns[k][0], m.bones[d.columns[k][0]].at, a); // (its joint at the hips, where the clip puts it)
        const [top, fold, hem] = [[a.x, a.y, a.z], [p[o], p[o + 1], p[o + 2]], [p[o + 3], p[o + 4], p[o + 5]]];
        for (let t = 1; t <= 10; t++) {
          const at = t <= 5 ? along(top, fold, 0.25 + (0.75 * (t - 1)) / 4) : along(fold, hem, (t - 5) / 5);
          for (const [e0, e1, r] of legs) worst = Math.min(worst, toSegment(at, e0, e1) - r);
        }
      }
    }
    [deep, past] = [Math.max(deep, -worst), past + (-worst > PRESS ? 1 : 0)];
  }
  return { deep, past };
}

/** Whether column `c`'s cloth, `p` of the way down it to the fold and the hem (`line`: joint, fold, hem), has gone round to the wrong side of one of `legs`
 * (two ends and a radius each): through its middle, by the way that is out for a cloth sewn on at `side` of a garment that hangs `down`. */
function wrongSide(line: number[][], side: number[], down: number[], legs: [number[], number[], number][]): boolean {
  const dot = (a: number[], b: number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const [a, b, r] of legs) {
    const e = b.map((v, i) => v - a[i]);
    const long = Math.hypot(...e);
    const u = e.map((v) => v / long);
    if (Math.abs(dot(u, down)) < 0.5) continue; // (a foot, or a leg so far lifted that the cloth may hang on either side of it)
    const h = dot(side, u);
    const way = side.map((v, i) => (1 + dot(u, down)) * v - h * (u[i] + down[i]));
    const w = way.map((v) => v / (Math.hypot(...way) || 1));
    for (const at of [along(line[0], line[1], 0.6), along(line[0], line[1], 0.8), line[1], along(line[1], line[2], 0.3), along(line[1], line[2], 0.6)]) {
      const s = dot(at.map((v, i) => v - a[i]), u) / long;
      if (s <= 0 || s >= 1) continue;
      const off = at.map((v, i) => v - a[i] - e[i] * s);
      const out = dot(off, w);
      if (out < -0.5 * r && Math.hypot(...off.map((v, i) => v - w[i] * out)) < 0.8 * r) return true;
    }
  }
  return false;
}

/** `m` runs for a second and a half (backward, `way` less than nothing: its own gait the other way), stops within a tenth of a second and stands for two: on what share
 * of the frames some cloth lay on the wrong side of a leg, and how far the folds and the hems hang at last from where the clip has them (shares of its height, the mean round). */
function stopped(m: CreatureModel, way: number): { wrong: number; folds: number; hems: number } {
  const n = m.bones.length;
  const [s, chains, out, pose] = [createScratch(n), createChains(m, 0.4), new Float32Array(n * 12), createPose(n)];
  const [gait, idle] = [m.clips.get('run') ?? m.clips.get('walk')!, m.clips.get('idle')!];
  const d = m.drapes[0];
  const caps = m.parts.flatMap((p) => p.capsules).filter((c) => d.legs.includes(c[0]));
  const point = (bone: number, at: readonly number[]): number[] => {
    const o = { x: 0, y: 0, z: 0 };
    pointOn(out, 0, bone, [at[0], at[1], at[2]], o);
    return [o.x, o.y, o.z];
  };
  const speed = ((gait.stride || 1) * 60) / gait.frames;
  let [z, wrong, folds, hems] = [0, 0, 0, 0];
  const [GOING, STILL] = [90, 120];
  const hips = m.bones[d.columns[0][0]].parent;
  for (let f = 0; f < GOING + STILL; f++) {
    const going = Math.max(0, Math.min(1, (GOING - f) / 6));
    z += (way * speed * going) / 60;
    if (f < GOING) sampleClip(gait, way > 0 ? f % gait.frames : gait.frames - 1 - (f % gait.frames), pose);
    else sampleClip(idle, 0, pose);
    boneMatrices(m, pose, { x: 0, y: 0, z, yaw: 0, scale: 1 }, s, out, 0, chains, 1 / 60, f / 60);
    const p = chains.drape.p;
    const legs = caps.map((c) => [point(c[0], c.slice(1, 4)), point(c[0], c.slice(4, 7)), c[7]] as [number[], number[], number]);
    const middle = point(hips, m.bones[hips].at);
    const under = point(hips, m.bones[hips].at.map((v, i) => (i === 1 ? v - 1 : v)));
    const down = under.map((v, i) => v - middle[i]);
    let bad = false;
    d.columns.forEach(([u, l], c) => {
      const top = point(hips, m.bones[u].at);
      const o = c * 6;
      const [fold, hem] = [[p[o], p[o + 1], p[o + 2]], [p[o + 3], p[o + 4], p[o + 5]]];
      const flat = top.map((v, i) => v - middle[i]);
      const under = flat[0] * down[0] + flat[1] * down[1] + flat[2] * down[2];
      const side = flat.map((v, i) => v - down[i] * under);
      const wide = Math.hypot(...side) || 1;
      bad ||= wrongSide([top, fold, hem], side.map((v) => v / wide), down, legs);
      if (f === GOING + STILL - 1) {
        const [atFold, atHem] = [m.bones[l].at, d.hems[c]].map((at) => point(hips, at)); // (as the hips alone would carry it: the first body's idle holds its robe so)
        [folds, hems] = [folds + Math.hypot(...fold.map((v, i) => v - atFold[i])) / d.columns.length / m.height, hems + Math.hypot(...hem.map((v, i) => v - atHem[i])) / d.columns.length / m.height];
      }
    });
    if (bad) wrong++;
  }
  return { wrong: wrong / (GOING + STILL), folds, hems };
}

describe('the built robes hung as cloth', () => {
  it('wear one: Keziah Mason, the Black Man, Charles le Sorcier, the priest of Dagon, Ephraim Waite in the coat of Asenath, Simon Orne in his coat, Edward Hutchinson in his cloak (2026-12-07), the Terrible Old Man in his long coat (2026-12-07), Joseph Curwen in his blue coat (2026-12-08), Dr Muñoz in his coat (2026-12-09), the Gorgon of Medusa\'s Coil in her gown (2026-12-11), Wilbur Whateley in his long coat (2026-12-12), the K’n-yan dweller in his patterned robe (2026-12-18), the man of Leng in his robe (2026-12-21), the High Priest Not to Be Described in his silk, Hypnos in his long black coat the Great One in its gown (2026-12-22), Nasht and Kaman-Thah in their priests\' robes, Nyarlathotep in his linen, and what stands up in it (2026-12-24)', () => {
    expect(robed.map((m) => m.id).sort()).toEqual(['black_man', 'charles_le_sorcier', 'dagon_priest', 'dr_munoz', 'edward_hutchinson', 'ephraim_waite', 'great_ones', 'high_priest', 'hypnos', 'joseph_curwen', 'keziah_mason', 'kn_yan_dweller', 'man_of_leng', 'medusa_gorgon', 'nasht_kaman_thah', 'nyarlathotep', 'nyarlathotep_eldritch', 'simon_orne', 'terrible_old_man', 'wilbur_whateley']);
  });
  for (const m of robed) it(`${m.id}: no leg comes through the cloth in any clip (but for where it lies on the hips, or too briefly to see)`, () => {
    const through: string[] = [];
    for (const clip of m.clips.keys()) {
      if (SAID.includes(clipBase(clip))) continue;
      const { deep, past } = deepest(m, clip);
      if (!unseen(deep, past)) through.push(`${clip}: ${(deep * 100).toFixed(1)} cm at the deepest, past ${PRESS * 100} cm on ${past} frames`);
    }
    expect(through).toEqual([]);
  });
  // (until 2026-12-28 thirteen of the twenty hung wrong in up to nine frames of ten as they backed away, and some stood so for good, a tenth of their height out of place)
  for (const m of robed) it(`${m.id}: at a run, ahead and back, no fold goes round to the wrong side of a leg, and once it has stopped they all hang as they hung`, () => {
    for (const [name, way] of [['ahead', 1], ['back', -1]] as const) {
      const { wrong, folds, hems } = stopped(m, way);
      expect(wrong, `${name}: share of the frames with a fold on the wrong side of a leg`).toBeLessThan(0.01);
      expect(folds, `${name}: how far the folds hang from their places at last, in its heights`).toBeLessThan(0.05);
      expect(hems, `${name}: and the hems`).toBeLessThan(0.065);
    }
  });
});
