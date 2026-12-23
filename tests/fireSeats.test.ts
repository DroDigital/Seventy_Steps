/**
 * Every fire in the game burns on something (2026-12-22). Photographed one by one, a third of the courts' braziers had their flames hanging a hand's breadth to
 * half a metre over their bowls, one burnt under its bowl, a candle's flame stood in the air between three candles and a lamp's on a roof. Here one of every
 * thing the world stands that holds a fire is built and asked what is under each of its flames and what is across it, and so is every light of
 * every dungeon (fireAudit.ts).
 */
import type * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { getRegion, REGIONS } from '../src/data/regions';
import { WORLD } from '../src/data/tuning';
import { loadModels } from '../src/render/modelKit';
import { propJob } from '../src/render/propMeshes';
import { dungeonPieces } from '../src/render/siteMeshes';
import type { LightSpot } from '../src/render/worldLights';
import { chunkContent } from '../src/world/chunks';
import { HARBOURS } from '../src/world/harbours';
import { monumentPlaces } from '../src/world/monumentPlan';
import { harbourProps } from '../src/world/piers';
import { worldLayout } from '../src/world/placements';
import type { Prop } from '../src/world/props';
import { hillWorks } from '../src/render/hillWorks';
import { BARROWS, barrowSoup } from './barrowSoup';
import { fireFaults, unlitLamps, type FireFault } from './fireAudit';
import { dungeonSoup, soup } from './planeAudit';

const SAID = { hangs: 'hangs', covered: 'is covered at', buried: 'is buried under', 'shut in': 'is seen from no side within' };
const said = (f: FireFault): string => `${f.burns} ${SAID[f.how]} ${f.by.toFixed(2)} m`;

/** One of each thing that holds a light, wherever the world stands it: by what it is, which of its forms (a lighthouse whole, or broken off), what it burns with and how large it is. */
function holders(): Map<string, { p: Prop; region: string }> {
  const all = new Map<string, { p: Prop; region: string }>();
  const see = (p: Prop, region: string): void => {
    const key = `${p.set?.id ?? p.kind}${p.set?.v ? `/${p.set.v}` : ''}${p.set?.lit ? ` lit as a ${p.set.lit}` : ''} ×${(p.set?.scale ?? 1).toFixed(1)}`;
    if (!all.has(key)) all.set(key, { p, region });
  };
  for (const a of worldLayout().arenas) for (const p of a.decor) see(p, a.region);
  for (const d of worldLayout().dungeons) for (const p of d.decor) see(p, d.layout.region);
  const chunks = new Set<string>();
  for (const m of monumentPlaces()) for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) chunks.add(`${Math.floor(m.x / WORLD.chunk) + dx},${Math.floor(m.z / WORLD.chunk) + dz}`);
  for (const h of HARBOURS) for (const p of harbourProps(h)) see(p, h.region);
  for (const k of chunks) {
    const [cx, cz] = k.split(',').map(Number);
    const c = chunkContent(cx!, cz!);
    for (const p of c?.props ?? []) see(p, c!.region?.id ?? REGIONS[0]!.id);
  }
  return all;
}

describe('every fire burns on something', () => {
  beforeAll(async () => void (await loadModels()));

  it('at everything the world stands that holds one', () => {
    const faults: string[] = [];
    let lit = 0;
    for (const [key, { p, region }] of holders()) {
      const q = { ...p, x: 0, y: 0, z: 0, yaw: 0, built: true };
      let spots: LightSpot[] = [];
      const soups: ReturnType<typeof soup>[] = [];
      const job = propJob([q], getRegion(region) ?? REGIONS[0]!, (meshes, l) => {
        spots = l;
        for (const m of meshes) soups.push(soup(key, (m.material as THREE.Material).transparent ? 'glass' : '', m.geometry));
      });
      while (!job.next().done);
      soups.push({ tag: 'ground', tex: '', p: Float64Array.from([-50, 0, -50, 0, 0, 80, 50, 0, -50]), c: new Float32Array(9) });
      const fires = spots.filter((s) => s.kind === 'fire' || s.kind === 'torch' || s.kind === 'lamp');
      lit += fires.length ? 1 : 0;
      for (const f of fireFaults(fires, soups, 2.5)) faults.push(`${key}: ${said(f)}`); // (from farther off than in a room, whose walls would hide them: a lighthouse's flame was lost in a solid lamp room three metres across)
    }
    expect(lit).toBeGreaterThan(40);
    expect([...new Set(faults)].sort()).toEqual([]);
  }, 120_000);

  it('at the ways into the barrows', () => {
    const lit = BARROWS.flatMap(({ id, d, hill }) => {
      const { hung, lights } = hillWorks(d.layout, hill);
      const soups = [...barrowSoup(d, hill), ...hung.map(({ mat, geo }) => soup('lantern', mat, geo))];
      return lights.map((l) => [id, l.kind, l.burns, fireFaults([l], soups).map(said)] as const);
    });
    expect(lit).toEqual([['curwen_catacombs', 'lamp', 'wick', []], ['red_hook_vaults', 'lamp', 'wick', []]]);
  });

  it.each(worldLayout().dungeons.map((d) => [d.layout.def.id, d] as const))('in %s', (_id, d) => {
    const spots: LightSpot[] = [];
    const gen = dungeonPieces(d, spots);
    let made = gen.next();
    while (!made.done) made = gen.next();
    expect(unlitLamps(made.value as ReadonlyMap<string, THREE.BufferGeometry[]>, spots), 'what hangs and shines has a flame in it').toEqual([]);
    const faults = fireFaults(spots.filter((s) => s.kind === 'fire' || s.kind === 'torch' || s.kind === 'lamp'), dungeonSoup(d));
    const room = (f: FireFault): string => d.layout.rooms.find((r) => Math.abs(f.at[0] - r.x) <= r.half + 0.5 && Math.abs(f.at[2] - r.z) <= r.half + 0.5)?.def.id ?? '?';
    expect([...new Set(faults.map((f) => `${room(f)}: ${said(f)} at ${f.at.map((v) => v.toFixed(1)).join(' ')} (${f.light.kind} ×${f.light.flame ?? 1})`))].sort()).toEqual([]);
  }, 60_000);
});
