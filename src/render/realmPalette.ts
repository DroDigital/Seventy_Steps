/**
 * A realm's grade and its palette (playtest round 32; data/looks.ts): 64 colours of its own, then those every realm shares: (2026-12-23) 33 of what has little
 * colour of its own, (2026-12-22) 35 of fire, and those of the flames that are blue, green and violet with the white of the hottest of any, which only a flame
 * is shown in. The grade is a gradient map: the picture's brightness picks a colour along four stops (ink, shade, mid, high), each
 * normalised to its own brightness, so a pixel keeps its light and takes the realm's colour; the post
 * shader mirrors `gradeTint`. The palette the picture is quantised to is built from the same grade,
 * the realm's two accent hues (each as it comes out of the grade), the lantern's warm steps (2026-12-12:
 * three graded as before and six of its own, graded only by the share lamplight no longer keeps,
 * `HDR.keep`), a step of each accent as the lantern lights it, the anomaly colours and nine steps of its
 * mist (2026-12-23: four until then); the colours of fire are nine steps of a flame's own ramp and twenty-six of what a flame lights. Pure.
 */

import type { Look } from '../data/looks';
import { HDR } from '../data/fxTuning';
import { flameColour, HUE_ORDER } from './flameRamp';
import { ANOMALY, luma, mixRgb, scaleRgb, type Rgb } from './palette';
import { anomalyNear } from './shaders/lightKeep';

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

/** The graded ramp's steps (2026-12-12: 23, were 24; 2026-12-23: 17, the rest given to the lantern's step at 0.22 and to the mist: see `MIST_STEPS`). */
export const RAMP_STEPS = 17;
const ACCENT_STEPS = [0.08, 0.16, 0.27, 0.42, 0.62, 0.9] as const;
/** A warm light seen through the realm's air, graded as the land is: the moon's glow on cloud, a far town's dome, a lit thing beyond the lamps. */
const FAR_STEPS = [0.19, 0.42, 0.8] as const;
/** The lantern's own steps, almost none of the grade in them: what a lamp lit keeps its colour (shaders/lightKeep.ts). 2026-12-23: the one at 0.22, beside the accents' lit steps, whose grass or brick stone was shown in for want of it: a green ring about every torch. */
const LANTERN_STEPS = [0.07, 0.16, 0.22, 0.3, 0.52, 0.9] as const;
/** Each accent as lamplight shows it. */
const LIT_STEPS = [0.24] as const;
/**
 * The mist's strengths the palette has a colour for, of its full one. 2026-12-23: four until then, with the ramp's, of another tint, lying closer together in between,
 * so a mist went from thin to bright by rings of olive, violet and blue. It fills the most of a night's picture: of the 26 colours the two share, nine for it and
 * seventeen for the ramp bring 65 true pictures (every realm's land and shore, 20 rooms) nearer to themselves, their ground and rooms too. Past 1: its lobe on the
 * moon's side (shaders/fog.ts), which in the Dreamlands was shown in an anomaly's violet.
 */
const MIST_STEPS = [0.09, 0.18, 0.3, 0.43, 0.57, 0.72, 0.875, 1.035, 1.2] as const;
const WHITE: Rgb = [1, 1, 1];
/** The lantern's own warm light (the investigator carries it into every realm): its steps keep lantern-lit ground warm where a cold grade has no warm colour to snap to. */
const LANTERN: Rgb = [1, 0.82, 0.58];
/** ...and what it is at the dim rim of its pool: a flame's light reddens as it fails. */
const EMBER: Rgb = [1, 0.72, 0.44];

/** Where the anomaly colours lie in a palette: from, and to (not including); the post shader makes them dearer to match (shaders/post.ts), so an ordinary pixel never snaps to one. */
export const ANOMALY_FROM = RAMP_STEPS + 2 * ACCENT_STEPS.length + FAR_STEPS.length + LANTERN_STEPS.length + 2 * LIT_STEPS.length;
export const ANOMALY_TO = ANOMALY_FROM + 3 * 5;

