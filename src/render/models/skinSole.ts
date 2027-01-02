/**
 * The foot of a mass that has no feet, hung so that it can stay where it is set down (docs/BOSS_MOTION.md; 2026-12-28, the author: "make
 * sure the bosses feet/grounding never slides even when it turns on the spot"). Its maker hung the skin near the floor on the bones of the
 * bulk, so the whole of it went over the ground with the bulk, as a cup is pushed over a table. As the model is read it is given a ring
 * of bones more, the lobes of its foot, each in the middle of its stretch of the rim and on the floor; they part where the rim folds in
 * anyway. The skin at the floor hangs on them wholly, the less the higher it is, and from some way up not at all. Where a lobe stands is
 * said by life/creep.ts, and it is that which carries it with the bones its skin hung on where a clip lifts it off the floor; what is
 * drawn with no life laid over it has no lobes (`?life=off`), or they go each with the bone that had the most of its skin. Which bodies,
 * by which bones and how high, is told in their motion (data/motion, `sole`). They come last of its bones: no other's place changes. Pure
 * numbers, no Three.js.
 */

import { motionOf } from '../../data/motion/bossMotion';
import { SOLE } from '../../data/motion/soleTuning';
import type { MotionSole } from '../../data/motion/motionTypes';
import type { CreatureModel, ModelBone, ModelLod } from './modelFormat';
import { MODELS } from './modelSwitch';

/** What stands on the skin near the floor and is no part of it (an eye, a mouth): it goes with that. */
export interface Rider {
  bone: number;
  by: readonly (readonly [lobe: number, share: number])[];
}

/** The bones a lobe's skin hung on till now, the most of it first, and how much of it each had. */
export type Hung = readonly (readonly [bone: number, share: number])[];

export interface Sole {
  first: number; // the first of its bones...
  count: number; // ...and how many of them there are, in order round it
  middle: number; // the bone after them, on which what lies within the ring hangs (-1: it has none), and goes as they do in the mean
  hung: readonly Hung[]; // what each goes with when nothing else is asked of it, and last what the middle does
  spreads: readonly Float32Array[]; // how far each of its morphs has each lobe's place, metres to the left and ahead
  radius: number; // of the foot, metres
  lowest: number; // how far over the floor its skin begins, at rest
  riders: readonly Rider[];
}

const SPOKES = 144; // directions in which the rim is looked at
const TURN = 2 * Math.PI;

const soles = new WeakMap<CreatureModel, Sole>();

/** The foot of `model`, if it was given one. */
export const soleOf = (model: CreatureModel): Sole | null => soles.get(model) ?? null;

const smooth = (t: number): number => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

/** How much of the skin at height `y` (of the body's own) goes with the lobes, which has none of them from `high` up. */
const held = (sole: MotionSole, y: number, high: number = sole.high): number => {
  const flat = Math.min(sole.flat ?? SOLE.flat, 0.5 * high);
  return 1 - smooth((y - flat) / (high - flat));
};

/** How much of the skin of `model` at height `y`, metres, hangs on the lobes of its foot. */
export const footShare = (model: CreatureModel, y: number): number => {
  const sole = motionOf(model.id)?.sole;
  return sole && soles.has(model) ? held(sole, y / model.height) : 0;
};

/** How far out the skin of the bones `mine` reaches near the floor (`rim`, of the height: what is lower than that), in every direction round (x, z). */
function rimOf({ height }: CreatureModel, lod: ModelLod, mine: readonly boolean[], rim: number): { x: number; z: number; lowest: number; far: Float32Array } | null {
  const { pos, bones, weights, verts } = lod;
  const on: number[] = [];
  let lowest = Infinity;
  for (let v = 0; v < verts; v++) {
    let share = 0;
    for (let k = 0; k < 4; k++) if (mine[bones[v * 4 + k]]) share += weights[v * 4 + k];
    if (share < 128) continue;
    on.push(v);
    lowest = Math.min(lowest, pos[v * 3 + 1]);
  }
  const low = on.filter((v) => pos[v * 3 + 1] < lowest + rim * height);
  if (low.length < 8) return null;
  const [xs, zs] = [low.map((v) => pos[v * 3]), low.map((v) => pos[v * 3 + 2])];
  const [x, z] = [xs, zs].map((of) => (Math.min(...of) + Math.max(...of)) / 2);
  const far = new Float32Array(SPOKES);
  low.forEach((_, i) => {
    const s = Math.floor((((Math.atan2(xs[i] - x, zs[i] - z) + TURN) % TURN) / TURN) * SPOKES) % SPOKES;
    far[s] = Math.max(far[s], Math.hypot(xs[i] - x, zs[i] - z));
  });
  // a direction in which there is no point is between those either side of it that have one
  const has = far.map((r) => (r > 0 ? 1 : 0));
  if (!has.includes(1)) return null;
  for (let s = 0; s < SPOKES; s++) {
    if (has[s]) continue;
    let [a, b] = [1, 1];
    while (!has[(s - a + SPOKES) % SPOKES]) a++;
    while (!has[(s + b) % SPOKES]) b++;
    far[s] = (far[(s - a + SPOKES) % SPOKES] * b + far[(s + b) % SPOKES] * a) / (a + b);
  }
  return { x, z, lowest: Math.max(0, lowest), far: far.map((_, s) => (far[(s + SPOKES - 1) % SPOKES] + 2 * far[s] + far[(s + 1) % SPOKES]) / 4) };
}

