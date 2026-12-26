/**
 * What goes on in people who only sit, wait or listen (2026-12-26; public/film/motion.bin, made by tools/film/motion.py from recordings of people): how far their hips go, and each
 * joint's turn away from the way it is mostly held, in the frame of what it hangs from. It goes round without a seam, and is read smoothly at any time. No Three.js.
 */

import type { V3 } from '../../data/film';

export type MoveName = 'listens' | 'old' | 'idles' | 'sits';
export type MoveJoint = 'body' | 'torso' | 'chest' | 'head' | 'clavR' | 'clavL' | 'armR' | 'armL' | 'elbowR' | 'elbowL';
interface Clip {
  frames: number;
  /** The hips' going and every joint's turn, three numbers each, frame after frame. */
  rows: Int16Array;
}
export interface Moves {
  rate: number;
  unit: number;
  joints: readonly MoveJoint[];
  clips: ReadonlyMap<string, Clip>;
}

export function readMoves(file: ArrayBuffer): Moves {
  if (new TextDecoder().decode(new Uint8Array(file, 0, 4)) !== 'MOVE') throw new Error('no recording of a movement');
  const long = new DataView(file).getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 8, long))) as { rate: number; unit: number; joints: MoveJoint[]; clips: { name: string; frames: number }[] };
  const wide = 3 * (head.joints.length + 1);
  let at = 8 + long;
  const clips = new Map<string, Clip>();
  for (const { name, frames } of head.clips) {
    clips.set(name, { frames, rows: new Int16Array(file.slice(at, at + frames * wide * 2)) });
    at += frames * wide * 2;
  }
  return { rate: head.rate, unit: head.unit, joints: head.joints, clips };
}

let moves: Moves | null = null;
let coming: Promise<void> | null = null;
export const giveMoves = (m: Moves): void => void (moves = m);

/** Sends for them, once. Without them people keep stiller, and that is all. */
export function bringMoves(): Promise<void> {
  if (moves) return Promise.resolve();
  coming ??= fetch(`${import.meta.env.BASE_URL}film/motion.bin`)
    .then(async (r) => (r.ok ? giveMoves(readMoves(await r.arrayBuffer())) : Promise.reject(new Error(String(r.status)))))
    .catch((e: unknown) => console.warn('the films’ movements did not come', e))
    .finally(() => (coming = null));
  return coming;
}

/** Someone's own movement at a moment: their hips' going in metres, and what joint `j` is turned by (about that axis, by its length in radians). */
export interface Moving {
  readonly going: V3;
  of(j: MoveJoint): V3;
}
const STILL: Moving = { going: [0, 0, 0], of: () => [0, 0, 0] };

/** `seed`: where in the recording they begin, so that no two keep time with each other. */
export function moving(name: MoveName, time: number, seed: number): Moving {
  const clip = moves?.clips.get(name);
  if (!moves || !clip) return STILL;
  const { rate, unit, joints } = moves;
  const wide = 3 * (joints.length + 1);
  const at = time * rate + ((seed * 0.618034) % 1) * clip.frames;
  const beat = Math.floor(at);
  const u = at - beat;
  const weights = [(1 - u) ** 3 / 6, (3 * u ** 3 - 6 * u * u + 4) / 6, (-3 * u ** 3 + 3 * u * u + 3 * u + 1) / 6, u ** 3 / 6]; // (a curve with no corner in it, in its speed neither)
  const frames = [-1, 0, 1, 2].map((k) => (((beat + k) % clip.frames) + clip.frames) % clip.frames);
  const three = (from: number): V3 => [0, 1, 2].map((a) => unit * weights.reduce((sum, w, k) => sum + w * clip.rows[frames[k] * wide + from + a], 0)) as unknown as V3;
  return { going: three(0), of: (j) => three(3 * (joints.indexOf(j) + 1)) };
}

/** How much of what was recorded is laid on somebody of a film: whoever was recorded was in none, and moved about more than anyone does before a lens. */
export const SHARE: Readonly<Record<MoveName, { going: number; back: number; head: number; arms: number }>> = {
  listens: { going: 0.35, back: 0.75, head: 0.5, arms: 0.16 },
  old: { going: 0.1, back: 0.2, head: 0.3, arms: 0.22 },
  idles: { going: 0.13, back: 0.42, head: 0.5, arms: 0.3 },
  sits: { going: 0, back: 0.3, head: 0.62, arms: 0.4 },
};

/** How far their hips have gone from where they stand at ease, metres: for a pose whose feet are planted after (filmPoses.ts `stand`). */
export function swaying(time: number, seed: number, as: MoveName = 'idles'): V3 {
  const { going } = moving(as, time, seed);
  return going.map((x) => x * SHARE[as].going) as unknown as V3;
}
