/**
 * How a great adversary dies (docs/BOSS_MOTION.md; 2027-01-01): what of it has come down on the ground lies there. A clip sways the body to
 * and fro, and folds it up in its own middle; on the ground that was a body that slid about on ice: Medusa went more than half her height
 * over the floor on her own feet, and Mother Hydra's hand a metre and a half. So all of it is moved by as much as would have slid, and what
 * has come down is held (render/models/life/deathFall.ts). What has come off it lies where it was let go of.
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import { DEATH_FALL, FALLEN } from '../src/data/motion/motionTuning';
import { staffsOf } from '../src/render/models/life/rig';
import { placeOn } from '../src/render/models/life/stand';
import { createPose, sampleClip } from '../src/render/models/modelPose';
import { ADVERSARIES, living, loadedOf, sharpest, type Living, type Tick } from './lifeRig';

/** Its death, and a while of it lying there, tick after tick. */
function dies(l: Living): Tick[] {
  l.play(60);
  const frames = l.model.clips.get('death')!.frames;
  return l.play(frames + 30, (k) => ({ kind: 'death', move: 'death', frame: k, frames }));
}

/** The points of its coarsest skin that say where it lies: none of what swings by itself, or is a thing it held. */
function skinOf({ model, motion, rig }: Living): { bone: number; at: [number, number, number] }[] {
  const named = [motion.lies, motion.trails?.bones, motion.limp?.of, motion.wields, motion.falls];
  const loose = new Set([
    ...model.chains.flatMap((c) => [...c.bones]), ...model.drapes.flatMap((d) => d.columns.flat()),
    ...staffsOf(rig).flatMap(({ bones }) => [bones[bones.length - 1]!]),
    ...model.bones.flatMap((b, i) => (named.some((n) => n?.test(b.name)) ? [i] : [])),
  ]);
  model.bones.forEach((b, i) => { if (loose.has(b.parent)) loose.add(i); });
  const { pos, bones, weights, verts } = model.lods[model.lods.length - 1]!;
  return Array.from({ length: verts }, (_, v) => {
    let most = v * 4;
    for (let k = 1; k < 4; k++) if (weights[v * 4 + k]! > weights[most]!) most = v * 4 + k;
    return { bone: bones[most]!, at: [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!] as [number, number, number] };
  }).filter(({ bone }) => !loose.has(bone));
}

/** How far it slides over the ground in all, of its height: a picture in which no point stays that touched before and after is one in which it slid. */
function slid(l: Living): number {
  const skin = skinOf(l);
  const { height } = l.model;
  const at = new Float32Array(3);
  const lie = ({ p, q }: Tick): Float32Array => Float32Array.from(skin.flatMap(({ bone, at: to }) => {
    placeOn(l.model, { p, q }, bone, to, at, 0);
    return [...at];
  }));
  let was: Float32Array | null = null;
  let all = 0;
  for (const t of dies(l)) {
    const now = lie(t);
    let least = Infinity;
    for (let i = 0; was && i < now.length; i += 3) {
      const low = Math.min(now[i + 1]!, was[i + 1]!);
      if (Math.max(now[i + 1]!, was[i + 1]!) < DEATH_FALL.near * height && low > -DEATH_FALL.under * height) least = Math.min(least, Math.hypot(now[i]! - was[i]!, now[i + 2]! - was[i + 2]!));
    }
    if (least < Infinity) all += least / height;
    was = now;
  }
  return all;
}

// (what hovers only brushes the ground before it lies there; and what goes down into it whole is held by nothing)
const DYING = ADVERSARIES.filter((id) => loadedOf(id).clips.has('death') && loadedOf(id).lods.length && !motionOf(id)!.hover);
const goesUnder = (l: Living): boolean => dies(l).at(-1)!.p[Math.max(0, l.rig.hips) * 3 + 1]! < 0;

