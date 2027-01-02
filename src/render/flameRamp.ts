/**
 * What a flame is coloured by (2026-12-22): its heat, from 0 (gone out) to 1, along six colours of its hue, from the deep red of a tongue that is going
 * out through orange and gold to the pale heart. The flames' shader (render/flames.ts) and what burns on the ground read it, and the realms' palettes
 * hold steps of the warm one (render/realmPalette.ts), so a fire is the colours of fire in every realm. Display colours. Pure.
 */

import type { FlameHue } from '../data/flameHue';
import { HDR } from '../data/fxTuning';
import type { Rgb } from './palette';

export type { FlameHue } from '../data/flameHue';

/** The heats the six colours stand at; under the first a flame fades to nothing. */
export const HEATS = [0.1, 0.26, 0.44, 0.62, 0.8, 0.96] as const;

export const FLAME_HUES = {
  warm: [[0.2, 0.028, 0.012], [0.5, 0.105, 0.02], [0.82, 0.27, 0.04], [1, 0.5, 0.1], [1, 0.745, 0.28], [1, 0.93, 0.66]],
  cold: [[0.03, 0.05, 0.22], [0.07, 0.15, 0.55], [0.13, 0.33, 0.88], [0.27, 0.58, 1], [0.55, 0.8, 1], [0.86, 0.96, 1]],
  sickly: [[0.03, 0.11, 0.03], [0.09, 0.32, 0.08], [0.24, 0.62, 0.17], [0.46, 0.88, 0.3], [0.7, 0.97, 0.52], [0.93, 1, 0.82]],
  violet: [[0.1, 0.03, 0.2], [0.29, 0.08, 0.5], [0.5, 0.19, 0.8], [0.7, 0.38, 1], [0.83, 0.63, 1], [0.96, 0.9, 1]],
  magenta: [[0.13, 0.02, 0.14], [0.39, 0.05, 0.35], [0.75, 0.14, 0.59], [0.98, 0.35, 0.78], [1, 0.62, 0.89], [1, 0.86, 0.962]], // 2026-12-23: the Colour's "foul flame" (render/lore/placesAColour.ts)
  // 2026-12-28: the lantern's oils (data/lanternOils.ts): resin in oil, a spirit, clear olive oil, what runs under Kingsport, and Sarnath's
  rose: [[0.2, 0.03, 0.03], [0.5, 0.12, 0.09], [0.82, 0.3, 0.19], [1, 0.55, 0.36], [1, 0.77, 0.58], [1, 0.94, 0.84]],
  white: [[0.2, 0.068, 0.02], [0.52, 0.21, 0.045], [0.82, 0.49, 0.14], [1, 0.82, 0.42], [1, 0.95, 0.74], [1, 1, 0.96]],
  gold: [[0.2, 0.06, 0.01], [0.52, 0.2, 0.02], [0.82, 0.44, 0.048], [1, 0.7, 0.14], [1, 0.87, 0.4], [1, 0.97, 0.76]],
  corpse: [[0.02, 0.07, 0.05], [0.06, 0.2, 0.14], [0.16, 0.42, 0.3], [0.36, 0.68, 0.5], [0.62, 0.87, 0.7], [0.88, 0.98, 0.9]],
  ruby: [[0.16, 0.01, 0.012], [0.44, 0.04, 0.025], [0.78, 0.12, 0.05], [1, 0.3, 0.1], [1, 0.56, 0.26], [1, 0.86, 0.62]],
} as const satisfies Record<FlameHue, readonly Rgb[]>;
export const HUE_ORDER = Object.keys(FLAME_HUES) as FlameHue[];
/** What a fire of each hue but the common one throws on the walls about it (the common one's light is its kind's: `LIGHTS.kinds`). */
export const HUE_LIGHT: Readonly<Record<Exclude<FlameHue, 'warm'>, Rgb>> = { cold: [0.42, 0.68, 1], sickly: [0.52, 0.95, 0.4], violet: [0.72, 0.5, 1], magenta: [1, 0.5, 0.88], rose: [1, 0.66, 0.48], white: [1, 0.9, 0.7], gold: [1, 0.79, 0.42], corpse: [0.62, 0.84, 0.7], ruby: [1, 0.48, 0.26] };

