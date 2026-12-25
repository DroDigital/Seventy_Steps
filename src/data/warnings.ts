/**
 * What a blow warns of on the ground, and when (docs/FX_FIDELITY.md, "The warnings"). The author, 2026-12-21: "Not every attack will be
 * preceded by a warning; notifications will be reserved exclusively for events that players cannot anticipate or time, such as tentacles
 * emerging from the ground or sanity-based attacks, etc." So a blow that the body shows has none; what is left is told from the blow's
 * own data, and a new blow is sorted as it is written:
 *   `marks`  ground that will open, or be fallen on: nothing of the body shows where or when;
 *   `lob`    where a thing thrown high will land;     `pool`  how far what it spills will spread;
 *   `heart`  a beam whose heart is not the body;      `pull`  a vortex's reach;     `blast`  the blow at its heart;
 *   `gaze`   a look bent on the investigator;         `mind`  a pulse of dread: how far it carries.
 * Every one closes the same way in its last `CLOSE` frames, however long the blow is held before them: a delay is a hold, never a slower
 * close. Pure data and small maths.
 */

import type { MoveDef } from './moves';

export type WarningKind = 'marks' | 'lob' | 'pool' | 'heart' | 'pull' | 'blast' | 'gaze' | 'mind';
export interface Warning { kind: WarningKind; lands: number } // (`lands`: the first frame it does what it warns of)

/** Frames in which every warning closes on its blow, the same for every creature. */
export const CLOSE = 20;
/** How much of its light a warning has while it only waits, and as it lands. */
export const WARN = { waits: 0.6, lands: 1, in: 10 } as const; // (`in`: frames it takes to come up)

/** What `def` warns of; `then`: the blow it runs on into (a pull's blast is its follower's). */
export function warningsOf(def: MoveDef, then?: MoveDef): readonly Warning[] {
  const out: Warning[] = [];
  if (def.marks) out.push({ kind: 'marks', lands: def.marks.frame });
  if (def.volley?.lob) out.push({ kind: 'lob', lands: def.volley.frame });
  if (def.pool) out.push({ kind: 'pool', lands: def.pool.frame });
  if (def.sweep?.heart) out.push({ kind: 'heart', lands: def.sweep.window[0] });
  if (def.pull) out.push({ kind: 'pull', lands: def.pull.window[0] });
  if (def.pull && then?.hit) out.push({ kind: 'blast', lands: def.pull.window[1] });
  if (def.effect?.kind === 'gaze') out.push({ kind: 'gaze', lands: def.effect.window[0] });
  if (def.sanity && !def.sanity.sight) out.push({ kind: 'mind', lands: def.sanity.window[0] });
  return out;
}

/**
 * What an ordinary creature's blow warns of (2026-12-25): the same, but for a stone or a bone thrown at the investigator, which is seen in its
 * hand and in the air. What spills where it lands is still shown.
 */
export const foeWarningsOf = (def: MoveDef): readonly Warning[] => warningsOf(def).filter((w) => w.kind !== 'lob' || !!def.volley?.pool);

const clamp1 = (v: number): number => Math.min(1, Math.max(0, v));

/** How far a warning has closed, 0 (it waits) .. 1 (it lands), `left` frames before it does: slow, then quick. */
export const closed = (left: number): number => clamp1(1 - left / CLOSE) ** 1.6;

/** How bright it is, `frame` frames after it began and `left` before it lands. */
export const litOf = (frame: number, left: number): number => clamp1(frame / WARN.in) * (WARN.waits + (WARN.lands - WARN.waits) * closed(left));