/**
 * What has little colour of its own, where a lamp's light meets the moon's (2026-12-23): bare stone, bone and ash, snow and slate, grass and moss, loam. A realm's own colours
 * are its tints and the fires' are warm, so these had none to land on: snow and marble in the lantern's light wore rings of tan, teal, mint and light blue, a grey flagstone
 * went lilac, grass went grey. Chosen by measure as `FIRELIT` was, over the lantern's pool on every ground of every realm, their nights and seventy-six rooms; past these no
 * colour brought a hundredth as much again. None lies in the hue of an anomaly.
 */
const PLAIN: readonly Rgb[] = [
  [0.122, 0.125, 0.129], [0.31, 0.314, 0.325], [0.373, 0.384, 0.357], [0.463, 0.471, 0.439], [0.537, 0.545, 0.502], [0.6, 0.584, 0.58], [0.655, 0.635, 0.561], [0.71, 0.71, 0.643], [0.8, 0.784, 0.725], [0.878, 0.851, 0.8], [0.992, 0.976, 0.961], // stone, bone, ash
  [0.125, 0.129, 0.184], [0.208, 0.22, 0.275], [0.247, 0.255, 0.376], [0.286, 0.373, 0.475], [0.357, 0.408, 0.463], [0.341, 0.447, 0.58], [0.482, 0.506, 0.557], [0.427, 0.529, 0.706], [0.565, 0.573, 0.686], [0.647, 0.651, 0.682], [0.706, 0.722, 0.769], [0.784, 0.82, 0.894], // snow, slate
  [0.143, 0.211, 0.318], [0.22, 0.273, 0.357], [0.215, 0.298, 0.34], [0.241, 0.332, 0.443], [0.429, 0.481, 0.56], [0.486, 0.617, 0.743], // mist and snow under the moon
  [0.133, 0.169, 0.125], [0.204, 0.235, 0.153], [0.247, 0.294, 0.208], [0.302, 0.357, 0.278], [0.357, 0.416, 0.247], [0.431, 0.51, 0.306], [0.486, 0.545, 0.416],
  [0.293, 0.322, 0.174], [0.391, 0.414, 0.198], [0.617, 0.629, 0.335], [0.772, 0.744, 0.438], // grass, moss, and grass gone gold in the lantern's light
  [0.188, 0.102, 0.094], [0.337, 0.196, 0.18], [0.455, 0.298, 0.282], // loam, flesh
];
/** Where they begin in a palette (they run to the fires'), and how much dearer they are to match than the realm's own (squared, weighted): so the moonlit night keeps its realm's colours, but for what is far from all of them. */
export const PLAIN_FROM = ANOMALY_TO + MIST_STEPS.length;
export const PLAIN_DEAR = 0.0006;

/**
 * A realm's tones (2026-12-23, `Look.tones`): what its land itself is in its light, where all of it is of one matter, as cheap to match as the realm's own. The grade's ramp has
 * its hues by brightness alone, a step of each: the snow of the mountains, blue under the moon and white by the lantern, was slate-green, lilac and mint in patches. Chosen by
 * measure as `PLAIN` was, over pictures of the realm at each hour, near and far, for the colour a dithered patch has as a whole and how unlike its texels are. How many there is
 * room for; a realm without them has the first of its ramp there, which nothing is nearer to than to that (and the shader does not look: `uTones`).
 */
export const TONES = 24;
export const TONES_FROM = PLAIN_FROM + PLAIN.length;

/**
 * An anomaly's light where it lies on something (2026-12-23): on stone, snow or grass, in the mist, at the thin edge of a glow. Its hue had only the steps above, at full strength and
 * dear, so there it was shown as slate, cream, tan or olive: three blocks in ten of the violet about an Elder Sign, of a gate's glow, of a secret's ring. Chosen by measure as `PLAIN`
 * was, over the pictures of thirty-five such lights and each hue laid thick and thin on every realm's ground; one in a hundred is off now.
 */
