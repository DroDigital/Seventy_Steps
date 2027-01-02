/**
 * How the great ones at the horizon move (2026-12-31; docs/HORIZON.md; render/far/farPose.ts turns their joints): slowly, all of them, for they are
 * vast; each part in its own time, and none of it stiff. A `sway` goes through every joint whose name begins as it says, one after the other; a
 * `gaze` turns the head toward where the investigator stands, or, of what is carved, only while no one is looking. By the model's id. Data only.
 */

export interface Sway {
  joint: string; // the names it goes through begin with this
  axis: 0 | 1 | 2; // about x (nodding), y (turning) or z (leaning), in the body's own frame
  degrees: number;
  every: number; // seconds to a whole sway
  lag: number; // turns each next joint of them lags the one before
  phase?: number; // turns
  lean?: number; // degrees it is held from how it was made
}

export interface Gaze {
  joints: readonly string[]; // the turn is shared among those of one neck, evenly; of two heads each has all of it
  most: number; // degrees to either side
  nod: number; // degrees down toward whoever is looked at, when it looks
  pace: number; // degrees a second
  unseen?: true; // carved: it moves only while out of the picture, and then at once
}

/** Something that walks: its legs' joints (hip, knee, foot) lifted one after another, and how fast it goes along (metres a second, to its own left). */
export interface Walk { legs: readonly (readonly [hip: string, knee: string])[]; every: number; stride: number; bend: number; pace: number; span: number }

/** What hangs loose on it (sails, streamers, weed, a hem: marked in its model, tools/far/studio_sculpt.py `loosen`) goes with the air: metres its loosest goes, metres from wave to wave, and the seconds one takes to go by. */
export interface Loose { reach: number; long: number; every: number }

export interface FarMotion { sways: readonly Sway[]; gaze?: Gaze; walk?: Walk; loose?: Loose }

const sway = (joint: string, axis: 0 | 1 | 2, degrees: number, every: number, lag = 0, phase = 0): Sway => ({ joint, axis, degrees, every, lag, phase });

/** A dancer's: it winds from its foot up, each part after the one under it, and turns as it goes. */
const dance = (k: number): Sway[] => [sway(`d${k}part`, 2, 5 + (k % 3) * 1.5, 5.2 + k * 0.7, 0.16, k * 0.37), sway(`d${k}part`, 0, 3.5, 7.4 + k * 0.5, 0.13, k * 0.21), sway(`d${k}part`, 1, 7, 9.1 + k * 0.4, 0.1, k * 0.53)];

/** And its arms, each flung about in its own time, and its hands after it. */
const flung = (k: number): Sway[] => [0, 1, 2, 3].flatMap((a) => [sway(`d${k}arm${a}`, 2, 11 + 3 * ((a + k) % 3), 3.1 + 0.45 * ((a * 2 + k) % 5), 0, a * 0.29 + k * 0.17), sway(`d${k}arm${a}`, 0, 9, 4.3 + 0.38 * ((a + k * 3) % 4), 0, a * 0.41)]);

/** A ship's oars, all together or nearly: they reach forward, dip, are drawn through the water, and are lifted. `lag`: the stroke running up her from stern to bow. */
const row = (every: number, reach: number, dip: number, lag = 0): Sway[] => ['l', 'r'].flatMap((s, k) => [sway(`oar${s}`, 1, k ? reach : -reach, every, lag, 0.25), sway(`oar${s}`, 2, k ? -dip : dip, every, lag)]);

