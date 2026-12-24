/**
 * The weight of the great bodies (docs/BOSS_WEIGHT.md, the author's order of 2026-12-19: "a large boss must carry a real sense of weight and
 * impact"): every blow of every model of three metres or more, as the game plays it, moves its mass no faster than a man's blows move his
 * for its size, comes down no harder than it could be thrown, and is gathered for as long as its size asks. What is let off is named here,
 * with why.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HEFT, leastGather, REEL, turnShare, travelled, WEIGHT } from '../src/data/heft';
import { assetOwner, OWN_ASSET } from '../src/data/modelAssets';
import type { MoveDef } from '../src/data/moves';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createGame } from '../src/systems/game';
import { spawnCreature } from '../src/systems/creatures';
import { LAND_MARK } from '../src/render/models/modelMarks';
import { bulkOf, bulkPath, fallsAt, fastest, G, middleOf, stopsOf } from './modelWeight';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');
const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(DIR, `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};

/** No mass to hold, or a time that is not theirs to keep. */
const UNHELD: Readonly<Record<string, string>> = {
  yog_sothoth: 'globes of light',
  colour_out_of_space: 'a light',
  azathoth: 'keeps the time of the music about it (src/render/courtTime.ts)',
};
/** Blows let off their speed: a serpent's strike is among the quickest motions in nature. */
const QUICK = new Set(['yig_strike', 'yig_fangs']);
/** Blows of the shared library, which bodies of every size have, and which keep one length for all. */
const SHARED = new Set(['summon']);
/** What a body flies by: a wing is driven down on the air, over and over, and never falls. */
const BEATS: Readonly<Record<string, RegExp>> = { shantak: /^(scap|wing|web|sail)/ };

/** Bodies that never bear on the ground, or have nothing in them to come down (tools/creatures/foley.py WEIGHTLESS). */
const ALOFT: Readonly<Record<string, string>> = {
  hastur: 'a cloth with nothing in it',
  umr_at_tawil: 'a cloth with nothing in it',
  flying_polyp_boss: 'hangs in the air',
  shantak: 'held aloft by its wings (what of it does reach the ground is marked)',
  yithian: 'a cone that glides on its base',
  yithian_archivist: 'a cone that glides on its base',
};

const TOLERANCE = 1.03; // (a clip's keys are reduced after it is laid out)
const FALLS = 2.9; // g: WEIGHT.drive, and what the key reduction and the blend between two paces give back at the foot of a fall

interface Great { asset: string; model: CreatureModel; height: number; moves: Readonly<Record<string, MoveDef>>; links: ReadonlySet<string> }

const greats: Great[] = readdirSync(DIR).filter((f) => f.endsWith('.s7m')).map((f) => f.slice(0, -4)).sort().flatMap((asset) => {
  if (UNHELD[asset]) return [];
  const g = createGame();
  const form = OWN_ASSET.exec(asset)?.[2];
  const e = spawnCreature(g, assetOwner(asset), { x: 40, z: 40, yaw: 0 }, form === 'eldritch' || form === 'boss' ? form : undefined);
  const height = e === undefined ? 0 : g.ecs.c.body.get(e)!.height;
  if (e === undefined || height < WEIGHT.great) return [];
  const model = read(asset);
  if (!model.lods.length) return []; // (a form drawn of ribbons and light)
  const moves = g.ecs.c.actor.get(e)!.moves;
  return [{ asset, model, height, moves, links: new Set(Object.values(moves).flatMap((m) => m.then ?? [])) }];
});

/** The bulk of a body that can fall: all of it but its wings, if it flies by them. */
function falling(model: CreatureModel, share: Float64Array): Float64Array {
  const rest = share.map((v, i) => (BEATS[model.id]?.test(model.bones[i].name) ? 0 : v));
  const whole = rest.reduce((sum, v) => sum + v, 0);
  return rest.map((v) => v / whole);
}

/** The frame a blow made with the body's weight lands on (a cry, a spit, a gaze or a drawing-in is none). */
const strikes = (m: MoveDef): number | undefined => (m.hit ?? m.sweep ?? m.barrage)?.window[0] ?? (m.wave ?? m.marks)?.frame;
const acts = (m: MoveDef): boolean => strikes(m) !== undefined || !!(m.effect ?? m.pull ?? m.sanity ?? m.volley ?? m.cloud ?? m.pool ?? m.shot);

