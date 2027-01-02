/**
 * How each realm looks (playtest round 32: every realm was the same dark grey-sepia under the same dark
 * grey haze; a screenshot could have been from any of them). Each realm has its own colours:
 *  - the grade: the picture's darks, middle and lights are pushed toward four colours of its own
 *    (ink, shade, mid, high), keeping `native` of what each pixel was lit as (render/shaders/post.ts);
 *  - two accent colours kept in the picture's 64-colour palette, so a hue the realm lives by (a green
 *    heath, a violet sky) is not lost to grey (render/realmPalette.ts);
 *  - its mist, its horizon and zenith, the moon and ambient light it is lit by, and the colour its far
 *    silhouettes are drawn in.
 * Colours are display sRGB. Realms ease from one look to the next (render/realmLook.ts). Data only.
 */

import type { Vec3 } from './tuning';

type Hex = `#${string}`;

export interface LookDef {
  grade: readonly [ink: Hex, shade: Hex, mid: Hex, high: Hex];
  native: number; // 0..1: the share of its own colour a pixel keeps through the grade
  accents: readonly [Hex, Hex];
  mist: Hex; // the mist and the haze: its colour at full
  sky: readonly [horizon: Hex, zenith: Hex];
  ambient: readonly [Hex, level: number];
  moon: readonly [Hex, level: number];
  far: Hex; // what stands against the horizon: the far silhouettes
  glow?: number; // the horizon's moonlit glow, × the sky's own
  lamp?: Hex; // 2026-12-12: what its street lamps' light is multiplied by (white: the lamps as they are made, data/playTuning.ts LIGHTS)...
  pane?: Hex; // ...and its lit windows'
  leaf?: readonly [Hex, number]; // the light its leaves and grass give of themselves: its colour and how much (the Dreamlands' luminous growth; shaders/world.ts FOLIAGE)
  fill?: number; // 2026-12-31: how much of the moon's light the sky and the land throw back from all round, × every realm's (data/moonlight.ts MOON_KEY.fill): snow throws nearly all of it, and lies blue in the shadow
  lens?: number; // 0..1: how far the lens itself is wrong here, with no mind failing (the Outer Dark; render/realmLens.ts)
  tones?: readonly Hex[]; // 2026-12-23: what the land itself is in this light, as the grade leaves it, for a realm that is all of one matter: the palette's own for it (render/realmPalette.ts `TONES`: as many at the most)
}

export interface Look {
  grade: readonly [Vec3, Vec3, Vec3, Vec3];
  native: number;
  accents: readonly [Vec3, Vec3];
  mist: Vec3;
  horizon: Vec3;
  zenith: Vec3;
  ambient: Vec3;
  moon: Vec3;
  moonColor: Vec3; // the moon's own disc and halo
  haze: Vec3; // what the land fades into with distance
  far: Vec3;
  glow: number;
  lamp: Vec3; // what the realm's street lamps' light and halo are multiplied by, and its lit windows' (render/lampTint.ts)
  pane: Vec3;
  fill: number; // how much of the moon's light comes from all round, × every realm's
  lens: number; // how far the lens is wrong here (render/realmLens.ts)
  leaf: Vec3; // the light its leaves give of themselves, colour × amount (black: none)
  tones: readonly Vec3[];
}

