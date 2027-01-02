/**
 * How the court of Azathoth keeps his time (2026-12-24, Phase 20d; docs/creature_models/azathoth.md, "The court plays its part"): the thirteen on
 * the wall, the five beyond it, the great flutes, the drums, and the small cold lights over the dancers' heads. Four of his blows are theirs, so
 * they are seen to make them: a dancer comes down as its stamp breaks, the drums are struck, the flutes lean in as the sound goes out. Otherwise
 * they dance "slowly, awkwardly, and absurdly", a little faster in each part of the fight. Frames are data/attacks.ts'. Pure: no Three.js.
 */

import { ATTACKS } from '../data/attacks';
import { PIPING } from '../data/courtPiping';
import type { Piper } from './courtPipes';

export type CourtPart = 'dancer' | 'light' | 'flute' | 'drum';

/** What is known of the fight now. Seconds. */
export interface CourtBeat {
  swing: number; // the dance's own clock, in steps: it runs faster in each part of the fight, and stands when he stops it (`tempoAt`)
  phase: number;
  acting: number; // since the change of phase he is in began; below nought: none
  over: number; // since he was put to sleep; below nought: he was not
  moves: readonly { move: string; at: number }[]; // what he has begun in the last few seconds, and how long ago
  pipes?: readonly Piper[]; // which of the flutes has a tune now, and where in it it is (courtPiping.ts): what is heard of them is seen
}

/** How a thing of the court stands off where its place set it: metres, radians, times its size. */
export interface CourtPose { up: number; lean: number; side: number; turn: number; tall: number; wide: number; lit: number; inward: number }

const TAU = Math.PI * 2;
const HZ = 60;
/** Steps a second in each part of the fight: the last is too fast. */
export const COURT_TEMPO: readonly number[] = [0.42, 0.55, 0.72, 1.35];
/** The frames of the change that stops everything (tools/creatures/creatures/azathoth_fall.py `stops`), and of the one that puts the lights out. */
export const COURT_STOPS = { phase: 3, from: 14 / HZ, to: 90 / HZ } as const;
export const COURT_DARK = { phase: 1, from: 12 / HZ, each: 4 / HZ, back: 108 / HZ } as const;
const FALLS = 3.2; // seconds the last of them takes to stop, once he sleeps

const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x));
const ease = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Struck at nought: out and back, less each time. */
const ring = (t: number, period: number, dies: number): number => (t <= 0 ? 0 : Math.exp(-t / dies) * Math.sin((TAU * t) / period));

/** How fast the dance goes now: his part of the fight's own, nothing while he has stopped it, and running down once he sleeps. */
export function tempoAt(b: Pick<CourtBeat, 'phase' | 'acting' | 'over'>): number {
  if (b.over >= 0) return COURT_TEMPO[0] * clamp(1 - b.over / FALLS);
  if (b.phase === COURT_STOPS.phase && b.acting >= COURT_STOPS.from && b.acting < COURT_STOPS.to) return 0;
  return COURT_TEMPO[clamp(b.phase, 0, COURT_TEMPO.length - 1)];
}

/** How many of the drums' slow beats have fallen by this much of the dance: two to a step. */
export const beatsBy = (swing: number): number => Math.floor(swing * 2);

/** The frame dancer `n`'s stamp breaks the ground on, of `dance`. */
export const stampAt = (n: number): number => { const d = ATTACKS.dance; return d.windup + d.marks!.delay + d.marks!.stagger * n; };
/** When the drums are struck, of a blow of his (frames). */
export function beatsOf(move: string): readonly number[] {
  if (move === 'drumbeat') { const d = ATTACKS.drumbeat; const m = d.marks!; return [d.windup / 2, d.windup, d.windup * 1.5, d.windup + m.delay, d.windup + m.delay + m.stagger]; }
  return move === 'crescendo' ? [6, 15, 23, 30, 36] : [];
}
/** When the sound goes out of the flutes. */
export function noteOf(move: string): number | undefined {
  return move === 'dirge' || move === 'dirge_2' || move === 'dirge_3' ? ATTACKS[move].windup : move === 'crescendo' ? 36 : undefined;
}

/** How hard flute `n` is blown now, 0 to 1, and how high the note is, -1 to 1: it bends into each, lets up a little while that is held, and goes back from it. */
export function blown(n: number, pipes: readonly Piper[] = []): { hard: number; high: number } {
  let [hard, high] = [0, 0];
  for (const p of pipes) if (p.n === n) for (const { at, held, overtone } of p.notes) {
    const t = p.t - at;
    if (t < -0.14 || t > held + 0.5) continue;
    const now = p.much * ease(-0.14, 0.2, t) * (1 - 0.45 * ease(0.2, Math.max(0.3, held), t)) * (1 - ease(held - 0.05, held + 0.5, t));
    [hard, high] = [hard + now, high + now * ((overtone - 10.5) / 2.5)];
  }
  return { hard: Math.min(1, hard), high: hard > 1 ? high / hard : high };
}

