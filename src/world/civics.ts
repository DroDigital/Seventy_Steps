/**
 * A town's named buildings and places (2026-11-28; data/townTypes.ts says which a town has, data/townPlans*.ts where): each a few props
 * laid in its own frame (+z its front, as a feature's), built from what the world already stands: a church is a house for its nave, plain
 * and turned gable-on to the street, with a steeple at the gable and graves beside it; a hall a great house behind a portico; an inn a
 * tall house under a cupola; a mill a long shed with its stack; a manse a great house in a fenced garden; a green a railed common about
 * a monument. `civicReach` is the ground each keeps. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { createRng, type Rng } from '../core/rng';
import type { CivicDef, CivicKind, HouseStyle } from '../data/townTypes';
import { local } from './features';
import { makeProp, type Civic, type Prop } from './props';

/** A civic stood in the world. */
export interface CivicSite extends XZ {
  def: CivicDef;
  yaw: number; // its front faces this way
  r: number; // metres: the ground it keeps, and within which the investigator is there
  seed: number;
}

/** The named buildings a realm's towns stood, as it was last laid: regionPlan.ts keeps them here, poiPlan.ts stands a secret before one's door. */
const LAID = new Map<string, readonly CivicSite[]>();
export function civicsLaid(region: string, laid?: CivicSite[]): CivicSite[] {
  if (laid) LAID.set(region, laid);
  return (laid ?? LAID.get(region) ?? []) as CivicSite[];
}

/** Metres of ground each kind keeps about its middle. */
export const CIVIC_REACH: Readonly<Record<CivicKind, number>> = { church: 13, hall: 11, inn: 9, mill: 15, manse: 11, green: 13, tower: 5, wharf: 9, cots: 12 };

type Size = readonly [number, number, number];
type Frame = Pick<CivicSite, 'x' | 'z' | 'yaw'>;

const house = (f: Frame, rng: Rng, lx: number, lz: number, turn: number, size: Size, style: HouseStyle, civic?: Civic): Prop => {
  const p = local(f, lx, lz);
  return { ...makeProp('house', p.x, p.z, rng, f.yaw + turn, size, style), noWing: true, ...(civic && { civic }) };
};
const at = (f: Frame, rng: Rng, kind: Prop['kind'], lx: number, lz: number, turn = 0, size?: Size): Prop => {
  const p = local(f, lx, lz);
  return makeProp(kind, p.x, p.z, rng, f.yaw + turn, size);
};
/** A rail fence along the frame's line a → b, in lengths of about four metres. */
function fence(f: Frame, rng: Rng, a: XZ, b: XZ): Prop[] {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(1, Math.round(len / 4));
  const along = Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2;
  return Array.from({ length: n }, (_, k) => {
    const t = (k + 0.5) / n;
    return at(f, rng, 'fence', a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, along, [len / n / 2, 0.05, 1]);
  });
}

/** A nave gable-on to the street, its steeple before the gable, a row or two of graves down one side under a tree. */
function church(s: CivicSite, rng: Rng, style: HouseStyle): Prop[] {
  const [len, wide, tall] = [6.6 + rng(), 3.7 + 0.5 * rng(), 5.6 + rng()];
  const sw = 2 + 0.3 * rng();
  const nave = house(s, rng, 0, -1.5, -Math.PI / 2, [len, wide, tall], style, 'nave'); // (its ridge runs back from the street)
  const tower = at(s, rng, 'steeple', 0, len - 1.5 + sw + 0.12, 0, [sw, sw, 17 + 6 * rng()]); // (a hand off the gable: the nave's eaves lap onto it, their walls do not meet)
  const out: Prop[] = [nave, { ...tower, style, civic: s.def.steeple ?? 'spire' }];
  const side = rng() < 0.5 ? -1 : 1;
  for (let row = 0; row < 2; row++) {
    for (let k = 0; k < 4; k++) {
      if (rng() < 0.2) continue;
      out.push(at(s, rng, rng() < 0.8 ? 'grave' : 'cross', side * (wide + 2.6 + row * 2.3), -6 + k * 2.6 + (rng() - 0.5) * 0.4, (rng() - 0.5) * 0.25 + Math.PI / 2));
    }
  }
  out.push(at(s, rng, 'tree', -side * (wide + 3.2), -5 + 4 * rng()));
  return out;
}

/** A great house behind its portico, a lamp either side of the walk to its door. */
function hall(s: CivicSite, rng: Rng, style: HouseStyle): Prop[] {
  const size: Size = [6.4 + rng(), 4.4 + 0.6 * rng(), 6.4 + rng()];
  return [house(s, rng, 0, -2, 0, size, style, 'portico'), ...[-1, 1].map((k) => at(s, rng, 'lamp', k * (size[0] + 1.3), size[1] + 1.2))];
}

/** A tall house under a cupola, a lamp at its door and a shed behind. */
function inn(s: CivicSite, rng: Rng, style: HouseStyle): Prop[] {
  const size: Size = [5.4 + 0.8 * rng(), 4.2 + 0.5 * rng(), 9.5 + 1.5 * rng()];
  return [house(s, rng, 0, -1, 0, size, style, 'cupola'), at(s, rng, 'lamp', size[0] + 1.2, size[1] + 0.6)];
}

