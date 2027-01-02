/**
 * How far each of the investigator's own afflictions has his picture (2027-01-02; docs/AFFLICTION_LOOKS.md §4, data/ailPicture.ts): it follows the gauge as his body does (render/ailShown.ts), surges for less than
 * a second as one takes hold, beats with his heart while he bleeds, and is washed off at once, from the middle outward, by what ends it. His alone: a companion's are seen on them. Gone behind a menu, in a
 * scene, and once he has fallen. What moves by it is render/fx.ts's, what lies on the lens render/ailLens.ts's. Render only, read-only on the simulation. Pure: no Three.js.
 */

import { AFFLICTION_IDS, type AfflictionId } from '../data/afflictions';
import { AIL_EASE } from '../data/ailLook';
import { AIL_CLEARS, AIL_HEART, AIL_TAKES } from '../data/ailPicture';
import { fullOf } from '../systems/afflictions';
import type { Game } from '../systems/components';
import { ailTarget, bloodSeen, heartOf } from './ailShown';
import { HEART } from './feel';

type Each = Record<AfflictionId, number>;

export interface AilPicture {
  seen: Each; // 0..1: how much of each there is
  took: Each; // 0..1: the surge as it takes hold
  wash: Each; // 0..1: how far what ended it has washed it off, from the middle outward
  blood: number; // how much of his blood is to be seen: none with Gore off
  beat: number; // 0..1: his heart while he bleeds: 1 as it strikes, and dying away
  spent: number; // 0..1: how much of his health is gone
  clock: number; // the seconds what lies on the lens moves by: it stands under Reduced motion
  lift: number; // 0..1: how far the lens is lifted away (a menu, a scene, a fall)
}

export interface AilPictures {
  readonly now: AilPicture;
  /** Brings it up to `time` (render seconds) and `wall` (real ones). `away`: a menu or a scene has the picture; `still`: Reduced motion. */
  update(time: number, wall: number, away: boolean, still: boolean): void;
}

const none = (): Each => ({ bleed: 0, poison: 0, burn: 0, frost: 0, delirium: 0 });
const LEAST = 0.004;

/** The surge `since` seconds after one has taken hold. */
export function surgeOf(since: number): number {
  if (since < 0 || since >= AIL_TAKES.lasts) return 0;
  const rises = Math.min(1, since / AIL_TAKES.rise);
  const falls = Math.max(0, since - AIL_TAKES.rise) / (AIL_TAKES.lasts - AIL_TAKES.rise);
  return rises * rises * (3 - 2 * rises) * (1 - falls) ** 2;
}

/** How hard his heart beats `phase` (0..1) of the way from one beat to the next. */
export const beatAt = (phase: number): number => Math.min(1, phase / 0.04) * Math.exp(-Math.max(0, phase - 0.04) * AIL_HEART.dies);
const MEAN = (1 - Math.exp(-AIL_HEART.dies)) / AIL_HEART.dies; // what a heart that is not to be seen beating is taken for

export function createAilPicture(g: Game): AilPictures {
  const now: AilPicture = { seen: none(), took: none(), wash: none(), blood: 0, beat: 0, spent: 0, clock: 0, lift: 0 };
  const own = none(); // what there is of each, before the lens is lifted
  const aim = none(); // what each went after in the last picture
  const held = { ...none() }; // when each took hold
  for (const kind of AFFLICTION_IDS) held[kind] = -Infinity;
  const caught = new Set<AfflictionId>();
  let [last, seen, phase] = [NaN, NaN, 0];
  g.events.on('Afflicted', ({ entity, kind }) => void (entity === g.player.id && caught.add(kind)));
  return {
    now,
    update(time, wall, away, still) {
      const dt = Number.isNaN(last) ? 0 : Math.min(0.1, Math.max(0, time - last));
      const real = Number.isNaN(seen) ? 0 : Math.min(0.1, Math.max(0, wall - seen));
      [last, seen] = [time, wall];
      const me = g.player.id;
      const { ail, health, dead } = g.ecs.c;
      const a = ail.get(me);
      const hp = health.get(me);
      const fallen = dead.has(me) || (hp?.hp ?? 1) <= 0;
      now.lift = Math.min(1, Math.max(0, now.lift + (away || fallen ? 1 : -1) * (real / AIL_CLEARS.lift)));
      const shows = 1 - now.lift * now.lift * (3 - 2 * now.lift);
      for (const kind of AFFLICTION_IDS) {
        const to = a ? ailTarget(a, kind, fullOf(g, me, kind)) : 0;
        if (to > 0 && now.wash[kind] > 0) [own[kind], now.wash[kind]] = [own[kind] * (1 - now.wash[kind]), 0]; // (it begins again in the middle of it)
        else if (to <= 0 && aim[kind] > AIL_CLEARS.least) now.wash[kind] = 1e-4;
        aim[kind] = to;
        if (now.wash[kind] > 0) {
          now.wash[kind] = Math.min(1, now.wash[kind] + dt / AIL_CLEARS.wash);
          if (now.wash[kind] >= 1) own[kind] = now.wash[kind] = 0;
        } else {
          const next = own[kind] + (to - own[kind]) * (1 - Math.exp(-dt * (to > own[kind] ? AIL_EASE[kind].comes : AIL_EASE[kind].goes)));
          own[kind] = Math.abs(to - next) < LEAST ? to : next;
        }
        if (caught.delete(kind)) held[kind] = time;
        now.seen[kind] = own[kind] * shows;
        now.took[kind] = surgeOf(time - held[kind]) * shows;
      }
      now.blood = bloodSeen(now.seen.bleed);
      now.spent = hp ? 1 - Math.min(1, Math.max(0, hp.hp / hp.max)) : 0;
      if (own.bleed <= 0) phase = 0;
      else phase = (heartOf(me) ?? phase + dt * (AIL_HEART.slow + (AIL_HEART.fast - AIL_HEART.slow) * own.bleed)) % 1; // (the one that beats in his wounds)
      const strikes = own.bleed <= 0 ? 0 : still ? MEAN : HEART.need > 0 ? HEART.swell : beatAt(phase); // (near death the heart that is heard: two would beat against each other)
      now.beat = strikes * shows;
      if (!still) now.clock += dt;
    },
  };
}
