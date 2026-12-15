/**
 * The boxes a baked model is solid in, where its bake gave it none (2026-12-14, asked: "ensure that all assets possess accurate collision
 * detection"; a model baked with `solids: []` stood as a ghost a body walked through, whatever it was). Read from the model's own faces:
 * its footprint cut into cells, each cell solid from the lowest to the highest of what is drawn in it over a hand's height (so an arch's
 * crown stands over a body walking under it, and its legs stop one), the cells of a like height joined into boxes. `SOLIDS_WRITE=1`
 * writes them to src/data/models/solidsFill.ts; this test holds every such model to have them.
 */

import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { MODEL_INFO, type Solid } from '../src/data/models/index';
import { SOLIDS_FILL } from '../src/data/models/solidsFill';
import { loadModels, modelPiecesOf } from '../src/render/modelKit';
import { isPaving, isStair } from '../src/world/walkOver';

beforeAll(loadModels);

const CELL = 0.4; // metres of footprint a cell spans, in the model's own units, at least (a great piece is cut into 24 across its wider way)
const FLOOR = 0.15; // what lies lower than this is walked on
const OVER = 2.5; // what is no lower than this stands over a body: no box (in the model's own units; a piece scaled small is the planner's)
const STEP = 0.35; // what rises no higher than this is stepped over: no box
const MOUND = /dune|crater/; // heaps of earth or sand, walked onto at their foot
const SOFT_MATS = new Set(['leaf', 'foliage', 'cloth', 'glow', 'glassware', 'liquid']);

/** The models that need boxes: baked with none, and not walked on. */
export const unboxed = (): string[] => Object.keys(MODEL_INFO).filter((id) => MODEL_INFO[id]!.solids && !MODEL_INFO[id]!.solids!.length && !isStair(id) && !isPaving(id)).sort();

function boxesOf(id: string): Solid[] {
  const info = MODEL_INFO[id]!;
  const cell = Math.max(CELL, Math.max(info.x1 - info.x0, info.z1 - info.z0) / 24);
  type Cell = { lo: number; hi: number; x0: number; x1: number; z0: number; z1: number };
  const cells = new Map<string, Cell>();
  const small = info.y1 - info.y0 < 1; // (a bar, a plank, a bone: where it is set decides what it meets, so every bit of it is kept)
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const p = new THREE.Vector3();
  for (const q of modelPiecesOf({ id, scale: 1, round: false }, [0.5, 0.5, 0.5])) {
    if (SOFT_MATS.has(q.mat)) continue;
    const pos = q.geo.getAttribute('position') as THREE.BufferAttribute;
    const idx = q.geo.getIndex();
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i + 2 < n; i += 3) {
      for (let k = 0; k < 3; k++) v[k]!.fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k);
      const edge = Math.max(v[0]!.distanceTo(v[1]!), v[1]!.distanceTo(v[2]!), v[2]!.distanceTo(v[0]!));
      const steps = Math.min(60, Math.max(1, Math.ceil(edge / (cell * 0.5))));
      for (let a = 0; a <= steps; a++) for (let b = 0; b <= steps - a; b++) {
        p.set(0, 0, 0).addScaledVector(v[0]!, a / steps).addScaledVector(v[1]!, b / steps).addScaledVector(v[2]!, (steps - a - b) / steps);
        if (!small && p.y < FLOOR) continue;
        const key = `${Math.floor(p.x / cell)},${Math.floor(p.z / cell)}`;
        const c = cells.get(key);
        if (c) [c.lo, c.hi, c.x0, c.x1, c.z0, c.z1] = [Math.min(c.lo, p.y), Math.max(c.hi, p.y), Math.min(c.x0, p.x), Math.max(c.x1, p.x), Math.min(c.z0, p.z), Math.max(c.z1, p.z)];
        else cells.set(key, { lo: p.y, hi: p.y, x0: p.x, x1: p.x, z0: p.z, z1: p.z });
      }
    }
  }
  // Cells of a like height (a sixth of the piece's height, half a metre at least) joined into rectangles, row by row and then down the rows.
  const top = Math.max(...[...cells.values()].map((c) => c.hi));
  const step = Math.max(0.5, top / 6); // (a tall sloped piece, a pyramid or a dune, joined in a few tiers, not a box a cell)
  const band = (c: Cell): string => `${c.lo < 0.45 && !small ? 0 : Math.floor(c.lo / 0.5)},${Math.ceil(c.hi / step)}`;
  const at = (k: string): [number, number] => k.split(',').map(Number) as [number, number];
  if (MOUND.test(id)) mound(cells, top, cell);
  const left = new Map(cells);
  const out: Solid[] = [];
  for (const [key, c] of [...cells].sort(([a], [b]) => at(a)[1] - at(b)[1] || at(a)[0] - at(b)[0])) {
    if (!left.has(key)) continue;
    const [ix, iz] = at(key);
    const b = band(c);
    const same = (x: number, z: number): boolean => { const o = left.get(`${x},${z}`); return !!o && band(o) === b; };
    let x1 = ix;
    while (same(x1 + 1, iz)) x1++;
    let z1 = iz;
    while ((() => { for (let x = ix; x <= x1; x++) if (!same(x, z1 + 1)) return false; return true; })()) z1++;
    let [lo, hi, bx0, bx1, bz0, bz1] = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
    for (let x = ix; x <= x1; x++) for (let z = iz; z <= z1; z++) {
      const o = left.get(`${x},${z}`)!;
      [lo, hi, bx0, bx1, bz0, bz1] = [Math.min(lo, o.lo), Math.max(hi, o.hi), Math.min(bx0, o.x0), Math.max(bx1, o.x1), Math.min(bz0, o.z0), Math.max(bz1, o.z1)];
      left.delete(`${x},${z}`);
    }
    if (!small && hi < STEP) continue; // (stepped over)
    if (lo >= OVER) continue; // (walked under: an arch's crown, a lamp's arm, a curtain's rod)
    const t = 0.02; // (no box thinner than two centimetres each way)
    const r = (n: number): number => Math.round(n * 1000) / 1000;
    out.push([r((bx0 + bx1) / 2), r((bz0 + bz1) / 2), r(Math.max(t, (bx1 - bx0) / 2)), r(Math.max(t, (bz1 - bz0) / 2)), lo < 0.45 && !small ? 0 : r(lo), r(Math.max(hi, lo + t))]);
  }
  return out;
}

