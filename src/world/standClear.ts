/**
 * A set's lesser things stood clear of one another (2026-12-22; reported: "windows are clipping into furniture", and the same fault found
 * between the pieces of the sets themselves). A set's solid pieces keep a pace from each other as they are laid (arenaSet.ts, SET_RULES.gap);
 * what is walked over, and the models that were walked through when the sets were laid out (props.ts `laidThrough`), kept clear of nothing:
 * they lay wherever their dice fell. Bottles stood in a stack of casks, folios lay through a bench's legs, a chandelier hung in a column.
 * Each of them that stands in another thing is moved to the nearest ground free of everything, or left out where there is none. What grows
 * (fungus, roots, ooze) may grow through what grows. Pure: no Three.js.
 */

import type { Collider } from './colliders';
import { collidersMeet } from './footprints';
import type { Prop } from './props';

/** Metres two outlines may lie in each other, on the ground and up, before they are said to stand in one another: a rim, a chamfer. */
const SHARE = { across: 0.03, up: 0.05 } as const;
/** How far from where it was laid a thing is looked a place for, and by what steps (metres). */
const SEARCH = { most: 2.7, step: 0.3, round: 12 } as const;

/** What a prop covers of the ground, and how high: its box, or its round. */
const outline = (p: Prop): Collider => (p.set?.round
  ? { kind: 'cylinder', x: p.x, z: p.z, radius: Math.max(p.w, p.d), y0: p.y, y1: p.y + p.h }
  : { kind: 'obox', x: p.x, z: p.z, hx: p.w, hz: p.d, yaw: p.yaw, y0: p.y, y1: p.y + p.h });

/** Whether two props stand in one another, or within `m` metres of it (one standing upon the other does not). */
export const meets = (a: Prop, b: Prop, m = -SHARE.across): boolean => Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > SHARE.up && collidersMeet(outline(a), outline(b), m);

const GROWN = /^(mu_|ph_roots|shn_f|lb_ooze|sw_rubble|swp_breach|shn_pit)/;
/** Whether a piece is something that grows or has run or fallen where it lies: it may be in the midst of its like. */
export const grown = (p: Prop): boolean => p.kind === 'set' && GROWN.test(p.set?.id ?? '');

/** The nearest place to `p` that `free` allows: tried by rings about it, the first way tried being away from what it stands in. */
export function nearestFree(p: Prop, from: { x: number; z: number }, move: (p: Prop, x: number, z: number) => Prop, free: (p: Prop) => boolean): Prop | null {
  const away = Math.atan2(p.z - from.z, p.x - from.x);
  for (let r: number = SEARCH.step; r <= SEARCH.most + 1e-6; r += SEARCH.step) {
    for (let i = 0; i < SEARCH.round; i++) {
      const a = away + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * ((Math.PI * 2) / SEARCH.round);
      const q = move(p, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r);
      if (free(q)) return q;
    }
  }
  return null;
}
