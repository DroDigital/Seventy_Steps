/**
 * A realm's grade and its 64-colour palette (playtest round 32; data/looks.ts). The grade is a
 * gradient map: the picture's brightness picks a colour along four stops (ink, shade, mid, high), each
 * normalised to its own brightness, so a pixel keeps its light and takes the realm's colour; the post
 * shader mirrors `gradeTint`. The palette the picture is quantised to is built from the same grade,
 * the realm's two accent hues (each as it comes out of the grade), the lantern's warm steps (2026-12-12:
 * three graded as before and five of its own, graded only by the share lamplight no longer keeps,
 * `HDR.keep`), a step of each accent as the lantern lights it, the anomaly colours and four steps of its
 * mist. Pure.
 */

import type { Look } from '../data/looks';
import { HDR } from '../data/fxTuning';
import { ANOMALY, luma, mixRgb, scaleRgb, type Rgb } from './palette';

/** Brightness at which each of the grade's four stops is whole (the post shader's smoothsteps run between them). */
export const GRADE_AT = [0, 0.08, 0.35, 0.8] as const;
export const GRADE_EDGES = [0.08, 0.35, 0.8] as const;

const unit = (c: Rgb): Rgb => scaleRgb(c, 1 / Math.max(luma(c), 0.02));
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The four stops, each at brightness 1 (multiplied by a pixel's own brightness). */
export const gradeTints = (look: Look): readonly [Rgb, Rgb, Rgb, Rgb] => [unit(look.grade[0]), unit(look.grade[1]), unit(look.grade[2]), unit(look.grade[3])];

/** The grade's tint at brightness `l` (the shader's `gradeTint`): `l * gradeTint` is the graded colour. */
export function gradeTint(tints: readonly Rgb[], l: number): Rgb {
  let t = mixRgb(tints[0], tints[1], smooth(0, GRADE_EDGES[0], l));
  t = mixRgb(t, tints[2], smooth(GRADE_EDGES[0], GRADE_EDGES[1], l));
  return mixRgb(t, tints[3], smooth(GRADE_EDGES[1], GRADE_EDGES[2], l));
}

/** The graded ramp's steps (2026-12-12: 23, were 24). */
export const RAMP_STEPS = 23;
const ACCENT_STEPS = [0.08, 0.16, 0.27, 0.42, 0.62, 0.9] as const;
/** A warm light seen through the realm's air, graded as the land is: the moon's glow on cloud, a far town's dome, a lit thing beyond the lamps. */
const FAR_STEPS = [0.19, 0.42, 0.8] as const;
/** The lantern's own steps, almost none of the grade in them: what a lamp lit keeps its colour (shaders/lightKeep.ts). */
const LANTERN_STEPS = [0.07, 0.16, 0.3, 0.52, 0.9] as const;
/** Each accent as lamplight shows it. */
const LIT_STEPS = [0.24] as const;
const MIST_STEPS = [0.25, 0.45, 0.7, 1] as const;
const WHITE: Rgb = [1, 1, 1];
/** The lantern's own warm light (the investigator carries it into every realm): its steps keep lantern-lit ground warm where a cold grade has no warm colour to snap to. */
const LANTERN: Rgb = [1, 0.82, 0.58];
/** ...and what it is at the dim rim of its pool: a flame's light reddens as it fails. */
const EMBER: Rgb = [1, 0.72, 0.44];

/** Where the anomaly colours lie in a palette: from, and to (not including); the post shader makes them dearer to match (shaders/post.ts), so an ordinary pixel never snaps to one. */
export const ANOMALY_FROM = RAMP_STEPS + 2 * ACCENT_STEPS.length + FAR_STEPS.length + LANTERN_STEPS.length + 2 * LIT_STEPS.length;
export const ANOMALY_TO = ANOMALY_FROM + 3 * 5;

const clamp = (c: Rgb): Rgb => [Math.min(c[0], 1), Math.min(c[1], 1), Math.min(c[2], 1)];
const atLuma = (c: Rgb, l: number): Rgb => scaleRgb(c, l / Math.max(luma(c), 0.05));

/**
 * At most 64 colours: the graded ramp, each accent as it comes out of the grade, the lamplight's own colours, the anomalies' ramps, the mist's steps.
 * 2026-12-12: a lamp's light keeps its own colour through the grade (shaders/lightKeep.ts), so the picture needs colours for it to land on: the
 * lantern has five steps of its own (warmer at the rim of its pool, its flame's colour at the middle, almost none of the grade in them) and
 * each accent one as lamplight shows it (the realm's brick, ivy or moss under a warm light). Three graded steps of the lantern's hue stay for
 * warm light seen through the realm's air: a first cut that gave them all to the lamplight (and the ramp only 20) sent the moon's glow on a
 * rain cloud to the lantern's orange and a lamp's glow in the Dreamlands' mist to an anomaly's pale magenta, for want of a nearer colour.
 */
export function buildRealmPalette(look: Look): Rgb[] {
  const tints = gradeTints(look);
  const share = 1 - look.native; // how much of a pixel the grade takes
  const lit = share * (1 - HDR.keep); // ...and of one a lamp lit
  const graded = (own: Rgb, l: number, k: number): Rgb => clamp(mixRgb(own, scaleRgb(gradeTint(tints, l), l), k));
  const out: Rgb[] = [];
  for (let i = 0; i < RAMP_STEPS; i++) {
    const l = Math.pow(i / (RAMP_STEPS - 1), 1.5);
    out.push(clamp(scaleRgb(gradeTint(tints, l), l)));
  }
  for (const colour of look.accents) for (const l of ACCENT_STEPS) out.push(graded(atLuma(colour, l), l, share));
  for (const l of FAR_STEPS) out.push(graded(atLuma(LANTERN, l), l, share));
  for (const l of LANTERN_STEPS) out.push(graded(atLuma(mixRgb(EMBER, LANTERN, smooth(0.08, 0.55, l)), l), l, lit));
  for (const colour of look.accents) {
    const warm: Rgb = [colour[0] * LANTERN[0], colour[1] * LANTERN[1], colour[2] * LANTERN[2]];
    for (const l of LIT_STEPS) out.push(graded(atLuma(warm, l), l, lit));
  }
  for (const a of Object.values(ANOMALY)) out.push(scaleRgb(a, 0.5), scaleRgb(a, 0.75), a, mixRgb(a, WHITE, 0.35), mixRgb(a, WHITE, 0.65));
  for (const k of MIST_STEPS) out.push(clamp(scaleRgb(look.mist, k)));
  return out;
}