export const hex = (s: string): Vec3 => {
  const n = parseInt(s.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const scale = (c: Vec3, k: number): Vec3 => [c[0] * k, c[1] * k, c[2] * k];
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const blend = (a: number, b: number, t: number): number => a + (b - a) * t;

export function look(d: LookDef): Look {
  const [horizon, zenith] = [hex(d.sky[0]), hex(d.sky[1])];
  const moon = hex(d.moon[0]);
  return {
    grade: [hex(d.grade[0]), hex(d.grade[1]), hex(d.grade[2]), hex(d.grade[3])],
    native: d.native,
    accents: [hex(d.accents[0]), hex(d.accents[1])],
    mist: hex(d.mist),
    horizon,
    zenith,
    ambient: scale(hex(d.ambient[0]), d.ambient[1]),
    moon: scale(moon, d.moon[1]),
    moonColor: mix(moon, [1, 1, 1], 0.55),
    haze: mix(horizon, hex(d.mist), 0.35),
    far: hex(d.far),
    glow: d.glow ?? 1,
    lamp: hex(d.lamp ?? '#ffffff'),
    pane: hex(d.pane ?? '#ffffff'),
    fill: d.fill ?? 1,
    lens: d.lens ?? 0,
    leaf: d.leaf ? scale(hex(d.leaf[0]), d.leaf[1]) : [0, 0, 0],
    tones: (d.tones ?? []).map(hex),
  };
}

/** `from` turned toward `to` by share `k`. */
export function easeLook(from: Look, to: Look, k: number): Look {
  return {
    grade: [mix(from.grade[0], to.grade[0], k), mix(from.grade[1], to.grade[1], k), mix(from.grade[2], to.grade[2], k), mix(from.grade[3], to.grade[3], k)],
    native: blend(from.native, to.native, k),
    accents: [mix(from.accents[0], to.accents[0], k), mix(from.accents[1], to.accents[1], k)],
    mist: mix(from.mist, to.mist, k),
    horizon: mix(from.horizon, to.horizon, k),
    zenith: mix(from.zenith, to.zenith, k),
    ambient: mix(from.ambient, to.ambient, k),
    moon: mix(from.moon, to.moon, k),
    moonColor: mix(from.moonColor, to.moonColor, k),
    haze: mix(from.haze, to.haze, k),
    far: mix(from.far, to.far, k),
    glow: blend(from.glow, to.glow, k),
    lamp: mix(from.lamp, to.lamp, k),
    pane: mix(from.pane, to.pane, k),
    fill: blend(from.fill, to.fill, k),
    lens: blend(from.lens, to.lens, k),
    leaf: mix(from.leaf, to.leaf, k),
    tones: to.tones, // (there from the first step into the realm: a colour the palette has besides, never one it lacks)
  };
}

export const LOOKS: Record<string, Look> = {
  // Miskatonic: an October night over brick and ivy: indigo shadow, amber lamplight.
  hub: look({
    grade: ['#0a1030', '#2a3668', '#8a86b0', '#ffe2a8'], native: 0.58, accents: ['#9a4a3a', '#5d7a4a'], mist: '#6a78a8',
    sky: ['#6a7ab0', '#0e1740'], ambient: ['#7080b8', 0.58], moon: ['#a8bcf0', 1.0], far: '#141c3c', lamp: '#fff0c8', pane: '#ffe6b0',
  }),
  // Arkham and the Blasted Heath: ash and khaki, a sick yellow in the lamps and the sky over the heath.
  arkham: look({
    grade: ['#0e1008', '#38402c', '#a09c78', '#f4e8a8'], native: 0.58, accents: ['#5a6a50', '#a08850'], mist: '#8a8e70',
    sky: ['#8e9068', '#161a10'], ambient: ['#8a9a78', 0.58], moon: ['#c8d0a8', 1.0], far: '#1a2014', lamp: '#d8ffa0', pane: '#f4f6c0',
  }),
  // Dunwich: harvest russet and plum hills under a rust-red sky (2026-12-12: it was a rose dusk).
  dunwich: look({
    grade: ['#1a0c14', '#4e2a44', '#b08868', '#ffd89a'], native: 0.58, accents: ['#a85a30', '#b89a50'], mist: '#a8705e',
    sky: ['#b8553a', '#34201a'], ambient: ['#b08090', 0.56], moon: ['#f0c0b0', 1.0], far: '#3a2420', lamp: '#ffc890', pane: '#ffc080',
  }),
  // Innsmouth: sea fog the colour of a drowned thing, algae-gold light.
  innsmouth: look({
    grade: ['#041418', '#14505a', '#68a09c', '#e0f4a0'], native: 0.58, accents: ['#6a8c38', '#7a9aa0'], mist: '#5aa4a4',
    sky: ['#78a498', '#202c2c'], ambient: ['#78a49c', 0.56], moon: ['#a0e0e0', 0.96], far: '#222c2e', lamp: '#98f0d8', pane: '#d8ecb0',
  }),
  // Providence and Kingsport: moonlit slate and pewter, silver on the water.
  providence: look({
    grade: ['#0c1016', '#34404c', '#9aa4b0', '#ffe8d8'], native: 0.58, accents: ['#7a8aa6', '#a45c54'], mist: '#8494a8',
    sky: ['#8096be', '#101a3a'], ambient: ['#6c84b8', 0.58], moon: ['#c0d4ff', 1.05], far: '#162240', lamp: '#f0f0ff', pane: '#fff0dc',
  }),
  // Vermont: pine green and the pale mist of the hills, gold in the leaves.
  vermont: look({
    grade: ['#061208', '#1c4c2a', '#76986a', '#e4ecb8'], native: 0.62, accents: ['#2f6a3f', '#8a6a38'], mist: '#6a9a76',
    sky: ['#78a28e', '#202a26'], ambient: ['#78a286', 0.52], moon: ['#b8e0c0', 0.94], far: '#202c24',
  }),
  // The Mountains of Madness: ice and a hard white light, lavender in the shadow.
  mountains: look({
    grade: ['#10163a', '#4a58a8', '#a0d4e8', '#ffffff'], native: 0.55, accents: ['#8ad0e8', '#9c8cc8'], mist: '#a8c8e6',
    sky: ['#a8cce8', '#18305a'], ambient: ['#88a8d8', 0.5], moon: ['#d8ecff', 0.95], far: '#26406a', glow: 1.3, fill: 3.8,
    tones: [ // snow under the moon, in the mist and by the lantern
      '#182130', '#29323c', '#263448', '#273651', '#2f3d4c', '#33465a', '#3f4a54', '#3a5167', '#4a5b6c', '#5e6874', '#5a697b', '#566b83',
      '#6a727d', '#5c7690', '#6b7c8f', '#66819c', '#678ca9', '#858f9c', '#8695a8', '#83a3c0', '#9ba7b6', '#83afd2', '#aebfd2', '#9bd1f7',
    ],
  }),
  // Pnakotus: basalt and terracotta under a violet dusk.
  pnakotus: look({
    grade: ['#1c0c0c', '#74301e', '#d09870', '#ffe4a4'], native: 0.58, accents: ['#3c3844', '#8c6a98'], mist: '#c8946a',
    sky: ['#d89260', '#3a3850'], ambient: ['#c8906a', 0.62], moon: ['#ffd8a8', 1.1], far: '#341a14',
  }),
  // K'n-yan under the earth: ultramarine murk and a cold cyan glow.
  kn_yan: look({
    grade: ['#020820', '#1c3470', '#5a88c0', '#b8f0ff'], native: 0.58, accents: ['#2ad0c0', '#4040a8'], mist: '#3a64a8',
    sky: ['#2450a0', '#050c30'], ambient: ['#4068d0', 0.46], moon: ['#6090e8', 0.8], far: '#081240', glow: 0.7,
  }),
  // The Dreamlands: violet and lilac, gold on the spires.
  dreamlands: look({
    grade: ['#1a0a28', '#6a3a82', '#c8a4cc', '#ffe0a0'], native: 0.58, accents: ['#b890b0', '#e4c070'], mist: '#9c80c8',
    sky: ['#a894c8', '#38364c'], ambient: ['#a090c8', 0.6], moon: ['#e0d0ff', 1.1], far: '#403c54', glow: 1.2, lamp: '#ffe0f0', pane: '#ffdca0', leaf: ['#fff0c0', 0.5],
  }),
  // R'lyeh: viridian stone, wet and wrong, a sick lime in the light.
  rlyeh: look({
    grade: ['#030c0a', '#0e3a2e', '#3a7a64', '#a8f0c8'], native: 0.6, accents: ['#7a9a30', '#3e5e4e'], mist: '#3e7460',
    sky: ['#6c8c7c', '#1a201e'], ambient: ['#78a08a', 0.42], moon: ['#b0e0c8', 0.76], far: '#202a24', lamp: '#b8f0c8', pane: '#c8f0c0',
  }),
  // Yuggoth: wine and dusty rose, fungus-violet and ember.
  yuggoth: look({
    grade: ['#14040e', '#58203c', '#a8707e', '#ffd0b4'], native: 0.6, accents: ['#8c4c8c', '#c85a34'], mist: '#8a3e60',
    sky: ['#8a6478', '#2c2229'], ambient: ['#a07a8c', 0.46], moon: ['#e8b0c4', 0.82], far: '#3a2c34',
  }),
  // Beyond the Gate: black, indigo, a white-hot star.
  beyond: look({
    grade: ['#050512', '#262654', '#7484c0', '#ffffff'], native: 0.58, accents: ['#6a6ad8', '#a0e0ea'], mist: '#3c3c88',
    sky: ['#7070a0', '#03030e'], ambient: ['#8080b0', 0.4], moon: ['#a8b0f0', 0.7], far: '#2c2c3c', glow: 0.8,
  }),
  // The Outer Dark (round 73): six dimensions beyond the Ultimate Void, each stranger than the one before, each the colour of the god who keeps it.
  // The Cloud Summit: a sea of cloud lit gold under a pale moon, a bruise-black sky above (the Other Gods, on Hatheg-Kla's peak taken up out of the earth).
  cloud_summit: look({
    grade: ['#100e04', '#58461a', '#c7b447', '#f9f1a3'], native: 0.56, accents: ['#e8c868', '#7c8ca0'], mist: '#b8aa88',
    sky: ['#e0c890', '#101420'], ambient: ['#c0b090', 0.56], moon: ['#fff0c8', 1.1], far: '#2c2a3a', glow: 1.4, lens: 0.3, fill: 1.5,
    tones: [ // snow under a gold sky and a green one
      '#605f52', '#5b6454', '#6d6b5d', '#746d55', '#65725f', '#7e7c6c', '#788772', '#8e907b', '#928c7b', '#978f75', '#949479', '#8a9c85',
      '#9a9484', '#a19983', '#9da082', '#99a78d', '#bbb49c', '#b2ba9f', '#b9b2a2', '#c5ccb0', '#cec5af', '#e1dac4', '#dde1c5', '#ebe5cf',
    ],
  }),
  // The Black Wood: oxblood and the dark of a gullet; the light is the colour of the inside of a hand held against a lamp.
  black_wood: look({
    grade: ['#110202', '#500c0a', '#8b2a2b', '#f88c7e'], native: 0.6, accents: ['#c85a40', '#3a1c14'], mist: '#5c2424',
    sky: ['#6a3428', '#0c0606'], ambient: ['#a06050', 0.5], moon: ['#c88870', 0.8], far: '#160c0a', glow: 0.8, lens: 0.45, leaf: ['#ff9478', 0.22],
  }),
  // The Pale Lattice: bleached, lilac-white, no shadow worth the name; time stilled between the prisms.
  pale_lattice: look({
    grade: ['#140f15', '#735a7f', '#d9b5e1', '#fef2ff'], native: 0.5, accents: ['#e0c8f0', '#a8d8e0'], mist: '#c8c4d8',
    sky: ['#d8d0e8', '#26242e'], ambient: ['#c8c0d8', 0.62], moon: ['#ffffff', 1.2], far: '#4a4658', glow: 1.1, lens: 0.55,
  }),
  // The Piping Dark: a dark with a sick lime in it, as of a thing that is heard and not seen.
  piping_dark: look({
    grade: ['#0b0d05', '#2a3113', '#627c35', '#bdf493'], native: 0.58, accents: ['#c8d070', '#586028'], mist: '#525428',
    sky: ['#2a2c18', '#050604'], ambient: ['#707448', 0.4], moon: ['#d0d49c', 0.6], far: '#14160c', glow: 0.5, lens: 0.65,
  }),
  // The Gate of Spheres: oil on black water, pearl and teal, a light with no source.
  spheres: look({
    grade: ['#031316', '#04414a', '#4cacbd', '#dcf4fb'], native: 0.58, accents: ['#80e0e8', '#e8a8d0'], mist: '#2a5a68',
    sky: ['#7fa8c8', '#08101e'], ambient: ['#70a8c0', 0.5], moon: ['#d8f0ff', 0.9], far: '#10222c', glow: 1, lens: 0.8,
  }),
  // The Court at the Centre: black, and a white heat in the middle of it that is not light; red where it burns the edge of things.
  court_centre: look({
    grade: ['#14020a', '#310515', '#bd2b66', '#f4dee2'], native: 0.5, accents: ['#ff4a58', '#f0e0d0'], mist: '#6a3038',
    sky: ['#c8b0a0', '#040204'], ambient: ['#a88c88', 0.45], moon: ['#fff0e8', 1.0], far: '#100808', glow: 1.3, lens: 1.0,
  }),
  // The Stairs of Slumber (round 123, asked: "still too overcast and not eerie and dark enough"): hung in a dark with no moon and no star, a mist
  // the colour of a bruise that swallows the light rather than giving it back, and the only warmth in the picture the fires of the stair.
  slumber_stairs: look({
    grade: ['#0e0818', '#381e48', '#5a5866', '#ff8c3c'], native: 0.6, accents: ['#c07038', '#54467a'], mist: '#221a30',
    sky: ['#0a0810', '#010102'], ambient: ['#5a5478', 0.2], moon: ['#7a74a0', 0.12], far: '#050408', glow: 0.1,
  }),
};

/** The look where no realm holds (the combat arena, the look test): the hub's. */
export const lookOf = (region: string | null): Look => LOOKS[region ?? ''] ?? LOOKS.hub;