/** How piece `n` of a kind stands. */
export function courtPose(part: CourtPart, n: number, b: CourtBeat): CourtPose {
  const p: CourtPose = { up: 0, lean: 0, side: 0, turn: 0, tall: 1, wide: 1, lit: 1, inward: 0 };
  const loud = b.over >= 0 ? clamp(1 - b.over / FALLS) : 1;
  if (part === 'drum') {
    let hit = 0;
    const beat = (b.swing * 2) % 1; // the slow beating that never leaves off: muffled till he turns over
    hit += (b.phase > 0 ? 0.55 : 0.22) * loud * ring(beat / Math.max(tempoAt(b) * 2, 0.4), 0.16, 0.10);
    for (const m of b.moves) for (const f of beatsOf(m.move)) hit += ring(m.at - f / HZ, 0.17, 0.13);
    p.tall = 1 - 0.16 * hit;
    p.wide = 1 + 0.08 * hit;
    return p;
  }
  if (part === 'flute') {
    const a = TAU * b.swing * 0.5 + n * 1.7;
    [p.lean, p.side] = [0.014 * Math.sin(a) * loud, 0.018 * Math.sin(a * 0.5 + n) * loud];
    for (const m of b.moves) {
      const at = noteOf(m.move);
      if (at === undefined) continue;
      const t = m.at - at / HZ;
      p.lean += 0.085 * ease(-Math.min(0.6, at / HZ), -0.05, t) * (1 - ease(0.05, 0.5, t)) + 0.05 * ring(t - n * 0.03, 0.22, 0.16);
      p.tall += 0.05 * ease(-0.4, 0, t) * (1 - ease(0, 0.4, t));
    }
    const note = blown(n, b.pipes);
    [p.lean, p.side, p.tall] = [p.lean + 0.06 * note.hard, p.side + 0.035 * note.high, p.tall + 0.018 * note.hard];
    return p;
  }
  // a dancer, and the light over its head, which goes where it goes
  const [far, mine] = [n >= 13, b.swing + (n * 5) / 13];
  const a = TAU * mine * (far ? 0.5 : 1);
  const much = (far ? 1.5 : 1) * loud;
  p.up = (far ? 0.5 : 0.35) * Math.max(0, Math.sin(a)) ** 2 * loud;
  p.lean = (0.10 * Math.sin(a + 0.7) + 0.05 * Math.sin(2 * a + n)) * much;
  p.side = (0.14 * Math.sin(a * 0.5 + n) + 0.05 * Math.sin(1.5 * a)) * much;
  p.turn = 0.30 * Math.sin(a * 0.25 + n * 2.1) * loud;
  p.tall = 1 + 0.05 * Math.sin(a + 0.3) * loud;
  p.wide = 1 - 0.03 * Math.sin(a + 0.3) * loud;
  for (const m of b.moves) {
    if (m.move === 'dance' && !far) {
      const step = m.at - (19 + 5.4 * n) / HZ; // round once, a step each...
      if (step > -0.3 && step < 0) p.up += 0.7 * Math.sin((Math.PI * (step + 0.3)) / 0.3);
      const t = m.at - stampAt(n) / HZ; // ...and then each comes down in its turn, and the ground breaks where it does
      if (t > -0.55 && t < 0) { const u = (t + 0.55) / 0.55; p.up += 3.0 * 4 * u * (1 - u); p.turn += TAU * ease(0, 1, u); p.tall += 0.14 * Math.sin(Math.PI * u); }
      if (t < -0.4 && t > -1) p.tall -= 0.16 * ease(-0.95, -0.6, t) * (1 - ease(-0.6, -0.45, t)); // (it gathers itself)
      const down = Math.exp(-Math.max(t, 0) / 0.12) * (t >= 0 ? 1 : 0);
      [p.tall, p.wide] = [p.tall - 0.26 * down, p.wide + 0.14 * down];
    } else if (m.move === 'crescendo') {
      for (const f of beatsOf(m.move)) { const t = m.at - f / HZ; if (t > -0.14 && t < 0) p.up += 0.8 * Math.sin((Math.PI * (t + 0.14)) / 0.14); }
    } else if (m.move === 'maelstrom') { // what draws the court in draws them
      const e = ease(0.4, 1.0, m.at) * (1 - ease(2.1, 2.35, m.at));
      [p.lean, p.inward] = [p.lean + 0.30 * e, 1.2 * e];
    }
  }
  if (b.over >= 0) { // he sleeps: they stand as they stopped, their heads down
    const e = ease(0.2 + (n % 13) * 0.12, 1.6 + (n % 13) * 0.12, b.over);
    [p.lean, p.tall] = [p.lean + 0.16 * e, p.tall - 0.05 * e];
    p.lit = 1 - ease(0.6 + (n % 13) * 0.18, 1.0 + (n % 13) * 0.18, b.over);
    if (n === PIPING.light) p.lit = Math.max(p.lit, 0.7 * blown(PIPING.piper, b.pipes).hard); // (and when one of them begins again, the light by its head comes up with every note)
  } else if (b.phase === COURT_DARK.phase && b.acting >= 0) { // one by one, all round; and when they are lit again he lies nearer
    const out = COURT_DARK.from + (n % 13) * COURT_DARK.each;
    p.lit = Math.max(1 - ease(out, out + 0.1, b.acting), ease(COURT_DARK.back + (n % 13) * 0.02, COURT_DARK.back + 0.15 + (n % 13) * 0.02, b.acting));
  }
  return p;
}
