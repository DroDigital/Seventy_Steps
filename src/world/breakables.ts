/**
 * Where the things that can be broken stand (docs/IMPACT.md §5): of all that the realms, the arenas and the dungeons' rooms lay out, those
 * whose model comes apart (data/breakables.ts), and what is stacked along the dungeons' walls (data/breakableStock.ts), each under a key
 * of its own, which is its place: the save knows it by that, and so does the picture. A thing that bears what cannot break stays whole;
 * one that stands on another comes down with it. Pure: no Three.js.
 */

import { BREAK_FORMS, FORM_OF, type BreakDef, type BreakForm } from '../data/breakables';
import { BREAK_STOCK } from '../data/breakableStock';
import { chunkContent, type ChunkContent } from './chunks';
import { toBoxFrame, type OrientedBoxCollider } from './colliders';
import { worldLayout } from './placements';
import { propDrop } from './propDrop';
import type { Prop } from './props';
import { chunkKey, chunkOf } from './worldMap';

export interface Breakable {
  key: string;
  form: BreakForm;
  what: string; // the model it is, 'fence', or a dungeon's own ('stock:crate')
  prop?: Prop; // absent: it is of a dungeon's dressing, drawn and never solid
  x: number; // the middle of its foot
  y: number;
  z: number;
  yaw: number;
  hx: number; // half its breadth and its depth in its own frame, and its height
  hz: number;
  h: number;
  round: boolean;
  region: string;
  on?: Breakable[]; // what it stands on: it comes down with any of them
}

const deci = (v: number): string => String(Math.round(Math.round(v * 100) / 10) / 10 || 0); // (by way of the centimetre: data/breakableStock.ts is written to it)

/** What a thing at (x, y, z) is known by, in the save and by the picture. */
export const breakKey = (what: string, x: number, y: number, z: number): string => `${what}@${deci(x)},${deci(z)},${deci(y)}`;

export const breakDef = (b: Pick<Breakable, 'form'>): BreakDef => BREAK_FORMS[b.form];

/** What a prop comes apart as, or null: it is of what does not break, it burns, it plays a part, or its tale needs it. */
export function formOf(p: Prop): BreakForm | null {
  if (p.kind === 'fence') return 'fence';
  const s = p.set;
  if (p.kind !== 'set' || !s || s.whole || s.lit || s.glow || s.wax || s.standsFor || s.plays) return null;
  return FORM_OF[s.id] ?? null;
}

/** What a prop is by its key, whether or not anything keeps it whole. */
export const propKey = (p: Prop): string => breakKey(p.kind === 'set' ? p.set!.id : p.kind, p.x, p.y, p.z);

const MARGIN = 0.12; // metres past a thing's edge what stands on it may reach

/** Whether `q` stands on `p`. */
export function standsOn(q: Pick<Breakable, 'x' | 'y' | 'z'>, p: Pick<Breakable, 'x' | 'y' | 'z' | 'yaw' | 'hx' | 'hz' | 'h'>): boolean {
  if (q.y < p.y + p.h * 0.3 || q.y < p.y + 0.12 || q.y > p.y + p.h + 0.2) return false;
  const at = toBoxFrame({ x: p.x, z: p.z, yaw: p.yaw } as OrientedBoxCollider, q.x, q.z);
  return Math.abs(at.x) < p.hx + MARGIN && Math.abs(at.z) < p.hz + MARGIN;
}

