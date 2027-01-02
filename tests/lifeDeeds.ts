/** All a great adversary does in a fight, tick after tick, for the tests of what it rests on (docs/BOSS_MOTION.md, "The feet"). */

import type { Variant } from '../src/data/registry';
import type { PlayInput } from '../src/render/models/modelPlayer';
import { attacksOf, resolveCreature, toCombatant } from '../src/systems/creatures';
import { stepAt } from '../src/systems/travel';
import { blowOn, type Living, type Tick } from './lifeRig';

const HZ = 60;
const CIRCLES = 1.2; // radians a second: how fast one who walks round a boss has it come round in a blow

/** What `l`, a living `id`, does, one thing after the other, and what each is called. */
export function* deeds(l: Living, id: string): Generator<[string, Tick[]]> {
  const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
  const def = resolveCreature(base!, form as Variant | undefined)!;
  const { speed, moves, brain } = toCombatant(def);
  const { turnRate, strafe } = brain!.params;
  const step = speed / HZ;
  const goes = (left: number, ahead: number, turned = 0): Partial<PlayInput> => ({ moved: { left: left * step, ahead: ahead * step }, turned: (turned * turnRate) / HZ });
  const aside = Math.max(strafe, 0.5);
  yield ['standing', l.play(60)];
  yield ['going ahead', l.play(150, () => goes(0, 1))];
  yield ['going round who it faces', l.play(150, () => goes(aside, 0, 0.3))];
  yield ['stopping', l.play(50)];
  yield ['backing off', l.play(120, () => goes(0, -0.6))];
  yield ['turning on the spot', l.play(150, (k) => ({ turned: k < 100 ? turnRate / HZ : 0 }))];
  yield ['turning back slowly', l.play(150, (k) => ({ turned: k < 110 ? (-0.35 * turnRate) / HZ : 0 }))];
  for (const name of attacksOf(def)) {
    const { frames, hit, track, motion } = moves[name]!;
    const turns = Math.min(track?.rate ?? 0, CIRCLES) / HZ;
    yield [name, l.play(frames, (f) => ({
      kind: 'attack', move: name, frame: f, frames, window: hit?.window, moved: { left: 0, ahead: motion ? stepAt(motion, f) : 0 },
      turned: track && f >= track.window[0] && f < track.window[1] ? turns : 0,
    }))];
    yield [`after ${name}`, l.play(24)];
  }
  const ahead = l.play(60, () => goes(0, 1));
  yield ['going ahead', ahead];
  l.player.wound?.(blowOn(l, ahead.at(-1)!, l.rig.chest, [0.4, 0.9], true));
  yield ['struck as it goes', l.play(90, () => goes(0, 0.5))];
}
