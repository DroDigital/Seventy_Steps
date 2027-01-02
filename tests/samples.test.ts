import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { ENTITIES } from '../src/data/registry';
import { KIT_AMBIENCE, DUNGEON_ACCENTS } from '../src/data/dungeonAmbience';
import { WATER_BED } from '../src/data/journeySounds';
import { ROOM_SOUNDS } from '../src/data/roomSounds';
import { AMBIENCE, BED_MANNER, DUNGEON_AMBIENCE, PLANNED_SETS, effectBedOf, EFFECT_BEDS, SAMPLE_SETS, STINGER_SAMPLES, VOICE_ALERTS, VOICE_SAMPLES, type Ambience } from '../src/data/samples';
import { WORLD } from '../src/data/tuning';
import { voiceIdOf } from '../src/data/voices';
import { CREATURE_SETS } from '../src/data/creatureSets';
import { nextSpot } from '../src/render/audio/ambience';
import { reached, strideAt, surfaceAt } from '../src/render/audio/foley';
import { RAIN_BEDS } from '../src/render/audio/weatherBed';
import { LEAF_SOUND } from '../src/data/windTuning';
import { dullness } from '../src/render/audio/cues';
import { pickTake, setFiles } from '../src/render/audio/sampler';
import { createGame, createWorldGame } from '../src/systems/game';
import { ENGINE_LOOPS, RIDE_LOOPS } from '../src/data/rideTuning';
import { OIL_SOUNDS } from '../src/data/lanternSounds';
import { chunkContent } from '../src/world/chunks';
import { worldLayout } from '../src/world/placements';
import { chunkOf } from '../src/world/worldMap';

const RIDE_BEDS = [...Object.values(RIDE_LOOPS.wood), ...Object.values(RIDE_LOOPS.tyre), RIDE_LOOPS.brush, ...ENGINE_LOOPS.files.map(([f]) => f)];
const AUDIO = 'public/audio';
const files = (dir: string): string[] => readdirSync(`${AUDIO}/${dir}`).map((f) => `${dir}/${f.replace(/\.mp3$/, '')}`);
const places: Partial<Ambience>[] = [...Object.values(AMBIENCE), ...Object.values(DUNGEON_AMBIENCE), ...Object.values(KIT_AMBIENCE), ...Object.values(DUNGEON_ACCENTS)]; // (round 124: the dungeons' own, and their tales')
const beds = [...places.flatMap((a) => (a.beds ?? []).filter(([f]) => !effectBedOf(f)).map(([f]) => `amb/${f}`)), ...Object.values(RAIN_BEDS), ...Object.values(LEAF_SOUND.beds), ...RIDE_BEDS.map((f) => `amb/${f}`), WATER_BED.file, ...Object.values(OIL_SOUNDS).flatMap(({ burns }) => (burns && 'loop' in burns ? [burns.loop] : []))]; // (the water between two places: 2026-12-30; the rain's are the weather bed's: round 59; the trees' the leaf bed's: round 126; the made ones are drawn in code: round 124; the wheels' and the engine's the ride's: 2026-12-23)