describe('a great adversary that dies', () => {
  it.each(DYING)('%s does not slide about where it has come down', (id) => {
    if (goesUnder(living(id, false))) return;
    const [now, clip] = [slid(living(id)), slid(living(id, false))];
    expect(now, `${(100 * now).toFixed(1)} % of its height, and ${(100 * clip).toFixed(1)} as its clip has it`).toBeLessThan(Math.max(0.05, 0.5 * clip));
  });

  it.each(DYING)('of %s no arm and no leg is thrown over in one picture', (id) => {
    const [l, bare] = [living(id), living(id, false)];
    const limbs = [...new Set([...l.rig.legs.flatMap(({ bones }) => bones.slice(0, -1)), ...l.rig.arms.flatMap(({ upper, fore }) => [upper, fore])])].filter((b) => b >= 0);
    const [now, clip] = [sharpest(l, dies(l), limbs), sharpest(bare, dies(bare), limbs)];
    expect(now.much, `${now.bone}@${now.at}, and ${clip.much.toFixed(0)} as its clip has it`).toBeLessThan(Math.max(60, 1.3 * clip.much)); // (a hand that strikes the floor stops there; a knee that went over was 115)
  });

  it.each(DYING)('%s lies where it lay when it was not drawn for a while', (id) => { // (a picture that took too long, as it lay there: all of it was back in the middle of its clip, and its flute a metre off)
    const l = living(id);
    const ticks = dies(l);
    const frames = l.model.clips.get('death')!.frames;
    const [before] = ticks.slice(-1);
    const [after] = l.play(1, () => ({ kind: 'death', move: 'death', frame: frames, frames, time: 1 + (60 + ticks.length) / 60 + 0.5 }));
    const { bones, height } = l.model;
    const lies = new Set([Math.max(0, l.rig.hips), ...staffsOf(l.rig).map((staff) => staff.bones.at(-1)!), ...bones.flatMap((b, i) => (l.motion.falls?.test(b.name) ? [i] : []))]);
    for (const b of lies) expect(Math.hypot(...[0, 1, 2].map((c) => before!.p[b * 3 + c]! - after!.p[b * 3 + c]!)) / height, bones[b]!.name).toBeLessThan(0.02);
  });

  const ropy = ({ rig }: Living): (readonly number[])[] => rig.legs.map(({ bones }) => bones).filter((l) => l.length > 5);

  it.each(DYING.filter((id) => ropy(living(id)).length))('of %s no leg that is a rope gets a knee, for all that it is kept where it came down', (id) => {
    const l = living(id);
    const [now, clip] = [dies(l), dies(living(id, false))];
    const bent = ({ p }: Tick, a: number, b: number, c: number): number => {
      const [u, v] = [[a, b], [b, c]].map(([from, to]) => [0, 1, 2].map((w) => p[to! * 3 + w]! - p[from! * 3 + w]!));
      return (180 / Math.PI) * Math.acos(Math.min(1, u!.reduce((sum, x, w) => sum + x * v![w]!, 0) / (Math.hypot(...u!) * Math.hypot(...v!))));
    };
    let [most, where] = [0, ''];
    for (const bones of ropy(l)) for (let j = 1; j < bones.length - 1; j++) now.forEach((t, k) => {
      const more = bent(t, bones[j - 1]!, bones[j]!, bones[j + 1]!) - bent(clip[k]!, bones[j - 1]!, bones[j]!, bones[j + 1]!);
      if (more > most) [most, where] = [more, `${l.model.bones[bones[j]!]!.name}@${k}`];
    });
    expect(most, where).toBeLessThan(25);
  });

  /** What has come off `id` at the end of its death, and is not where it was made. */
  const fallenOf = (id: string): number[] => {
    const { bones, clips, height } = loadedOf(id);
    const pose = createPose(bones.length);
    const death = clips.get('death')!;
    sampleClip(death, death.frames, pose);
    return bones.flatMap((b, i) => (motionOf(id)!.falls?.test(b.name) && Math.hypot(...pose.pos.subarray(i * 3, i * 3 + 3)) > FALLEN.off[1] * height ? [i] : []));
  };

  it.each(DYING.filter((id) => fallenOf(id).length))('%s leaves what it has let go of where that came down', (id) => {
    const [now, clip] = [dies(living(id)), dies(living(id, false))];
    const { bones, height } = loadedOf(id);
    for (const b of fallenOf(id)) {
      const far = (a: Tick, c: Tick, ways: readonly number[]): number => Math.hypot(...ways.map((w) => a.p[b * 3 + w]! - c.p[b * 3 + w]!)) / height;
      const end = clip.at(-1)!;
      const down = clip.length - 1 - [...clip].reverse().findIndex((t) => far(t, end, [0, 1, 2]) > 0.01); // (from here on it lies there)
      const goes = Math.max(...now.slice(down).map((t) => far(t, now.at(-1)!, [0, 2])));
      expect(goes, bones[b]!.name).toBeLessThan(0.035);
    }
  });
});
