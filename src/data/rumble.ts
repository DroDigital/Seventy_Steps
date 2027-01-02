/**
 * The controller's rumble (2026-11-03): what each moment of the game is felt as in the hands. A pulse
 * is the heavy motor's share (`strong`, the low thud) and the light one's (`weak`, the buzz), each 0..1,
 * held for `ms` and fading as it goes (`fade`, the share of it that fades). Read by render/rumbleFx.ts,
 * scaled by Settings › Accessibility › Vibration; felt only while a pad is the device in hand.
 */

export interface PulseSpec {
  strong: number;
  weak: number;
  ms: number;
  fade?: number; // 0: held flat; 1 (the default): from full to nothing over its length
}

export const RUMBLE = {
  /** A blow of the investigator's landing, scaled between these by its weight (render/audio/impact.ts): a graze, and a killing blow. */
  land: [{ strong: 0.08, weak: 0.32, ms: 70 }, { strong: 0.55, weak: 0.6, ms: 200 }] as const,
  guarded: { strong: 0.05, weak: 0.22, ms: 55 } as PulseSpec, // a blow of theirs turned by a foe's guard
  parry: { strong: 0.25, weak: 0.85, ms: 90 } as PulseSpec, // a blow of a foe's turned aside by the investigator's parry: a crisp ring
  block: { strong: 0.3, weak: 0.25, ms: 110 } as PulseSpec, // taken on their own guard
  guardBreak: { strong: 0.75, weak: 0.4, ms: 260 } as PulseSpec,
  dodged: { strong: 0, weak: 0.12, ms: 40 } as PulseSpec, // a blow rolled through: the faintest brush
  /** A wound taken, between a graze and a third of full health or more. */
  hurt: [{ strong: 0.3, weak: 0.25, ms: 140 }, { strong: 0.9, weak: 0.55, ms: 340 }] as const,
  /**
   * ...and by its place on him (docs/IMPACT.md §4), after the thud: what the grips are left with. The heavy motor sits in the left one, the light one in the right: `side` is how much of it goes to
   * the grip on the side he was struck, from the other. `after`: ms from the blow. A head rings, a belly has its wind knocked out and drawn in again, a limb is one hard knock on its own side.
   */
  struck: {
    thud: 0.72, // of `hurt`, what every blow with a place is; the place gives the rest
    head: [{ strong: 0.35, weak: 0.75, ms: 160, after: 0, side: 0.7 }, { strong: 0, weak: 0.3, ms: 620, after: 150, side: 0 }],
    chest: [{ strong: 0.95, weak: 0.5, ms: 230, after: 0, side: 0.35 }],
    belly: [{ strong: 1, weak: 0.25, ms: 300, after: 0, side: 0.1 }, { strong: 0.26, weak: 0, ms: 520, after: 620, side: 0 }],
    back: [{ strong: 0.9, weak: 0.7, ms: 210, after: 40, side: 0.35 }],
    arm: [{ strong: 0.85, weak: 0.95, ms: 150, after: 0, side: 1 }],
    leg: [{ strong: 1, weak: 0.9, ms: 190, after: 0, side: 1 }, { strong: 0.4, weak: 0.4, ms: 110, after: 240, side: 1 }],
  } as Record<'head' | 'chest' | 'belly' | 'back' | 'arm' | 'leg', readonly (PulseSpec & { after: number; side: number })[]> & { thud: number },
  /** In something's hold (docs/AFFLICTIONS.md §5): it closes on them; each wrench at it, between the first and the one that tears it open; they are out of it by their own strength, and let fall or thrown. */
  seized: { strong: 0.55, weak: 0.2, ms: 320, fade: 0.5 } as PulseSpec,
  wrench: [{ strong: 0.1, weak: 0.3, ms: 60 }, { strong: 0.35, weak: 0.7, ms: 90 }] as const,
  torn: { strong: 0.3, weak: 0.9, ms: 130 } as PulseSpec,
  letFall: { strong: 0.4, weak: 0.15, ms: 160 } as PulseSpec,
  lingering: { strong: 0.08, weak: 0.1, ms: 60 } as PulseSpec, // a pool's or the void's tick
  shot: { strong: 0.6, weak: 0.35, ms: 95 } as PulseSpec, // the revolver's kick
  dryFire: { strong: 0, weak: 0.25, ms: 30 } as PulseSpec, // the hammer on an empty chamber
  reloaded: { strong: 0.05, weak: 0.2, ms: 60 } as PulseSpec, // the cylinder snapped home
  died: { strong: 1, weak: 0.5, ms: 700 } as PulseSpec,
  healed: { strong: 0.12, weak: 0.08, ms: 260, fade: 0.4 } as PulseSpec, // the Reagent going in
  levelUp: { strong: 0.15, weak: 0.3, ms: 160 } as PulseSpec,
  engaged: { strong: 0.55, weak: 0.25, ms: 650, fade: 0.8 } as PulseSpec, // a horror roused: its roar
  phase: { strong: 0.6, weak: 0.3, ms: 550, fade: 0.8 } as PulseSpec, // a horror's next phase
  vanquished: { strong: 0.8, weak: 0.45, ms: 1300, fade: 1 } as PulseSpec, // a horror's long fall
  jolt: { strong: 0.4, weak: 0.18, ms: 110 } as PulseSpec, // a mount's wheel over a stump or a log, by how hard (2026-12-23)
  gate: { strong: 0.45, weak: 0.15, ms: 900, fade: 0.6 } as PulseSpec, // a house's gate grinding open
  /** The ground struck near: a quake, a burst, a bolt from the sky, a plate of a way; full within `near` metres, nothing past `far`. */
  ground: { strong: 0.65, weak: 0.3, ms: 300 } as PulseSpec,
  near: 4,
  far: 28,
  landing: 1.2, // how hard a great body must come down (its share of its fall's speed by its height in metres) to be felt in the hands
  /** The heart near death (render/feel.ts): a thud each stroke, its second softer, harder the nearer death. */
  heart: { strong: [0.12, 0.38] as const, weak: 0.04, ms: 75 },
  /** An omen's shake (WayOmen, Foreboding: 0.04..0.08) to the strong motor, for this long. */
  omen: { per: 7, ms: 900 },
  /** How often a held rumble is sent again (each send lasts `hold`, so one the game stops sending dies by itself), and the least change worth a send. */
  every: 50,
  hold: 120,
  step: 0.04,
} as const;