/** A long shed with its stack, a lower one at a right angle to it, and a yard of logs and a broken fence. */
function mill(s: CivicSite, rng: Rng): Prop[] {
  const out = [house(s, rng, -2, -3, 0, [8.5 + rng(), 4.6, 6.5], 'brick', 'stack'), house(s, rng, 11.8, 3.4, Math.PI / 2, [4.4, 3.2, 4.2], 'brick', 'nave')];
  for (let k = 0; k < 3; k++) out.push(at(s, rng, 'log', -8 + k * 3.4 + rng(), 5.5 + rng(), rng() * 3));
  out.push(...fence(s, rng, { x: -12.5, z: 9 }, { x: -3, z: 9 }));
  return out;
}

/** A great house in its garden: a widow's walk on the ridge, a fence about three sides with the front open to the street, trees at the corners. */
function manse(s: CivicSite, rng: Rng, style: HouseStyle): Prop[] {
  const size: Size = [5.6 + 0.8 * rng(), 4.4 + 0.5 * rng(), 7 + rng()];
  const [hw, hd] = [size[0] + 4, size[1] + 4];
  const out = [house(s, rng, 0, -1, 0, size, style, 'walk')];
  out.push(...fence(s, rng, { x: -hw, z: -hd - 1 }, { x: hw, z: -hd - 1 }), ...fence(s, rng, { x: -hw, z: -hd - 1 }, { x: -hw, z: hd - 3 }), ...fence(s, rng, { x: hw, z: -hd - 1 }, { x: hw, z: hd - 3 }));
  for (const k of [-1, 1]) out.push(at(s, rng, 'tree', k * (hw - 1.6), -hd + 1), at(s, rng, 'bush', k * (size[0] + 1.6), size[1] + 0.4));
  return out;
}

/** A railed common: a monument at its heart, a lamp at each corner, trees along two sides, the rail open at the middle of each side. */
function green(s: CivicSite, rng: Rng): Prop[] {
  const [hw, hd, gap] = [10, 8, 2.2];
  const stone = at(s, rng, 'obelisk', 0, 0, 0, [0.6, 0, 4.2]);
  const out = [stone];
  for (const z of [-hd, hd]) out.push(...fence(s, rng, { x: -hw, z }, { x: -gap, z }), ...fence(s, rng, { x: gap, z }, { x: hw, z }));
  for (const x of [-hw, hw]) out.push(...fence(s, rng, { x, z: -hd }, { x, z: -gap }), ...fence(s, rng, { x, z: gap }, { x, z: hd }));
  for (const [kx, kz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) out.push(at(s, rng, 'lamp', kx * (hw + 0.9), kz * (hd + 0.9)));
  for (const kx of [-1, 1]) for (const kz of [-1, 1]) out.push(at(s, rng, 'tree', kx * (hw - 2.4), kz * (hd - 2.6) * (0.6 + 0.4 * rng())));
  return out;
}

/** A tower alone, with the rubble of what it stood on. */
function tower(s: CivicSite, rng: Rng, style: HouseStyle): Prop[] {
  const sw = 2.2 + 0.4 * rng();
  const t = at(s, rng, 'steeple', 0, 0, 0, [sw, sw, 15 + 5 * rng()]);
  const out: Prop[] = [{ ...t, style, civic: s.def.steeple ?? 'broken' }];
  if (s.def.steeple !== 'round') out.push(at(s, rng, 'ruin', -sw - 3.4, -1.5, Math.PI / 2, [2.6, 0.35, 2.2]));
  else out.push(at(s, rng, 'bush', sw + 1.2, 1), at(s, rng, 'bush', -sw - 1.1, -0.6));
  return out;
}

/** A landing: two rows of piles running out from the street, planks fallen among them. */
function wharf(s: CivicSite, rng: Rng): Prop[] {
  const out: Prop[] = [];
  for (let k = 0; k < 5; k++) for (const x of [-1.7, 1.7]) if (rng() > 0.12) out.push(at(s, rng, 'stump', x + (rng() - 0.5) * 0.3, -7 + k * 3.4, 0, [0.24, 0, 1.1 + 0.9 * rng()]));
  for (let k = 0; k < 3; k++) out.push(at(s, rng, 'log', (rng() - 0.5) * 2, -5.5 + k * 4.6, Math.PI / 2 + (rng() - 0.5) * 0.5));
  return out;
}

/** A huddle of small houses about a yard, their doors to it. */
function cots(s: CivicSite, rng: Rng, style: HouseStyle): Prop[] {
  const out: Prop[] = [];
  for (const [lx, lz, turn] of [[-7.8, 0.6, Math.PI / 2], [7.8, 0.6, -Math.PI / 2], [0, -7.6, 0]] as const) out.push(house(s, rng, lx, lz, turn, [3 + 0.6 * rng(), 2.6 + 0.4 * rng(), 3.6 + rng()], style));
  out.push(at(s, rng, 'stump', 1.4, 1.2), at(s, rng, 'log', -1.6, 2.4, 0.6));
  return out;
}

/** The props of a civic, in the town's `style` unless it has its own. */
export function civicProps(s: CivicSite, style: HouseStyle): Prop[] {
  const rng = createRng(s.seed);
  const built = s.def.style ?? style;
  switch (s.def.kind) {
    case 'church': return church(s, rng, built);
    case 'hall': return hall(s, rng, built);
    case 'inn': return inn(s, rng, built);
    case 'mill': return mill(s, rng);
    case 'manse': return manse(s, rng, built);
    case 'green': return green(s, rng);
    case 'tower': return tower(s, rng, built);
    case 'wharf': return wharf(s, rng);
    case 'cots': return cots(s, rng, built);
  }
}
