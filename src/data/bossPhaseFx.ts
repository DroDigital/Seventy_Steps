/**
 * What a horror's change of phase does to the water, the air and the light about it (docs/FX_FIDELITY.md, "The changes of phase";
 * docs/PHASE_CHANGES.md): one table for each, written from its tale and hung on the marks its `phase` clip already carries for its sounds
 * (`snd_<name>`), so a cue comes on the frame the body does the thing. One burst and one column of light, the same for every horror, stood
 * there before, on the frame the phase began and before its body had moved. Its blood is the clip's own (`gore_`), and the crowns under its
 * feet come with its weight (`land`): neither is told again here. Lengths are shares of the body's height. Data only; drawn by
 * render/bossPhaseFx.ts.
 */

/** A point of the model: an anchor, or a bone's joint. */
type Point = string;

export type PhaseEffect =
  | { do: 'run'; from: readonly Point[]; frames: number; many: number; out?: number } // water runs off it there: `many` drops a frame, thrown `out` m/s from the body's middle
  | { do: 'shed'; from: readonly (readonly [Point, Point])[]; frames: number } // it comes down off a limb in a sheet, between two points of it
  | { do: 'heave'; from: number; to: number; hard: number } // the sea heaves up round it
  | { do: 'breath'; at: Point; sides?: boolean; many: number; speed: number } // breath and spray given there: ahead, or to either side
  | { do: 'front'; reach: number } // a sound goes out over the water
  | { do: 'glow'; at: Point; strength: number; range: number; seconds: number }; // the horror's own light, a moment

/** `on`: the sound its clip marks there, and which of them where there are several (from 0; default: each). */
export type PhaseCue = { on: string; nth?: number } & PhaseEffect;

export const PHASE_FX: Readonly<Record<string, readonly PhaseCue[]>> = {
  // "With only a slight churning to mark its rise to the surface, the thing slid into view above the dark waters. Vast, Polyphemus-like, and
  // loathsome": what he kept under the flood comes up out of it. "It flung its gigantic scaly arms, the while it bowed its hideous head and
  // gave vent to certain measured sounds" ("Dagon"): the arms shed the sea as they go up, and three sounds go out over it.
  father_dagon: [
    { on: 'split', do: 'run', from: ['flankL', 'flankR'], frames: 10, many: 6, out: 5 }, // the scales give along his flanks, and brine comes with the ichor
    { on: 'gush', nth: 0, do: 'run', from: ['flankL', 'flankR', 'chest'], frames: 26, many: 4, out: 2 },
    { on: 'heave', do: 'heave', from: 0.2, to: 0.42, hard: 0.85 }, // he heaves up out of it
    { on: 'heave', do: 'run', from: ['kneeL', 'kneeR', 'hips', 'flankL', 'flankR'], frames: 40, many: 3, out: 1.2 },
    { on: 'spines', do: 'run', from: ['neck', 'chest', 'spine', 'hips'], frames: 16, many: 8, out: 6 }, // the sail tears erect, and flings what it held
    { on: 'spines', do: 'glow', at: 'spine', strength: 0.9, range: 1.5, seconds: 0.9 },
    { on: 'cascade', do: 'shed', from: [['handL', 'armL'], ['handR', 'armR'], ['crown', 'jaw']], frames: 40 }, // the sea comes down off his arms as they go up, and off his head
    { on: 'cascade', do: 'run', from: ['handL', 'handR', 'foreL', 'foreR', 'jaw'], frames: 44, many: 9 },
    { on: 'gills', do: 'breath', at: 'head', sides: true, many: 26, speed: 7 }, // the gill covers rip open
    { on: 'call', do: 'front', reach: 1.5 },
    { on: 'call', do: 'breath', at: 'mouth', many: 22, speed: 9 },
    { on: 'call', do: 'glow', at: 'mouth', strength: 0.6, range: 0.9, seconds: 0.4 },
  ],
};
