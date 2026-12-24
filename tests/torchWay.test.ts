/**
 * A torch hangs where a flame could (2026-12-23). They are set along the walls before a room's own builder has stood its cases, windows and pictures there, and step aside from those after
 * (render/torchWay.ts); one with nowhere to go stayed: a flame burned in the middle of the Waites' locked bookcase, others with no bracket to be seen before the great windows of the study and the
 * sculptor's studio, and three in the "limitless night" of Lilith's shrine.
 */
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadModels } from '../src/render/modelKit';
import { bracketOf } from '../src/render/sconces';
import { dungeonPieces } from '../src/render/siteMeshes';
import { eachPoint } from '../src/render/surfacePoints';
import type { LightSpot } from '../src/render/worldLights';
import { worldLayout, type Dungeon } from '../src/world/placements';

/** A dungeon built, its lights, and what it is made of by what laid it. */
function build(d: Dungeon): { lights: LightSpot[]; by: (who: string) => THREE.BufferGeometry[] } {
  const lights: LightSpot[] = [];
  const gen = dungeonPieces(d, lights);
  let made = gen.next();
  while (!made.done) made = gen.next();
  const all = [...(made.value as ReadonlyMap<string, THREE.BufferGeometry[]>).values()].flat();
  return { lights, by: (who) => all.filter((g) => g.userData.by === who) };
}

/** Whether any of `laid` has a point of its faces in the room a torch takes: a hand either way of it, from its bracket's foot to its flame's tip, and from a little off its wall out to before its cup. */
function beset(t: LightSpot, laid: readonly THREE.BufferGeometry[]): boolean {
  const [nx, nz] = bracketOf(t)!.out;
  const [ax, az, back, fore] = [0.12 * Math.abs(nz), 0.12 * Math.abs(nx), 0.33 - 0.08, 0.09]; // (its flame is a foot out from the wall: sconces.ts)
  const [xs, zs] = [[t.x - nx * back, t.x + nx * fore], [t.z - nz * back, t.z + nz * fore]];
  const box = [Math.min(...xs) - ax, t.y - 0.4, Math.min(...zs) - az, Math.max(...xs) + ax, t.y + 0.44, Math.max(...zs) + az] as const;
  return laid.some((g) => {
    if (!g.boundingBox) g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    if (min.x > box[3] || max.x < box[0] || min.y > box[4] || max.y < box[1] || min.z > box[5] || max.z < box[2]) return false;
    let met = false;
    eachPoint(g, 0.05, (at, n) => {
      for (let i = 0; i < n && !met; i += 3) met = [0, 1, 2].every((k) => at[i + k]! > box[k]! && at[i + k]! < box[k + 3]!);
      return met;
    }, [...box]);
    return met;
  });
}

describe('the torches of the dungeons', () => {
  beforeAll(async () => void (await loadModels()));
  const dungeons = worldLayout().dungeons.map((d) => [d.layout.def.id, d] as const);

  it.each(dungeons)('%s: none burns in what its room is furnished with, and each has its bracket', (_id, d) => {
    const { lights, by } = build(d);
    const torches = lights.filter((l) => l.kind === 'torch' && bracketOf(l));
    const roomOf = (t: LightSpot): string => d.layout.rooms.find((r) => Math.abs(t.x - r.x) < r.half && Math.abs(t.z - r.z) < r.half)?.def.id ?? '-';
    const own = by('own');
    expect(torches.filter((t) => beset(t, own)).map((t) => `${roomOf(t)} ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`)).toEqual([]);
    expect(by('torch').length).toBe(2 * torches.length);
  }, 60_000);

  it('none hangs in the avenues of night of Lilith\'s shrine, whose far wall is theirs from end to end', () => {
    const d = worldLayout().dungeons.find((x) => x.layout.def.id === 'red_hook_vaults')!;
    const r = d.layout.rooms.find((q) => q.def.id === 'shrine')!;
    const far = build(d).lights.filter((l) => l.kind === 'torch' && Math.abs(l.x - r.x) < r.half && l.z < r.z - r.half + 1.5 && l.z > r.z - r.half);
    expect(far).toEqual([]);
  });

  it('no room of a dungeon is left without a light by it', () => {
    for (const [id, d] of dungeons) if (/waite|munoz|akeley|sculptor|red_hook|^library/.test(id)) {
      const { lights } = build(d);
      for (const r of d.layout.rooms) if (['library', 'study', 'studio', 'shrine', 'plant', 'boiler', 'restricted'].includes(r.def.id)) expect(lights.filter((l) => l.power !== 0 && Math.abs(l.x - r.x) < r.half && Math.abs(l.z - r.z) < r.half).length, `${id}/${r.def.id}`).toBeGreaterThan(0);
    }
  });
});
