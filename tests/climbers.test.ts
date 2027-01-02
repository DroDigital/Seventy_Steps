/**
 * What climbs in a planted realm (render/planting/climbers.ts) is laid on the face of a thing as that is drawn. What was sculpted (data/stands.ts) is a pillar or a rock to the land's plan and is not drawn as
 * one, so nothing climbs it (2027-01-02: K'n-yan's vines stood in the air beside its fungi, on pillars that nobody saw).
 */

import type * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLANTINGS } from '../src/data/plantings';
import { REGIONS } from '../src/data/regions';
import { isStand, STAND_IDS, standDef } from '../src/data/stands';
import { climbersJob } from '../src/render/planting/climbers';
import { chunkContent } from '../src/world/chunks';
import type { Prop } from '../src/world/props';
import { chunkOf, regionRect } from '../src/world/worldMap';

const shown = vi.hoisted(() => ({ of: (_: { kind: string; form?: string }): boolean => true }));
vi.mock('../src/world/chunks', async (original) => {
  const all = await original<typeof import('../src/world/chunks')>();
  return { ...all, chunkContent: (cx: number, cz: number) => ({ ...all.chunkContent(cx, cz), props: all.chunkContent(cx, cz).props.filter((p) => shown.of(p)) }) };
});
afterEach(() => {
  shown.of = () => true;
});

const chunksOf = (id: string): [number, number][] => {
  const r = regionRect(REGIONS.find((q) => q.id === id)!);
  const out: [number, number][] = [];
  for (let cx = chunkOf(r.x0); cx < chunkOf(r.x1); cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) out.push([cx, cz]);
  return out;
};
const climbing = (cx: number, cz: number): readonly THREE.Mesh[] => {
  let out: readonly THREE.Mesh[] = [];
  const job = climbersJob(cx, cz, (meshes) => (out = meshes));
  while (!job.next().done);
  return out;
};

/** The realms one of whose sculptures is, to the plan, a thing that something there climbs. */
const realms = [...new Set(STAND_IDS.filter((id) => PLANTINGS[standDef(id).realm]?.climbs?.up.some((u) => u.on === standDef(id).solid?.kind)).map((id) => standDef(id).realm))];

describe('what climbs', () => {
  it('has a sculpture among the kinds it would climb in several realms', () => {
    expect(realms).toEqual(expect.arrayContaining(['kn_yan', 'mountains', 'rlyeh', 'pale_lattice']));
  });

  it.each(realms)('%s: climbs nothing that was sculpted, and the things beside it as it did', (id) => {
    const kinds: ReadonlySet<string> = new Set(PLANTINGS[id]!.climbs!.up.map((u) => u.on).filter((k) => k !== 'tree' && k !== 'house'));
    const sculpted = (p: Pick<Prop, 'kind' | 'form'>): boolean => isStand(p.form) && kinds.has(p.kind);
    const all = chunksOf(id);
    const held = all.filter(([cx, cz]) => chunkContent(cx, cz).props.some(sculpted));
    expect(held.length).toBeGreaterThan(3);
    shown.of = sculpted as typeof shown.of;
    for (const [cx, cz] of held) expect(climbing(cx, cz), `${cx}, ${cz}`).toEqual([]);
    shown.of = ((p: Prop) => kinds.has(p.kind) && !isStand(p.form)) as typeof shown.of;
    expect(all.some(([cx, cz]) => climbing(cx, cz).length > 0)).toBe(true);
  });
});
