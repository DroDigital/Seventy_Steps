/**
 * What a flame is coloured by (2026-12-22): its heat, from 0 (gone out) to 1, along six colours of its hue, from the deep red of a tongue that is going
 * out through orange and gold to the pale heart. The flames' shader (render/flames.ts) and what burns on the ground read it, and the realms' palettes
 * hold steps of the warm one (render/realmPalette.ts), so a fire is the colours of fire in every realm. Display colours. Pure.
 */

import type { Rgb } from './palette';

/** The heats the six colours stand at; under the first a flame fades to nothing. */
export const HEATS = [0.1, 0.26, 0.44, 0.62, 0.8, 0.96] as const;

export const FLAME_HUES = {
  warm: [[0.2, 0.028, 0.012], [0.5, 0.105, 0.02], [0.82, 0.27, 0.04], [1, 0.5, 0.1], [1, 0.745, 0.28], [1, 0.93, 0.66]],
  cold: [[0.03, 0.05, 0.22], [0.07, 0.15, 0.55], [0.13, 0.33, 0.88], [0.27, 0.58, 1], [0.55, 0.8, 1], [0.86, 0.96, 1]],
  sickly: [[0.03, 0.11, 0.03], [0.09, 0.32, 0.08], [0.24, 0.62, 0.17], [0.46, 0.88, 0.3], [0.7, 0.97, 0.52], [0.93, 1, 0.82]],
  violet: [[0.1, 0.03, 0.2], [0.29, 0.08, 0.5], [0.5, 0.19, 0.8], [0.7, 0.38, 1], [0.83, 0.63, 1], [0.96, 0.9, 1]],
} as const satisfies Record<string, readonly Rgb[]>;
export type FlameHue = keyof typeof FLAME_HUES;
export const HUE_ORDER = Object.keys(FLAME_HUES) as FlameHue[];
/** What a fire of each hue but the common one throws on the walls about it (the common one's light is its kind's: `LIGHTS.kinds`). */
export const HUE_LIGHT: Readonly<Record<Exclude<FlameHue, 'warm'>, Rgb>> = { cold: [0.42, 0.68, 1], sickly: [0.52, 0.95, 0.4], violet: [0.72, 0.5, 1] };

/** The colour of a flame of `hue` at `heat`. */
export function flameColour(hue: FlameHue, heat: number): Rgb {
  const ramp = FLAME_HUES[hue];
  if (heat <= HEATS[0]) return ramp[0].map((v) => v * Math.max(0, heat) / HEATS[0]) as unknown as Rgb;
  let i = 1;
  while (i < HEATS.length - 1 && HEATS[i] < heat) i++;
  const k = Math.min(1, (heat - HEATS[i - 1]) / (HEATS[i] - HEATS[i - 1]));
  return [0, 1, 2].map((c) => ramp[i - 1][c] + (ramp[i][c] - ramp[i - 1][c]) * k) as unknown as Rgb;
}

const HIDES = { from: 0.02, whole: 0.2, most: 0.94 } as const; // the heat a flame begins to hide what is behind it at, the heat it does so whole, and how much that is
/** How much a flame hides of what stands behind it, by its heat (2026-12-23): nearly all, as soon as there is any of it to see. A thin flame's red added to moonlit stone or a pale sky was pink. */
export function flameHides(heat: number): number {
  const t = Math.min(1, Math.max(0, (heat - HIDES.from) / (HIDES.whole - HIDES.from)));
  return HIDES.most * t * t * (3 - 2 * t);
}

const at = HEATS.map((h) => h.toFixed(3));
/** `flameHides(heat)` in GLSL. */
export const FLAME_HIDES_GLSL = /* glsl */ `
float flameHides(float heat) { return ${HIDES.most.toFixed(2)} * smoothstep(${HIDES.from.toFixed(2)}, ${HIDES.whole.toFixed(2)}, heat); }
`;
/** `flameRamp(hue, heat)` in GLSL, over `uFlameRamp` (the hues' colours, six each, in `HUE_ORDER`). */
export const FLAME_RAMP_GLSL = /* glsl */ `
uniform vec3 uFlameRamp[${HUE_ORDER.length * HEATS.length}];
vec3 flameRamp(int hue, float heat) {
  int k = hue * ${HEATS.length};
  vec3 c = uFlameRamp[k] * clamp(heat / ${at[0]}, 0.0, 1.0);
${at.slice(1).map((_, i) => `  c = mix(c, uFlameRamp[k + ${i + 1}], clamp((heat - ${at[i]}) / ${(HEATS[i + 1] - HEATS[i]).toFixed(3)}, 0.0, 1.0));`).join('\n')}
  return c;
}
`;
/** The values of `uFlameRamp`, flat. */
export const flameRampValues = (): Float32Array => new Float32Array(HUE_ORDER.flatMap((h) => FLAME_HUES[h].flat()));
