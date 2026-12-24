/**
 * The built robes hung as cloth (render/models/modelDrape.ts; tools/creatures/drape.py): every model that wears one, played through
 * each of its clips with its cloth solved as the game solves it, keeps its legs inside the cloth (pressing it no further than the baked
 * clips' own gate lets them: selfHitGate.ts).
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
});
