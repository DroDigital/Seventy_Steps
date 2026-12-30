/**
 * What stands in a town's harbour (2026-12-23; harbours.ts says where each is, render/pierShapes.ts draws its pieces): the pier, in bays of boards on
 * piles that go down into the bed of the sea, or of Dylath-Leen's basalt; the lamp at its head, the skiffs moored along it, and what a wharf has lying
 * about on the way down to the quay. The farther gone a town is the more of its boards are out, and past the last of them its piles go on standing in the
 * water with nothing on them. All of it stands clear of the way out along the middle. Pure: no Three.js.
 */

import { createRng, type Rng } from '../core/rng';
import { HARBOUR } from '../data/coasts';
import { WORLD } from '../data/tuning';
import type { XZ } from '../core/geom';
import { DECK, HARBOURS, harbourPoint, inHarbour, type Harbour } from './harbours';
import { nearestRoad } from './planFill';
import { makeCourt, type Court } from './placeKit';
import { makeProp, type Prop } from './props';
import type { Road } from './roads';
import { surface } from './terrain';

const BAYS = 8;
const LENGTH = HARBOUR.root + HARBOUR.reach + HARBOUR.pier;
const BAY = LENGTH / BAYS;
const PILE = 0.17; // metres through a pile's middle
const SEAT = 0.7; // metres its foot is driven into the ground
const BOLLARD = 1.9; // metres from its end to the pair of bollards at a timber pier's head
const OFF = HARBOUR.half + 0.16; // metres from the pier's middle to its piles'

const hashOf = (s: string): number => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;

/** The bed or the ground at a place of a harbour. */
const bedAt = (h: Harbour, past: number, side: number): number => ((p) => surface(p.x, p.z))(harbourPoint(h, past, side));

/** A pile at a place of the harbour, its top `over` metres above the deck. */
function pile(c: Court, h: Harbour, past: number, side: number, over: number, gone: number): void {
  const foot = Math.min(bedAt(h, past, side - PILE), bedAt(h, past, side), bedAt(h, past, side + PILE)) - SEAT;
  c.built('work_pile', past + h.edge, side, { size: [PILE, PILE, DECK + over - foot], y: foot - DECK, face: 'front', round: true, v: Math.round(gone * 10) });
}

/** A pier of timber: its bays, a pair of piles to each joint of them, and where it is far gone what is left beyond its end. */
function timber(c: Court, h: Harbour, rng: Rng): void {
  const v = Math.round(h.decay * 10);
  for (let k = 0; k < BAYS; k++) {
    const mid = -HARBOUR.root + (k + 0.5) * BAY;
    const clear = DECK - Math.max(bedAt(h, mid, 0), bedAt(h, mid + BAY / 2, 0));
    const tall = clear > 1.2 ? 3.2 : Math.max(0.7, clear + 0.3); // (over the quay and the head of the beach its timbers lie on the ground)
    c.built('work_pier', mid + h.edge, 0, { size: [HARBOUR.half, BAY / 2, tall], y: -tall, face: 'front', walk: true, v });
  }
  for (let k = 0; k <= BAYS; k++) for (const s of [-1, 1]) {
    const past = -HARBOUR.root + k * BAY;
    const broken = rng() < h.decay * 0.5;
    pile(c, h, past, s * OFF, broken ? -0.4 - 0.9 * rng() : 0.45 + 0.65 * rng(), h.decay);
  }
  for (let k = 1; k <= Math.round(h.decay * 6); k++) for (const s of [-1, 1]) { // the rest of it, that the sea has had
    if (rng() < 0.28) continue;
    pile(c, h, LENGTH - HARBOUR.root + k * BAY * 0.9, s * OFF + (rng() - 0.5) * 0.5, 0.3 - 0.35 * k - 0.9 * rng(), 1);
  }
}

/** A mole of basalt, sheer into the water, with bollards along it. */
function mole(c: Court, h: Harbour): void {
  for (let k = 0; k < BAYS; k++) {
    const mid = -HARBOUR.root + (k + 0.5) * BAY;
    const low = Math.min(...[-1, 0, 1].flatMap((a) => [-1, 0, 1].map((s) => bedAt(h, mid + (a * BAY) / 2, s * (HARBOUR.half + 0.5)))));
    const tall = DECK - low + SEAT;
    c.built('work_mole', mid + h.edge, 0, { size: [HARBOUR.half, BAY / 2, tall], y: -tall, face: 'front', walk: true });
  }
  for (let k = 2; k <= BAYS; k += 2) for (const s of [-1, 1]) c.add('px_bollard', -HARBOUR.root + k * BAY + h.edge - 0.7, s * (HARBOUR.half - 0.42), { s: 0.62, face: 'front', tint: [0.24, 0.24, 0.27], keep: 0.3 });
}

