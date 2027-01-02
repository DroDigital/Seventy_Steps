/**
 * The noises that are made against the song in the sky (docs/OUTSIDENESS.md 8.5; what is sung, and how it lets go: claimSung.ts). Whoever is counted among those he stood by does not hear a
 * couplet to its end: before its second line is through somebody makes a noise. At the second step it is the small black one, which knocks something over; from the third whoever lives behind
 * the nearest lit door, who begins to pray, and louder than anybody need; from the fourth somebody who knows one hymn, and not all of it. Where no lit door is near it is the small black one
 * again, if the land has any; where there is neither, nobody is there to do it, and he hears it. Nobody tells him why. Pure: no Three.js.
 */

import type { V3 } from '../core/geom';
import { t } from '../core/i18n';
import { hash2 } from '../core/rng';
import type { DrownedBy } from '../data/claimPage';
import { REGIONS } from '../data/regions';
import { regionPlan } from '../world/regionPlan';
import { coupletAt, hushSong, SECOND_LINE } from './claimSung';
import { comes, grownTo, keepsHere, visitNow } from './company';
import type { Game } from './components';
import { hostId } from './seats';
import { standingAt } from './standing';

export const AGAINST = {
  prayer: 3, // the step from which somebody prays...
  hymn: 4, // ...and from which somebody sings
  door: 70, // metres a lit door is at the most for its people to be heard at it
  prays: 'mazurewicz', // who is asked first, where he lives within that: he prays loud, and it works
  margin: 0.7, // seconds of the second line he has heard before it, at the least, and that are left of it
} as const;

export interface Noise {
  by: DrownedBy;
  who: string | null; // whose door it comes from
  spot: V3 | null; // where that is; none: wherever the small one is
  at: number; // seconds into the couplet
  made: number | null; // the frame it was made
}

const noises = new WeakMap<Game, Noise>();
/** What is about to be made, or has been, against this couplet: for the picture and the sound. */
export const noiseNow = (g: Game): Noise | null => noises.get(g) ?? null;

/** The nearest lit door of the land he is in, and who is behind it. */
function door(g: Game, me: V3, first: string | null): { who: string; spot: V3 } | null {
  const region = REGIONS.find((r) => r.id === g.overworld?.region);
  if (!region) return null;
  const near = regionPlan(region).shutIns
    .map((s) => ({ s, d: Math.hypot(s.window.x - me.x, s.window.z - me.z) }))
    .filter(({ d }) => d < AGAINST.door)
    .sort((a, b) => Number(b.s.id === first) - Number(a.s.id === first) || a.d - b.d)[0];
  return near ? { who: near.s.id, spot: { ...near.s.window } } : null;
}

/** Who makes a noise against the couplet that has begun, and when; null: nobody is there to. */
export function against(g: Game, n: number): Noise | null {
  const on = standingAt(g);
  if (on < 2) return null;
  const { pos } = g.ecs.c.transform.get(hostId(g))!;
  const [from, to] = SECOND_LINE;
  const at = from + AGAINST.margin + (to - from - 2 * AGAINST.margin) * hash2(g.frame, n, 0x5e1f);
  const by: DrownedBy = on >= AGAINST.hymn ? 'hymn' : on >= AGAINST.prayer ? 'prayer' : 'kitten';
  const house = by === 'kitten' ? null : door(g, pos, by === 'prayer' ? AGAINST.prays : null);
  if (house) return { by, ...house, at, made: null };
  const keeps = keepsHere(pos);
  return grownTo(g) && keeps !== 'nothing' && keeps !== 'missing' && keeps !== 'penguin' ? { by: 'kitten', who: null, spot: null, at, made: null } : null;
}

/** Every step, with the rest of their company (company.ts's step: game.ts). */
export function againstSong(g: Game): void {
  const noise = noises.get(g);
  if (!noise || noise.made !== null) return;
  const now = coupletAt(g);
  if (now === null) return void noises.delete(g); // (broken off: it is sung another time)
  if (now < noise.at) return;
  if (!hushSong(g, noise.by)) return void noises.delete(g);
  noise.made = g.frame;
  if (noise.by === 'kitten') {
    if (!visitNow(g)) comes(g, 'walk', {}, keepsHere(g.ecs.c.transform.get(hostId(g))!.pos)); // (and there it comes, from where the noise was)
  } else g.events.emit('CareSeen', { words: t(`against.${noise.by as 'prayer' | 'hymn'}`) });
}

/** Call once per game. */
export function registerAgainst(g: Game): void {
  if (!g.overworld) return;
  g.events.on('Sung', ({ what, n }) => {
    noises.delete(g);
    const noise = what === 'seal' ? against(g, n) : null;
    if (!noise) return;
    noises.set(g, noise);
    const here = noise.by === 'kitten' ? visitNow(g) : null;
    if (here) here.over = true; // (it gets up from beside him and goes; and a little later something falls over, out there in the dark)
  });
}
