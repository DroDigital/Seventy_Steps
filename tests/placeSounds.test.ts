import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DUNGEON_VOICES, HALL_VOICES } from '../src/data/hallVoices';
import { ITEM_STIRS, MATTER_STIRS, ROOF_STIRS } from '../src/data/placeFurnishing';
import { PLACE_SETS, type PlaceSoundId } from '../src/data/placeSets';
import type { Matter, PlaceSpot, PlaceThing, PlaceZone, StageSound } from '../src/data/placeSound';
import { DUNGEON_SOUND, STAGE_SOUND } from '../src/data/places';
import { placeLoop, setOf } from '../src/data/samples';
import { arenaSites, dungeonSites } from '../src/render/audio/placeSites';
import { worldLayout } from '../src/world/placements';

const DIR = 'public/audio/places';
const world = worldLayout();
const SETS = PLACE_SETS as Record<string, Record<string, { takes: number; gain: number; loop?: readonly [number, number] }>>;
const ids = Object.entries(SETS).flatMap(([who, sets]) => Object.keys(sets).map((what) => `${who}/${what}` as PlaceSoundId));
const isLoop = (id: PlaceSoundId): boolean => !!SETS[id.split('/')[0]!]![id.split('/')[1]!]!.loop;

const zones = Object.entries(DUNGEON_SOUND).flatMap(([id, zs]) => zs.map((z, i) => ({ where: `${id}#${i}`, z })));
const stages = Object.entries(STAGE_SOUND).map(([id, s]) => ({ where: id, s }));
const held = (t: PlaceThing): boolean => !t.every && !t.beat;

/** Everything a place's tables play, and whether each is held. */
function heardIn(p: PlaceZone | StageSound): { id: PlaceSoundId; loop: boolean }[] {
  const out: { id: PlaceSoundId; loop: boolean }[] = [{ id: p.bed.id, loop: true }];
  for (const t of p.things ?? []) out.push({ id: t.id, loop: held(t) });
  for (const s of p.spots ?? []) out.push({ id: s.id, loop: false });
  if ('haunts' in p) for (const h of p.haunts ?? []) out.push({ id: h.id, loop: false });
  if ('shown' in p) for (const id of p.shown ?? []) out.push({ id, loop: false });
  if ('wake' in p) {
    out.push({ id: p.roused.id, loop: true }, { id: p.wake, loop: false }, { id: p.end, loop: false });
    for (const s of p.seen ?? []) out.push({ id: s.id, loop: false });
  }
  for (const m of [p.matter, 'also' in p ? p.also : undefined]) if (m) out.push({ id: `shared/shake_${m as Matter}`, loop: false });
  return out;
}
const all = [...zones.map(({ where, z }) => ({ where, p: z as PlaceZone | StageSound })), ...stages.map(({ where, s }) => ({ where, p: s as PlaceZone | StageSound }))];