/** The flame a colour is nearest to: by its place on the wheel, warm where it has none. */
export function hueOf([r, g, b]: Rgb): FlameHue {
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (most - least < 0.08 * most) return 'warm';
  const turn = ((most === r ? (g - b) / (most - least) : most === g ? 2 + (b - r) / (most - least) : 4 + (r - g) / (most - least)) * 60 + 360) % 360;
  return turn < 75 || turn >= 335 ? 'warm' : turn < 165 ? 'sickly' : turn < 250 ? 'cold' : turn < 292 ? 'violet' : 'magenta';
}

/** The colour of a flame of `hue` at `heat`. */
export function flameColour(hue: FlameHue, heat: number): Rgb {
  const ramp = FLAME_HUES[hue];
  if (heat <= HEATS[0]) return ramp[0].map((v) => v * Math.max(0, heat) / HEATS[0]) as unknown as Rgb;
  let i = 1;
  while (i < HEATS.length - 1 && HEATS[i] < heat) i++;
  const k = Math.min(1, (heat - HEATS[i - 1]) / (HEATS[i] - HEATS[i - 1]));
  return [0, 1, 2].map((c) => ramp[i - 1][c] + (ramp[i][c] - ramp[i - 1][c]) * k) as unknown as Rgb;
}

const SHINES = [0.42, 1] as const; // only the hot heart is brighter than the picture's white, and blooms
/** How many times brighter than its colour a flame is at `heat`. */
export function flameShine(heat: number): number {
  const t = Math.min(1, Math.max(0, (heat - SHINES[0]) / (SHINES[1] - SHINES[0])));
  return 1 + (HDR.emit.flame - 1) * t * t * (3 - 2 * t);
}

const HIDES = { from: 0.02, whole: 0.2, most: 0.94 } as const; // the heat a flame begins to hide what is behind it at, the heat it does so whole, and how much that is
/** How much a flame hides of what stands behind it, by its heat (2026-12-23): nearly all, as soon as there is any of it to see. A thin flame's red added to moonlit stone or a pale sky was pink; and it is laid as whole pixels, this share of them the flame's and the rest the world's (render/flames.ts `itsOwn`). */
export function flameHides(heat: number): number {
  const t = Math.min(1, Math.max(0, (heat - HIDES.from) / (HIDES.whole - HIDES.from)));
  return HIDES.most * t * t * (3 - 2 * t);
}

const at = HEATS.map((h) => h.toFixed(3));
/** The heat from which a coal and burning ground are fire and no more what lies there: from there on a pixel is marked a flame's own, and the post pass leaves it its colours (render/emberBed.ts, burntGround.ts). A flame is its own to its thinnest edge (render/flames.ts `itsOwn`). */
export const BODY_FROM = HIDES.whole;

/** `flameHides(heat)` in GLSL. */
export const FLAME_HIDES_GLSL = /* glsl */ `
float flameHides(float heat) { return ${HIDES.most.toFixed(2)} * smoothstep(${HIDES.from.toFixed(2)}, ${HIDES.whole.toFixed(2)}, heat); }
`;
/** `flameRamp(hue, heat)` and `flameShine(heat)` in GLSL, the first over `uFlameRamp` (the hues' colours, six each, in `HUE_ORDER`). */
export const FLAME_RAMP_GLSL = /* glsl */ `
uniform vec3 uFlameRamp[${HUE_ORDER.length * HEATS.length}];
vec3 flameRamp(int hue, float heat) {
  int k = hue * ${HEATS.length};
  vec3 c = uFlameRamp[k] * clamp(heat / ${at[0]}, 0.0, 1.0);
${at.slice(1).map((_, i) => `  c = mix(c, uFlameRamp[k + ${i + 1}], clamp((heat - ${at[i]}) / ${(HEATS[i + 1] - HEATS[i]).toFixed(3)}, 0.0, 1.0));`).join('\n')}
  return c;
}
float flameShine(float heat) { return mix(1.0, ${HDR.emit.flame.toFixed(2)}, smoothstep(${SHINES[0].toFixed(2)}, ${SHINES[1].toFixed(2)}, heat)); }
`;
/** The values of `uFlameRamp`, flat. */
export const flameRampValues = (): Float32Array => new Float32Array(HUE_ORDER.flatMap((h) => FLAME_HUES[h].flat()));
