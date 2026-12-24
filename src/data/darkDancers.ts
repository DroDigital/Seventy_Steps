/**
 * The shapes in the dark round a horror's place (2026-12-24, Phase 20a; docs/CREATURE_REVIEWS.md, "Phase 20 decisions" 3 and 15): others of its
 * kind that stand out beyond where anything can stand, seen and never met. They have no body in the simulation: no collision, no blow, no
 * light of their own. A row says whose fight they come to, what they are, how they stand and what they keep time with
 * (render/darkDancers.ts draws them). The Other Gods' is the first; the others' places take rows of their own as they are built. Data only.
 */

export interface DarkDancers {
  asset: string; // the model they are the shape of (public/creatures/models)
  phase: number; // the phase of its fight they are seen from
  many: number;
  ring: number; // metres from the middle of its place
  tall: number; // times the body that is fought
  lift: number; // metres over the floor their feet are, out where there is no floor
  dances: string; // the clip they keep on with
  together: Readonly<Record<string, string>>; // the moves they make with it, and the clip of each
  rim: { colour: readonly [number, number, number]; closes: number; from: number; high: number; left: number }; // the light that goes round behind them: the frames it takes to close, how far over the floor it begins and how high it is (metres), and how much of it stays
}

export const DARK_DANCERS: Readonly<Record<string, DarkDancers>> = {
  // "the other gods! The gods of the outer hells that guard the feeble gods of earth!" (The Other Gods)
  other_gods: {
    asset: 'other_gods', phase: 1, many: 11, ring: 72, tall: 2, lift: 25, dances: 'idle',
    together: { othergods_tremor: 'othergods_tremor', othergods_tremor_2: 'othergods_tremor_2' },
    rim: { colour: [0.85, 0.95, 1.25], closes: 32, from: 8, high: 46, left: 0.55 },
  },
};
