/**
 * What blows and shots are made of (docs/FX_FIDELITY.md, "The matters"): fourteen kinds, each with a shape of its own as it stands up where
 * something lands, as it runs out over the ground and as it is drawn through the air behind a limb or a shot (render/shaders/matterKinds.ts),
 * so that two of them are told apart with the colours taken out. This says how each moves, what flies out of it and how it takes the light;
 * which of them a horror's blows are made of is data/horrorFx.ts', a shot's data/shotTuning.ts'. Data only.
 */

type Rgb = readonly [number, number, number];

export const MATTERS = ['water', 'dust', 'earth', 'flame', 'frost', 'venom', 'ichor', 'spore', 'ash', 'glyph', 'star', 'gaze', 'shadow', 'sound'] as const;
export type Matter = (typeof MATTERS)[number];

/** The solid pieces thrown (render/fxChips.ts): a broken lump, a sharp sliver, a thin flake that turns as it falls, a drop drawn out along its way. */
export const CHIPS = ['chunk', 'sliver', 'flake', 'drop'] as const;
export type Chip = (typeof CHIPS)[number];

/** What flies out of a matter. */
export interface Bits {
  chip?: Chip; // pieces with a body of their own...
  mote?: 'disc' | 'spark' | 'streak' | 'puff' | 'wisp' | 'bubble' | 'sign'; // ...or specks (render/particles.ts)
  many: number; // of water's drops
  size: readonly [number, number]; // shares of the blow's size
  speed: number; // of the drops'
  falls: number; // m/s² (less than nought: it rises)
  drag: number; // per second
  life: readonly [number, number]; // seconds
  shine?: number; // 0..1: how wet or hard its face is
}

export interface MatterSpec {
  body: Rgb; bright: Rgb; // its colour where it is deep or in its own shade, and where it is torn, thin or catches the light
  dye: readonly [number, number]; // how much of its horror's own light is in each
  glow: number; // the light it gives of itself (1 and over: it is light)
  wall: { out: number; up: number; life: number; lean: number; fingers: number; solid: number; hang: number }; // against water's crown; `hang` 0: thrown up and down again; 1: it rises and stays there as it goes
  flat: { out: number; wide: number; life: number; solid: number } | null; // what runs out over the ground
  track: { falls: number; carry: number; lasts: number }; // drawn behind a limb: what brings it down (m/s²), how much of the limb's speed goes with it, how long it lasts against water
  bits: Bits;
}

const wall = (out: number, up: number, life: number, lean: number, fingers: number, solid: number, hang: number): MatterSpec['wall'] => ({ out, up, life, lean, fingers, solid, hang });
const flat = (out: number, wide: number, life: number, solid: number): MatterSpec['flat'] => ({ out, wide, life, solid });
const track = (falls: number, carry: number, lasts: number): MatterSpec['track'] => ({ falls, carry, lasts });

