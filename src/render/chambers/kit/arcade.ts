/**
 * Rows of arches: a nave's arcade with the wall it carries, a triforium's, a blind one in a wall's face, a niche, a loculus. Drawn as an opening is: along x, its front face at
 * z = 0, its floor at y = 0, its middle the origin.
 */

import { archLine, headLine, springOf, widen, type Head, type HeadKind } from './curve';
import { Parts, type Slot, type Tone, type V2, type V3 } from './mesh';
import { opening, shaft, type FaceOptions } from './openings';
import { pier, type PierOptions } from './piers';
import { moulding, type MouldingName } from './profile';
import { block, loft } from './stone';
import { archTrack, runTrack, sweep } from './sweep';
import { wall } from './wall';

export interface ArcadeOptions extends FaceOptions {
  bays: number;
  bay: number; // from the middle of one pier to the middle of the next
  spring: number; // the top of their capitals
  top: number; // the head of the wall over them
  thick: number;
  kind?: HeadKind; // ('equilateral')
  rise?: number;
  pier?: (Omit<PierOptions, 'high' | 'part' | 'r'> & { r?: number }) | null; // what stands between: one at each joint, half ones at the ends. A `stepped` one is cut to the arches' orders
  ends?: 'half' | 'whole' | 'none'; // ('half')
  string?: MouldingName | null; // a band along the wall over the arches' crowns
  holes?: readonly (readonly V2[])[]; // more holes through the wall (a triforium's arches, a clerestory's windows), both faces alike
  slot?: Slot; // dressed stone
  wall?: Slot;
  seed?: number;
  tone?: Tone;
}

/** A stepped pier's measures, so that each order of the arches has its own step to stand on. `turned`: it is laid with its z along the wall, as the half ones at the ends are. */
function steppedTo(orders: number, step: number, recess: number, thick: number, turned: boolean): Pick<PierOptions, 'r' | 'deep' | 'step' | 'steps'> {
  const [along, through] = [orders * step + 0.05, thick / 2];
  return turned ? { r: through, deep: along, step: [recess, step], steps: orders - 1 } : { r: along, deep: through, step: [step, recess], steps: orders - 1 };
}

/** A row of arches on piers, and the wall over them. */
export function arcade(o: ArcadeOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const p = o.pier === undefined ? { form: 'round' as const } : o.pier;
  const orders = o.orders ?? 2;
  const step = o.step ?? Math.min(0.34, o.thick * 0.24);
  const recess = o.recess ?? Math.min(o.thick * 0.24, (o.thick * 0.42) / orders);
  const clear = o.bay - (orders * step + 0.05) * 2; // what is left between two arches' outer orders is a hand's breadth of wall
  const kind = o.kind ?? 'equilateral';
  const spring = (h: Head): number => springOf(h);
  const probe: Head = { kind, wide: clear, high: 100, rise: o.rise };
  const head: Head = { kind, wide: clear, high: o.spring + (100 - spring(probe)), rise: o.rise };
  const long = o.bays * o.bay;
  const [front, back]: [V2[][], V2[][]] = [[], []];
  for (let i = 0; i < o.bays; i++) {
    const x = -long / 2 + o.bay * (i + 0.5);
    const w = opening({ close: o.spring < 3, ...o, head, thick: o.thick, orders, step, recess, legs: false, back: { ...o, orders, step, recess }, threshold: null, impost: null, hood: o.hood ?? null, rebate: 0, seed: seed * 7 + i, foot: 0.3, inner: 'trim' });
    out.add(w.parts, { at: [x, 0, 0] });
    front.push(w.front.map(([a, b]): V2 => [a + x, b]));
    back.push(w.back.map(([a, b]): V2 => [a + x, b]));
  }
  const own = { x0: -long / 2, x1: long / 2, y0: o.spring, y1: o.top, slot: o.wall ?? 'wall', tone: o.tone };
  const more = o.holes ?? [];
  const mirror = (h: readonly V2[]): V2[] => h.map(([a, b]): V2 => [-a, b]);
  wall(out, { ...own, holes: [...front, ...more] });
  const behind = new Parts();
  wall(behind, { ...own, holes: [...back, ...more].map(mirror) });
  out.add(behind, { at: [0, 0, -o.thick], yaw: Math.PI });
  // What lies on the capitals, between two arches' feet.
  for (let i = 0; i <= o.bays; i++) {
    const x = -long / 2 + o.bay * i;
    const [a, b] = [i === 0 ? 0 : 0.35, i === o.bays ? 0 : 0.35];
    out.sheet('trim').face([[x - a, o.spring, 0], [x + b, o.spring, 0], [x + b, o.spring, -o.thick], [x - a, o.spring, -o.thick]], [0, -1, 0], o.tone, 0.6);
  }
  if (p) {
    const ends = o.ends ?? 'half';
    for (let i = 0; i <= o.bays; i++) {
      const end = i === 0 || i === o.bays;
      if (end && ends === 'none') continue;
      const half = end && ends === 'half';
      const fit = p.form === 'stepped' ? steppedTo(orders, step, recess, o.thick, half) : { r: p.r ?? Math.min(0.9, o.thick * 0.55) };
      const one = pier({ ...p, ...fit, high: o.spring, seed: seed * 3 + i, tone: p.tone ?? o.tone, part: half ? 'half' : 'whole' });
      out.add(one, { at: [-long / 2 + o.bay * i, 0, -o.thick / 2], yaw: half ? (i === 0 ? Math.PI / 2 : -Math.PI / 2) : 0 });
    }
  }
  if (o.string) {
    const y = head.high + orders * step + 0.35;
    if (y < o.top - 0.3) sweep(out, moulding(o.string), runTrack([[-long / 2, 0], [long / 2, 0]], y, false, 1), { slot: o.slot ?? 'trim', stones: 1.2, seed: seed + 51, tone: o.tone });
  }
  return out;
}