/**
 * Where a rim is parted into `count`: evenly, but each border goes to where the rim folds in furthest near its place, and of all the ways to
 * begin the one whose borders lie deepest; or, of a body whose halves are to be alike, from `begins` on (degrees to its left) and evenly.
 */
function borders(far: Float32Array, count: number, begins?: number): number[] {
  if (begins !== undefined) return Array.from({ length: count }, (_, i) => ((begins / 360 + i / count) % 1) * TURN).sort((a, b) => a - b);
  const wide = SPOKES / count;
  const reach = Math.floor(wide * SOLE.within);
  let [best, least] = [[] as number[], Infinity];
  for (let begin = 0; begin < wide; begin++) {
    const at: number[] = [];
    let sum = 0;
    for (let i = 0; i < count; i++) {
      const even = Math.round(begin + i * wide);
      let [deep, where] = [Infinity, even];
      for (let d = -reach; d <= reach; d++) {
        const r = far[(even + d + SPOKES) % SPOKES] * (1 + 0.1 * (d / (reach + 1)) ** 2);
        if (r < deep) [deep, where] = [r, even + d];
      }
      at.push(where);
      sum += deep;
    }
    if (sum < least) [best, least] = [at, sum];
  }
  return best.map((s) => ((s + 0.5) / SPOKES) * TURN); // (they rise, and may begin a little under nought and end a little over the whole way round)
}

/**
 * Which lobe the direction `angle` is of, how much of it, and of which next to it the rest: `much`, how far down the skin is there. On the
 * floor the one ends where the next begins, or what is between them would be dragged after the one that goes; higher up they run into one
 * another.
 */
function shareOf(edges: readonly number[], angle: number, much: number): [lobe: number, share: number, next: number] {
  const n = edges.length;
  const to = (i: number): number => (((angle - edges[i]) % TURN) + TURN) % TURN; // how far past the border before lobe i it is
  let lobe = 0;
  for (let i = 1; i < n; i++) if (to(i) < to(lobe)) lobe = i;
  const wide = (i: number): number => (((edges[(i + 1) % n] - edges[i]) % TURN) + TURN) % TURN;
  const past = to(lobe);
  const left = wide(lobe) - past;
  const next = past < left ? (lobe + n - 1) % n : (lobe + 1) % n;
  const seam = (SOLE.seam[1] + (SOLE.seam[0] - SOLE.seam[1]) * much) * Math.min(wide(lobe), wide(next));
  return [lobe, 0.5 + 0.5 * smooth(Math.min(past, left) / seam), next];
}

/** The skin of `lod` hung on the lobes, which are the bones from `first` on: that of the bones `mine`, and the hem of what else lies on the floor (`lies`); that of the bones `within`, on the one after them. */
function hang(model: CreatureModel, lod: ModelLod, sole: MotionSole, mine: readonly boolean[], lies: readonly boolean[], within: readonly boolean[], edges: readonly number[], [cx, cz]: readonly [number, number], first: number): void {
  const { pos, bones: on, weights, verts } = lod;
  for (let v = 0; v < verts; v++) {
    const y = pos[v * 3 + 1] / model.height;
    if (y >= sole.high) continue;
    const [much, hem] = [held(sole, y), y < SOLE.hem ? held(sole, y, SOLE.hem) : 0];
    const o = v * 4;
    const by = new Map<number, number>();
    let [share, inner] = [0, 0];
    for (let k = 0; k < 4; k++) {
      const [b, w] = [on[o + k], weights[o + k]];
      if (!w) continue;
      const goes = w * (mine[b] ? much : lies[b] ? hem : 0);
      if (within[b]) inner += goes;
      else share += goes;
      by.set(b, (by.get(b) ?? 0) + w - goes);
    }
    if (!share && !inner) continue;
    const [lobe, most, next] = shareOf(edges, Math.atan2(pos[v * 3] - cx, pos[v * 3 + 2] - cz), much);
    by.set(first + lobe, share * most);
    by.set(first + next, share * (1 - most));
    by.set(first + edges.length, inner);
    const four = [...by].filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const all = four.reduce((sum, [, w]) => sum + w, 0);
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      on[o + k] = four[k]?.[0] ?? 0;
      weights[o + k] = Math.round((255 * (four[k]?.[1] ?? 0)) / all);
      sum += weights[o + k];
    }
    weights[o] += 255 - sum;
  }
}