export const MATTER_SPECS: Readonly<Record<Matter, MatterSpec>> = {
  // its strands, its fingers, its foam (data/fxMatter.ts FX_WATER has its colours)
  water: { body: [0.2245, 0.3895, 0.4595], bright: [0.8, 0.88, 0.91], dye: [0, 0.22], glow: 0.16, wall: wall(1, 1, 1, 0.55, 1, 1, 0), flat: flat(1, 1, 1, 1), track: track(7, 0.22, 1), bits: { mote: 'disc', many: 1, size: [0.009, 0.021], speed: 1, falls: 9.8, drag: 0.35, life: [0.6, 1.15] } },
  // billows that roll out low and hang; broken lumps out of them (its colour is the ground's it is struck from: data/landings.ts THROWN)
  dust: { body: [0.34, 0.32, 0.285], bright: [0.52, 0.5, 0.45], dye: [0.05, 0.08], glow: 0.05, wall: wall(1.7, 0.72, 1.7, 0.9, 0.6, 0.8, 0.8), flat: flat(1.05, 1.3, 1, 0.6), track: track(1.2, 0.16, 1.15), bits: { chip: 'chunk', many: 0.7, size: [0.006, 0.02], speed: 0.95, falls: 13, drag: 0.1, life: [1.1, 2] } },
  // soil thrown up in jets that come apart into clods
  earth: { body: [0.15, 0.12, 0.085], bright: [0.33, 0.27, 0.19], dye: [0.03, 0.08], glow: 0.05, wall: wall(1, 1.25, 0.95, 0.5, 1, 1, 0), flat: flat(0.75, 0.9, 1.1, 0.75), track: track(8, 0.2, 1), bits: { chip: 'chunk', many: 0.9, size: [0.007, 0.022], speed: 1.1, falls: 12, drag: 0.15, life: [0.9, 1.7] } },
  // tongues that climb and go out; sparks on their draught
  flame: { body: [0.86, 0.24, 0.04], bright: [1, 0.82, 0.5], dye: [0.85, 0.5], glow: 1.15, wall: wall(1.05, 1.35, 0.85, 0.1, 1, 1, 0.75), flat: flat(0.8, 0.9, 0.7, 0.9), track: track(-5, 0.12, 0.85), bits: { mote: 'spark', many: 0.9, size: [0.005, 0.011], speed: 0.85, falls: -1.6, drag: 1.1, life: [0.6, 1.4] } },
  // spikes that are there at once, stand, and break; a creeping rime
  frost: { body: [0.42, 0.55, 0.66], bright: [0.9, 0.96, 1], dye: [0.12, 0.12], glow: 0.26, wall: wall(0.85, 1, 1.15, 0.65, 1, 0.95, 1), flat: flat(1.05, 1.2, 1.5, 0.85), track: track(1.6, 0.05, 1.1), bits: { chip: 'sliver', many: 0.8, size: [0.008, 0.02], speed: 0.9, falls: 11, drag: 0.1, life: [0.8, 1.5], shine: 0.8 } },
  // thin spit: a net of strings that stretch and part
  venom: { body: [0.34, 0.42, 0.1], bright: [0.86, 0.9, 0.42], dye: [0.35, 0.3], glow: 0.3, wall: wall(1.05, 0.95, 0.9, 0.7, 1, 1, 0), flat: flat(0.7, 0.8, 1.4, 0.95), track: track(6, 0.2, 1), bits: { chip: 'drop', many: 0.8, size: [0.006, 0.012], speed: 1, falls: 9.8, drag: 0.3, life: [0.6, 1.1], shine: 0.9 } },
  // black and heavy: thick lobes with a wet light on them
  ichor: { body: [0.035, 0.04, 0.035], bright: [0.3, 0.36, 0.3], dye: [0.08, 0.32], glow: 0.07, wall: wall(0.8, 0.8, 1.1, 0.5, 0.9, 1, 0), flat: flat(0.6, 0.9, 2, 1), track: track(6.5, 0.24, 1.15), bits: { chip: 'drop', many: 0.7, size: [0.009, 0.02], speed: 0.8, falls: 10, drag: 0.3, life: [0.7, 1.2], shine: 1 } },
  // a soft cloud, thick with grains of light that go on drifting
  spore: { body: [0.42, 0.4, 0.3], bright: [0.95, 0.94, 0.72], dye: [0.4, 0.45], glow: 0.5, wall: wall(1.25, 0.95, 1.9, 0.5, 0.5, 0.9, 0.9), flat: flat(0.9, 1.3, 1.6, 0.7), track: track(-0.5, 0.1, 1.5), bits: { mote: 'disc', many: 1.1, size: [0.003, 0.007], speed: 0.45, falls: -0.35, drag: 1.4, life: [1.3, 2.6] } },
  // drawn out flat by the wind of the blow: streaks and flakes
  ash: { body: [0.25, 0.24, 0.23], bright: [0.66, 0.63, 0.58], dye: [0.1, 0.15], glow: 0.06, wall: wall(1.6, 0.8, 1.05, 1.3, 0.8, 0.85, 0.5), flat: flat(1.4, 1.4, 0.9, 0.8), track: track(-0.3, 0.3, 0.9), bits: { chip: 'flake', many: 0.8, size: [0.006, 0.014], speed: 0.8, falls: 1.7, drag: 1.5, life: [1.2, 2.4] } },
  // writing: signs that stand in the air in rows and go out one by one
  glyph: { body: [0.5, 0.44, 0.24], bright: [1, 0.95, 0.72], dye: [0.75, 0.55], glow: 1, wall: wall(1.05, 1.1, 1.25, 0.12, 1, 1, 1), flat: flat(1, 1.1, 1.3, 1), track: track(-0.3, 0.02, 1.2), bits: { mote: 'sign', many: 0.35, size: [0.012, 0.022], speed: 0.6, falls: -0.8, drag: 1.2, life: [0.6, 1.2] } },
  // light in thin upright rays
  star: { body: [0.4, 0.46, 0.68], bright: [1, 0.99, 0.94], dye: [0.7, 0.35], glow: 1.1, wall: wall(1, 1.7, 0.95, 0.15, 1, 1, 0.9), flat: flat(1.3, 0.8, 0.6, 1), track: track(0, 0.02, 0.8), bits: { mote: 'streak', many: 0.6, size: [0.004, 0.008], speed: 1.2, falls: 0, drag: 1.6, life: [0.35, 0.8] } },
  // lids that open all along it, and what looks out of them
  gaze: { body: [0.13, 0.09, 0.15], bright: [0.96, 0.88, 0.78], dye: [0.35, 0.45], glow: 0.6, wall: wall(1, 0.95, 1.35, 0.2, 0.7, 1, 1), flat: flat(1, 1.2, 1.4, 0.9), track: track(0, 0.05, 1.3), bits: { mote: 'wisp', many: 0.35, size: [0.012, 0.03], speed: 0.5, falls: -0.5, drag: 1.3, life: [0.7, 1.3] } },
  // the dark itself: smoke that eats the light, its rim lit by what stands behind it
  shadow: { body: [0.012, 0.01, 0.018], bright: [0.2, 0.17, 0.27], dye: [0.02, 0.4], glow: 0.16, wall: wall(1.2, 1.25, 1.5, 0.3, 1, 1, 0.85), flat: flat(1.1, 1.4, 1.5, 0.95), track: track(-0.7, 0.14, 1.4), bits: { mote: 'puff', many: 0.35, size: [0.03, 0.07], speed: 0.45, falls: -0.6, drag: 1.5, life: [0.8, 1.7] } },
  // no matter at all: the air drawn into ribs, one behind another
  sound: { body: [0.4, 0.42, 0.5], bright: [0.9, 0.92, 0.98], dye: [0.45, 0.35], glow: 0.36, wall: wall(1.7, 0.7, 0.8, 0.25, 0, 0.75, 1), flat: flat(1.8, 1.5, 0.8, 0.8), track: track(0, 0.1, 0.8), bits: { mote: 'wisp', many: 0.2, size: [0.01, 0.02], speed: 0.7, falls: 0, drag: 1.4, life: [0.4, 0.8] } },
};

/** Which picture of the shaders' each is: its place in `MATTERS`. */
export const kindOf = (m: Matter): number => MATTERS.indexOf(m);
