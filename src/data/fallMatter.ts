/**
 * How what a horror's death lets loose is drawn where the horror is its model (docs/FX_FIDELITY.md, "The other moments"): what a death is
 * made of is data/bossDeathMatter.ts', with its colours, its sizes and how it is thrown. There it was a round speck or a flat picture of one
 * for all but a few. What is a thing with a body of its own is a piece here (render/fxChips.ts); what is water is the sea's; what is a
 * figure in its tale (an eye that opens, a page, a bat) or a vapour stays as it is drawn, and is let go from the body itself. Data only.
 */

import type { MatterId } from './bossDeathMatter';
import type { Chip } from './matterKinds';

/** A piece: its shape, how wet or hard its face is (0..1), and how large against the speck it was. */
export interface Piece { chip: Chip; shine?: number; size?: number }

const p = (chip: Chip, shine = 0, size = 1): Piece => ({ chip, shine, size });

export const PIECES: Readonly<Partial<Record<MatterId, Piece>>> = {
  // what runs: drops drawn out along their way, with a wet light on them
  slime_black: p('drop', 0.9), slime_dark: p('drop', 0.7), ooze: p('drop', 0.9, 0.8), drops_black: p('drop', 0.9), ichor_yellow: p('drop', 0.7), rot: p('drop', 0.4),
  brood_pale: p('drop', 0.6), young: p('drop', 0.7), wax: p('drop', 0.5),
  // what breaks: slivers and lumps
  chain: p('sliver', 1, 1.1), bone: p('sliver', 0.2, 1.7), glass: p('sliver', 1, 1.5), frost: p('sliver', 0.8, 1.4), gold: p('chunk', 1), jade: p('chunk', 0.9),
  marble: p('chunk', 0.4, 1.3), debris: p('chunk', 0, 1.2), rubble: p('chunk', 0, 1.2),
  // what crumbles: grains and flakes
  salts: p('flake', 0, 1.2), salts_pit: p('chunk', 0, 1.1), grey_dust: p('flake'), nitre: p('flake', 0, 1.2), sand: p('chunk'), wind_dust: p('flake', 0, 0.5), grass: p('sliver', 0, 1.3),
  flesh: p('flake', 0.3, 0.8), tatters: p('flake', 0, 0.8),
};

/** What is the sea's. */
export const SEA: ReadonlySet<MatterId> = new Set<MatterId>(['brine', 'spray', 'foam']);

/** What was a round of light with a letter in it, and is a written sign (render/particles.ts, `sign`). */
export const WRITTEN: ReadonlySet<MatterId> = new Set<MatterId>(['letters']);
