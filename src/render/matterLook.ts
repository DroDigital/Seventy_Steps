/**
 * What the new attacks' ground is made of (round 70): a flame is flame, a falling star is pale gold, lightning is the storm's blue, and
 * only a tentacle keeps the horror's own colours. The telegraph, the burst and the sound of marked ground that has a `look` (data/moves.ts)
 * all read it, so a conflagration is orange under every horror that kindles one. Render only.
 */

import type { CloudLook, MarkLook } from '../data/moves';
import type { AttackLook } from './attackLook';
import type { Rgb } from './palette';
import { STORM_LOOK } from './skyStrikeFx';

interface Matter {
  motif: AttackLook['motif'];
  colours?: Partial<Pick<AttackLook, 'danger' | 'line' | 'ring' | 'core' | 'ember'>>;
  sound: string; // a recorded set (data/samples.ts) laid under the burst
  gain: number;
  light?: true; // it comes down on its feet or its point: no boom of the ground under it, and no scar left (2026-12-24, Phase 21b)
}

const FLAME: Rgb = [1, 0.5, 0.12];
const GOLD: Rgb = [1, 0.86, 0.5];
const BRICK: Rgb = [0.5, 0.24, 0.17];
const PLASTER: Rgb = [0.82, 0.78, 0.7];
const STONE: Rgb = [0.35, 0.35, 0.34];
const STONE_DUST: Rgb = [0.55, 0.55, 0.54];
const FUR: Rgb = [0.52, 0.42, 0.33];
const IRON: Rgb = [0.4, 0.41, 0.44];

export const MATTER: Readonly<Record<MarkLook, Matter>> = {
  tentacle: { motif: 'root', sound: 'slime', gain: 0.55 },
  arms: { motif: 'tide', sound: 'slime', gain: 0.5 }, // (2026-12-07) Mother Hydra's children: arms out of the water, in the horror's own colours as a tentacle is
  rift: { motif: 'root', colours: { danger: [0.88, 0.55, 0.95], line: [0.83, 0.52, 1], ring: [0.75, 0.4, 0.86], core: [1, 0.85, 1] }, sound: 'slime', gain: 0.65 },
  star: { motif: 'star', colours: { danger: GOLD, line: GOLD, ring: [1, 0.95, 0.75], core: [1, 1, 0.92], ember: [0.5, 0.3, 0.1] }, sound: 'strike', gain: 0.5 },
  flame: { motif: 'flame', colours: { danger: FLAME, line: [1, 0.78, 0.3], ring: [1, 0.62, 0.2], core: [1, 0.96, 0.75], ember: [0.5, 0.1, 0.02] }, sound: 'gust', gain: 0.5 },
  rubble: { motif: 'ash', colours: { danger: PLASTER, line: PLASTER, ring: BRICK, core: PLASTER, ember: [0.3, 0.27, 0.24] }, sound: 'rattle', gain: 0.6 }, // "loose bricks and plaster" ("The Unnamable", 2026-12-06): no light of its own
  stone: { motif: 'ash', colours: { danger: PLASTER, line: PLASTER, ring: STONE, core: STONE_DUST, ember: [0.25, 0.25, 0.24] }, sound: 'rattle', gain: 0.75 }, // (2026-12-22, Phase 16c) blocks out of the carved dome over the High Priest's pit: grey, its dust with them
  // (2026-12-24, Phase 21b) the clan of Ulthar at a throat (render/clanCats.ts), and a ghoul's javelin out of the dark (render/fallenJavelins.ts)
  cats: { motif: 'ash', colours: { danger: FUR, line: FUR, ring: [0.4, 0.33, 0.28], core: [0.66, 0.56, 0.45], ember: [0.2, 0.17, 0.15] }, sound: 'yowl', gain: 0.4, light: true },
  javelin: { motif: 'ash', colours: { danger: IRON, line: IRON, ring: [0.3, 0.3, 0.32], core: STONE_DUST, ember: [0.2, 0.2, 0.2] }, sound: 'stab', gain: 0.6, light: true },
  pedestal: { motif: 'ash', colours: { danger: PLASTER, line: PLASTER, ring: STONE, core: STONE_DUST, ember: [0.25, 0.25, 0.24] }, sound: 'doorStoneClose', gain: 0.6 }, // (2026-12-24, Phase 20c) a six-sided stone of the Ancient Ones' line, up through the floor (strikePedestals.ts): grey dust, no light
  bolt: { motif: 'star', colours: { danger: STORM_LOOK.danger, line: STORM_LOOK.line, ring: STORM_LOOK.ring, core: STORM_LOOK.core, ember: STORM_LOOK.ember }, sound: 'thunder', gain: 0.6 },
};

/** What falls onto its mark and breaks there: how large its pieces are, metres. It lights nothing. */
export const FALLEN: Readonly<Partial<Record<MarkLook, readonly [number, number]>>> = { rubble: [0.22, 0.42], stone: [0.34, 0.66] };

/** `base` (the horror's look) as this ground would have it: its element and, but for a tentacle's, its colours. */
export function matterLook(base: AttackLook, k: MarkLook | undefined): AttackLook {
  if (!k) return base;
  const m = MATTER[k];
  return { ...base, motif: m.motif, ...m.colours };
}

/**
 * Each kind of cloud's colours: its billows at birth and at death, the motes that drift in it, and the mark of its reach on the ground. The billows are
 * gas: they take the light as anything does, dozens deep, so what they are painted is what a bank comes to (2026-12-27: three fifths of what they were; in
 * a hall that is dark about its pool of light the bile stood brighter than a white wall under a lamp, and lit the fight).
 */
export const CLOUDS: Readonly<Record<'toxic' | 'dream' | CloudLook, { billow: readonly [Rgb, Rgb]; mote: Rgb; mark: Rgb }>> = {
  toxic: { billow: [[0.4, 0.49, 0.12], [0.17, 0.25, 0.06]], mote: [0.9, 1, 0.45], mark: [0.66, 0.8, 0.2] },
  dream: { billow: [[0.35, 0.24, 0.56], [0.12, 0.08, 0.25]], mote: [0.92, 0.84, 1], mark: [0.56, 0.38, 0.88] },
  miasma: { billow: [[0.3, 0.31, 0.29], [0.14, 0.14, 0.13]], mote: [0.6, 0.61, 0.58], mark: [0.47, 0.48, 0.45] }, // (2026-12-06) a bank that names it its `look`: grey air, nothing added (the Voice in the Tomb's "miasmal gases")
  mist: { billow: [[0.27, 0.4, 0.3], [0.11, 0.18, 0.13]], mote: [0.62, 0.78, 0.62], mark: [0.42, 0.62, 0.46] }, // (2026-12-21, Phase 16b) the being of Ib's: "as green as the lake and the mists that rise above it"
};