/**
 * A mound's skirt is walked up onto and its crest stands (a body is not stopped a metre out at ankle height); a hollow the crest closes
 * all round, a saddle between two humps, is filled, so that no body is shut in on a mound's back (tests/enclosedAudit.test.ts).
 */
function mound(cells: Map<string, { lo: number; hi: number; x0: number; x1: number; z0: number; z1: number }>, top: number, cell: number): void {
  const crest = top * 0.45;
  for (const [k, c] of cells) if (c.hi < crest) cells.delete(k);
  const keys = [...cells.keys()].map((k) => k.split(',').map(Number) as [number, number]);
  if (!keys.length) return;
  const [x0, x1, z0, z1] = [Math.min(...keys.map((k) => k[0])) - 1, Math.max(...keys.map((k) => k[0])) + 1, Math.min(...keys.map((k) => k[1])) - 1, Math.max(...keys.map((k) => k[1])) + 1];
  const out = new Set<string>([`${x0},${z0}`]);
  const todo: [number, number][] = [[x0, z0]];
  while (todo.length) {
    const [x, z] = todo.pop()!;
    for (const [nx, nz] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]] as const) {
      const k = `${nx},${nz}`;
      if (nx < x0 || nx > x1 || nz < z0 || nz > z1 || out.has(k) || cells.has(k)) continue;
      out.add(k);
      todo.push([nx, nz]);
    }
  }
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const k = `${x},${z}`;
    if (cells.has(k) || out.has(k)) continue;
    cells.set(k, { lo: 0, hi: crest, x0: x * cell, x1: (x + 1) * cell, z0: z * cell, z1: (z + 1) * cell });
  }
}

describe('a baked model with no boxes of its own', () => {
  it('is solid where it is drawn (src/data/models/solidsFill.ts)', () => {
    const ids = unboxed();
    if (process.env.SOLIDS_WRITE) {
      const rows = ids.map((id) => `  ${id}: ${JSON.stringify(boxesOf(id))},`);
      writeFileSync('src/data/models/solidsFill.ts', `/** Generated by \`SOLIDS_WRITE=1 npx vitest run tests/modelSolids.test.ts\` (2026-12-14): the boxes a baked model with none of its own is solid in, read from its faces. Do not edit by hand. */\n\nimport type { Solid } from './index';\n\nexport const SOLIDS_FILL: Readonly<Record<string, readonly Solid[]>> = {\n${rows.join('\n')}\n};\n`);
      return;
    }
    expect(ids.filter((id) => !SOLIDS_FILL[id])).toEqual([]);
  }, 600000);
});
