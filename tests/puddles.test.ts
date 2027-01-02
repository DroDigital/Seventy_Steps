/** Standing water on the ground (2026-12-31; docs/RAIN.md): where it stands, by which ground, and that only an open sheet of it moves. The shader's own answer: tests/rainWebGL.test.ts. */
import { describe, expect, it } from 'vitest';
import { PUDDLE } from '../src/data/rainTuning';
import { MATERIAL } from '../src/data/fxTuning';
import { REGION_LAYOUTS } from '../src/data/regionFeatures';
import { REGIONS, type RegionDef } from '../src/data/regions';
import { SAMPLE_SETS } from '../src/data/samples';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import { WEATHER } from '../src/data/tuning';
import { CLIFF_HOLDS, HOLDS, type Holds } from '../src/data/underfoot';
import { skinOf } from '../src/data/weatherSkins';
import { createFoley } from '../src/render/audio/foley';
import type { Sampler } from '../src/render/audio/sampler';
import { groundCover } from '../src/render/groundCover';
import { CLIFF_FACE, laidFace, landFaceOf, pairOf, patchFaceOf, roadFaceOf, strandFace } from '../src/render/groundFaces';
import { localStone } from '../src/render/localStone';
import { WORLD_FRAG } from '../src/render/shaders/world';
import type { TextureKind } from '../src/render/textures';
import { wetness } from '../src/render/wetness';
import { createWorldGame } from '../src/systems/game';
import { chunkContent } from '../src/world/chunks';
import { coastOf } from '../src/world/coast';
import { drawnAt, type GroundKind } from '../src/world/groundKind';
import { worldLayout } from '../src/world/placements';
import { basinAt, holdAt, holdOf, puddleLevel, puddleUnder, soakedAt, uprightAt } from '../src/world/puddles';
import { cellHash } from '../src/world/shaderNoise';
import { inDungeon } from '../src/world/terrain';
import { chunkOf, realmAt, regionRect } from '../src/world/worldMap';

/** The share of a field of places that lies under one sheet of water, and under any. */
function shares(wet: number, hold: number, up = 1): { sheet: number; any: number } {
  let [sheet, any, n] = [0, 0, 0];
  for (let x = -300; x < 300; x += 3.7) {
    for (let z = -300; z < 300; z += 3.7) {
      const level = puddleLevel(x, z, wet, hold, up);
      if (level > PUDDLE.open[1]) sheet++;
      if (level > 0) any++;
      n++;
    }
  }
  return { sheet: sheet / n, any: any / n };
}

describe('where the rain stands', () => {
  it('is in the hollows of level ground: a part of the paving, less of what drinks it, none of sand or snow', () => {
    const paving = shares(1, holdOf('road'));
    expect(paving.any).toBeGreaterThan(0.08);
    expect(paving.any).toBeLessThan(0.4);
    expect(paving.sheet).toBeGreaterThan(0.02); // (real pools, not wet joints alone)
    const turf = shares(1, holdOf('grass'));
    expect(turf.any).toBeGreaterThan(0.005);
    expect(turf.any).toBeLessThan(paving.any * 0.7);
    for (const kind of ['sand', 'snow'] as GroundKind[]) expect(holdOf(kind), kind).toBe(0);
    expect(shares(1, 0).any).toBe(0);
  });

  it('is nowhere on a slope, and sinks away as the ground dries, the last of it before the ground is dry', () => {
    expect(shares(1, 1, PUDDLE.steep[0] - 1e-6).any).toBe(0);
    expect(shares(1, 1, 0.99).any).toBeLessThan(shares(1, 1).any);
    const drying = [1, 0.7, 0.4, 0.2, 0.05, 0].map((wet) => shares(wet, 1).any);
    for (let i = 1; i < drying.length; i++) expect(drying[i]!).toBeLessThanOrEqual(drying[i - 1]!);
    expect(drying[1]).toBeGreaterThan(0);
    expect(drying[5]).toBe(0);
  });

  it('knows how level the land lies: a floor stands upright, a bank does not', () => {
    expect(uprightAt(() => 3, 5, 5)).toBe(1);
    expect(uprightAt((x) => x * 0.05, 5, 5)).toBeCloseTo(1 / Math.hypot(1, 0.05), 6);
    expect(uprightAt((x) => x * 0.4, 5, 5)).toBeLessThan(PUDDLE.steep[0]);
  });

  it('is found under a boot where the picture shows it, on soaked ground alone', () => {
    const g = createWorldGame();
    const found: { x: number; z: number }[] = [];
    for (let x = -120; x < 120 && found.length < 30; x += 1.9) {
      for (let z = 60; z < 300 && found.length < 30; z += 1.9) {
        const y = g.world.ground(x, z);
        if (puddleUnder(g, x, y, z, 1) > 0.99) found.push({ x, z });
      }
    }
    expect(found.length).toBeGreaterThan(5);
    for (const { x, z } of found) {
      const y = g.world.ground(x, z);
      expect(holdAt(g, x, y, z)).toBeGreaterThan(0);
      expect(uprightAt((a, b) => g.world.ground(a, b), x, z)).toBeGreaterThanOrEqual(PUDDLE.steep[0]);
      expect(basinAt(x, z)).toBeGreaterThan(PUDDLE.from - PUDDLE.wet);
      if (!Object.keys(MATERIAL.soak).length) expect(puddleUnder(g, x, y, z, 0)).toBe(0);
    }
  });

  it('is laid out by whole numbers: the same cell gives the same share, evenly between 0 and 1', () => {
    const all = Array.from({ length: 4000 }, (_, i) => cellHash(i % 63 - 31, Math.floor(i / 63) - 31));
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...all)).toBeLessThan(1);
    expect(all.reduce((a, b) => a + b) / all.length).toBeCloseTo(0.5, 1);
    expect(new Set(all).size).toBeGreaterThan(3990);
    expect(cellHash(-4, 9, 2)).toBe(cellHash(-4, 9, 2));
    expect(cellHash(-4, 9, 2)).not.toBe(cellHash(-4, 9, 3));
  });
});

