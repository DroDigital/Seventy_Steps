/**
 * What the blow of an ordinary creature leaves where it lands on someone (round 90, render only; data/foeTuning.ts `FOE_FX`, the vocabulary
 * `blowKit.ts`): its mark and its accent at the wound, where they are not the strokes of its claws (`STROKE_MARKS`: those are seen in the limb and in the
 * blood), and a few specks of the creature's matter thrown on with it. The blow itself is drawn from the limb that strikes (render/foeBody.ts).
 */

import { STROKE_MARKS, type Mark } from '../data/foeBlows';
import { FOE_FX } from '../data/fxTuning';
import { GRIPS } from '../data/grips';
import type { V3 } from '../core/geom';
import type { Entity } from '../core/ecs';
import type { FoeCtx } from './foeCtx';
import { woundPoint } from './wound';

/** The blow of `attacker` has landed on `target`; `way`: how the limb that struck goes, a unit vector, where it is known. */
export type Wound = (attacker: Entity, target: Entity, damage: number, way?: V3) => void;

/** What is drawn at the wound of a blow's marks. */
const drawn = (m: Mark | undefined): m is Mark => !!m && !STROKE_MARKS.has(m) && m !== 'ripple';

export function createFoeWound(c: FoeCtx): Wound {
  const { g, kit } = c;
  const W = FOE_FX.wound;
  return (attacker, target, damage, way) => {
    const s = c.style(attacker);
    const wp = s && woundPoint(g, target, attacker, 0.25);
    if (!s || !wp) return;
    const lies = s.blow.mark === 'ripple'; // (a ring on the ground: its body lays that where it strikes the ground, not about the feet of who it meets)
    const grabs = Object.hasOwn(GRIPS, g.ecs.c.actor.get(attacker)?.move ?? ''); // (what holds him is seen to hold him: no mark over the two of them)
    const want = grabs || !(drawn(s.blow.mark) || drawn(s.blow.accent)) ? 0 : c.ask(attacker, 'mark', W.marks);
    const dir = way ?? { x: wp.dx, z: wp.dz };
    const rise = way && { rise: way.y };
    const floor = g.world.ground(wp.at.x, wp.at.z);
    if (want) {
      const accent = drawn(s.blow.accent) ? s.blow.accent : undefined;
      const own = drawn(s.blow.mark);
      const main = !own ? 0 : accent && want > 1 ? want - 1 : want;
      const size = s.scale * W.size * (0.8 + 0.4 * Math.min(1, damage / W.heavy));
      if (own) kit.mark(s.blow, s.blow.mark, { at: wp.at, dir, ...rise, size, parts: main, who: s.who, floor });
      if (accent && want > main) kit.mark(s.blow, accent, { at: wp.at, dir, ...rise, size: size * 0.7, parts: want - main, who: s.who, floor });
    }
    const n = c.ask(attacker, 'speck', lies ? W.specks : Math.min(W.specks, 1 + Math.floor(damage / W.perDamage)));
    if (n) kit.specks(s.blow, wp.at, n, way ? dir : { x: -dir.x, z: -dir.z }); // (on along the blow, where its way is known)
  };
}
