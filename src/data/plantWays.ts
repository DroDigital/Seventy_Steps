/**
 * How what grows moves, where no common wind has it (2027-01-02; docs/FLORA.md, "What grows where nothing should"): a planted realm names one of these (data/plantings.ts `way`), and everything that grows
 * there moves by it, as one. Shaders/ways.ts moves it, render/planting/ways.ts tells that what it must know. Metres, seconds. Data only.
 *
 * - `rising`: its weight draws it up into the sky: what is fine on it streams upward in long slow waves.
 * - `stilled`: no wind, no hour: all of it bent by one gust that came and has never gone; and where one has looked away, bent the other way when one looks again.
 * - `breathed`: breath goes up the hollow stems and along the beds of them, and each swells as it passes.
 * - `counted`: it hangs and turns as if in water, and a light goes from globe to globe of it, in order.
 * - `danced`: a slow beat comes out from the middle of its land, and it treads to that, clumsily, this way and that.
 * - `turning`: what stands as tall as a man turns after the one who walks there, its head first and its foot after, a little late, and bows when he comes near; and now and then one looks aside to the next.
 */

export const PLANT_WAYS = { rising: 1, stilled: 2, breathed: 3, counted: 4, danced: 5, turning: 6 } as const;
export type PlantWay = keyof typeof PLANT_WAYS;

export const WAY = {
  /** What is left of the wind for each. */
  wind: { rising: 0.3, stilled: 0, breathed: 0.3, counted: 0, danced: 0.2, turning: 0.4 } satisfies Record<PlantWay, number>,
  /** Metres a hair streams to the side and is drawn up; how the wave goes up it (to a metre), and how fast; and how much of its lean the whole plant is drawn up by. */
  rising: { side: 0.075, up: 0.05, k: [4.2, 3.7], pace: [1.05, 0.83], lift: 0.35, slow: 0.43 },
  /** As what wind it stands bent; how long a stretch of it must be out of sight before it has changed; how much of a stretch is one (metres); how far apart its hours are (seconds of the wind's). */
  stilled: { wind: 2.1, unseen: 0.6, cell: 32, hours: 7.3, least: 0.55 },
  /** Metres the face of a stem swells by, and the stem grows by of its lean; how the breath goes over the beds (to a metre of the land, x and z), up the stem (to a metre), and how fast. */
  breathed: { swell: 0.07, tall: 0.6, over: [0.13, 0.085], up: 1.5, pace: 0.85, sharp: 4, pale: [0.84, 1.5] }, // `pale`: its colour before and as the breath is in it, as corn is silver where the wind goes
  /** How it hangs in what it hangs in; metres a globe bobs. The light: how often it goes along a string (to a second), how long it waits at the end, how narrow it is, what is left where it is not, and how bright it makes the film on a globe and its glass. */
  counted: { pace: [0.61, 0.47], k: [3.6, 2.7], bob: 0.05, count: 0.13, rest: 1.35, narrow: 9, dim: 0.13, film: 2.2, glass: [0.13, 0.18, 0.17] },
  /** Metres the beat goes out between one and the next; how much it treads outward and aside, and sinks of its height; metres a stretched skin gives when it is struck; and how many never have the beat.
   * A step: how quickly it is taken and let go (to a beat), what brings its most to one, and how much it gathers itself before it, the other way. */
  danced: { apart: 11, out: 1.2, side: 1, swing: 0.4, sink: 0.05, skin: 0.06, lost: 0.17, step: [9, 3.2, 2.5], gather: 0.28 },
  /** From this height it turns, wholly from that; how far past him some of them look (radians); how near he comes before they bow, and how low (of their height). How quickly the two places go after him.
   * The head goes first: where it begins and is all head (of their height), and how much later the foot comes. And how often one looks aside to its neighbour (to a second), for how much of that, how far (radians). */
  turning: { tall: [0.55, 0.85], neck: [0.2, 0.84], foot: 0.42, aside: [0.029, 0.1, 0.75], miss: 0.28, near: [9, 2.6], bow: 0.2, after: [1.5, 0.42] },
} as const;