const ANOMALY_LIT: readonly Rgb[] = [
  [0.114, 0.022, 0.08], [0.237, 0.04, 0.134], [0.238, 0.14, 0.193], [0.387, 0.108, 0.243], [0.371, 0.134, 0.35], [0.527, 0.129, 0.328], [0.68, 0.12, 0.394],
  [0.818, 0.104, 0.443], [0.592, 0.314, 0.528], [0.897, 0.216, 0.673], [0.718, 0.303, 0.525], [1, 0.216, 0.57], [0.651, 0.443, 0.502], [0.855, 0.688, 0.79], // magenta
  [0.093, 0.037, 0.159], [0.215, 0.039, 0.334], [0.165, 0.071, 0.265], [0.245, 0.188, 0.304], [0.298, 0.166, 0.479], [0.425, 0.176, 0.581], [0.443, 0.17, 0.718],
  [0.572, 0.162, 0.685], [0.382, 0.262, 0.398], [0.439, 0.332, 0.644], [0.602, 0.458, 0.614], [0.703, 0.491, 0.891], [0.722, 0.564, 0.733], [0.941, 0.627, 1],
  [0.795, 0.677, 0.971], [0.95, 0.782, 0.97], // purple
  [0.063, 0.203, 0.135], [0.152, 0.356, 0.263], [0.173, 0.461, 0.316], [0.258, 0.606, 0.392], [0.425, 0.725, 0.567], [0.332, 0.855, 0.586], [0.327, 0.952, 0.621], // green
];
/** Where they begin in a palette (they run to the fires'), and how much dearer they are to match for a pixel wholly of an anomaly's hue: so many times more the less it is, as the anomalies' own are, and one that is of none never takes them. */
export const ANOMALY_LIT_FROM = TONES_FROM + TONES;
export const ANOMALY_LIT_DEAR = 0.0006;

/** The heats of a flame the picture has a colour for. */
const FLAME_STEPS = [0.09, 0.19, 0.3, 0.42, 0.53, 0.65, 0.79, 0.87, 0.95] as const;
/**
 * What flames light (2026-12-22): the colours that bring wood, brick, cloth, gilt, stone, plaster and mud, under a fire, a torch, a lamp and the lantern
 * at every strength, nearest to what they should be, over all the realms at once (chosen by measure, greedily and then settled, in OKLab, beside what a realm's
 * own colours already serve). Without them a parquet by a brazier snapped to the one lit accent, scarlet, and its dimmer edge to the cold ramp's mauve, and the
 * patch jumped about as the flame wavered; a red carpet by a torch snapped, in Arkham, Pnakotus, K'n-yan and the Dreamlands, to Eldritch Magenta itself.
 * 2026-12-23: the last row, for sand, dry grass and flesh in the lantern's light: Pnakotus's sand was coral, Dunwich's gold grass copper, Yuggoth's rose fungus orange.
 */
const FIRELIT: readonly Rgb[] = [
  [0.063, 0.039, 0.044], [0.147, 0.1, 0.09], [0.219, 0.102, 0.093], [0.337, 0.118, 0.114], [0.285, 0.164, 0.123], [0.358, 0.199, 0.137], [0.462, 0.136, 0.141], [0.452, 0.243, 0.152], [0.629, 0.159, 0.155],
  [0.432, 0.338, 0.236], [0.5, 0.41, 0.31], [0.545, 0.28, 0.18], [0.535, 0.355, 0.213], [0.644, 0.319, 0.193], [0.592, 0.419, 0.259], [0.707, 0.403, 0.219], [0.743, 0.521, 0.311], [0.88, 0.49, 0.3], [0.801, 0.625, 0.418],
  [0.435, 0.286, 0.141], [0.42, 0.329, 0.157], [0.541, 0.302, 0.278], [0.647, 0.427, 0.196], [0.6, 0.498, 0.239], [0.78, 0.435, 0.38], [0.831, 0.584, 0.282],
];
/** Where the colours of fire begin in a palette (they run to its end), and how much dearer they are to match than the realm's own (squared, weighted) for a grey pixel, less the warmer it is (`FIRE_EASE` a unit of red over blue): so the moonlit night keeps its realm's colours, and what a flame lit has fire's. */
export const FIRE_FROM = ANOMALY_LIT_FROM + ANOMALY_LIT.length;
export const FIRE_DEAR = 0.0025;
export const FIRE_EASE = 3.5;
/** Where the common fire's colours end, and those of the strange flames begin (a step of each hue for each of the warm one's): only a pixel that is a flame's own (render/flames.ts `FLAME_MARK`) looks as far. */
export const FIRE_TO = FIRE_FROM + FLAME_STEPS.length + FIRELIT.length;
/** The heart of many flames burning through one another, brighter than any of them: the last of a palette, and a flame's alone. Without it that was the realm's own palest colour, a spot of yellow in a blue jet. */
const WHITE_HEAT: Rgb = [1, 1, 1];
/** ...and how much dearer the realm's own colours are to such a pixel: a flame is the colours of fire, unless blood, stone or the dark has laid itself over it. */
export const FLAME_DEAR = 0.006;
/**
 * How much dearer an anomaly's colour is (round 32: a warm pool on cold snow once snapped to green and pink), and so many times more the less the pixel's own hue is one
 * of theirs (2026-12-23): a colour of no such hue is never shown as one. In the dark theirs were the nearest there was to a deep blue, a leaf green or a blood red: a blue
 * flame's light had an edge of the anomalies' purple.
 */
