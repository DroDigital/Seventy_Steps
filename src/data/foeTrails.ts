/**
 * What the limb of an ordinary creature draws through the air as it strikes (docs/FX_FIDELITY.md; render/foeBody.ts, render/bodyTrails.ts).
 * Its blow already says what it is struck with (data/foeBlows.ts: the mark, the tempo, the matter, three hues); this says what each of
 * those is as a track behind the thing itself: three lines for a hand of claws, one thread for a tail, a stitched one for a needle, a clean
 * smear for a blade, torn matter for ooze and earth, a glow for a spell's hand. So every creature's track is told from its own line, and a
 * new creature needs none here. Lengths are metres and shares of the limb's own edge. Numbers only.
 */

import type { FoeBlow, Mark, Matter } from './foeBlows';

export interface FoeTrail {
  lines: number; clean: number; glow: number; // (render/bodyTrails.ts `TrailGrain`)
  wide: number; // how broad it is, of the edge of the limb that strikes
  life: readonly [number, number]; // seconds it lasts, at the least speed that draws one and at the full
  carry: number; // of the limb's own speed that it keeps
  falls: number; // m/s² (negative: it rises)
}

type Form = Omit<FoeTrail, 'glow'>;
const FORMS: Readonly<Record<Mark, Form>> = {
  rake: { lines: 3, clean: 1, wide: 2, life: [0.14, 0.24], carry: 0.02, falls: 0 }, // claws: a line for each
  jaws: { lines: 2, clean: 1, wide: 1.1, life: [0.12, 0.2], carry: 0.02, falls: 0 }, // teeth, above and below
  crescent: { lines: 0, clean: 1, wide: 1.6, life: [0.11, 0.18], carry: 0.02, falls: 0 }, // a blade, a fist, a forearm: one smear, bright along its edge
  lash: { lines: 1, clean: 1, wide: 0.8, life: [0.16, 0.28], carry: 0.05, falls: 0 }, // a tail, a feeler: a thread
  glint: { lines: 1, clean: 1, wide: 0.5, life: [0.12, 0.2], carry: 0, falls: 0 }, // steel, crystal: a hair of light
  dash: { lines: -2, clean: 1, wide: 1, life: [0.16, 0.26], carry: 0.02, falls: 0 }, // a needle, a spear's point: stitches
  splat: { lines: 0, clean: 0, wide: 1.2, life: [0.3, 0.46], carry: 0.2, falls: 7 }, // ooze: it hangs from the limb and drops
  ripple: { lines: 0, clean: 0.35, wide: 1.5, life: [0.22, 0.34], carry: 0.08, falls: 2 }, // a great slow fist: the air it moves, and what falls off it
  swirl: { lines: 0, clean: 0.5, wide: 1.3, life: [0.26, 0.42], carry: 0.1, falls: -0.6 },
  sigil: { lines: 2, clean: 0.85, wide: 1.3, life: [0.2, 0.34], carry: 0.03, falls: -0.4 },
  eye: { lines: 0, clean: 0.6, wide: 1.2, life: [0.24, 0.38], carry: 0.06, falls: -0.3 },
  plume: { lines: 0, clean: 0.25, wide: 1.5, life: [0.3, 0.5], carry: 0.12, falls: -0.9 }, // breath, gas, smoke
};

/** The light each matter gives of itself: a dark thing takes the scene's, an ember its own. */
const GLOWS: Readonly<Record<Matter, number>> = { none: 0.2, brine: 0.2, ash: 0.15, dust: 0.14, spore: 0.24, frost: 0.34, ichor: 0.12, ember: 0.6, mote: 0.42, down: 0.16 };

/** What is wet keeps some of its water between its lines: a webbed hand's track is a sheet that parts, where a dry claw's are lines (render/bodyTrails.ts `hair`). */
const WET: ReadonlySet<Matter> = new Set<Matter>(['brine', 'ichor']);
const WET_CLEAN = 0.92;

/** How the tempo of a blow stretches its track (as it does its mark: data/foeTuning.ts `tempo`). */
const LASTS = { snap: 0.85, drag: 1.2, bloom: 1.25, settle: 1.3, flutter: 1.1, pulse: 1 } as const;

const made = new Map<string, FoeTrail>();
/** The track of a limb that strikes as `blow` says. */
export function foeTrail(blow: FoeBlow): FoeTrail {
  const key = `${blow.mark}:${blow.tempo}:${blow.matter}`;
  let t = made.get(key);
  if (!t) {
    const [form, k] = [FORMS[blow.mark], LASTS[blow.tempo]];
    made.set(key, (t = { ...form, clean: WET.has(blow.matter) ? Math.min(form.clean, WET_CLEAN) : form.clean, glow: GLOWS[blow.matter], life: [form.life[0] * k, form.life[1] * k], falls: form.falls + (blow.tempo === 'settle' ? 1.2 : 0) }));
  }
  return t;
}

export const FOE_BODY = {
  before: 5, after: 3, // frames before a blow lands and past its end that its limbs draw
  least: 1.8, full: 9, // m/s a tip must go at to draw a track, and at which it is whole
  whole: [0.4, 1] as readonly [number, number], // how much of one it is, at those
  far: 0.6, // ...and of that, for a creature of the crowd's second rank (render/foeCrowd.ts), which draws one limb and no more
  step: 0.045, // of its height between two rows
  drag: 3, // per second
  shed: 9, // drops or grains a second a limb at full speed lets go of
  stamp: 2, // frames after it lands that a bite, a thrust or a grab leaves its mark: as it closes
  lights: 0.3, // the least glow of a track (`GLOWS`) whose blow lights what is about it: an ember, a mote, frost; a bare claw gives no light
  light: { least: 0.52, per: 0.14, most: 0.72 }, // ...and how wide that light is, of the blow's own radius: more for a larger body
  slowMark: 4, // m/s: a stroke slower than this has drawn no track to speak of, and leaves its mark instead
  land: { touch: 0.05, slow: 1.6, again: 0.35, beside: 0.2, within: [14, 9] as readonly [number, number] }, // of its height over the ground that counts as come down; m/s; the seconds and the share of its height within which two hands come down as one; frames either side of the blow
  skirt: { from: 0.06, to: 0.3, up: 0.07, life: 0.6, lean: 1.5, solid: 0.6 }, // the low roll of dust it throws up, of its height
  crown: { from: 0.05, to: 0.17, up: 0.17, life: 0.55, lean: 0.6, foam: 0.34 }, // or, in water, the crown
  ring: { from: 0.35, to: 1.1, up: 0.1, life: 0.6 }, // a blow all round it: of the blow's own radius, and of its height
  breath: { reach: 1.1, size: 0.09, life: 0.5 }, // metres a voice's breath goes from its mouth
  warned: 45, // metres within which its warnings are drawn
} as const;
