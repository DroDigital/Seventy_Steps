/**
 * The small lives that scenes have in them (2026-12-31): the cats about the brazier in Ulthar, Saturn's on their stair, the whippoorwills of Dunwich
 * along every bough and rail. They are planned as set pieces like all else in a scene (world/scenes), and were fixed shapes standing at the height
 * planned, over or under what was drawn beneath them; now each is a small life like those that live wild (render/fauna.ts), set down on what is drawn
 * there (render/perches.ts). It keeps its place, turning its head after whoever comes. Pure: no Three.js.
 */

import type { CritterId } from '../data/fauna';
import { CAT_COATS, type CatCoat } from '../data/lifeModels';
import { createRng } from '../core/rng';
import { growBirdTree } from './birdTree';
import { chunkContent } from './chunks';
import type { Nest } from './haunts';
import { propDrop } from './propDrop';
import type { Prop } from './props';
import { chunkKey, chunkOf } from './worldMap';

/** Which critter each such set piece is, or holds. */
const LIVING: Readonly<Record<string, CritterId>> = { sc_cat: 'cat', sc_birds: 'whippoorwill', sc_bird_tree: 'whippoorwill' };

/** The set pieces that are nothing but their small lives: none of the piece is drawn where those are (render/propMeshes.ts). */
export const ALL_ALIVE: Readonly<Record<string, CritterId>> = { sc_cat: 'cat', sc_birds: 'whippoorwill' };

const POSES = ['sit', 'stand', 'lie', 'sit'] as const; // by the piece's variant (render/scenes/dream.ts `cat`: the last washes, as a sitting cat does now and then)
const CAT_TALL = 0.594; // metres a cat of the usual size is, to its ears as it stands (data/lifeModels.ts: the model's height, times its scale)
const SATURN = __DEMO__ ? '' : 'cat_from_saturn'; // (the demo has neither it nor its scene)
const BIRD_SIZE = 0.8; // of a wild one's: they sit close as beads
const STRIPES = [0.26, 0.22, 0.2] as const; // the striped coat's own colour, on the whole

const apart = (a: readonly number[], b: readonly number[]): number => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/** The coat nearest a scene's tint; by the cat's own seed if it has none. */
function coatOf(p: Prop): CatCoat {
  const names = Object.keys(CAT_COATS) as CatCoat[];
  const tint = p.set?.tint;
  if (!tint) return names[p.seed % names.length];
  const colour = (name: CatCoat): readonly number[] => {
    const coat = CAT_COATS[name];
    return coat === 'own' ? STRIPES : coat.colour;
  };
  return names.reduce((best, name) => (apart(colour(name), tint) < apart(colour(best), tint) ? name : best));
}

/** A point of a prop's own frame, in the world as the prop is drawn. */
function pointOf(p: Prop, x: number, y: number, z: number): { x: number; y: number; z: number } {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  return { x: p.x + x * c + z * s, y: p.y - propDrop(p) + y, z: p.z - x * s + z * c };
}

function livesIn(p: Prop): Nest[] {
  const id = p.set?.id ?? '';
  if (id === 'sc_cat') {
    const saturn = p.set?.glow === 'purple'; // (its eyes: only Saturn's shine so)
    const one = { critter: 'cat' as const, x: p.x, y: p.y, z: p.z, yaw: p.yaw, seed: p.seed, on: p };
    if (saturn) return [{ ...one, set: { minds: 'nothing', pose: 'stand', body: SATURN, tall: p.h } }];
    return [{ ...one, set: { minds: 'shots', pose: POSES[p.set?.v ?? 0] ?? 'sit', size: p.h / CAT_TALL, coat: coatOf(p) } }];
  }
  const bird = (x: number, y: number, z: number, turn: number, size: number, i: number): Nest => (
    { critter: 'whippoorwill', ...pointOf(p, x, y, z), yaw: p.yaw + turn, seed: p.seed * 97 + i * 7919, on: p, set: { minds: 'shots', size: size * BIRD_SIZE } });
  if (id === 'sc_bird_tree') {
    return growBirdTree(p).perches.map((b, i) => {
      const [up, off] = [Math.cos(b.slope) * b.thick * 0.9, Math.sin(b.slope) * b.thick * 0.9]; // on the upper side of the bough
      const n = bird(b.at[0] - Math.sin(b.turn) * off, b.at[1] + up, b.at[2] - Math.cos(b.turn) * off, b.turn, b.size, i);
      return { ...n, slope: b.slope, set: { ...n.set!, exact: true } };
    });
  }
  const rng = createRng(p.seed * 31 + 7);
  const out: Nest[] = [];
  for (let x = -p.w; x <= p.w; x += 0.2 + rng() * 0.1) out.push(bird(x, 0, (rng() - 0.5) * p.d, (rng() - 0.5) * 0.7, 0.9 + rng() * 0.35, out.length));
  return out;
}

const cache = new Map<number, readonly Nest[]>();

/** The small lives of the scenes in chunk (cx, cz). */
export function sceneLivesOf(cx: number, cz: number): readonly Nest[] {
  const key = chunkKey(cx, cz);
  let n = cache.get(key);
  if (!n) cache.set(key, (n = chunkContent(cx, cz).props.filter((p) => (p.set?.id ?? '') in LIVING).flatMap(livesIn)));
  return n;
}

const NEAR = 0.35; // metres past a prop's footprint its drawn edge may reach

/** The props whose footprint (x, z) is over, or all but: what one that lives there may be standing on. */
export function propsUnder(x: number, z: number): Prop[] {
  const out: Prop[] = [];
  const [cx, cz] = [chunkOf(x), chunkOf(z)];
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    for (const p of chunkContent(cx + dx, cz + dz).props) {
      if ((p.set?.id ?? '') in ALL_ALIVE) continue;
      const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
      const [ux, uz] = [x - p.x, z - p.z];
      if (Math.abs(ux * c - uz * s) < p.w + NEAR && Math.abs(ux * s + uz * c) < p.d + NEAR) out.push(p);
    }
  }
  return out;
}