/** How much of it the shader is told a ground holds (`uReliefSlot`, its last). */
const poolOf = (face: TextureKind): number => (SURFACE_RELIEF.kinds as Record<string, { pool?: number }>)[face]?.pool ?? 0;
/** What each of a realm's grounds is drawn with. */
function facesOf(r: Pick<RegionDef, 'id' | 'biome'>): Partial<Record<keyof Holds, TextureKind>> {
  const [first, second] = pairOf(patchFaceOf(r));
  const road = REGION_LAYOUTS[r.id]?.road;
  return { land: landFaceOf(r), ...(first && { first }), ...(second && { second }), ...(road && { road: roadFaceOf(r.id, road) }), strand: strandFace(r.id, coastOf(r.id).beach) };
}

describe('the puddle that is stepped in', () => { // (2027-01-02: it was asked of a ground's name; the boot splashed on dry setts, and was not heard in the pools of Innsmouth's shells)
  const g = createWorldGame();

  it('is the one that is drawn: each of a realm\'s grounds holds what the ground that is drawn there holds', () => {
    for (const r of REGIONS) {
      expect(HOLDS[r.id], r.id).toBeDefined();
      const row = HOLDS[r.id]!;
      const faces = facesOf(r);
      for (const face of ['land', 'first', 'second', 'strand'] as const) expect(row[face], `${r.id}: ${face}, drawn with ${faces[face]}`).toBe(faces[face] && poolOf(faces[face]!));
      if (faces.road) expect(row.road ?? holdOf(REGION_LAYOUTS[r.id]!.road === 'snow' ? 'snow' : 'road'), `${r.id}: its roads, drawn with ${faces.road}`).toBe(poolOf(faces.road));
      else expect(row.road, r.id).toBeUndefined();
    }
    expect(CLIFF_HOLDS).toBe(poolOf(CLIFF_FACE));
  });

  it('and so does the edge of the demo\'s land', () => { // (which the whole game has not: data/regions.ts EDGE. Its ground is its own and the same in both)
    for (const id of Object.keys(HOLDS).filter((k) => !REGIONS.some((r) => r.id === k))) {
      const r = { id, biome: { texture: 'grass' } } as RegionDef;
      const [first, second] = pairOf(patchFaceOf(r));
      const row = HOLDS[id]!;
      expect([row.land, row.first, row.second, row.strand], id).toEqual([landFaceOf(r), first, second, strandFace(id, 'mud')].map((k) => k && poolOf(k)));
      expect(row.road ?? holdOf('road'), id).toBe(poolOf(roadFaceOf(id, 'cobble')));
    }
  });

  it.each(REGIONS.map((r) => r.id).filter((id) => id !== 'slumber_stairs'))('%s: and every place of the land answers by it, whatever a foot calls the ground', (id) => {
    const r = REGIONS.find((q) => q.id === id)!;
    const faces = facesOf(r);
    const rect = regionRect(r);
    const met = new Map<string, number>();
    const ask = (x: number, z: number): void => {
      const y = g.world.ground(x, z);
      const { kind, of, laid } = drawnAt(g, x, y, z);
      if (kind === 'water') return expect(holdAt(g, x, y, z)).toBe(0);
      if (laid) return expect(holdAt(g, x, y, z), `${laid} at ${x}, ${z}`).toBe(poolOf(laidFace(laid as TextureKind)));
      if (!of) return;
      const f = facesOf(REGIONS.find((q) => q.id === of.realm)!);
      if (of.realm === id) met.set(of.face, (met.get(of.face) ?? 0) + 1);
      expect(holdAt(g, x, y, z), `${of.realm} ${of.face} at ${x}, ${z}`).toBe(poolOf(of.face === 'cliff' ? CLIFF_FACE : f[of.face]!));
    };
    for (let x = rect.x0 - 60; x < rect.x1 + 60; x += 13.7) for (let z = rect.z0 - 60; z < rect.z1 + 60; z += 13.7) ask(x, z);
    for (let cx = chunkOf(rect.x0); cx < chunkOf(rect.x1); cx++) for (let cz = chunkOf(rect.z0); cz < chunkOf(rect.z1); cz++) for (const s of chunkContent(cx, cz).roads) ask((s.a.x + s.b.x) / 2, (s.a.z + s.b.z) / 2);
    for (const face of Object.keys(faces)) if (face !== 'strand' || id === 'innsmouth') expect(met.get(face) ?? 0, `${face} is met`).toBeGreaterThan(0); // (most realms have no beach on the land's side of their border, or none)
  });

  it('a court\'s floor holds as the land where a road crosses it, for there it is drawn as no more than a colour of it', () => {
    let crossed = 0;
    for (const a of worldLayout().arenas) {
      if (!a.ground || !chunkContent(chunkOf(a.x), chunkOf(a.z)).roads.length) continue;
      for (let k = 0; k < 24; k++) {
        const [x, z] = [a.x + Math.cos(k) * 0.3 * k, a.z + Math.sin(k) * 0.3 * k];
        const y = g.world.ground(x, z);
        const { kind, of, laid } = drawnAt(g, x, y, z);
        if (kind === 'water' || !chunkContent(chunkOf(x), chunkOf(z)).roads.length || inDungeon(x, z)) continue;
        expect(laid, a.bosses[0]).not.toBe(a.ground.texture);
        if (of && of.face !== 'road') crossed++;
      }
    }
    expect(crossed).toBeGreaterThan(20);
  });

  it('and a court holds as the stone it is paved with, wherever it is ever wet', () => { // (render/localStone.ts: some have one of their own, of another name than their ground's)
    const met = new Set<string>();
    for (const a of worldLayout().arenas) {
      const id = realmAt(a.x, a.z)?.id ?? '';
      const falls = WEATHER.regions[id];
      if (!a.ground || !(MATERIAL.soak[id] || (skinOf(id).wet > 0 && (falls?.rain || falls?.storm)))) continue;
      const paved = localStone(id, a.x, a.z).floor ?? laidFace(a.ground.texture as TextureKind);
      for (let k = 0; k < 24; k++) {
        const [x, z] = [a.x + Math.cos(k) * 0.3 * k, a.z + Math.sin(k) * 0.3 * k];
        const y = g.world.ground(x, z);
        if (drawnAt(g, x, y, z).laid !== a.ground.texture) continue;
        met.add(id);
        expect(holdAt(g, x, y, z), `${a.bosses[0]}: ${paved}`).toBe(poolOf(paved));
      }
    }
    expect([...met]).toEqual(expect.arrayContaining(['arkham', 'dunwich', 'innsmouth', 'providence', 'rlyeh']));
  });

  it('stands with no rain where the land is never dry, and in no room under it', () => {
    const rect = regionRect(REGIONS.find((r) => r.id === 'rlyeh')!);
    let deep = 0;
    for (let x = rect.x0 + 20; x < rect.x1; x += 7.3) for (let z = rect.z0 + 20; z < rect.z1; z += 7.3) if (puddleUnder(g, x, g.world.ground(x, z), z, 0) > 0.9) deep++;
    expect(deep).toBeGreaterThan(10);
    const rooms = worldLayout().dungeons.flatMap(({ layout }) => layout.rooms).filter((r) => realmAt(r.x, r.z)?.id === 'rlyeh');
    expect(rooms.length).toBeGreaterThan(0);
    for (const r of rooms) expect(soakedAt(r.x, r.z, 0)).toBe(0);
  });
});