/** What the skin of each lobe hung on till now, that of the bones it has its place by; and last, if there are any `within` the ring, what that of the middle did. */
function hungOn(model: CreatureModel, lod: ModelLod, sole: MotionSole, within: readonly boolean[], edges: readonly number[], [cx, cz]: readonly [number, number]): Hung[] {
  const { pos, bones: on, weights, verts } = lod;
  const mine = model.bones.map((b) => (sole.by ?? sole.of).test(b.name));
  const inner = new Map<number, number>();
  const by = edges.map(() => new Map<number, number>());
  for (let v = 0; v < verts; v++) {
    const much = held(sole, pos[v * 3 + 1] / model.height);
    if (much < 0.5) continue;
    const [lobe, most] = shareOf(edges, Math.atan2(pos[v * 3] - cx, pos[v * 3 + 2] - cz), much);
    for (let k = 0; k < 4; k++) {
      const b = on[v * 4 + k];
      if (mine[b] && weights[v * 4 + k]) by[lobe].set(b, (by[lobe].get(b) ?? 0) + weights[v * 4 + k] * most * much);
      if (within[b] && weights[v * 4 + k]) inner.set(b, (inner.get(b) ?? 0) + weights[v * 4 + k] * much);
    }
  }
  return (inner.size ? [...by, inner] : by).map((of) => {
    const four = [...of].sort((a, b) => b[1] - a[1]).slice(0, SOLE.follows);
    const all = four.reduce((sum, [, w]) => sum + w, 0);
    return four.length ? four.map(([b, w]) => [b, w / all] as const) : [[mine.indexOf(true), 1] as const];
  });
}

/**
 * A soft body's morphs move the skin at the floor as well: a ring of folds running out over it, the whole foot of it spread. So much of
 * that as a point hangs on its lobe is taken from the morph; what is left of it for the lobe is that it has its place so much further out,
 * and steps there: by how much each of the morphs would have carried each lobe, metres to the left and ahead.
 */
function pin(model: CreatureModel, first: number, count: number): Float32Array[] {
  const morphs = (model.meta.morphs as { lods: { n: number; scale: number; idx: number; d: number }[] }[] | undefined) ?? [];
  const pinned = new Map<number, ArrayBuffer>();
  const carried = morphs.map(({ lods }) => {
    const [sum, all] = [new Float32Array(count * 2), new Float32Array(count)];
    lods.forEach((l, i) => {
      const lod = model.lods[i];
      if (!lod || !l.n) return;
      const idx = new Uint16Array(model.slice(l.idx, l.n * 2));
      const d = new Int16Array(model.slice(l.d, l.n * 6));
      for (let j = 0; j < l.n; j++) {
        let held = 0;
        for (let k = idx[j] * 4; k < idx[j] * 4 + 4; k++) {
          const lobe = lod.bones[k] - first;
          if (lobe < 0) continue;
          held += lod.weights[k] / 255;
          if (i || lobe >= count) continue;
          sum[lobe * 2] += (lod.weights[k] * d[j * 3] * l.scale) / 32767;
          sum[lobe * 2 + 1] += (lod.weights[k] * d[j * 3 + 2] * l.scale) / 32767;
        }
        if (held) for (let c = 0; c < 3; c++) d[j * 3 + c] = Math.round(d[j * 3 + c] * (1 - held));
      }
      pinned.set(l.d, d.buffer);
    });
    const lod = model.lods[0];
    for (let k = 0; k < lod.verts * 4; k++) if (lod.bones[k] >= first && lod.bones[k] < first + count) all[lod.bones[k] - first] += lod.weights[k];
    return sum.map((v, i) => v / (all[i >> 1] || 1));
  });
  const slice = model.slice;
  if (pinned.size) (model as { slice: CreatureModel['slice'] }).slice = (at, n) => pinned.get(at) ?? slice(at, n);
  return carried;
}