/** The things of one lot of props (a chunk's, an arena's, a dungeon's) that can be broken. */
export function breakablesOf(props: readonly Prop[], region: string): Breakable[] {
  const out: Breakable[] = [];
  const of = new Map<Prop, Breakable>();
  for (const p of props) {
    const form = formOf(p);
    if (!form) continue;
    const b: Breakable = {
      key: propKey(p), form, what: p.kind === 'set' ? p.set!.id : p.kind, prop: p, region,
      x: p.x, y: p.y - propDrop(p), z: p.z, yaw: p.yaw, hx: p.w, hz: p.set?.round ? p.w : p.d, h: p.h, round: !!p.set?.round,
    };
    of.set(p, b);
    out.push(b);
  }
  if (!out.length) return out;
  const kept = new Set<Breakable>();
  for (const b of out) {
    if (b.form === 'fence' || b.form === 'cross') continue; // (nothing is set down on them)
    for (const q of props) {
      if (q === b.prop || Math.abs(q.x - b.x) > 4 || Math.abs(q.z - b.z) > 4 || !standsOn(q, b)) continue;
      const upper = of.get(q);
      if (upper) (upper.on ??= []).push(b);
      else kept.add(b);
    }
  }
  // What keeps a thing whole keeps whole what that thing stands on.
  for (let more = true; more;) {
    more = false;
    for (const b of out) for (const under of kept.has(b) ? b.on ?? [] : []) {
      if (kept.has(under)) continue;
      kept.add(under);
      more = true;
    }
  }
  const free = out.filter((b) => !kept.has(b));
  for (const b of free) if (b.on) { // (what it stands on that stays whole never brings it down)
    b.on = b.on.filter((under) => !kept.has(under));
    if (!b.on.length) delete b.on;
  }
  return free;
}

/** What the arenas and the dungeons hold, by chunk: laid out once with the world. */
let sites: Map<number, Breakable[]> | undefined;

function sitesByChunk(): Map<number, Breakable[]> {
  if (sites) return sites;
  const all: Breakable[] = [];
  const w = worldLayout();
  for (const a of w.arenas) all.push(...breakablesOf(a.decor, a.region));
  for (const d of w.dungeons) {
    const region = d.layout.region;
    all.push(...breakablesOf(d.decor, region), ...breakablesOf(d.outside, region), ...stockOf(d.layout.def.id, region));
  }
  sites = new Map();
  for (const b of all) {
    const k = chunkKey(chunkOf(b.x), chunkOf(b.z));
    const list = sites.get(k);
    if (list) list.push(b);
    else sites.set(k, [b]);
  }
  return sites;
}

/** What is stacked along a dungeon's walls (tools/break_stock.mjs reads it off the dressing as it is drawn: render/dungeonDressing.ts). */
export function stockOf(dungeon: string, region: string): Breakable[] {
  const out = (BREAK_STOCK[dungeon] ?? []).map(([form, x, y, z, yaw, hx, hz, h]): Breakable => ({
    key: breakKey(`stock:${form}`, x, y, z), form, what: `stock:${form}`, region, x, y, z, yaw, hx, hz, h, round: form === 'cask' && hx === hz, // (else it lies on its side)
  }));
  for (const b of out) {
    const under = out.filter((p) => p !== b && standsOn(b, p));
    if (under.length) b.on = under;
  }
  return out;
}

const chunks = new WeakMap<ChunkContent, readonly Breakable[]>();

/** Everything in a chunk that can be broken. */
export function breakablesIn(cx: number, cz: number): readonly Breakable[] {
  const content = chunkContent(cx, cz);
  let list = chunks.get(content);
  if (!list) {
    const region = (content.region ?? content.coast)?.id ?? '';
    chunks.set(content, (list = [...breakablesOf(content.props, region), ...(sitesByChunk().get(chunkKey(cx, cz)) ?? [])]));
  }
  return list;
}

const FAR = 4.5; // metres from a thing's middle to its edge at the most (a fence's half)

/** Everything that can be broken whose middle lies within `r` metres and its own breadth of (x, z). */
export function breakablesNear(x: number, z: number, r: number): Breakable[] {
  const out: Breakable[] = [];
  const reach = r + FAR;
  for (let cx = chunkOf(x - reach); cx <= chunkOf(x + reach); cx++) for (let cz = chunkOf(z - reach); cz <= chunkOf(z + reach); cz++) {
    for (const b of breakablesIn(cx, cz)) if (Math.hypot(b.x - x, b.z - z) <= r + Math.hypot(b.hx, b.hz)) out.push(b);
  }
  return out;
}

/** The thing of a key, if it stands anywhere: its place is in it. */
export function breakableOf(key: string): Breakable | undefined {
  const [x, z] = key.slice(key.lastIndexOf('@') + 1).split(',').map(Number);
  return breakablesNear(x, z, 0.3).find((b) => b.key === key);
}

/** The land laid out anew (the world editor): the sites are read again. */
export const forgetBreakables = (): void => void (sites = undefined);