describe('the sound of it', () => {
  it('is heard at every stride through a puddle that is seen, with no rain in R\'lyeh too, and not beside it', () => { // (2027-01-02)
    const g = createWorldGame();
    const rect = regionRect(REGIONS.find((r) => r.id === 'rlyeh')!);
    const about = (x: number, z: number): number[] => Array.from({ length: 8 }, (_, k) => [x + 0.4 * Math.cos((k * Math.PI) / 4), z + 0.4 * Math.sin((k * Math.PI) / 4)] as const).map(([a, b]) => puddleUnder(g, a, g.world.ground(a, b), b, 0));
    const find = (ok: (deep: number) => boolean): { x: number; z: number } => {
      for (let x = rect.x0 + 40; x < rect.x1 - 40; x += 2.3) for (let z = rect.z0 + 40; z < rect.z1 - 40; z += 2.3) if (g.world.ground(x, z) > 2 && !inDungeon(x, z) && about(x, z).every(ok)) return { x, z };
      throw new Error('no such place');
    };
    const splashes = ({ x, z }: { x: number; z: number }): number => {
      let n = 0;
      const sampler: Sampler = { load: async () => undefined, buffer: () => null, settled: () => true, forget: () => undefined, play: (set) => ((n += set === SAMPLE_SETS.stepWater ? 1 : 0), true) };
      const foley = createFoley(g, sampler, () => true);
      const tr = g.ecs.c.transform.get(g.player.id)!;
      for (let i = 0; i < 600; i++) {
        tr.prev = { ...tr.pos };
        tr.pos = { x: x + 0.4 * Math.cos(i / 12), y: g.world.ground(x, z), z: z + 0.4 * Math.sin(i / 12) };
        foley.update(1 + i / 60, () => ({ gain: 1, pan: 0 }));
      }
      return n;
    };
    wetness.value = 0;
    expect(splashes(find((deep) => deep > 0.95))).toBeGreaterThan(5);
    expect(splashes(find((deep) => deep === 0))).toBe(0);
  });
});

