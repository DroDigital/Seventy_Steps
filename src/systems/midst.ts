/**
 * In their midst (docs/OUTSIDENESS.md 8.3, V): at the last step whoever falls out of doors is brought home, and lies at the Elder Sign with the cats about him, circle on circle; and whoever
 * does not fall finds them so as he gets up from the next rest but one. In a land where there is no cat nobody is seen: there is only what somebody left who drew him out. The rule of who is
 * brought home, and when, is another's (`broughtHome`), which calls `inTheirMidst` once he is at the sign; here is which of the scenes it is, and that it is long once and short after that.
 * How it looks: render/company/midst.ts. Nothing in it changes what he has, where he is or who is about. Pure: no Three.js.
 */

import type { V3 } from '../core/geom';
import { realmAt } from '../world/worldMap';
import { keepsHere } from './company';
import type { Game } from './components';
import { hostId } from './seats';
import { standingAt } from './standing';

export const MIDST = {
  step: 5,
  rests: 2, // rests at that step, and no fall, before he finds them so without one
  key: 'company:midst', // in what has been told: he has seen it; and (with more after it) that he has rested once without
} as const;

/** What somebody left who drew him out, where no cat is: a sledge's two runners in the snow, the end of a rope, a lamp set down. */
export type Trace = 'sledge' | 'rope' | 'lamp';
const TRACES: Readonly<Record<string, Trace>> = __DEMO__ ? {} : { mountains: 'sledge', innsmouth: 'lamp', yuggoth: 'lamp' };

export interface Midst {
  n: number; // which it is of this sitting
  first: boolean; // the long one
  fell: boolean; // it begins in the dark
  trace: Trace | null; // none: the cats
}

interface State { now: Midst | null; n: number; waits: boolean }
const states = new WeakMap<Game, State>();
const of = (g: Game): State => states.get(g) ?? (states.set(g, { now: null, n: 0, waits: false }), states.get(g)!);

/** The last that was asked for, for the picture, which plays each once. */
export const midstNow = (g: Game): Midst | null => states.get(g)?.now ?? null;

const withCats = (at: V3): boolean => ['cats', 'many', 'whippoorwills'].includes(keepsHere(at));
const here = (g: Game): V3 => g.ecs.c.transform.get(hostId(g))!.pos;

/** He lies at the sign: `fell`, for whoever has just been brought home. */
export function inTheirMidst(g: Game, fell = true): void {
  const s = of(g);
  const pos = here(g);
  const cats = withCats(pos);
  const { told } = g.overworld!;
  const key = cats ? MIDST.key : `${MIDST.key}:trace`;
  s.now = { n: ++s.n, first: !told.has(key), fell, trace: cats ? null : TRACES[realmAt(pos.x, pos.z)?.id ?? ''] ?? 'rope' };
  told.add(key);
  s.waits = false;
}

/** Each step, with the small signs (companySigns.ts): he has got up from the rest at which he finds them. */
export function midstWaits(g: Game): void {
  const s = states.get(g);
  if (!s?.waits || g.player.kneeling || g.sheltered || g.cutscene) return;
  s.waits = false;
  if (standingAt(g) >= MIDST.step) inTheirMidst(g, false);
}

/** Call once per game. */
export function registerMidst(g: Game): void {
  if (!g.overworld) return;
  g.events.on('Rested', () => {
    const { told } = g.overworld!;
    if (standingAt(g) < MIDST.step || told.has(MIDST.key) || !withCats(here(g))) return; // (he finds them where there are any)
    const once = `${MIDST.key}:rested`;
    if (told.has(once)) of(g).waits = true;
    told.add(once);
  });
}