/** How low the skin of each bone comes, and of all that hangs on it but its legs and limbs (`own`). */
function lowsOf({ bones }: CreatureModel, { pos, bones: on, weights, verts }: ModelLod, own: readonly boolean[]): Float32Array {
  const lows = new Float32Array(bones.length).fill(Infinity);
  for (let v = 0; v < verts * 4; v++) if (weights[v] >= 128) lows[on[v]] = Math.min(lows[on[v]], pos[(v >> 2) * 3 + 1]);
  for (let b = bones.length - 1; b > 0; b--) if (bones[b].parent >= 0 && !own[b]) lows[bones[b].parent] = Math.min(lows[bones[b].parent], lows[b]);
  return lows;
}

/** Which of its bones are of a leg or a limb of its own, that may come down to the floor and is not of its foot. */
function ownOf({ id, bones }: CreatureModel): boolean[] {
  const rig = motionOf(id)?.rig;
  const legs = new Set((rig?.legs ?? []).flatMap((l) => [l.from, l.to].map((name) => name.replaceAll('*', l.side > 0 ? 'L' : 'R'))));
  const own: boolean[] = [];
  for (const b of bones) own.push(!!rig?.limbs?.test(b.name) || legs.has(b.name) || (b.parent >= 0 && own[b.parent]));
  return own;
}

/** Gives `model` the lobes its motion asks for: what its file holds is added to, once, as it is read. */
export function soled(model: CreatureModel): void {
  const sole = motionOf(model.id)?.sole;
  const lod = model.lods[0];
  if (!sole || !lod || !MODELS.life || soles.has(model)) return;
  const mine = model.bones.map((b) => sole.of.test(b.name));
  const rim = rimOf(model, lod, mine, sole.rim ?? SOLE.low);
  if (!rim) return;
  const edges = borders(rim.far, sole.lobes, sole.begins);
  const n = edges.length;
  const [first, middle] = [model.bones.length, [rim.x, rim.z] as const];
  const within = model.bones.map((b, i) => mine[i] && !!sole.within?.test(b.name));
  const hung = hungOn(model, lod, sole, within, edges, middle);
  const lobes = edges.map((from, i): ModelBone => {
    const to = i + 1 < n ? edges[i + 1] : edges[0] + TURN;
    let [out, spokes] = [0, 0];
    for (let a = from; a < to; a += TURN / SPOKES) {
      out += rim.far[Math.floor((((a + TURN) % TURN) / TURN) * SPOKES) % SPOKES];
      spokes++;
    }
    const [mid, r] = [(from + to) / 2, (SOLE.at * out) / spokes];
    return { name: `sole${i}`, parent: hung[i][0][0], at: [rim.x + r * Math.sin(mid), 0, rim.z + r * Math.cos(mid)] };
  });
  // what stands on that skin and hangs on a bone of its own: it goes with it as much as the skin there does, and wholly if it lies on the floor itself
  const own = ownOf(model);
  const low = lowsOf(model, lod, own);
  const lies: boolean[] = [];
  model.bones.forEach((b, i) => lies.push(!mine[i] && !own[i] && b.parent >= 0 && (mine[b.parent] || lies[b.parent]) && low[i] < rim.lowest + SOLE.low * model.height));
  const { rig, strewn } = motionOf(model.id) ?? {}; // (what `rides` goes with the skin about it wherever on it that is, life/ride.ts; and what is strewn about it has ground of its own, life/strewn.ts)
  const riders = model.bones.flatMap((b, bone): Rider[] => {
    if (mine[bone] || rig?.rides?.test(b.name) || strewn?.test(b.name) || !mine[b.parent] || Math.hypot(b.at[0] - rim.x, b.at[2] - rim.z) < 0.35 * rim.far[0]) return [];
    const much = lies[bone] ? 1 : held(sole, b.at[1] / model.height);
    if (much < SOLE.rides) return [];
    const [lobe, most, next] = shareOf(edges, Math.atan2(b.at[0] - rim.x, b.at[2] - rim.z), much);
    return [{ bone, by: lies[bone] ? [[lobe, 1]] : [[lobe, much * most], [next, much * (1 - most)]] }];
  });
  const inner = hung.length > n;
  if (inner) lobes.push({ name: `sole${n}`, parent: hung[n][0][0], at: [0, 1, 2].map((c) => lobes.reduce((sum, { at }) => sum + at[c], 0) / n) as [number, number, number] });
  (model as { bones: readonly ModelBone[] }).bones = [...model.bones, ...lobes];
  for (const l of model.lods) hang(model, l, sole, mine, lies, within, edges, middle, first);
  const spreads = pin(model, first, n);
  soles.set(model, { first, count: n, middle: inner ? first + n : -1, hung, spreads, radius: rim.far.reduce((sum, r) => sum + r, 0) / SPOKES, lowest: rim.lowest, riders });
}