/** What lies about on the way down to the quay, to either side of it. */
function landing(c: Court, h: Harbour, rng: Rng): void {
  const worn = { tint: [0.42, 0.38, 0.33] as const, keep: 0.45 };
  const at = (past: number, side: number): number => bedAt(h, past, side) - DECK - 0.03;
  const put = (id: string, past: number, side: number, s: number, o: { round?: boolean; lie?: boolean } = {}): void =>
    void c.add(id, past + h.edge, side, { ...worn, s, y: at(past, side), face: 'front', turn: rng() * 360, ...(o.round && { round: true }) });
  const head = -Math.min(h.edge - 1, 9); // (where the way down begins, no more than nine metres back)
  const side = rng() < 0.5 ? 1 : -1;
  put('barrel', head + 0.4, side * 3.9, 0.95, { round: true });
  put('barrel', head + 1.5, side * 4.4, 0.95, { round: true });
  put('crate', head + 2.9, side * 4.2, 1);
  put('crate', head - 0.2, -side * 3.8, 1.05);
  put('ms_pallet', head + 2, -side * 4.6, 1.2);
  if (h.decay < 0.8) put('px_anchor', -2.6, side * 4.6, 0.62);
  const [past, over] = [HARBOUR.reach - 3.1, -side * 5.6]; // a skiff drawn up on the strand and turned over
  c.built('work_skiff', past + h.edge, over, { size: [0.78, 1.9, 0.68], y: Math.min(bedAt(h, past - 1, over), bedAt(h, past + 1, over)) - DECK - 0.02, face: 'front', turn: 20 + rng() * 30, v: 1 });
}

/** All that stands in a harbour. */
export const harbourProps = (h: Harbour): Prop[] => (__DEMO__ ? [] : stood(h)); // (no town of the demo's realms has a wharf)

function stood(h: Harbour): Prop[] {
  const c = makeCourt({ x: h.x, z: h.z, y: DECK, radius: 1, front: h.out });
  const rng = createRng(hashOf(h.id) ^ WORLD.seed);
  if (h.stone) mole(c, h);
  else {
    timber(c, h, rng);
    for (const s of [-1, 1]) c.add('px_bollard', HARBOUR.reach + HARBOUR.pier - BOLLARD + h.edge, s * (HARBOUR.half - 0.55), { s: 0.62, face: 'front', tint: [0.24, 0.24, 0.27], keep: 0.3 }); // (2026-12-29: to moor at; Zadok Allen has his arms round one of them, data/careNight.ts)
  }
  landing(c, h, rng);
  const water = WORLD.seaLevel - DECK;
  const end = HARBOUR.reach + HARBOUR.pier;
  if (h.stone) c.built('work_galley', end - 5 + h.edge, HARBOUR.half + 3.4, { size: [2.1, 8.5, 3.1], y: water - 1.15, face: 'front', walk: true }); // (she lies along the mole, her oars trailed on that side)
  else {
    const side = rng() < 0.5 ? 1 : -1;
    c.built('work_skiff', end - 6.5 + h.edge, side * (HARBOUR.half + 1.35), { size: [0.78, 2, 0.7], y: water - 0.2, face: 'front', turn: -4, walk: true });
    if (h.decay < 0.5) c.built('work_skiff', end - 11.5 + h.edge, -side * (HARBOUR.half + 1.4), { size: [0.74, 1.8, 0.66], y: water - 0.18, face: 'front', turn: 5, walk: true, tint: [0.3, 0.36, 0.34] });
  }
  if (h.decay < 0.8) { // a lamp at its head, for whatever comes in
    const p = harbourPoint(h, end - 0.55, -(HARBOUR.half - 0.35));
    c.props.push({ ...makeProp('lamp', p.x, p.z, rng, Math.atan2(h.out.x, h.out.z)), y: DECK, built: true });
  }
  const own = hashOf(h.id) & 0xfff; // (no two harbours' boards are gone in the same places)
  return c.props.map((p) => ({ ...p, seed: p.seed + own }));
}

const STREET = 3.4; // metres broad

/** The way down to a harbour's pier from the nearest street: its lines, laid as a street is (regionPlan.ts), and nothing stands or grows on them. */
export function landingPaths(h: Harbour, roads: readonly Road[]): { a: XZ; b: XZ; width: number }[] {
  const from = nearestRoad(roads.filter((r) => r.street), h.x, h.z);
  const foot = harbourPoint(h, 0.4 - HARBOUR.root, 0);
  const wharf = { x: h.x, z: h.z };
  return (from ? [[from, wharf], [wharf, foot]] : [[wharf, foot]]).map(([a, b]) => ({ a: a!, b: b!, width: STREET }));
}

/** Whether a prop, as it stands turned, reaches on to a path. */
export function onPath(p: Prop, s: { a: XZ; b: XZ; width: number }): boolean {
  const [c, n, len] = [Math.cos(p.yaw), Math.sin(p.yaw), Math.hypot(s.b.x - s.a.x, s.b.z - s.a.z)];
  for (let k = 0, steps = Math.max(1, Math.ceil(len / 0.5)); k <= steps; k++) {
    const [dx, dz] = [s.a.x + ((s.b.x - s.a.x) * k) / steps - p.x, s.a.z + ((s.b.z - s.a.z) * k) / steps - p.z];
    if (Math.hypot(Math.max(0, Math.abs(dx * c - dz * n) - p.w), Math.max(0, Math.abs(dx * n + dz * c) - p.d)) < s.width / 2) return true;
  }
  return false;
}

export const harboursOf = (region: string): readonly Harbour[] => HARBOURS.filter((h) => h.region === region);

/** Whether a thing `reach` metres about (x, z) would stand on a harbour's way down or in the way of its pier. */
export function inHarbourWay(x: number, z: number, reach: number): boolean {
  return HARBOURS.some((h) => {
    if (Math.abs(x - h.x) > 90 || Math.abs(z - h.z) > 90) return false;
    const { past, side } = inHarbour(h, x, z);
    return past > -h.edge - 1 && past < HARBOUR.reach + HARBOUR.pier + 6 && Math.abs(side) < 5.4 + reach;
  });
}
