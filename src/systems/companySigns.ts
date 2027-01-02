/**
 * The first small signs that somebody was stood by, and the street of candles (docs/OUTSIDENESS.md 8.3, 8.7). Every time a name comes to the page, something small of theirs is seen as he walks
 * off: a lit door stands open by a hand's breadth and there is light on its step; the lamp behind it is turned up; or whoever stood before him looks after him, and only then goes on with what
 * they were at. And once he is one they look out for (the third step), the next street he walks by night has a candle set in window after window before him, at the pace he walks, to the
 * corner, and put out behind him: the whole street the first time, and never again. Nobody says anything about any of it. This says when and where; how it looks: render/company/. No Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, yawOf, type V3 } from '../core/geom';
import { hash2 } from '../core/rng';
import { SIM } from '../data/tuning';
import { chunkContent } from '../world/chunks';
import type { Prop } from '../world/props';
import { shutInSpot } from '../world/shutInAt';
import { chunkOf } from '../world/worldMap';
import type { Game } from './components';
import { keepsHere } from './company';
import { hostId } from './seats';
import { midstWaits, registerMidst } from './midst';
import { standingAt } from './standing';
import { fighting, inPlay } from './stirClock';

export const SIGNS = {
  off: 3.4, // metres he has walked from them when it begins
  forgets: 120, // seconds after which it does not come any more, if he has not gone
  lasts: { door: 45, lamp: 45, looks: 11 }, // seconds
  seen: 34, // metres from it past which it is over
} as const;
export const STREET = {
  step: 3,
  houses: 4, // there must be so many that turn their fronts to him...
  few: 2, // ...and so many in the country of the hills, where a village has no more of them in one place
  within: 42, // ...metres about him, for it to be a street
  walks: 48, // metres he has gone along it when it has been
  key: 'company:candles',
} as const;

export type SmallSign = 'door' | 'lamp' | 'looks';
export interface SignOf { who: string; kind: SmallSign; spot: V3; e: Entity | null; t: number }

interface State { owed: { who: string; kind: SmallSign; at: number }[]; now: SignOf | null; street: { gone: number; last: V3; t: number } | null }
const states = new WeakMap<Game, State>();
const of = (g: Game): State => states.get(g) ?? (states.set(g, { owed: [], now: null, street: null }), states.get(g)!);

/** What is seen of somebody as he walks off from them; null mostly. */
export const signNow = (g: Game): SignOf | null => states.get(g)?.now ?? null;
/** The street of candles, while he walks it: seconds since it began. */
export const streetNow = (g: Game): number | null => states.get(g)?.street?.t ?? null;

/** The way `e` looks while it looks after him, radians; null: it has nobody to look after (npcLife.ts). */
export function looksAfter(g: Game, e: Entity): number | null {
  const now = states.get(g)?.now;
  if (!now || now.kind !== 'looks' || now.e !== e) return null;
  const [a, b] = [g.ecs.c.transform.get(e)!.pos, g.ecs.c.transform.get(hostId(g))!.pos];
  return yawOf(b.x - a.x, b.z - a.z);
}

/** Which small thing is somebody's own: of those who live behind a lit door the one or the other, always the same. */
export const signOf = (who: string): SmallSign => (shutInSpot(who) ? (hash2([...who].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) | 0, 3, 0x51) < 0.5 ? 'door' : 'lamp') : 'looks');

function whereIs(g: Game, who: string): { spot: V3; e: Entity | null } | null {
  for (const [e, id] of g.ecs.c.npc) if (id === who) return { spot: { ...(shutInSpot(who)?.window ?? g.ecs.c.transform.get(e)!.pos) }, e };
  return null;
}

/** The houses about him, those somebody is shut up in left out. */
export function housesNear(me: V3, reach: number): Prop[] {
  const out: Prop[] = [];
  const n = Math.ceil(reach / 32);
  for (let i = -n; i <= n; i++) for (let k = -n; k <= n; k++) for (const p of chunkContent(chunkOf(me.x) + i, chunkOf(me.z) + k).props) if (p.kind === 'house' && Math.hypot(p.x - me.x, p.z - me.z) < reach) out.push(p);
  return out;
}

/** Each step, with the rest of their company (game.ts, by company.ts's). */
export function companySigns(g: Game): void {
  midstWaits(g);
  const s = states.get(g);
  if (!g.overworld || (!s && standingAt(g) < STREET.step)) return;
  const st = of(g);
  const { pos } = g.ecs.c.transform.get(hostId(g))!;
  if (st.now) {
    st.now.t += 1 / SIM.hz;
    if (st.now.t > SIGNS.lasts[st.now.kind] || distXZ(pos, st.now.spot) > SIGNS.seen || (st.now.e !== null && !g.ecs.c.npc.has(st.now.e)) || g.player.listening !== null) st.now = null;
  } else if (st.owed.length && g.frame % 6 === 0 && g.player.listening === null) {
    const [first] = st.owed;
    const at = whereIs(g, first!.who);
    const d = at ? distXZ(pos, at.spot) : Infinity;
    if (!at || d > SIGNS.seen || g.frame - first!.at > SIGNS.forgets * SIM.hz) st.owed.shift();
    else if (d > SIGNS.off) {
      st.owed.shift();
      st.now = { who: first!.who, kind: first!.kind, ...at, t: 0 };
    }
  }
  street(g, st, pos);
}

/** Whether he is before that house's front, and not beside or behind it. */
const before = (p: Prop, at: V3): boolean => (at.x - p.x) * Math.sin(p.yaw) + (at.z - p.z) * Math.cos(p.yaw) > 4;

function street(g: Game, st: State, pos: V3): void {
  const { told } = g.overworld!;
  if (!st.street) {
    if (g.frame % 45 !== 0 || standingAt(g) < STREET.step || told.has(STREET.key) || !inPlay(g) || fighting(g, pos)) return;
    const m = g.ecs.c.mover.get(hostId(g));
    const keeps = keepsHere(pos);
    if (Math.hypot(m?.vx ?? 0, m?.vz ?? 0) < 1 || (keeps !== 'cats' && keeps !== 'whippoorwills') || housesNear(pos, STREET.within).filter((p) => before(p, pos)).length < (keeps === 'cats' ? STREET.houses : STREET.few)) return;
    st.street = { gone: 0, last: { ...pos }, t: 0 };
    return;
  }
  const now = st.street;
  now.t += 1 / SIM.hz;
  const step = distXZ(pos, now.last);
  now.last = { ...pos };
  if (step < 1) now.gone += step;
  if (now.gone > STREET.walks) told.add(STREET.key);
  if (g.frame % 45 === 0 && (standingAt(g) < STREET.step || fighting(g, pos) || (now.gone > STREET.walks && housesNear(pos, STREET.within * 0.7).length < 2) || now.gone > STREET.walks * 4)) st.street = null; // (out at the corner; or broken off, and there is another street)
}

/** Call once per game. */
export function registerCompanySigns(g: Game): void {
  if (!g.overworld) return;
  registerMidst(g);
  g.events.on('StoodBy', ({ who }) => void of(g).owed.push({ who, kind: signOf(who), at: g.frame }));
}
