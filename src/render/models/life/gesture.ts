/**
 * A small movement laid over whatever a body does (docs/BOSS_MOTION.md): some of its parts turned from where they are and back again, each
 * in its own time. Its habits are made of these (habit.ts), what one creature alone does about a wound (hurt.ts), and what it is given
 * over a clip that holds a pose too long, or moves one part of it and leaves out the rest (`Motion.adds`). Pure numbers.
 */

import { clipBase } from '../../../data/modelStages';
import type { MotionAdd, MotionStroke } from '../../../data/motion/motionTypes';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { morphNames } from '../modelMorphs';
import { smooth } from './drift';
import type { Lay } from './stand';

const DEG = Math.PI / 180;
const LEAST = 0.05; // of its size, whatever is asked of it: nothing is turned inside out
const MIDDLE = 0.012; // of the height: a bone nearer than this to the middle of the body is of neither side

interface Joint { bone: number; side: 1 | -1 | 0; behind: number }
interface Stroke { spec: MotionStroke; joints: readonly Joint[]; shapes: readonly (readonly [morph: number, by: number])[] }

export interface Gesture {
  strokes: readonly Stroke[];
  over: number; // seconds
  tall: number; // metres: the body it is made for
}

/** One under way. */
export interface Acted {
  gesture: Gesture;
  at: number; // seconds into it
  side: 1 | -1;
  much: number;
  gone?: number; // seconds it has been giving way to something else that wants what it moves, and how long it takes about that
  lets?: number;
  way?: number; // of a wound: how far round the way it came is from straight ahead, radians, to its left...
  place?: number; // ...and how far round where it landed is
}

export function gestureOf(model: CreatureModel, does: readonly MotionStroke[], over: number): Gesture {
  const names = morphNames(model);
  return {
    over, tall: model.height,
    strokes: does.map((spec) => {
      const depth = new Int16Array(model.bones.length).fill(-1);
      const joints: Joint[] = [];
      model.bones.forEach((b, i) => {
        if (!spec.bones.test(b.name)) return;
        depth[i] = b.parent >= 0 && depth[b.parent] >= 0 ? depth[b.parent] + 1 : 0;
        const x = b.at[0] / model.height;
        joints.push({ bone: i, side: x > MIDDLE ? 1 : x < -MIDDLE ? -1 : 0, behind: depth[i] * (spec.late ?? 0) });
      });
      return { spec, joints, shapes: Object.entries(spec.morph ?? {}).flatMap(([name, by]) => (names.includes(name) ? [[names.indexOf(name), by] as const] : [])) };
    }),
  };
}

/** How far a stroke is, `u` through its own time: 0 to 1 and back, or to and fro. */
function far(spec: MotionStroke, u: number): number {
  if (u <= 0 || u >= 1) return 0;
  const hold = spec.hold ?? 0.3;
  const up = (1 - hold) * 0.42;
  const env = u < up ? smooth(u / up) : smooth((1 - u) / (1 - hold - up));
  return spec.beats ? Math.min(1, env * 1.15) * Math.sin(2 * Math.PI * spec.beats * u) : env;
}

/** The same of one that goes round with a loop, and neither begins nor ends: as far as it goes all the way, or so many whole sways to a round. */
const round = ({ beats }: MotionStroke, u: number): number => (beats ? Math.sin(2 * Math.PI * beats * u) : 1);

/** Lays a gesture as it is `t` through its time, `much` of it, `way` and `place` how it is turned (`Acted`); what it moves the hips by goes into `move`. Says when the last of it is over. */
export function layGesture({ strokes, tall }: Gesture, t: number, side: 1 | -1, much: number, lay: Lay, move: Float32Array, goes = far, way = 0, place = 0): number {
  let last = 1;
  for (const { spec, joints, shapes } of strokes) {
    const [from, to] = [spec.from ?? 0, spec.to ?? 1];
    const whose = spec.side ?? 'struck';
    const over = Math.max(1e-3, to - from);
    const about = spec.toward ? place : spec.along ? way : 0;
    const [s, c] = about ? [Math.sin(about), Math.cos(about)] : [0, 1];
    const wrung = spec.along ? Math.cos(way) : 1; // (from behind a shoulder is driven forward: what it is turned by goes the other way about)
    if (spec.move) {
      const k = goes(spec, (t - from) / over) * much * tall;
      const [x, z] = [spec.move[0] * (whose === 'struck' ? side : whose === 'far' ? -side : 1), spec.move[2]];
      move[0] += (x * c + z * s) * k;
      move[1] += spec.move[1] * k;
      move[2] += (z * c - x * s) * k;
    }
    if (shapes.length && lay.shapes) {
      const k = goes(spec, (t - from) / over) * much;
      last = Math.max(last, to);
      if (k) lay.shapes.any = true;
      for (const [morph, by] of shapes) {
        const drawn = Math.max(-1, Math.min(1, by * k));
        if (drawn > 0) lay.shapes.left[morph] *= 1 - drawn;
        else lay.shapes.stays[morph] *= 1 + drawn;
      }
    }
    for (const j of joints) {
      last = Math.max(last, to + j.behind);
      if ((whose === 'struck' || whose === 'far') && j.side !== 0 && (whose === 'far') !== (j.side !== side)) continue;
      const k = goes(spec, (t - from - j.behind) / over) * much * DEG;
      if (!k) continue;
      if (spec.size) {
        lay.sizes.any = true;
        for (let c = 0; c < 3; c++) lay.sizes.by[j.bone * 3 + c] *= Math.max(LEAST, 1 + (spec.size[c] * k) / DEG);
      }
      const hand = whose === 'own' ? 1 : whose === 'pair' ? (j.side < 0 ? -1 : 1) : side; // (said for its left: the other way about on its right)
      const o = j.bone * 3;
      const [x, z] = [spec.turn[0], spec.turn[2] * hand];
      lay.turn[o] += (x * c + z * s) * k;
      lay.turn[o + 1] += spec.turn[1] * k * hand * wrung;
      lay.turn[o + 2] += (z * c - x * s) * k;
    }
  }
  return last;
}