describe('the weight of the great bodies', () => {
  it('finds them: the finished horrors of three metres and more', () => {
    expect(greats.length).toBeGreaterThanOrEqual(27);
    for (const id of ['father_dagon', 'mother_hydra', 'colossus_pyramids', 'dunwich_horror', 'shoggoth_boss', 'martins_beach_horror', 'tsathoggua', 'yig', 'cthulhu']) expect(greats.map((b) => b.asset)).toContain(id);
  });

  it.each(greats.map((b) => [b.asset, b] as const))('%s: its mass goes no faster than its size lets it, and comes down no harder than it can be thrown', (_, b) => {
    const bulk = bulkOf(b.model);
    const root = Math.sqrt(G * b.height);
    let seen = 0;
    for (const clip of b.model.clips.values()) {
      const name = clip.name.split('@')[0];
      const move = b.moves[name];
      if (clip.loop || !move || !acts(move) || QUICK.has(name)) continue;
      seen++;
      const path = bulkPath(b.model, bulk, clip, b.height / b.model.height);
      expect(fastest(path, bulk.share, move, 0.5) / root, `${clip.name}: half its mass, by √(gH)`).toBeLessThanOrEqual(WEIGHT.half * TOLERANCE);
      expect(fastest(path, bulk.share, move, 0.75) / root, `${clip.name}: its quickest quarter, by √(gH)`).toBeLessThanOrEqual(WEIGHT.quarter * TOLERANCE);
      expect(fallsAt(path, falling(b.model, bulk.share), b.height), `${clip.name}: how hard it falls, g`).toBeLessThanOrEqual(FALLS);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it.each(greats.map((b) => [b.asset, b] as const))('%s: it reels, and comes down dead, no harder than it can be thrown', (_, b) => {
    const share = falling(b.model, bulkOf(b.model).share);
    for (const name of ['stagger', 'death']) {
      for (const clip of [...b.model.clips.values()].filter((c) => c.name.split('@')[0] === name)) {
        expect(clip.frames, `${clip.name}: as long as its move`).toBe(b.moves[name].frames);
        expect(fallsAt(bulkPath(b.model, bulkOf(b.model), clip, b.height / b.model.height), share, b.height), `${clip.name}: how hard it falls, g`).toBeLessThanOrEqual(FALLS * TOLERANCE);
      }
    }
  });

  it.each(greats.filter((b) => !ALOFT[b.asset]).map((b) => [b.asset, b] as const))('%s: wherever the whole of it is stopped as it comes down, its landing is marked, to be felt and heard', (_, b) => {
    const bulk = bulkOf(b.model);
    const missed: string[] = [];
    for (const clip of b.model.clips.values()) {
      const move = b.moves[clip.name.split('@')[0]];
      if (clip.loop || !(move && acts(move)) && clip.name.split('@')[0] !== 'death') continue; // (a flinch and a change of phase buckle on legs that hold it)
      const under = clip.name.split('@')[0] === 'death' ? (path: readonly Float64Array[], f: number) => middleOf(path[Math.min(f + 20, path.length - 1)], bulk.share) < 0 : () => false; // (what is drawn down into the ground as it dies does not come down on it)
      const path = bulkPath(b.model, bulk, clip, b.height / b.model.height);
      const landed = Object.entries(clip.markers).filter(([k]) => LAND_MARK.test(k)).flatMap(([, frames]) => frames);
      for (const [f, hard] of stopsOf(path, bulk.share, b.height, 0.25)) {
        if (!under(path, f + 3) && !landed.some((at) => Math.abs(at - f) <= 12)) missed.push(`${clip.name}: stopped at frame ${f} from ${hard.toFixed(2)} of √(gH), marked at ${landed}`);
      }
    }
    expect(missed).toEqual([]);
  });

  it('gathers every blow that opens for as long as its size asks', () => {
    for (const b of greats) for (const [name, move] of Object.entries(b.moves)) {
      const at = strikes(move);
      if (at === undefined || b.links.has(name) || SHARED.has(name) || !b.model.clips.has(name)) continue;
      expect(at, `${b.asset} ${name}: frames before it lands`).toBeGreaterThanOrEqual(leastGather(b.height));
    }
  });

  it('comes round by its size: a man at a man\'s rate, a colossus slowly', () => {
    expect(turnShare(WEIGHT.man)).toBe(1);
    expect(turnShare(WEIGHT.great)).toBe(1);
    expect(turnShare(12)).toBeCloseTo(0.5, 5);
    expect(turnShare(40)).toBeGreaterThan(0.25);
  });

  it('is carried up to its speed and brought to rest, and covers the whole of its way', () => {
    for (const [rise, brake] of [[0, 0], [0.2, 0.1], [0.3, 0.6]]) {
      expect(travelled(0, rise, brake)).toBeCloseTo(0, 9);
      expect(travelled(1, rise, brake)).toBeCloseTo(1, 9);
      for (let t = 0; t < 1; t += 0.05) expect(travelled(t + 0.05, rise, brake)).toBeGreaterThan(travelled(t, rise, brake));
      expect(travelled(rise, rise, brake) - travelled(rise - 1e-6, rise, brake), 'with no jump from one to the next').toBeLessThan(1e-5);
    }
  });

  it('names only blows and bodies there are', () => {
    const blows = new Set(greats.flatMap((b) => Object.keys(b.moves)));
    for (const name of Object.values(HEFT).flatMap((rows) => Object.keys(rows))) expect(blows.has(name), name).toBe(true);
    for (const id of [...Object.keys(HEFT), ...Object.keys(REEL)]) expect(greats.some((b) => b.asset === id.replace('#', '_')), id).toBe(true);
    for (const name of [...QUICK, ...SHARED]) expect(blows.has(name), name).toBe(true);
    for (const id of Object.keys(UNHELD)) expect(readdirSync(DIR)).toContain(`${id}.s7m`);
  });
});
