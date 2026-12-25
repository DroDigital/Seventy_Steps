/**
 * Nothing stands where no one can see it (2026-12-22): no piece of a boss's court, of a monument or of a hall inside another, none laid to be walked on or set down
 * on the land wholly under it, no two of a kind in one place, and no fire shut in by what stands about it (swallowAudit.ts).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { WORLD } from '../src/data/tuning';
import { loadFlora } from '../src/render/floraData';
import { loadModels } from '../src/render/modelKit';
import { chunkContent } from '../src/world/chunks';
import { monumentPlaces } from '../src/world/monumentPlan';
import { worldLayout } from '../src/world/placements';
import type { Prop } from '../src/world/props';
import { regionPlan } from '../src/world/regionPlan';
import { REGIONS } from '../src/data/regions';
import { surface } from '../src/world/terrain';
import { BARROWS, groundOver } from './barrowSoup';
import { swallowed, type Swallowed } from './swallowAudit';

const only = process.env.PLACE?.split(',');
const wanted = <T extends { id: string }>(all: readonly T[]): T[] => all.filter((p) => !only || only.includes(p.id));

/** What is out of sight by design: whose place, what it is, and why. */
const HIDDEN: readonly { at: string; what: RegExp; why: string }[] = [
  { at: '*', what: /^court_paving$/, why: "a court's laid floor (2026-12-25) runs on under the platforms that stand on it, and no stone of it is more than 3 cm out of the land (tests/courtFloors.test.ts)" },
  { at: 'yig', what: /^tp_col_base$/, why: 'the column foot the gate\'s great serpent lies coiled about' },
  { at: 'innsmouth_branch_station', what: /^ms_rail$/, why: 'a rock of the land has come down on the line: no train has run to Innsmouth in years' },
];

const said = (id: string, s: Swallowed): string | null => (HIDDEN.some((h) => (h.at === '*' || h.at === id) && h.what.test(s.what)) ? null
  : `${s.what} ${s.how === 'in' ? `is inside ${s.by}, ${(s.share * 100).toFixed(0)}% of it seen` : s.how === 'under' ? `is under the land, its top ${s.share.toFixed(2)} m over it` : s.how === 'twin' ? `stands in another of its kind, ${s.share.toFixed(1)} m from it` : 'burns shut in'} ${s.at}`);

/** The props of the land within `r` metres of (x, z). */
function landProps(x: number, z: number, r: number): Prop[] {
  const out: Prop[] = [];
  for (let i = Math.floor((x - r) / WORLD.chunk); i <= Math.floor((x + r) / WORLD.chunk); i++) {
    for (let k = Math.floor((z - r) / WORLD.chunk); k <= Math.floor((z + r) / WORLD.chunk); k++) for (const p of chunkContent(i, k)?.props ?? []) if (Math.hypot(p.x - x, p.z - z) < r) out.push(p);
  }
  return out;
}

describe('nothing stands where no one can see it', () => {
  beforeAll(async () => {
    await Promise.all([loadModels(), loadFlora()]);
    for (const r of REGIONS) regionPlan(r); // (a monument finds its ground as its realm is laid)
  });

  it.each(wanted(worldLayout().arenas.map((a) => ({ id: a.bosses[0] ?? 'arena', a }))))('in the court of $id', ({ id, a }) => {
    expect(swallowed(a.decor, a.region, surface).map((s) => said(id, s)).filter(Boolean)).toEqual([]);
  });

  it.each(wanted(monumentPlaces().map((m) => ({ id: m.def.id, m }))))('at the monument $id', ({ id, m }) => {
    expect(swallowed(landProps(m.x, m.z, 26), m.region, surface, true).map((s) => said(id, s)).filter(Boolean)).toEqual([]);
  });

  it.each(wanted(BARROWS))('on the barrow $id and about it', ({ id, d, hill }) => {
    expect(swallowed(d.outside, d.layout.region, groundOver(hill), true).map((s) => said(id, s)).filter(Boolean)).toEqual([]);
  });

  it.each(wanted(worldLayout().dungeons.map((d) => ({ id: d.layout.def.id, d }))))('in the halls of $id', ({ id, d }) => {
    expect(swallowed(d.decor, d.layout.region).map((s) => said(id, s)).filter(Boolean)).toEqual([]);
  });
});