/** Lays all that is under way, `amount` of it, `dt` on; what is over, or has given way, is let go. */
export function layActed(acts: Acted[], lay: Lay, move: Float32Array, dt: number, amount: number): void {
  for (let i = acts.length - 1; i >= 0; i--) {
    const act = acts[i];
    const { gesture, side, much, way, place, lets } = act;
    const t = (act.at += dt) / gesture.over;
    const stays = lets ? 1 - smooth((act.gone = (act.gone ?? 0) + dt) / lets) : 1;
    if (stays <= 0 || t >= layGesture(gesture, t, side, much * amount * stays, lay, move, far, way, place)) acts.splice(i, 1);
  }
}

const [HIPS, SHAPE] = [-1, -2]; // in `usedBy`: that the hips are carried somewhere, and from here down the model's own shapes

/** All that a gesture moves, done on `side`: bones, the hips if it carries them, and shapes. */
export function usedBy({ strokes }: Gesture, side: 1 | -1): ReadonlySet<number> {
  const uses = new Set<number>();
  for (const { spec, joints, shapes } of strokes) {
    const whose = spec.side ?? 'struck';
    const sided = whose === 'struck' || whose === 'far';
    if (spec.move?.some((v) => v)) uses.add(HIPS);
    for (const [morph] of shapes) uses.add(SHAPE - morph);
    if (!spec.turn.some((v) => v) && !spec.size) continue;
    for (const j of joints) if (!sided || j.side === 0 || (whose === 'far') !== (j.side === side)) uses.add(j.bone);
  }
  return uses;
}

/** What is laid over a clip: from which of its frames to which, or round with it. */
export interface Added { from: number; to: number; round: boolean; loose: boolean; gesture: Gesture }
export type Adds = ReadonlyMap<string, readonly Added[]>;

export const addsOf = (model: CreatureModel, adds: Readonly<Record<string, readonly MotionAdd[]>>): Adds =>
  new Map(Object.entries(adds).map(([clip, list]) => [clip, list.map(({ from, to, round: rounds, loose, does }) => ({ from, to, round: !!rounds, loose: !!loose, gesture: gestureOf(model, does, 1) }))]));

/** What `clip` is given, of either name it goes by. */
const addedTo = (adds: Adds, clip: ModelClip): readonly Added[] | undefined => adds.get(clip.name) ?? adds.get(clipBase(clip.name));

/** All that is moved by what `clip` is given. */
export const movedIn = (adds: Adds, clip: ModelClip): ReadonlySet<number> => new Set((addedTo(adds, clip) ?? []).flatMap(({ gesture }) => [...usedBy(gesture, 1)]));

/** Lays what `clip` is given at its frame `f`, `amount` of it, and `always` of what strikes nothing. */
export function layAdds(adds: Adds, clip: ModelClip, f: number, amount: number, lay: Lay, move: Float32Array, always = amount): void {
  const list = addedTo(adds, clip);
  if (!list) return;
  for (const { from, to, round: rounds, loose, gesture } of list) {
    const much = loose ? always : amount;
    if (much <= 0) continue;
    layGesture(gesture, (f - from) / (to - from), 1, much, lay, move, rounds ? round : far);
    if (clip.loop && !rounds) layGesture(gesture, (f + clip.frames - from) / (to - from), 1, much, lay, move); // (what comes late at a loop's end goes on into its next round)
  }
}