describe('the recorded sounds (data/samples.ts, public/audio)', () => {
  it('every file a set or a bed names is there, and every file there is named', () => {
    const named = new Set([...setFiles([...Object.values(SAMPLE_SETS), ...Object.values(PLANNED_SETS)]), ...beds]);
    for (const f of named) expect(existsSync(`${AUDIO}/${f}.mp3`), f).toBe(true); // (those of audio/made: tests/effects.test.ts)
    for (const f of [...files('sfx'), ...files('amb')]) expect(named.has(f), `${f} is played by nothing`).toBe(true);
  });

  it('every file is credited (found on Freesound or OpenGameArt), and every one is public domain (CC0), made with Suno Sounds on a paid plan or made with ElevenLabs sound effects (a boss\'s own, 2026-12-19: docs/ASSETS.md)', () => {
    const credits = readFileSync(`${AUDIO}/CREDITS.md`, 'utf8');
    const rows = new Map([...credits.matchAll(/^\| `([^`]+)\.mp3` \| \[[^\]]+\]\((https:\/\/(?:freesound\.org\/people\/[^/]+\/sounds\/\d+\/|opengameart\.org\/content\/[^)]+))\) \| ([^|]+) \| ([^|]+) \|/gm)].map((m) => [m[1], m[4].trim()]));
    const suno = new Map([...credits.matchAll(/^\| `([^`]+)\.mp3` \| Suno Sounds \| ([^|]+) \| (\d{4}-\d{2}-\d{2}) \| ([^|]+) \|/gm)].map((m) => [m[1], m[4].trim()])); // made, not found: a row says the day and the plan
    const eleven = new Set([...credits.matchAll(/^\| `([^`]+)\.mp3` \| ElevenLabs (?:sound effects|voice design|music) [^|]* \| [^|]{20,} \| \d{4}-\d{2}-\d{2} \|/gm)].map((m) => m[1])); // made, not found: a row says its prompt and the day (and whoever prays or sings behind a door is a voice: 2027-01-02)
    for (const f of [...files('sfx'), ...files('amb')]) expect(rows.get(f) ?? (suno.has(f) && /Pro|Premier/.test(suno.get(f)!) ? 'Suno' : eleven.has(f) ? 'ElevenLabs' : undefined), f).toMatch(/^(CC0|Suno|ElevenLabs)$/);
  });

  it("every creature's own recording is there, credited with what was asked for, and no other (2026-12-25: public/audio/foes, tools/creature_sounds.py)", () => {
    const named = Object.entries(CREATURE_SETS).flatMap(([who, sets]) => Object.entries(sets).flatMap(([what, s]) => Array.from({ length: s.takes }, (_, k) => `foes/${who}/${what}${k + 1}`)));
    const there = readdirSync(`${AUDIO}/foes`, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) => files(`foes/${d.name}`));
    expect([...there].sort()).toEqual([...named].sort());
    const credits = readFileSync(`${AUDIO}/foes/CREDITS.md`, 'utf8');
    const rows = new Set([...credits.matchAll(/^\| `([^`]+)\.mp3` \| ElevenLabs sound effects [^|]* \| [^|]{20,} \| \d{4}-\d{2}-\d{2} \|/gm)].map((m) => m[1]));
    expect([...rows].sort()).toEqual([...named].sort());
    for (const f of there) expect(statSync(`${AUDIO}/${f}.mp3`).size, f).toBeGreaterThan(1024);
  });

  it('every recording is there and holds sound (no ceiling on their sizes since 2026-12-19: docs/DECISIONS.md, "No ceilings on quality")', () => {
    for (const f of [...files('sfx'), ...files('amb')]) expect(statSync(`${AUDIO}/${f}.mp3`).size, f).toBeGreaterThan(1024);
  });

  it('every bed that is a held effect is played somewhere, breathes, and a bed that has only its name is none (they were made in code: round 124)', () => {
    const named = places.flatMap((a) => (a.beds ?? []).map(([f]) => f)).filter((f) => f.startsWith('gen_'));
    expect(new Set(named)).toEqual(new Set(Object.keys(EFFECT_BEDS)));
    for (const f of named) expect(BED_MANNER[f], f).toBeDefined();
    expect([effectBedOf('still'), effectBedOf('gen_nothing'), effectBedOf('cave')]).toEqual([null, null, null]);
  });

  it('every region, the arena and a dungeon have their ambience; every set is sane', () => {
    for (const id of [...REGIONS.map((r) => r.id), 'arena']) expect(AMBIENCE[id]?.beds.length, id).toBeGreaterThan(0);
    for (const a of places) {
      for (const [file, gain] of a.beds ?? []) expect(gain > 0 && gain <= 1, file).toBe(true);
      for (const s of a.spots ?? []) {
        expect(!!s.set !== !!s.recipe, `${s.set ?? s.recipe}: a recording or a recipe`).toBe(true); // (round 124: a spot may be a recipe)
        expect(s.set ? SAMPLE_SETS[s.set] : ROOM_SOUNDS[s.recipe!], s.set ?? s.recipe).toBeDefined();
        expect(s.every[0] > 5 && s.every[0] <= s.every[1], s.set ?? s.recipe).toBe(true);
        if (s.gain !== undefined) expect(s.gain > 0 && s.gain <= 2, s.set ?? s.recipe).toBe(true);
      }
    }
    for (const [id, s] of Object.entries(SAMPLE_SETS)) {
      expect(s.files.length, id).toBeGreaterThan(0);
      expect(s.gain > 0 && s.gain <= 1, id).toBe(true);
      if (s.pitch) expect(s.pitch[0] > 0.4 && s.pitch[0] <= s.pitch[1] && s.pitch[1] < 1.6, id).toBe(true);
    }
    for (const [, beneath] of Object.values(STINGER_SAMPLES)) expect(beneath >= 0 && beneath <= 1).toBe(true);
  });

  it('the commonest creatures speak with recordings: every tier default, Deep Ones, ghouls, Mi-Go, hounds', () => {
    for (const id of ['growl', 'bellow', 'murmur', 'abyss', 'croak', 'meep', 'buzz', 'bay'] as const) expect(VOICE_SAMPLES[id], id).toBeDefined();
    expect(VOICE_ALERTS.growl).toBe('snarl');
    const voiced = ENTITIES.map((d) => voiceIdOf(d)).filter((v) => v !== null);
    expect(voiced.filter((v) => VOICE_SAMPLES[v]).length / voiced.length).toBeGreaterThan(0.8);
  });
});