export const FAR_MOTION: Readonly<Record<string, FarMotion>> = {
  // on its hands and knees: its weight goes from one hand to the other, and its head comes round to where one stands
  kneeling: { sways: [sway('chest', 0, 1.3, 23), sway('chest', 2, 0.8, 9.5), sway('neck', 2, 2.2, 14.5, 0, 0.2), sway('head', 0, 2.4, 19, 0, 0.35)], gaze: { joints: ['neck', 'head'], most: 46, nod: 4, pace: 0.7 }, loose: { reach: 7, long: 120, every: 7 } },
  // it holds the stone, and heaves, and lays its head to it
  embracing: { sways: [sway('chest', 0, 1.5, 9), sway('chest', 2, 1, 21), sway('head', 0, 2.6, 16, 0, -0.2), sway('head', 1, 3.2, 27), sway('fin', 1, 4, 13)], loose: { reach: 9, long: 110, every: 6 } },
  // carved out of the mountains: they have never moved while they were looked at
  carven: { sways: [], gaze: { joints: ['head0', 'head1'], most: 62, nod: 9, pace: 0, unseen: true } },
  // "they were swaying in some curious rhythm", each to its own
  seated: { sways: [sway('body', 2, 1.8, 13), sway('head', 0, 3, 13, 0, -0.18), sway('head', 1, 4, 29)], loose: { reach: 8, long: 150, every: 5.5 } },
  wood_body: { sways: [sway('chest', 0, 1, 14), sway('chest', 2, 0.7, 14, 0, 0.25), sway('head', 2, 2.2, 23), sway('head', 0, 1.4, 14, 0, -0.2)], gaze: { joints: ['head'], most: 30, nod: 0, pace: 0.5 }, loose: { reach: 7, long: 140, every: 8 } },
  strider: { sways: [sway('trunk', 2, 7, 8, 0.15), sway('trunk', 0, 6, 11, 0.12)], walk: { legs: [['hip0', 'knee0'], ['hip3', 'knee3'], ['hip2', 'knee2'], ['hip1', 'knee1']], every: 9, stride: 13, bend: 24, pace: 34, span: 3400 } },
  // the congeries: each globe hung on a place of its own, and going slowly about it, so that they pass before and behind one another
  spheres: { sways: [sway('globe', 2, 7, 23, 0.19), sway('globe', 0, 9, 31, 0.27), sway('root', 1, 1.6, 67), sway('root', 2, 1.1, 41)] },
  // what goes upon the sea (render/sights/ships.ts): "its long strange tiers of oars moving rhythmically"
  white_ship: { sways: row(5.6, 17, 8, 0.012), loose: { reach: 1.5, long: 26, every: 4.6 } }, // (her sails fill and ease as a sleeper breathes)
  galley: { sways: row(4.2, 18, 9, 0.008), loose: { reach: 1.9, long: 13, every: 1.9 } },
  black_galley: { sways: row(1.75, 21, 8) }, // (too quick, and all as one; and there is no wind in her sail)
  derelict: { sways: [], loose: { reach: 1.5, long: 15, every: 3.2 } },
  // the weed on the risen city, and what still runs out of it
  rlyeh: { sways: [], loose: { reach: 3.2, long: 34, every: 5.2 } },
  rlyeh_shore: { sways: [], loose: { reach: 2.2, long: 26, every: 4.6 } },
  // what Devil Reef took: the swell works under each half of her by itself, and lets it down again
  wreck: { sways: [sway('after', 2, 1.7, 7.3), sway('after', 0, 1.1, 7.3, 0, 0.22), sway('bow', 2, 2.8, 6.1, 0, 0.4), sway('bow', 0, 2.1, 7.3, 0, 0.55)], loose: { reach: 1.4, long: 14, every: 3.4 } },
  // riding at anchor: the swell goes under them from bow to stern, and their streamers run out
  galley_moored: { sways: [sway('hull', 2, 2, 6.7), sway('hull', 0, 1.4, 8.9, 0, 0.3), sway('hull', 1, 3, 31)], loose: { reach: 1.9, long: 13, every: 2.1 } },
  pipers: { sways: [...[0, 1, 2, 3, 4, 5].flatMap(dance), ...[0, 2, 4].flatMap(flung)], loose: { reach: 7, long: 70, every: 3.7 } },
};

const NONE: Loose = { reach: 0, long: 1, every: 1 };

/** The same as the shader reads it: metres, waves to a metre (as radians), radians a second. */
export function looseOf(id: string): [number, number, number] {
  const { reach, long, every } = FAR_MOTION[id]?.loose ?? NONE;
  return [reach, (2 * Math.PI) / long, (2 * Math.PI) / every];
}