export interface BlindOptions {
  bays: number;
  bay: number;
  high: number; // to the arches' crowns
  up?: number; // where its sill is (0: it stands on the floor; or on a bench)
  deep?: number; // (0.28)
  kind?: HeadKind; // ('round')
  shafts?: boolean; // small columns between them (true); else plain piers of the wall
  slot?: Slot;
  wall?: Slot;
  seed?: number;
  tone?: Tone;
}

/** Arches sunk in a wall's face: give `holes` to the wall about them. Their backs are drawn. */
export function blindArcade(o: BlindOptions): { parts: Parts; holes: V2[][] } {
  const out = new Parts();
  const deep = o.deep ?? 0.28;
  const seed = o.seed ?? 1;
  const up = o.up ?? 0;
  const holes: V2[][] = [];
  const long = o.bays * o.bay;
  const r = Math.min(deep * 0.3, 0.11);
  const shafts = o.shafts !== false;
  const arch = 0.2;
  const clear = o.bay - (shafts ? r * 3.1 : Math.max(0.34, o.bay * 0.24));
  for (let i = 0; i < o.bays; i++) {
    const x = -long / 2 + o.bay * (i + 0.5);
    const head: Head = { kind: o.kind ?? 'round', wide: clear, high: o.high - up, sill: up };
    const back = headLine(head, 0, 8, up ? 0 : 0.3).map(([a, b]): V3 => [x + a, b, -deep]);
    out.sheet(o.wall ?? 'wall').face(back, [0, 0, 1], o.tone, 0.72);
    const line = headLine(head, 0, 8, up ? 0 : 0.3);
    loft(out, o.slot ?? 'trim', line.map(([a, b]): V3 => [x + a, b, 0.012]), line.map(([a, b]): V3 => [x + a, b, -deep]), { facing: (p) => [x - p[0], springOf(head) - 0.4 - p[1], 0], tone: o.tone, swap: true, shade: (p) => (p[2] < -0.01 ? 0.66 : 1) });
    if (up) out.sheet('trim').face([[x - clear / 2, up, 0], [x + clear / 2, up, 0], [x + clear / 2, up, -deep], [x - clear / 2, up, -deep]], [0, 1, 0], o.tone, 0.85);
    // The arch's own stones, a finger before the wall.
    const ring = new Parts();
    const at = archLine(head, 0, 8);
    sweep(ring, { closed: false, knots: [[Math.min(arch, (o.bay - clear) / 2), -0.02], [Math.min(arch, (o.bay - clear) / 2), 0.014], [0.03, 0.014], [0, -0.016], [0, -0.06]].map(([a, b]) => ({ x: a, y: b, soft: false })) }, archTrack(at), { slot: o.slot ?? 'trim', stones: 0.2, seed: seed * 5 + i, tone: o.tone, proud: 0.003 });
    out.add(ring, { at: [x, 0, 0] });
    holes.push(line.map(([a, b]): V2 => [x + a, b]));
  }
  if (shafts) {
    const spring = springOf({ kind: o.kind ?? 'round', wide: clear, high: o.high - up, sill: up });
    for (let i = 0; i <= o.bays; i++) out.add(shaft({ r, high: spring - up, seed: seed * 9 + i, slot: o.slot, tone: o.tone, square: r * 2.7 }), { at: [-long / 2 + o.bay * i, up, r * 0.35] });
  }
  return { parts: out, holes };
}

export interface NicheOptions extends FaceOptions {
  head: Head; // its sill and all
  deep: number;
  splay?: number;
  slot?: Slot;
  back?: Slot; // what its back is of ('wall')
  seed?: number;
  tone?: Tone;
}

/** A hole that does not go through: a saint's niche, a loculus for the dead, a cupboard in the wall. Its back and its sill are drawn. */
export function niche(o: NicheOptions): { parts: Parts; front: V2[] } {
  const sill = o.head.sill ?? 0;
  const { back, ...face } = o;
  const w = opening({ orders: 1, step: 0.16, recess: 0.1, arris: 'chamfer', quoins: false, ...face, thick: o.deep, back: null, threshold: null, rebate: 0, foot: sill > 0 ? 0 : 0.3 });
  const line = headLine(widen(o.head, (o.splay ?? 0) + 0.02), 0, 8, 0.02);
  w.parts.sheet(back ?? 'wall').face(line.map(([x, y]): V3 => [x, y, -o.deep + 0.02]), [0, 0, 1], o.tone, 0.7);
  const a = o.head.wide / 2 + (o.step ?? 0.16);
  if (sill > 0) block(w.parts, [0, sill - 0.14, -o.deep / 2 + 0.02], [a * 2, 0.14, o.deep + 0.08], { slot: o.slot ?? 'trim', seed: (o.seed ?? 1) + 7, tone: o.tone, bevel: 0.012, skip: ['-x', '+x', '-z'] });
  return { parts: w.parts, front: w.front };
}