describe('playing them (render/audio)', () => {
  it('never plays the same take twice running, when there is another', () => {
    const takes = ['a', 'b', 'c'];
    let last: string | undefined;
    for (let k = 0; k < 200; k++) {
      const t = pickTake(takes, last, Math.random)!;
      expect(t).not.toBe(last);
      last = t;
    }
    expect(pickTake(['a'], 'a', Math.random)).toBe('a');
    expect(pickTake([], undefined, Math.random)).toBeUndefined();
  });

  it('strides lengthen with pace; a moment is reached once; spots come within their interval; far sounds are dull', () => {
    expect(strideAt(1)).toBeCloseTo(0.66, 1); // (2026-11-28: the ground the drawn legs cover between two heel strikes, render/stridePhase.ts)
    expect(strideAt(4.2)).toBeCloseTo(1.4, 1); // (2026-12-22: his gaits' own strides, tools/player/clips/gaits.py)
    expect(strideAt(6.4)).toBeCloseTo(1.86, 1);
    expect(strideAt(4)).toBeGreaterThan(strideAt(2));
    expect(reached(5, 6, 3)).toBe(true);
    expect(reached(5, 6, 5)).toBe(false);
    expect(reached(5, 5, null)).toBe(true);
    expect(reached(5, 4, null)).toBe(false);
    const s = { set: 'owl' as const, every: [10, 20] as const };
    for (const r of [0, 0.5, 1]) expect(nextSpot(s, 100, () => r)).toBe(100 + 10 + 10 * r);
    expect(dullness(1)).toBe(20000);
    expect(dullness(0.1)).toBeLessThan(dullness(0.5));
  });

  it('footsteps know the ground: the arena is flagged, the sea wades, a dungeon is stone, a road is a road', () => {
    expect(surfaceAt(createGame(), 0, 0, 0)).toBe('stone');
    const g = createWorldGame();
    expect(surfaceAt(g, 0, WORLD.seaLevel - 1, 0)).toBe('water');
    const r = worldLayout().dungeons[0].layout.rect;
    expect(surfaceAt(g, (r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2)).toBe('stone');
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    const road = [-2, -1, 0, 1, 2].flatMap((dx) => [-2, -1, 0, 1, 2].flatMap((dz) => chunkContent(chunkOf(at.x) + dx, chunkOf(at.z) + dz).roads))[0];
    expect(road).toBeDefined();
    const [mx, mz] = [(road.a.x + road.b.x) / 2, (road.a.z + road.b.z) / 2];
    expect(surfaceAt(g, mx, 0, mz)).toBe('road');
    expect(surfaceAt(g, mx + road.width * 3 + 20, 0, mz + road.width * 3 + 20)).not.toBe('water');
  });
});

describe('the insect beds do not wear on the ear (round 30)', () => {
  it('crickets and frogs are quiet, softened at the top, and breathe', async () => {
    const { AMBIENCE, BED_MANNER } = await import('../src/data/samples');
    for (const [file, m] of Object.entries(BED_MANNER)) {
      expect(m.breath ?? 0, file).toBeLessThan(1);
      if (m.every) expect(m.every[0], file).toBeGreaterThan(20); // a slow round
    }
    for (const k of ['crickets', 'frogs'] as const) {
      expect(BED_MANNER[k]?.lowpass, k).toBeLessThan(4500);
      expect(BED_MANNER[k]?.breath, k).toBeGreaterThan(0.5);
    }
    for (const [place, a] of Object.entries(AMBIENCE)) for (const [file, gain] of a.beds) if (file === 'crickets' || file === 'frogs') expect(gain, `${place} ${file}`).toBeLessThanOrEqual(0.25);
  });
});
