/**
 * Where the world's small lives keep (playtest round 18; data/fauna.ts): each chunk's critters,
 * placed on the props of its region's plan. A crow sits on a dead tree's branch, a gravestone or a
 * house's ridge; a rat runs about the foot of a house or wall; moths circle a lamp's head; fireflies
 * drift about a bush. The same every time for a chunk (seeded by it), and never on a dungeon's floor.
 * Pure: no Three.js.
 */

import type { V3 } from '../core/geom';
import { createRng, type Rng } from '../core/rng';
import { CHUNK_CRITTERS, CRITTERS, FAUNA, perches, type CritterId } from '../data/fauna';
import { isStand } from '../data/stands';
import { WORLD } from '../data/tuning';
import { chunkContent } from './chunks';
import type { Herd } from './herds';
import type { Prop } from './props';
import { lanternModelFlame } from './lanternModels';
import { worldLayout } from './placements';
import { inDungeon, surface } from './terrain';
import { chunkKey, chunkOf } from './worldMap';

/** A critter's haunt: where it perches, what it circles, or where about the ground it keeps. */
export interface Nest extends V3 {
  critter: CritterId;
  seed: number;
  /** The prop it keeps to, when it perches on one (render/perches.ts sets it on what is drawn there). */
  on?: Prop;
  /** Which way it faces as it sits (radians), and how the place it sits on slopes up ahead of it. */
  yaw?: number;
  slope?: number;
  /** Of one that lies on a stone (render/warmStones.ts): how the stone rises there along x and along z, and the ways it has from there into hiding. */
  rises?: { x: number; z: number };
  ways?: readonly (readonly V3[])[];
  /** Of one of a row (world/bedRows.ts): metres along the line of it. */
  along?: number;
  /** The company it is one of, and the ground they keep to (world/herds.ts). */
  herd?: Herd;
  /** One that a scene or a room has where it is, and how it is there (world/sceneLives.ts, render/roomLives.ts). */
  set?: SetLife;
}

/** A small life that belongs to a scene: it keeps its place, and does not go off as the investigator comes. */
export interface SetLife {
  /** Whether a shot or a blow near it sends it off all the same, or nothing does. */
  minds: 'shots' | 'nothing';
  pose?: 'sit' | 'stand' | 'lie' | 'hang';
  size?: number; // times its kind's
  coat?: string; // of its kind's coats (data/lifeModels.ts)
  body?: string; // the roster creature whose own body it has, if not its kind's: a cat from Saturn
  tall?: number; // ...and how tall that is, metres
  exact?: true; // it is where it sits already, to the bough: nobody has to look for its seat
}

/** How far above the ground a perching critter sits at the least. */
export const PERCH_UP = 0.12;

/** Some oil lanterns draw a few moths, even in realms without other fauna; the flame is their haunt. */
export function lanternMoths(p: Prop): Nest[] {
  const at = lanternModelFlame(p);
  if (!at || inDungeon(at.x, at.z)) return [];
  const rng = createRng(p.seed + 0x6c616d70);
  if (rng() >= 0.5) return [];
  return Array.from({ length: 2 + Math.floor(rng() * 2) }, () => ({ critter: 'moth', ...at, seed: Math.floor(rng() * 1e9) }));
}

let arenaLanterns: Map<number, Prop[]> | undefined;

/** Arena dressing is separate from the region plan, but its lanterns share the chunk's fauna budget. */
function arenaLamps(key: number): readonly Prop[] {
  if (!arenaLanterns) {
    arenaLanterns = new Map();
    for (const a of worldLayout().arenas) for (const p of a.decor) {
      if (!lanternModelFlame(p)) continue;
      const k = chunkKey(chunkOf(p.x), chunkOf(p.z));
      arenaLanterns.get(k)?.push(p) ?? arenaLanterns.set(k, [p]);
    }
  }
  return arenaLanterns.get(key) ?? [];
}

/** The kind of prop a haunt knows a thing as: a pier's pile is a post like another. */
const kindOf = (p: Prop): Prop['kind'] => (p.set?.id === 'work_pile' ? 'pillar' : p.kind);

