/**
 * Boss arenas and their ways use the round-125 Blender flora library instead of the old low-poly
 * vegetation models (`pine_crooked`, `gy_tree_*`, `st_maple_3`, `nt_bush`, `horn_tree`), and every
 * tree, conifer, bush, shore reed, and grounded bank/approach prop sits on the terrain under it.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { ARENA_WAYS } from '../src/data/arenaWaysAll';
import { FLORA_INDEX } from '../src/data/flora/floraIndex';
import { REGIONS } from '../src/data/regions';
import { loadFlora } from '../src/render/floraData';
import { propPieces, solids } from '../src/render/propShapes';
import { along } from '../src/world/arenaWay';
import { worldLayout } from '../src/world/placements';
import type { Prop } from '../src/world/props';
import { regionPlan } from '../src/world/regionPlan';
import { surface } from '../src/world/terrain';

const LEGACY_VEG = new Set(['pine_crooked', 'gy_tree_1', 'gy_tree_2', 'st_maple_3', 'nt_bush', 'horn_tree']);
const FLORA_KINDS = new Set(['tree', 'pine', 'bush']);
const w = worldLayout();

function cornerGap(p: Prop): [number, number] {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const [hw, hd] = [p.w, p.d || p.w];
  const g0 = surface(p.x, p.z);
  let low = g0;
  for (const [lx, lz] of [[hw, hd], [-hw, hd], [hw, -hd], [-hw, -hd]] as const) {
    low = Math.min(low, surface(p.x + lx * c + lz * s, p.z - lx * s + lz * c));
  }
  return [p.y - g0, p.y - low];
}

/** Whether it grows on the crown of a bank heaped there, and no higher than the bank is (2026-12-22: the weed of R'lyeh stood inside its mud; that nothing hangs in the air is asked of the faces themselves, tests/landFights.test.ts). */
const onBank = (p: Prop, about: readonly Prop[]): boolean =>
  about.some((q) => q.set?.id === 'px_dune' && Math.hypot(q.x - p.x, q.z - p.z) < 0.6 * Math.min(q.w, q.d) && p.y - surface(p.x, p.z) < q.h);

beforeAll(loadFlora);

describe('boss arena flora fidelity and grounding', () => {
  it('places no legacy low-poly vegetation models in any boss arena or boss way', () => {
    for (const a of w.arenas) {
      const boss = a.bosses[0]!;
      for (const p of a.decor) {
        if (p.kind === 'set' && p.set) expect(LEGACY_VEG.has(p.set.id), `${boss}: legacy ${p.set.id}`).toBe(false);
      }
    }
    for (const [boss, way] of Object.entries(ARENA_WAYS)) {
      for (const m of way.marks) {
        expect(LEGACY_VEG.has(m.piece.of), `${boss} way: legacy ${m.piece.of}`).toBe(false);
      }
    }
  });

  it('builds every arena flora prop from the high-fidelity Blender flora library', () => {
    const forms = new Set([...Object.keys(FLORA_INDEX).map((k) => k.slice(0, k.lastIndexOf('.'))), 'bush.rushes']); // (rushes are made of the library's own reeds, in code: render/shrubForms.ts)
    let checked = 0;
    for (const a of w.arenas) {
      const boss = a.bosses[0]!;
      for (const p of a.decor) {
        if (!FLORA_KINDS.has(p.kind)) continue;
        if (p.form) expect(forms.has(`${p.kind}.${p.form}`), `${boss}: unknown flora ${p.kind}.${p.form}`).toBe(true);
        const parts = solids(propPieces(p, [0.6, 0.6, 0.58], a.region));
        expect(parts.length, `${boss}: ${p.kind}.${p.form ?? 'default'} rendered`).toBeGreaterThan(0);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(80);
  });

  it('keeps every tree, pine, bush, and grounded bank prop connected to the terrain in all arenas', () => {
    for (const a of w.arenas) {
      const boss = a.bosses[0]!;
      for (const p of a.decor) {
        const check = FLORA_KINDS.has(p.kind) || p.ground !== undefined || p.set?.id === 'nt_reed';
        if (!check || onBank(p, a.decor)) continue;
        const [cGap, maxGap] = cornerGap(p);
        expect(cGap, `${boss}: ${p.set?.id ?? p.kind} floating at centre (${cGap.toFixed(2)} m)`).toBeLessThanOrEqual(0.15);
        expect(maxGap, `${boss}: ${p.set?.id ?? p.kind} floating at rim (${maxGap.toFixed(2)} m)`).toBeLessThanOrEqual(0.55);
      }
    }
  });

  it('keeps grounded waymarks along boss approaches seated on slopes', () => {
    for (const region of REGIONS) {
      const plan = regionPlan(region);
      for (const way of plan.ways) {
        for (const list of plan.props.values()) {
          for (const p of list) {
            if (p.kind !== 'set' || !p.set) continue;
            const at = along(way, p.x, p.z);
            if (at.dist > 20 || at.d <= 0 || at.d >= way.length) continue;
            if (p.set.id.startsWith('work_') || p.set.id.startsWith('house_') || p.set.id.startsWith('px_pod')) continue;
            const [cGap, maxGap] = cornerGap(p);
            if (cGap > 0.25) continue; // elevated monument piece (e.g. totem on pedestal)
            expect(maxGap, `${way.boss} way: ${p.set.id} hovers on slope (${maxGap.toFixed(2)} m)`).toBeLessThanOrEqual(0.55);
          }
        }
      }
    }
  });
});
