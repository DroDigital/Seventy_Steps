/**
 * What wades has its feet on the bed of the sea (docs/BOSS_MOTION.md; 2027-01-01). Great Cthulhu, sunk to the breast, goes on what is under
 * the water, and the life set those feet down on the water's face, as it does all feet: his toes came up under his own chin as he went, and as he
 * turned he was hoisted out on them. And with his hands he draws the water to him: they were held to it where they turned about, as hands
 * that bear him up are, and the arm was wrung over them.
 */

import { describe, expect, it } from 'vitest';
import { attacksOf, resolveCreature, toCombatant } from '../src/systems/creatures';
import { gaitOf } from '../src/render/models/life/gait';
import { ADVERSARIES, apart, living, type Living } from './lifeRig';

/** The phases of its fight in which a body stands with its feet far under the ground. */
function wades(l: Living, id: string): number[] {
  const { model, rig } = l;
  if (!rig.legs.length || !l.motion.steps) return [];
  const on = gaitOf(model, rig, model.clips.get('idle')!, false);
  return [...Array(resolveCreature(id.replace(/_(eldritch|boss)$/, ''), undefined)?.bossScript?.phases.length ?? 1).keys()].filter((stage) => {
    const idle = model.clips.get(`idle@${stage}`);
    return !!idle && gaitOf(model, rig, idle, false).feet.every((f, i) => on.feet[i]!.floor - f.floor > 0.35 * rig.legs[i]!.length);
  });
}

const WADES = ADVERSARIES.flatMap((id) => wades(living(id), id).map((stage) => [id, stage] as const));

describe('a great adversary sunk in the sea', () => {
  it('is Cthulhu, at the last', () => expect(WADES).toEqual([['cthulhu', 2]]));

  it.each(WADES)('%s, in phase %i, keeps its feet down there, and is not lifted on them', (id, stage) => {
    const [dead, l] = [living(id, false), living(id)];
    const yaw = (70 / 60) * (Math.PI / 180);
    const step = toCombatant(resolveCreature(id, undefined)!).speed / 60;
    const ways: [string, { turned?: number; moved?: { left: number; ahead: number } }][] = [
      ['standing', {}], ['ahead', { moved: { left: 0, ahead: step } }], ['aside', { moved: { left: step, ahead: 0 } }], ['coming round', { turned: yaw }], ['the other way', { turned: -yaw }],
    ];
    const heard: string[] = [];
    const { update } = l.player;
    l.player.update = (input) => update.call(l.player, input, (name) => void (/^foot/.test(name) && heard.push(name)));
    for (const [where, way] of ways) {
      const [made, now] = [dead, l].map((of) => of.play(200, () => ({ stage, ...way })));
      const high = Math.max(...now!.slice(80).flatMap((t) => t.feet.map((f) => f[1]!)));
      expect(high / l.model.height, `a foot is out of the sea, ${where}`).toBeLessThan(-0.15);
      const lifted = Math.max(...now!.slice(80).map((t, k) => t.p[l.rig.hips * 3 + 1]! - made![80 + k]!.p[l.rig.hips * 3 + 1]!));
      expect(lifted / l.model.height, `lifted, ${where}`).toBeLessThan(0.02);
    }
    expect(heard, 'feet heard on the bed of the sea').toEqual([]);
  });

  it.each(WADES)('%s, in phase %i, draws its hands through the water where its blow has them', (id, stage) => {
    const [dead, l] = [living(id, false), living(id)];
    const { moves } = toCombatant(resolveCreature(id, undefined)!);
    const name = `${id}_drown`;
    expect(attacksOf(resolveCreature(id, undefined)!)).toContain(name);
    const { frames } = moves[name]!;
    const row = (of: Living) => {
      of.play(90, () => ({ stage }));
      return of.play(frames, (f) => ({ stage, kind: 'attack', move: name, frame: f, frames }));
    };
    const [made, now] = [row(dead), row(l)];
    const hands = l.rig.hands.map((h) => h.bones.at(-1)!);
    const off = Math.max(...now.slice(24).flatMap((t, k) => hands.map((b) => apart(l.model, t, made[24 + k]!, b))));
    expect(off, 'of its height from where the clip has them').toBeLessThan(0.1); // (0.23 as they were held)
  });
});