describe('what moves on it', () => {
  it('moves on one sheet of water, never in a joint between stones or over merely soaked ground', () => {
    const from = WORLD_FRAG.indexOf('if (sheet > 0.01) {');
    expect(from).toBeGreaterThan(0);
    const calls = [...WORLD_FRAG.matchAll(/(?<!vec2 )\b(puddleFace|footRings)\(/g)].map((m) => m.index!);
    expect(calls).toHaveLength(2); // (each asked for once, both within the sheet)
    for (const at of calls) {
      expect(at).toBeGreaterThan(from);
      expect(at - from).toBeLessThan(400);
    }
  });
});

describe('the grass in it', () => {
  it('is marked to go under on level ground, and never on a bank', () => {
    let [level, marked, steep] = [0, 0, 0];
    for (let cz = 1; cz < 7; cz++) {
      const [cx, c] = [-3, chunkContent(-3, cz)];
      if (!c.region) continue;
      const leaf = groundCover(cx, cz, { ...c.region, id: 'd_edge' }, c.roads, c.props).foliage; // (as a land of the same ground that no realm's planting covers, as the edge of the demo's is: what grows in the hub is planted since 2027-01-01)
      const [sway, at] = [leaf?.getAttribute('aSway'), leaf?.getAttribute('position')];
      if (!sway || !at) continue;
      const g = createWorldGame();
      for (let i = 0; i < sway.count; i++) {
        if (sway.getX(i) >= 0) continue;
        marked++;
        // (a blade's corner is within a pace of its foot)
        const up = uprightAt((a, b) => g.world.ground(a, b), at.getX(i), at.getZ(i));
        if (up > PUDDLE.steep[0]) level++;
        else steep++;
      }
    }
    expect(marked).toBeGreaterThan(50);
    expect(steep).toBeLessThan(marked * 0.05);
    expect(level).toBeGreaterThan(0);
  });
});
