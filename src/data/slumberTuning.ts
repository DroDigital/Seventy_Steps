/**
 * The Stairs of Slumber's descent (round 105, asked by XDro: the lights down the steps dimmed "significantly", a maximal dense mist
 * that grows exponentially the further down the steps go, and lights that flicker rarely, more of them as the mind fails). Round 120
 * (asked: thicker fog early in the descent, the mist intensifying rapidly, the torches dimming progressively with depth, and fewer of
 * them): the mist is thick from the first step and does most of its climbing in the first third, and each light keeps the share of its
 * own depth. Every number of how the descent looks: its mist (data/fogs.ts's crypt-mist, thickened by world/descent.ts), its lights
 * (render/worldLights.ts, render/stairLights.ts), its newels' fires (render/stairNewels.ts) and their gutters. Data only.
 */

/** A censer on its chain: see `SLUMBER.censers`. */
export interface CenserDef { u: number; v: number; y: number; from: number; size: number; swing: number; rate: number; phase: number }

export const SLUMBER = {
  light: {
    top: 0.85, // the share of a stair light's strength, halo and flame left at the head of the descent...
    bottom: 0.14, // ...and on its deepest floor: between, it falls by the same ratio with each metre down, so every flight is darker than the one above
    shrink: 0.45, // how much lower a flame burns on the deepest floor (that share less of its height and spread), and in proportion above it
  },
  newels: {
    light: 0.08, // a flight whose head lies above this share of the descent is of the seventy steps: both its pylons are lit, and a newel in its middle
    half: 0.5, // below that, a flight whose head lies above this share has one of its pylons lit; deeper, every other flight has one
  },
  mist: {
    head: 2.4, // the mist at the head of the stairs, as many times the crypt-mist's density (round 120: thick from the first step; 1 out of the stairs)
    max: 6, // and on the deepest floor
    curve: 3.5, // how fast it climbs between: an ease-out in the share of the descent, so most of the climb is in its first third
    height: 2.5, // metres the low mist rises by on the deepest floor, so a stair's shaft fills to a man's height and over (rising as the density does)
    patchy: 0.8, // how far its drifts even out into one dense veil on the deepest floor (0 keeps them)
    // Round 123 (asked: "still too overcast and not eerie and dark enough"): the thick mist took the lantern's light and gave it back over the
    // whole picture, a beige overcast. The mist thickens the dark now, not the glow: the lantern lights as much of it as a crypt's whatever its
    // thickness, and a fire as the root of the thickening, so each still blooms in it, a pool of light in the dark.
    lantern: 1, // the lantern's glow in the mist is divided by the mist's gain to this power (1: held to a crypt's)
    lamps: 0.5, // ...and a lamp's or fire's
  },
  // 2027-01-02 (docs/SLUMBER.md): the stair hangs in the gulf of sleep. Its mist lies on the steps as a river does, and falls over the parapets; the emptiness about it is clear, and dark.
  gulf: {
    lane: [2.6, 7.4], // metres from a flight's middle line its mist is whole to, and gone by; a terrace's, as far from its edge
    open: 0.035, // the share of that mist there is where nothing of the stair is
    falls: 5, // metres under the steps the mist that has gone over the edge thins over
    lies: 1.15, // metres it thins over upward, in the open: it lies to one's knees however thick it is, and what is over it is clear (it stood twelve metres high over every flight, a dark curtain before the stars)
    air: 3, // and the thin haze in it
    opens: [0.1, 0.34], // the shares of the descent it has sunk to that between: under the first vault it is as it was
    shine: [0.11, 0.135, 0.2], // what the stars out there give it, where all of them are seen
    /** The lens draws back as the walls go: so many metres, from one share of the descent to another; and how fast it goes out and comes in, a second. */
    lens: { back: 2.9, lift: 0.14, from: 0.08, whole: 0.36, out: 0.35, in: 2.2 },
  },
  /** The priests' censers, in their temple and in the cavern: where each hangs in its room (across, along, its foot's height over the floor), from what height, how large, and how it swings. Its coals are `coals` of
   *  its own height up it (render/gulf/statuesPlan.ts draws them, render/lore/deepSlumber.ts has their fire). */
  censers: {
    tall: 1.49, coals: 0.66,
    threshold: [{ u: -3.2, v: 2.5, y: 2.75, from: 6, size: 1, swing: 0.045, rate: 0.9, phase: 1 }, { u: 3.2, v: 2.5, y: 2.75, from: 6, size: 1, swing: 0.045, rate: 0.84, phase: 4 }],
    cavern: [
      { u: -9, v: 7.5, y: 4.1, from: 19, size: 1.7, swing: 0.05, rate: 0.62, phase: 2.3 }, { u: 9, v: 7.5, y: 4.1, from: 19, size: 1.7, swing: 0.05, rate: 0.58, phase: 4.6 },
      { u: -9, v: -8, y: 4.1, from: 19, size: 1.7, swing: 0.05, rate: 0.66, phase: 6.9 }, { u: 9, v: -8, y: 4.1, from: 19, size: 1.7, swing: 0.05, rate: 0.6, phase: 9.2 },
    ],
  } as { readonly tall: number; readonly coals: number; readonly threshold: readonly CenserDef[]; readonly cavern: readonly CenserDef[] },
  /** What holds the stair up, going down (2027-01-02, asked: that in the end only the stair is left, hung in space): great piers from the cavern on, shorter and more broken with each flight; then titans, asleep with
   *  it on their shoulders; at the turns hands; and then nothing at all, till the roots of the wood come up under it. A number is how many metres a pier still goes down. */
  holds: {
    light_1: 44, light_2: 26, deep_1: 42, deep_2: 27, deep_3: 15, deep_4: 'titan', landing_1: 'titan', deep_5: 'titan', deep_6: 'titan', deep_7: 'nothing', turn_1: 'hands', span: 'nothing', turn_2: 'hands',
    deep_8: 'nothing', deep_9: 'nothing', deep_10: 'nothing', landing_2: 'nothing', deep_11: 'nothing', deep_12: 'nothing', deep_13: 'nothing', deep_14: 'nothing', deeper: 'nothing',
  } as Readonly<Record<string, number | 'titan' | 'hands' | 'nothing'>>,
  flicker: {
    share: [0.12, 0.75], // the share of stair lights that may gutter at all: a calm mind's, then a failing one's (the rest never do)
    chance: [0.06, 0.5], // a light that may gutter does so in a given window with this chance: calm, then failing
    window: 12, // seconds in a window (a gutter falls at a moment of its own within it)
    dip: 0.25, // seconds a gutter lasts
    depth: 0.55, // how far a gutter dims a light: down to 0.45 of it
  },
} as const;
