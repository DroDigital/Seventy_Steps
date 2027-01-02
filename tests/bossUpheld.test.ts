/**
 * What a great adversary holds up off the ground by its own strength stays off it, however low the rest of it goes (docs/BOSS_MOTION.md;
 * 2026-12-31). Ghatanothoa bows the hill of him over his blows, and his trunk hangs before his face from that: its mouth went three metres
 * into the floor.
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import type { Variant } from '../src/data/registry';
import { placeOn } from '../src/render/models/life/stand';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { resolveCreature, toCombatant } from '../src/systems/creatures';
import { ADVERSARIES, blowOn, living, sharpest, type Tick } from './lifeRig';

const WAYS = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z] as const))).filter((w) => w.some((v) => v));

/** The furthest points of the skin that hangs mostly on each of `bones`, one in each direction there is. */
function endsOf({ lods }: CreatureModel, bones: readonly number[]): { bone: number; at: readonly [number, number, number] }[] {
  const { pos, bones: on, weights, verts } = lods[0]!;
  return bones.flatMap((bone) => {
    const own = Array.from({ length: verts }, (_, v) => v).filter((v) => [0, 1, 2, 3].reduce((sum, k) => sum + (on[v * 4 + k] === bone ? weights[v * 4 + k]! : 0), 0) > 127);
    const out = (v: number, w: readonly number[]): number => w.reduce((sum, c, i) => sum + c * pos[v * 3 + i]!, 0);
    const far = own.length ? WAYS.map((w) => own.reduce((a, b) => (out(b, w) > out(a, w) ? b : a))) : [];
    return [...new Set(far)].map((v) => ({ bone, at: [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!] as const }));
  });
}

describe('what a great adversary holds up off the ground', () => {
  it.each(ADVERSARIES.filter((id) => motionOf(id)?.upheld))('of %s stays off it, whatever it is bowed to', (id) => {
    const l = living(id);
    const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
    const def = resolveCreature(base!, form as Variant | undefined)!;
    const { moves, speed } = toCombatant(def);
    const limb = l.model.bones.flatMap((b, i) => (motionOf(id)!.upheld!.bones.test(b.name) ? [i] : []));
    const ends = endsOf(l.model, limb);
    const at = new Float32Array(3);
    let worst = { low: Infinity, where: '' };
    let jolt = { much: 0, where: '' };
    const seen = (where: string, ticks: readonly Tick[]): void => {
      ticks.forEach((tick, k) => k % 3 || ends.forEach((end) => {
        placeOn(l.model, tick, end.bone, end.at, at, 0);
        if (at[1]! < worst.low) worst = { low: at[1]!, where: `${l.model.bones[end.bone]!.name} ${where}@${k}` };
      }));
      const { much, bone, at: k } = sharpest(l, ticks, limb);
      if (much > jolt.much) jolt = { much, where: `${bone} ${where}@${k}` };
    };
    l.play(60);
    seen('standing', l.play(240));
    for (const [where, left, ahead] of [['ahead', 0, 1], ['back', 0, -0.6], ['aside', 0.6, 0]] as const) {
      const step = speed / 60;
      seen(where, l.play(200, () => ({ travelled: step * Math.hypot(left, ahead), moved: { left: left * step, ahead: ahead * step } })));
    }
    for (const [stage, { attacks }] of def.bossScript!.phases.entries()) {
      l.play(120, () => ({ stage })); // (the change itself is an act of its own)
      for (const { id: name } of attacks) {
        const { frames, hit } = moves[name]!;
        seen(`${name}@${stage}`, l.play(frames + 40, (f) => ({ stage, ...(f < frames ? { kind: 'attack', move: name, frame: f, frames, window: hit?.window } : {}) })));
      }
    }
    l.play(120);
    for (const part of ['face', 'trunk', 'mass']) for (const heavy of [false, true]) {
      l.player.wound!(blowOn(l, l.play(1)[0]!, l.model.bones.findIndex((b) => b.name.startsWith(part)), [0, 1], heavy));
      seen(`struck in the ${part}`, l.play(200));
    }
    expect(worst.low / l.model.height, `in the ground: ${worst.where}`).toBeGreaterThan(-0.01); // (its own clip lays it on the floor after a blow; it went 0.16 of its height under that)
    expect(jolt.much, `jolted: ${jolt.where}`).toBeLessThan(30);
  }, 120_000);
});