export const ANOMALY_DEAR = 0.006;

/** The place in `palette` of what the post pass shows `c` as, before its grain (shaders/post.ts `quantize`, whose twin this is); `flame`: the pixel is a flame's own. */
export function matched(palette: readonly Rgb[], c: Rgb, flame = false): number {
  let [best, least] = [0, Infinity];
  const dear = flame ? 0 : FIRE_DEAR * Math.max(0, 1 - FIRE_EASE * (c[0] - c[2]));
  const near = anomalyNear(c), odd = near > ANOMALY_DEAR ? 1 / near : Infinity;
  const n = flame ? palette.length : c[0] > c[2] ? FIRE_TO : FIRE_FROM; // (every colour of the common fire is warm: a cold pixel looks no farther than what comes before)
  for (let i = 0; i < n; i++) {
    const q = palette[i];
    const toll = i >= FIRE_FROM ? dear : flame ? FLAME_DEAR : i >= ANOMALY_LIT_FROM ? ANOMALY_LIT_DEAR * odd : i >= TONES_FROM ? 0 : i >= PLAIN_FROM ? PLAIN_DEAR : i >= ANOMALY_FROM && i < ANOMALY_TO ? ANOMALY_DEAR * odd : 0;
    const d = 0.3 * (c[0] - q[0]) ** 2 + 0.5 * (c[1] - q[1]) ** 2 + 0.2 * (c[2] - q[2]) ** 2 + toll;
    if (d < least) [best, least] = [i, d];
  }
  return best;
}

/** The post shader's numbers of the palette. */
export const PALETTE_DEFINES = { ANOMALY_FROM, ANOMALY_TO, PLAIN_FROM, TONES_FROM, ANOMALY_LIT_FROM, FIRE_FROM, FIRE_TO, PLAIN_DEAR: PLAIN_DEAR.toFixed(5), ANOMALY_LIT_DEAR: ANOMALY_LIT_DEAR.toFixed(5), FLAME_DEAR: FLAME_DEAR.toFixed(5), ANOMALY_DEAR: ANOMALY_DEAR.toFixed(5), FIRE_DEAR: FIRE_DEAR.toFixed(5), FIRE_EASE: FIRE_EASE.toFixed(3) } as const;

const clamp = (c: Rgb): Rgb => [Math.min(c[0], 1), Math.min(c[1], 1), Math.min(c[2], 1)];
const atLuma = (c: Rgb, l: number): Rgb => scaleRgb(c, l / Math.max(luma(c), 0.05));

/**
 * The graded ramp, each accent as it comes out of the grade, the lamplight's own colours, the anomalies' ramps, the mist's steps (64 in all), then the plain ones, the tones of its land, the anomalies' light, fire's, and the strange flames'.
 * 2026-12-12: a lamp's light keeps its own colour through the grade (shaders/lightKeep.ts), so the picture needs colours for it to land on: the
 * lantern has six steps of its own (warmer at the rim of its pool, its flame's colour at the middle, almost none of the grade in them) and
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
  out.push(...PLAIN);
  for (let i = 0; i < TONES; i++) out.push(look.tones[i] ?? out[0]!);
  out.push(...ANOMALY_LIT);
  for (const heat of FLAME_STEPS) out.push(flameColour('warm', heat));
  out.push(...FIRELIT);
  for (const hue of HUE_ORDER) if (hue !== 'warm') for (const heat of FLAME_STEPS) out.push(flameColour(hue, heat));
  out.push(WHITE_HEAT);
  return out;
}