describe('every dungeon, hall and arena has a sound of its own (2026-12-28: docs/PLACE_SOUND.md)', () => {
  it('every dungeon of the world is heard, every room of it in one zone', () => {
    for (const d of world.dungeons) {
      const defs = DUNGEON_SOUND[d.layout.def.id];
      expect(defs?.length, d.layout.def.id).toBeGreaterThan(0);
      const there = new Set(d.layout.rooms.map((r) => r.def.id));
      const named = defs!.flatMap((z) => z.rooms ?? []);
      for (const r of named) expect(there.has(r), `${d.layout.def.id} has no room ${r}`).toBe(true);
      expect(new Set(named).size, `${d.layout.def.id}: a room is in two zones`).toBe(named.length);
      expect(defs!.filter((z) => !z.rooms).length, `${d.layout.def.id}: more than one zone takes the rest`).toBeLessThanOrEqual(1);
      const sites = dungeonSites(d.layout)!;
      for (const r of d.layout.rooms) expect(sites.zoneOf(r) ?? sites.stageOf(r), `${d.layout.def.id}/${r.def.id} is silent`).toBeTruthy();
    }
    for (const id of Object.keys(DUNGEON_SOUND)) expect(world.dungeons.some((d) => d.layout.def.id === id), `${id} is no dungeon`).toBe(true);
  });

  it("every horror's hall and every open arena is a stage of its own", () => {
    for (const d of world.dungeons) for (const r of d.layout.rooms) if (r.def.boss?.length) expect(dungeonSites(d.layout)!.stageOf(r), `${d.layout.def.id}/${r.def.id}`).toBeTruthy();
    for (const a of world.arenas) expect(arenaSites().some((s) => a.bosses.includes(s.id)), a.bosses.join()).toBe(true);
    const lives = new Set([...world.arenas.flatMap((a) => a.bosses), ...world.dungeons.flatMap((d) => d.layout.rooms.flatMap((r) => r.def.boss ?? []))]);
    for (const { where } of stages) expect(lives.has(where), `${where} has no hall and no arena`).toBe(true);
  });

  it('no two of them share their air, and no two halls or arenas their second air, their waking or their end', () => {
    for (const pick of [(p: PlaceZone | StageSound) => p.bed.id, ...(['roused', 'wake', 'end'] as const).map((k) => (p: PlaceZone | StageSound) => ('wake' in p ? (k === 'roused' ? p.roused.id : p[k]) : undefined))]) {
      const seen = new Map<string, string>();
      for (const { where, p } of all) {
        const id = pick(p);
        if (!id) continue;
        const own = where.split('#')[0]!;
        expect(seen.get(id) ?? own, `${where} sounds as ${seen.get(id)}: ${id}`).toBe(own);
        seen.set(id, own);
      }
    }
  });

  it('what is held is a loop and what is struck is not, every id is recorded, and every recording is played somewhere', () => {
    const used = new Set<string>();
    for (const { where, p } of all) {
      for (const { id, loop } of heardIn(p)) {
        expect(ids, `${where}: ${id}`).toContain(id);
        expect(isLoop(id), `${where}: ${id} is ${loop ? 'held but no loop' : 'a loop but struck'}`).toBe(loop);
        used.add(id);
      }
    }
    for (const s of [...Object.values(ITEM_STIRS), ...Object.values(ROOF_STIRS), ...Object.values(MATTER_STIRS)]) used.add(s.id); // (what stands along the walls: tests/furnishing.test.ts)
    expect(ids.filter((id) => !used.has(id))).toEqual([]);
  });

  it('everything placed stands somewhere: a piece really laid there, a room really built', () => {
    for (const d of world.dungeons) {
      const sites = dungeonSites(d.layout)!;
      for (const z of sites.zones) for (const t of z.sound.things ?? []) expect(z.things.some((s) => s.thing === t), `${z.key}: ${t.id} has no place`).toBe(true);
      for (const s of sites.stages) for (const t of s.sound.things ?? []) expect(s.things.some((x) => x.thing === t), `${s.id}: ${t.id} has no place`).toBe(true);
      for (const x of [...sites.zones.flatMap((z) => z.things), ...sites.stages.flatMap((s) => s.things)]) {
        const { x0, x1, z0, z1 } = d.layout.rect;
        expect(x.at.x > x0 - 6 && x.at.x < x1 + 6 && x.at.z > z0 - 6 && x.at.z < z1 + 6, `${x.key} (${x.thing.id}) stands outside its dungeon`).toBe(true);
      }
    }
    for (const s of arenaSites()) {
      for (const t of s.sound.things ?? []) expect(s.things.some((x) => x.thing === t), `${s.id}: ${t.id} has no place`).toBe(true);
      for (const x of s.things) expect(Math.hypot(x.at.x - s.x, x.at.z - s.z), `${x.key} (${x.thing.id})`).toBeLessThan(s.radius + 60);
    }
  });

  it('nothing nags: what comes now and then keeps its distance in time, and no voice of the dark comes twice in ten seconds', () => {
    const turns: [string, PlaceThing | PlaceSpot][] = all.flatMap(({ where, p }) => [...(p.things ?? []).filter((t) => t.every), ...(p.spots ?? [])].map((t) => [where, t] as [string, PlaceThing | PlaceSpot]));
    for (const [where, t] of turns) {
      expect(t.every![0], `${where}: ${t.id}`).toBeGreaterThanOrEqual('at' in t ? 1.5 : 10);
      expect(t.every![1], `${where}: ${t.id}`).toBeGreaterThan(t.every![0] * 1.4); // (never on a beat it was not given)
      if (t.pitch) expect(t.pitch[0] >= 0.4 && t.pitch[0] <= t.pitch[1] && t.pitch[1] <= 1.6, `${where}: ${t.id}`).toBe(true);
    }
    for (const { where, z } of zones) for (const h of z.haunts ?? []) expect(h.every[0], `${where}: ${h.id}`).toBeGreaterThanOrEqual(45); // (the Witch House's rats the oftenest, as its tale has them)
  });

  it('every place has its own answer to a sound, or takes its rooms as they are; each named is one of the world', () => {
    for (const id of Object.keys(HALL_VOICES)) expect(STAGE_SOUND[id], id).toBeDefined();
    for (const id of Object.keys(STAGE_SOUND)) expect(HALL_VOICES[id], id).toBeDefined();
    for (const id of Object.keys(DUNGEON_VOICES)) expect(DUNGEON_SOUND[id], id).toBeDefined();
  });
});

describe('their recordings (public/audio/places, tools/place_sounds.py)', () => {
  const named = Object.entries(SETS).flatMap(([who, sets]) => Object.entries(sets).flatMap(([what, s]) => Array.from({ length: s.takes }, (_, k) => `${who}/${what}${k + 1}`)));

  it('each is there and holds sound, credited with what was asked for, and no other', () => {
    const there = readdirSync(DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) => readdirSync(`${DIR}/${d.name}`).map((f) => `${d.name}/${f.replace(/\.mp3$/, '')}`));
    expect([...there].sort()).toEqual([...named].sort());
    for (const f of there) expect(statSync(`${DIR}/${f}.mp3`).size, f).toBeGreaterThan(1024);
    const credits = readFileSync(`${DIR}/CREDITS.md`, 'utf8');
    const rows = [...credits.matchAll(/^\| `places\/([^`]+)\.mp3` \| ElevenLabs sound effects [^|]* \| [^|]{20,} \| \d{4}-\d{2}-\d{2} \|/gm)].map((m) => m[1]!);
    expect([...rows].sort()).toEqual([...named].sort());
  });

  it('each is at a sane level, a loop turns within itself, and a tread has takes enough not to be known again', () => {
    for (const id of ids) {
      const s = SETS[id.split('/')[0]!]![id.split('/')[1]!]!;
      expect(s.gain > 0 && s.gain <= 1.5, id).toBe(true);
      if (s.loop) {
        expect(s.loop[1] - s.loop[0], id).toBeGreaterThan(3);
        expect(placeLoop(id).file, id).toBe(`places/${id}1`);
        expect(existsSync(`public/audio/${placeLoop(id).file}.mp3`), id).toBe(true);
      } else expect(setOf(id).files.length, id).toBe(s.takes);
    }
    for (const { where, z } of zones) for (const h of z.haunts ?? []) if (h.steps) expect(setOf(h.id).files.length, `${where}: ${h.id}`).toBeGreaterThanOrEqual(3);
  });
});
