/** How what watches from under a ceiling looks and moves (2026-12-31; render/traps/eyes.ts). Metres and seconds, unless said. Data only. */
export const EYE_LOOK = {
  turn: { eye: 7, body: 1.6 }, // per second: how quickly its eye, and whatever carries it, comes round to whoever it follows
  gaze: { strength: 0.75, range: 4.5, up: 0.9 }, // the light of its look where it will strike: how strong at the height of the warning, how far it reaches, how high over the floor it hangs
  beam: { from: 0.05, to: 1.15, warned: 0.16, struck: 0.8 }, // what is seen of its look: how wide it leaves the eye and how wide it falls, how bright as it warns and as it strikes
  strike: { strength: 1.7, range: 9, seconds: 0.4, jolt: 0.09, motes: 70 },
  colour: { dreamer: [0.62, 0.86, 0.34], congeries: [0.62, 0.55, 0.95], mirror: [0.7, 0.8, 1], eyes: [0.95, 0.62, 0.5] },
  dreamer: { radius: 0.56, arms: 9 },
  congeries: { globes: 22, inner: 8, reach: 0.66, rings: [0.44, 0.74] },
  mirror: { wide: 1.02, tall: 1.62, deep: 0.34 },
  eyes: { pairs: 9, spread: 0.92 },
} as const;