/** The share of a house's or a wall's cats that are down in the street before it (2026-12-31: all of them sat up on it, and none was ever seen to walk). */
const IN_THE_STREET = 0.45;

/** Somewhere on the ground about the foot of a prop. */
function foot(p: Prop, rng: Rng): V3 {
  const a = rng() * Math.PI * 2;
  const r = Math.max(p.w, p.d) + 0.5 + rng() * 1.2;
  const [x, z] = [p.x + Math.sin(a) * r, p.z + Math.cos(a) * r];
  return { x, y: surface(x, z), z };
}

/** Where on a prop a critter keeps. */
function spot(p: Prop, critter: CritterId, rng: Rng): V3 {
  const habit = CRITTERS[critter].habit;
  if (habit === 'orbit') return { x: p.x, y: p.y + p.h - 0.3, z: p.z }; // a lamp's head
  if (habit === 'scurry' || habit === 'drift') return foot(p, rng);
  const along = (rng() - 0.5) * 1.6 * p.w; // a long prop's ridge or top runs along its own x
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  switch (p.kind) {
    case 'tree':
    case 'pine': {
      const [a, r] = [rng() * Math.PI * 2, 0.4 + rng() * (p.kind === 'pine' ? 0.7 : 1.2)]; // out on a branch
      return { x: p.x + Math.sin(a) * r, y: p.y + p.h * (0.5 + 0.25 * rng()), z: p.z + Math.cos(a) * r };
    }
    case 'house':
    case 'wall':
    case 'fence':
    case 'ruin':
      if (critter === 'cat' && rng() < IN_THE_STREET) return foot(p, rng);
      return { x: p.x + c * along, y: p.y + p.h, z: p.z - s * along };
    default:
      return { x: p.x, y: p.y + p.h, z: p.z }; // a grave's, a cross's, a stone's top
  }
}

function place(cx: number, cz: number): Nest[] {
  const { region, coast, props } = chunkContent(cx, cz);
  const realm = region ?? coast; // (2026-12-23: its coast with it: gulls on the strand's boulders and a pier's piles, moths at the lamp out there)
  const haunts = realm ? FAUNA[realm.id] : undefined;
  const key = chunkKey(cx, cz);
  const out = [...props, ...arenaLamps(key)].flatMap(lanternMoths).slice(0, CHUNK_CRITTERS);
  if (!haunts) return out;
  const rng = createRng(chunkKey(cx, cz) * 7919 + 13);
  for (const h of haunts) {
    for (const p of props) {
      if (out.length >= CHUNK_CRITTERS) return out;
      if (!h.on.includes(kindOf(p)) || rng() >= h.share) continue;
      const n = h.count[0] + Math.floor(rng() * (h.count[1] - h.count[0] + 1));
      for (let i = 0; i < n && out.length < CHUNK_CRITTERS; i++) {
        const at = spot(p, h.critter, rng);
        const seed = Math.floor(rng() * 1e9);
        if (inDungeon(at.x, at.z) || at.y < WORLD.seaLevel + 0.4 || (perches(CRITTERS[h.critter]) && at.y - surface(at.x, at.z) < PERCH_UP)) continue; // a perch sits up on its prop, not on the ground that rises beside a low wall
        const up = perches(CRITTERS[h.critter]) || CRITTERS[h.critter].habit === 'bask' || (CRITTERS[h.critter].habit === 'prowl' && at.y > surface(at.x, at.z) + 0.01);
        if (up && isStand(p.form)) continue; // (2027-01-02: what was sculpted is a stump to the plan alone, and its seats are not known here: two herons stood on the air beside a drowned cedar)
        out.push({ critter: h.critter, ...at, seed, ...(up ? { on: p } : {}) });
      }
    }
  }
  return out;
}

const cache = new Map<number, readonly Nest[]>();

/** The critters kept to chunk (cx, cz). */
export function nestsOf(cx: number, cz: number): readonly Nest[] {
  const key = chunkKey(cx, cz);
  let n = cache.get(key);
  if (!n) cache.set(key, (n = place(cx, cz)));
  return n;
}
