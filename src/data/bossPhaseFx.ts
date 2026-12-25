/**
 * What a horror's change of phase does to the water, the air and the light about it (docs/FX_FIDELITY.md, "The changes of phase";
 * docs/PHASE_CHANGES.md): one table for each, written from its tale and hung on the marks its `phase` clip already carries for its sounds
 * (`snd_<name>`), or on its frames where it has none, so a cue comes as the body does the thing. One burst and one column of light, the same for every horror, stood
 * there before, on the frame the phase began and before its body had moved. Its blood is the clip's own (`gore_`), and the crowns under its
 * feet come with its weight (`land`): neither is told again here. Lengths are shares of the body's height. Data only; drawn by
 * render/bossPhaseFx.ts.
 */

import type { Matter } from './matterKinds';

/** A point of the model: an anchor, or a bone's joint. */
type Point = string;

export type PhaseEffect =
  | { do: 'draw'; at: Point; range: number; frames: number } // it is drawn in to there out of the air and off the ground, the thicker the longer
  | { do: 'fall'; at: Point; hard: number } // something of it comes down there: the ground, or the water, stands up about it
  | { do: 'stand'; from: number; to: number; up: number; seconds: number } // a wall of it stands up round the body, opening from one breadth to the other (or closing on it), and hangs
  | { do: 'break'; at: Point; size: number; many?: number } // it bursts there, off the body: `many` pieces
  | { do: 'run'; from: readonly Point[]; frames: number; many: number; out?: number } // it runs off it there: `many` drops or pieces a frame, thrown `out` m/s from the body's middle
  | { do: 'shed'; from: readonly (readonly [Point, Point])[]; frames: number } // it comes down off a limb in a sheet, between two points of it
  | { do: 'heave'; from: number; to: number; hard: number } // the sea, or the ground, heaves up round it
  | { do: 'breath'; at: Point; sides?: boolean; many: number; speed: number } // breath and spray given there: ahead, or to either side
  | { do: 'front'; reach: number } // a sound goes out
  | { do: 'glow'; at: Point; strength: number; range: number; seconds: number }; // the horror's own light, a moment

/** When a cue comes: on the sound its clip marks there (`nth`: which of them where there are several, from 0; default: each), or, where its clip marks none, on that frame of the change. */
type When = { on: string; nth?: number } | { frame: number };
/** `into`: the phase that is changed to (default: 1, the second); `of`: what it is made of there, where that is not what the horror's blows are (data/horrorFx.ts). */
export type PhaseCue = When & { into?: number; of?: readonly Matter[] } & PhaseEffect;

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

  // ---- the sea
  // His wings come away from his back wet, fill, and two of his get come out from between his feet; then the court goes from under him and
  // the water shuts over, and he heaves himself up on the stones again.
  cthulhu: [
    { on: 'strain', do: 'run', from: ['belly', 'breast', 'brow'], frames: 40, many: 5, out: 2 },
    { on: 'peel', do: 'run', from: ['wristL', 'wristR', 'mantle', 'crown'], frames: 26, many: 8, out: 5 },
    { on: 'wings', do: 'shed', from: [['wristL', 'web2L'], ['wristR', 'web2R']], frames: 60 },
    { on: 'wings', do: 'run', from: ['web1L', 'web2L', 'web3L', 'web1R', 'web2R', 'web3R'], frames: 60, many: 9, out: 3 },
    { on: 'fill', do: 'heave', from: 0.12, to: 0.34, hard: 0.8, of: ['water'] }, // the air under them, on the ground
    { on: 'fill', do: 'glow', at: 'brow', strength: 0.8, range: 0.9, seconds: 1 },
    { on: 'slop', do: 'fall', at: 'belly', hard: 0.8 },
    { into: 2, on: 'founder', do: 'heave', from: 0.1, to: 0.3, hard: 1, of: ['dust', 'water'] },
    { into: 2, on: 'paw', nth: 0, do: 'fall', at: 'palmR', hard: 1 },
    { into: 2, on: 'paw', nth: 1, do: 'fall', at: 'palmL', hard: 1 },
    { into: 2, on: 'drag', do: 'run', from: ['palmL', 'palmR', 'claw1L', 'claw1R'], frames: 26, many: 7, out: 4, of: ['dust'] },
    { into: 2, on: 'water', do: 'stand', from: 0.42, to: 0.16, up: 0.24, seconds: 1.4, of: ['water'] }, // it shuts over him
    { into: 2, on: 'heave', do: 'heave', from: 0.14, to: 0.4, hard: 1, of: ['water'] },
    { into: 2, on: 'heave', do: 'shed', from: [['palmL', 'wristL'], ['palmR', 'wristR'], ['crown', 'mouth']], frames: 60 },
  ],
  // Four eel-headed necks tear out of her back one after another, each with the sea at its root; then they hiss together.
  mother_hydra: [
    { on: 'strain', do: 'run', from: ['gillL', 'gillR', 'belly', 'hem'], frames: 30, many: 3, out: 1.5 },
    { on: 'tear', nth: 0, do: 'break', at: 'maw0', size: 0.16, many: 26 },
    { on: 'tear', nth: 1, do: 'break', at: 'maw1', size: 0.16, many: 26 },
    { on: 'tear', nth: 2, do: 'break', at: 'maw2', size: 0.16, many: 26 },
    { on: 'tear', nth: 3, do: 'break', at: 'maw3', size: 0.16, many: 26 },
    { on: 'unfurl', do: 'run', from: ['maw0', 'maw1', 'maw2', 'maw3'], frames: 40, many: 7, out: 4 },
    { on: 'unfurl', nth: 1, do: 'heave', from: 0.18, to: 0.4, hard: 0.8 },
    { on: 'hiss', do: 'front', reach: 1.5 },
    { on: 'hiss', do: 'breath', at: 'mouth', many: 24, speed: 8 },
    { on: 'hiss', do: 'shed', from: [['palmL', 'clawL'], ['palmR', 'clawR']], frames: 30 },
  ],
  // The idol wakes: the stone is shaken off him from the jaws to the tail, and the lake answers.
  bokrug: [
    { on: 'strain', do: 'run', from: ['throat', 'crown', 'breast', 'loin'], frames: 42, many: 4, out: 1, of: ['dust'] },
    { on: 'crack', do: 'break', at: 'muzzle', size: 0.34, many: 30, of: ['dust'] },
    { on: 'crack', do: 'break', at: 'breast', size: 0.3, many: 22, of: ['dust'] },
    { on: 'bellow', do: 'front', reach: 1.8 },
    { on: 'bellow', do: 'breath', at: 'mouth', many: 26, speed: 9 },
    { on: 'bellow', do: 'run', from: ['belly', 'loin', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6'], frames: 46, many: 7, out: 2.5, of: ['dust'] },
    { on: 'fin', do: 'run', from: ['fin', 'crown', 'loin'], frames: 34, many: 5, out: 3, of: ['dust', 'water'] },
    { frame: 124, do: 'heave', from: 0.25, to: 0.62, hard: 0.9, of: ['water', 'ash'] }, // the mists off the lake come up round him
  ],
  // The rope goes taut, and what is on the other end of it comes up after its eye.
  martins_beach_horror: [
    { on: 'hawser', do: 'run', from: ['rope_mid', 'rope_end'], frames: 36, many: 5, out: 1.5 },
    { on: 'breach', do: 'heave', from: 0.25, to: 0.7, hard: 1 },
    { on: 'breach', do: 'shed', from: [['brow', 'crown'], ['chin', 'muzzle'], ['hump', 'crown']], frames: 46 },
    { on: 'breach', do: 'run', from: ['gillL', 'gillR', 'hump', 'chin'], frames: 50, many: 8, out: 2.5 },
    { on: 'breach', do: 'glow', at: 'eye', strength: 1.1, range: 2, seconds: 1.4 },
    { frame: 70, do: 'breath', at: 'mouth', many: 24, speed: 8 },
  ],

  // ---- stone
  // Seen only by what it treads and what runs off it: the ropes, the cry, the tar lapping over its own mouths.
  dunwich_horror: [
    { on: 'ropes', do: 'run', from: ['mawL0', 'mawL3', 'mawR0', 'mawR3', 'front', 'crown'], frames: 34, many: 8, out: 4, of: ['ichor'] },
    { frame: 28, do: 'front', reach: 1.5 },
    { frame: 28, do: 'breath', at: 'mouth', many: 30, speed: 10 },
    { on: 'lap', do: 'break', at: 'front', size: 0.3, many: 30, of: ['ichor'] },
    { frame: 78, do: 'heave', from: 0.3, to: 0.7, hard: 1 },
    { into: 2, frame: 28, do: 'front', reach: 2.2 }, // "ff-ff-ff-FATHER!"
    { into: 2, frame: 28, do: 'glow', at: 'crown', strength: 1.8, range: 3, seconds: 0.5 }, // the lightning over the hill finds the shape of it
    { into: 2, frame: 28, do: 'breath', at: 'mouth', many: 40, speed: 13 },
    { into: 2, frame: 30, do: 'stand', from: 0.3, to: 0.7, up: 0.41, seconds: 2 },
    { into: 2, on: 'lap', do: 'run', from: ['mawL1', 'mawL2', 'mawL4', 'mawR1', 'mawR2', 'mawR4', 'eyeL', 'eyeR'], frames: 60, many: 10, out: 4, of: ['ichor'] },
    { into: 2, frame: 78, do: 'heave', from: 0.3, to: 0.8, hard: 1 },
  ],
  // The hands that feed catch the ground, the pit bellows, and the desert falls off the god as it rears.
  colossus_pyramids: [
    { on: 'sandstrain', do: 'run', from: ['crown', 'mouth', 'palmL', 'palmR'], frames: 44, many: 6, out: 1 },
    { on: 'pitbellow', do: 'front', reach: 1.5 },
    { on: 'pitbellow', do: 'breath', at: 'mouth', many: 34, speed: 12 },
    { on: 'pitbellow', do: 'heave', from: 0.22, to: 0.5, hard: 1 },
    { on: 'sandshed', do: 'run', from: ['palmL', 'palmR', 'crown', 'mouth'], frames: 60, many: 16, out: 2 },
    { on: 'sandshed', do: 'stand', from: 0.2, to: 0.5, up: 0.3, seconds: 2, of: ['dust'] },
  ],
  // The trunk is torn from before its eye, four arms are driven down through the floor one after another, and it roars.
  ghatanothoa: [
    { on: 'grind', do: 'run', from: ['trunk_mid', 'brow', 'front', 'chin'], frames: 30, many: 5, out: 1.5 },
    { on: 'suck', do: 'draw', at: 'gaze', range: 0.35, frames: 50 },
    { on: 'crush', nth: 0, do: 'fall', at: 'rootL1_tip', hard: 1 },
    { on: 'crush', nth: 1, do: 'fall', at: 'rootR1_tip', hard: 1 },
    { on: 'crush', nth: 2, do: 'fall', at: 'rootL2_tip', hard: 1 },
    { on: 'crush', nth: 3, do: 'fall', at: 'rootR2_tip', hard: 1 },
    { on: 'breath', do: 'heave', from: 0.3, to: 0.6, hard: 0.8, of: ['dust'] },
    { on: 'roar', do: 'front', reach: 1.6 },
    { on: 'roar', do: 'breath', at: 'mouth', many: 40, speed: 13 },
    { on: 'roar', do: 'glow', at: 'gaze', strength: 1.2, range: 1.2, seconds: 1.6 },
  ],
  // It looks up, everything it wears lifts, and it falls into the sky.
  great_ones: [
    { on: 'gust', do: 'stand', from: 0.3, to: 0.5, up: 0.48, seconds: 2, of: ['ash'] },
    { on: 'gust', do: 'run', from: ['hem', 'mantleAtip', 'mantleBtip', 'sashAtip'], frames: 60, many: 3, out: 1, of: ['star'] },
    { on: 'howl', do: 'heave', from: 0.12, to: 0.42, hard: 1 }, // torn off the rock
    { on: 'howl', do: 'run', from: ['toesL', 'toesR', 'hem'], frames: 44, many: 6, out: 0.8, of: ['dust'] },
    { on: 'howl', do: 'front', reach: 1.4 },
    { on: 'howl', do: 'shed', from: [['mantleAtip', 'neck'], ['mantleDtip', 'neck']], frames: 40, of: ['star'] },
    { on: 'howl', do: 'glow', at: 'eyes', strength: 1, range: 1.8, seconds: 1.4 },
  ],

  // ---- earth and what grows in it
  // The coat was holding something in: it bursts, and the feelers come out of him in his ichor.
  wilbur_whateley: [
    { on: 'strain', do: 'run', from: ['chest', 'throat'], frames: 16, many: 2, out: 1 },
    { on: 'burst', do: 'break', at: 'chest', size: 0.34, many: 34, of: ['ash', 'ichor'] }, // rags of it
    { on: 'spill', do: 'run', from: ['tip0', 'tip2', 'tip4', 'tip6', 'tip8', 'book'], frames: 44, many: 6, out: 2.4, of: ['ichor'] },
    { on: 'crack', nth: 0, do: 'fall', at: 'heelL', hard: 0.6 },
    { on: 'crack', nth: 1, do: 'fall', at: 'heelR', hard: 0.6 },
    { on: 'eyes', do: 'glow', at: 'hipEyeL', strength: 0.9, range: 1.3, seconds: 0.9 },
    { on: 'eyes', do: 'glow', at: 'hipEyeR', strength: 0.9, range: 1.3, seconds: 0.9 },
  ],
  // The vapour thickens over the hearth, and has eyes in it.
  shunned_house_entity: [
    { frame: 8, do: 'draw', at: 'heart', range: 0.6, frames: 38 },
    { frame: 46, do: 'stand', from: 0.12, to: 0.42, up: 0.45, seconds: 2 },
    { frame: 46, do: 'glow', at: 'heart', strength: 1.1, range: 2, seconds: 1.4 },
    { frame: 50, do: 'run', from: ['eye1', 'eye2', 'eye3', 'eye4', 'eye5', 'eye6', 'eye7', 'eye8'], frames: 44, many: 5, out: 1.6 },
    { frame: 62, do: 'heave', from: 0.2, to: 0.7, hard: 0.6 },
  ],
  // The cloud comes down on its legs; nothing moves; then all her young turn over at once, and one is dropped in black water.
  shub_niggurath: [
    { on: 'sink', do: 'stand', from: 0.6, to: 0.34, up: 0.24, seconds: 2.6, of: ['shadow'] },
    { on: 'breath', do: 'breath', at: 'mouth1', many: 18, speed: 5 },
    { on: 'turn', do: 'run', from: ['root0', 'root2', 'root4', 'root6', 'root8', 'root10', 'belly'], frames: 40, many: 9, out: 3 },
    { on: 'turn', do: 'heave', from: 0.3, to: 0.6, hard: 0.9 },
    { on: 'water', do: 'run', from: ['womb'], frames: 26, many: 14, of: ['ichor', 'water'] },
    { on: 'water', do: 'fall', at: 'womb', hard: 1, of: ['ichor', 'water'] },
    { on: 'water', do: 'glow', at: 'womb', strength: 0.7, range: 0.8, seconds: 1 },
  ],

  // ---- fire
  // The lines and the angles come out of the floor about her in violet, and she stands where they meet.
  keziah_mason: [
    { frame: 10, do: 'draw', at: 'palmL', range: 0.3, frames: 26 },
    { frame: 36, do: 'stand', from: 0.14, to: 0.46, up: 0.39, seconds: 1.8, of: ['glyph'] },
    { frame: 40, do: 'break', at: 'knife', size: 0.16, many: 16, of: ['flame'] },
    { frame: 40, do: 'glow', at: 'knife', strength: 1, range: 1.8, seconds: 1 },
    { frame: 48, do: 'run', from: ['palmL', 'palmR', 'knife'], frames: 40, many: 2, out: 1.4 },
  ],
  // The dust between the walls, and the titter in it.
  brown_jenkin: [
    { frame: 14, do: 'run', from: ['handL', 'handR', 'footL', 'footR'], frames: 40, many: 3, out: 1.4 },
    { frame: 30, do: 'heave', from: 0.05, to: 0.3, hard: 0.5 },
    { frame: 34, do: 'front', reach: 1 },
    { frame: 34, do: 'glow', at: 'eyeL', strength: 0.6, range: 0.8, seconds: 0.7 },
  ],
  // The furnace that he stoked under Pawtuxet stands up round him at the words; and later the salts he is made of come off him, blue-grey.
  joseph_curwen: [
    { frame: 24, do: 'draw', at: 'chest', range: 0.45, frames: 32 },
    { frame: 56, do: 'stand', from: 0.12, to: 0.4, up: 0.44, seconds: 1.5, of: ['flame'] },
    { frame: 56, do: 'front', reach: 1.4, of: ['glyph'] },
    { frame: 56, do: 'glow', at: 'chest', strength: 1.3, range: 2.2, seconds: 1.2 },
    { frame: 60, do: 'run', from: ['fingerL', 'fingerR', 'crown', 'brow'], frames: 46, many: 3, out: 1.2 },
    { into: 2, frame: 10, do: 'run', from: ['palmL', 'palmR', 'fingerL', 'fingerR'], frames: 60, many: 2.4, out: 0.4, of: ['ash'] },
    { into: 2, frame: 56, do: 'break', at: 'chest', size: 0.3, many: 26, of: ['ash'] },
    { into: 2, frame: 56, do: 'stand', from: 0.12, to: 0.46, up: 0.43, seconds: 2, of: ['ash'] },
    { into: 2, frame: 58, do: 'glow', at: 'chest', strength: 1, range: 2, seconds: 1 },
    { into: 2, frame: 60, do: 'run', from: ['crown', 'brow', 'chest', 'palmL', 'palmR'], frames: 50, many: 4, out: 1.4, of: ['ash', 'flame'] },
  ],
  // The elixir fails in him; then the phial, the hiss of it, and six hundred years stood up straight in its smoke.
  charles_le_sorcier: [
    { on: 'retch', do: 'breath', at: 'mouth', many: 7, speed: 3, of: ['venom'] },
    { on: 'wither', do: 'run', from: ['palmL', 'palmR', 'brow', 'mouth'], frames: 26, many: 2, out: 0.7, of: ['ash'] },
    { on: 'phial', do: 'glow', at: 'phial', strength: 0.7, range: 1, seconds: 0.5 },
    { on: 'crack', nth: 0, do: 'break', at: 'phial', size: 0.18, many: 18, of: ['venom', 'frost'] },
    { on: 'hiss', do: 'stand', from: 0.1, to: 0.4, up: 0.43, seconds: 1.5 },
    { on: 'hiss', do: 'run', from: ['brow', 'palmL', 'palmR'], frames: 40, many: 3, out: 1.4 },
    { on: 'hiss', do: 'glow', at: 'brow', strength: 1.1, range: 2, seconds: 1 },
  ],

  // ---- cold
  // The cold of the castle comes up out of the ground for him, and the words with it.
  edward_hutchinson: [
    { frame: 18, do: 'draw', at: 'chest', range: 0.5, frames: 34 },
    { frame: 52, do: 'stand', from: 0.12, to: 0.44, up: 0.4, seconds: 1.8, of: ['frost'] },
    { frame: 52, do: 'break', at: 'palmL', size: 0.18, many: 14, of: ['glyph'] },
    { frame: 52, do: 'break', at: 'palmR', size: 0.18, many: 14, of: ['glyph'] },
    { frame: 52, do: 'front', reach: 1.6 },
    { frame: 56, do: 'glow', at: 'eyeL', strength: 1, range: 1.8, seconds: 1 },
    { frame: 60, do: 'run', from: ['nailsL', 'nailsR', 'crown'], frames: 40, many: 3, out: 1.2 },
  ],
  // The pump fails: the rime he lives in cracks off him, and what is under it runs.
  dr_munoz: [
    { on: 'slacken', do: 'breath', at: 'mouth', many: 8, speed: 3, of: ['frost'] },
    { on: 'cry', do: 'break', at: 'palmL', size: 0.16, many: 16, of: ['frost'] },
    { on: 'cry', do: 'break', at: 'palmR', size: 0.16, many: 16, of: ['frost'] },
    { on: 'cry', do: 'front', reach: 1.1 },
    { on: 'seep', do: 'run', from: ['brow', 'palmL', 'palmR', 'mouth'], frames: 70, many: 1.6, out: 0.5, of: ['venom'] },
    { on: 'seep', do: 'heave', from: 0.1, to: 0.34, hard: 0.35, of: ['venom'] },
    { on: 'rattle', do: 'breath', at: 'mouth', many: 14, speed: 4 },
  ],
  // His back cracks straight; the cane is set down; every bottle in the house answers.
  terrible_old_man: [
    { on: 'crack', do: 'break', at: 'chest', size: 0.16, many: 14 },
    { on: 'breath', do: 'breath', at: 'mouth', many: 14, speed: 4 },
    { on: 'cane', do: 'fall', at: 'caneTip', hard: 0.9 },
    { on: 'cane', do: 'front', reach: 1.8, of: ['sound'] },
    { on: 'cane', do: 'stand', from: 0.14, to: 0.5, up: 0.24, seconds: 1.4 },
    { on: 'laugh', do: 'front', reach: 1.1, of: ['sound'] },
    { on: 'laugh', do: 'glow', at: 'brow', strength: 0.7, range: 1.5, seconds: 0.8 },
  ],

  // ---- the coil
  medusa_gorgon: [ // the hair is up, every strand of it, and spits
    { frame: 6, do: 'run', from: ['tip0', 'tip1', 'tip2', 'tip3', 'tip4', 'tip5', 'tip6', 'tip7'], frames: 24, many: 3, out: 1.4 },
    { frame: 24, do: 'front', reach: 1.4 },
    { frame: 24, do: 'glow', at: 'eyeL', strength: 1.1, range: 2, seconds: 1.2 },
    { frame: 26, do: 'run', from: ['tip0', 'tip1', 'tip2', 'tip3', 'tip4', 'tip5', 'tip6', 'tip7'], frames: 50, many: 7, out: 3.4 },
    { frame: 30, do: 'shed', from: [['tip0', 'crown'], ['tip3', 'crown'], ['tip6', 'crown']], frames: 36 },
    { frame: 46, do: 'heave', from: 0.14, to: 0.45, hard: 0.6, of: ['dust'] },
  ],
  yig: [ // the rattle, the coil gathered, and the red plains thrown off it
    { on: 'rattle', do: 'run', from: ['rattle', 'whip', 'tail'], frames: 34, many: 3, out: 1.5, of: ['earth'] },
    { frame: 22, do: 'breath', at: 'mouth', many: 22, speed: 7 },
    { frame: 22, do: 'front', reach: 1.3 },
    { frame: 22, do: 'run', from: ['fang', 'chin'], frames: 44, many: 3, out: 1 },
    { on: 'coil', do: 'heave', from: 0.2, to: 0.5, hard: 0.9 },
    { on: 'slither', do: 'run', from: ['coil', 'flankL', 'flankR', 'tail'], frames: 40, many: 6, out: 3, of: ['earth'] },
    { on: 'slither', do: 'glow', at: 'brow', strength: 0.8, range: 1.5, seconds: 0.8 },
  ],
  daemon_pipers: [ // the two fall into step, and it is one note
    { on: 'wind', do: 'draw', at: 'parting', range: 0.5, frames: 50 },
    { on: 'wet', do: 'break', at: 'mass', size: 0.2, many: 12, of: ['shadow'] },
    { on: 'breath', do: 'draw', at: 'flute_a', range: 0.4, frames: 22, of: ['sound'] },
    { on: 'pipe', do: 'front', reach: 2.2, of: ['sound'] },
    { on: 'pipe', do: 'stand', from: 0.16, to: 0.6, up: 0.45, seconds: 1.8 },
    { on: 'pipe', do: 'run', from: ['flute_a', 'flute_b', 'crack_a', 'crack_b'], frames: 50, many: 4, out: 2, of: ['shadow'] },
    { on: 'pipe', do: 'glow', at: 'parting', strength: 0.9, range: 2, seconds: 1.2 },
  ],

  // ---- slime, blood and the dark
  // It gathers, it pipes, eyes come out over it in two waves and mouths after them.
  shoggoth: [
    { on: 'gather', do: 'draw', at: 'gullet', range: 0.4, frames: 36 },
    { on: 'tekeli', do: 'front', reach: 1.6 },
    { on: 'tekeli', do: 'breath', at: 'gullet', many: 26, speed: 8 },
    { on: 'erupt', do: 'run', from: ['crown', 'front', 'flankL', 'flankR'], frames: 16, many: 7, out: 3, of: ['spore'] },
    { on: 'erupt', do: 'glow', at: 'crown', strength: 1, range: 1.5, seconds: 0.9 },
    { on: 'tear', nth: 0, do: 'break', at: 'flankR', size: 0.2, many: 20, of: ['ichor'] },
    { on: 'tear', nth: 1, do: 'break', at: 'front', size: 0.2, many: 20, of: ['ichor'] },
    { on: 'tear', nth: 2, do: 'break', at: 'flankL', size: 0.2, many: 20, of: ['ichor'] },
    { on: 'settle', do: 'heave', from: 0.28, to: 0.6, hard: 0.8 },
  ],
  // The exchange: something goes out of her at the brow, and something looks out where it was.
  ephraim_waite: [
    { on: 'gasp', do: 'draw', at: 'brow', range: 0.35, frames: 38, of: ['shadow'] },
    { on: 'exchange', do: 'break', at: 'brow', size: 0.26, many: 18 },
    { on: 'exchange', do: 'stand', from: 0.12, to: 0.36, up: 0.45, seconds: 1.8, of: ['shadow', 'gaze'] },
    { on: 'exchange', do: 'front', reach: 1.4 },
    { on: 'exchange', do: 'glow', at: 'brow', strength: 1.1, range: 1.8, seconds: 0.7 },
    { on: 'knuckle', do: 'run', from: ['knuckleL', 'knuckleR'], frames: 30, many: 2, out: 1, of: ['shadow'] },
    { on: 'rasp', do: 'breath', at: 'mouth', many: 10, speed: 3.5, of: ['shadow'] },
    { on: 'rasp', do: 'glow', at: 'eyeL', strength: 0.8, range: 1.3, seconds: 0.8 },
  ],
  // The amulet kindles at its throat, and the grave's earth comes off its wings as it bays.
  the_hound: [
    { frame: 8, do: 'draw', at: 'amulet', range: 0.4, frames: 30, of: ['flame'] },
    { frame: 38, do: 'break', at: 'amulet', size: 0.2, many: 16, of: ['flame'] },
    { frame: 38, do: 'glow', at: 'amulet', strength: 1.2, range: 2, seconds: 1.2 },
    { frame: 40, do: 'front', reach: 1.7 },
    { frame: 40, do: 'breath', at: 'mouth', many: 16, speed: 6 },
    { frame: 42, do: 'run', from: ['tipL', 'tipR', 'wristL', 'wristR', 'tailTip'], frames: 40, many: 5, out: 3, of: ['earth'] },
    { frame: 46, do: 'heave', from: 0.15, to: 0.5, hard: 0.7 },
  ],
  // Her unveiling: the wings open over her on the dark they were shut on, and the furnaces of Red Hook are lit under her.
  lilith: [
    { on: 'rustle', do: 'draw', at: 'chest', range: 0.45, frames: 38, of: ['shadow'] },
    { on: 'titter', do: 'front', reach: 1.1 },
    { on: 'unfurl', do: 'stand', from: 0.14, to: 0.5, up: 0.48, seconds: 1.9 },
    { on: 'unfurl', do: 'run', from: ['clawL', 'clawR', 'crown'], frames: 44, many: 4, out: 2.6, of: ['shadow'] },
    { on: 'snap', do: 'stand', from: 0.2, to: 0.55, up: 0.36, seconds: 1.4, of: ['flame'] },
    { on: 'snap', do: 'heave', from: 0.2, to: 0.6, hard: 0.5 },
    { on: 'snap', do: 'glow', at: 'glowChest', strength: 1.2, range: 2.4, seconds: 1.4 },
  ],
  // He is not getting up. He turns over; what he sits in comes up round him, black; then he sits higher in it.
  tsathoggua: [
    { on: 'breath', do: 'breath', at: 'mouth', many: 22, speed: 4, of: ['ichor'] },
    { on: 'tar', nth: 0, do: 'run', from: ['belly', 'throat', 'chin', 'haunchL', 'haunchR'], frames: 40, many: 7, out: 1, of: ['ichor'] },
    { on: 'tar', nth: 0, do: 'heave', from: 0.5, to: 1, hard: 1 },
    { into: 2, on: 'tar', do: 'shed', from: [['handL', 'cheekL'], ['handR', 'cheekR'], ['chin', 'crown']], frames: 40, of: ['ichor'] },
    { into: 2, on: 'tar', do: 'run', from: ['belly', 'breast', 'handL', 'handR'], frames: 40, many: 7, out: 1, of: ['ichor'] },
    { into: 2, frame: 104, do: 'stand', from: 0.6, to: 1, up: 0.38, seconds: 2 },
    { into: 2, frame: 104, do: 'heave', from: 0.55, to: 1.2, hard: 1 },
    { into: 2, frame: 104, do: 'glow', at: 'eyeL', strength: 0.7, range: 1.4, seconds: 1 },
  ],
  yeb: [ // both plates fold in over the eye; and are let part
    { on: 'fold', do: 'draw', at: 'eye', range: 0.5, frames: 76 },
    { on: 'open', do: 'stand', from: 0.18, to: 0.5, up: 0.4, seconds: 1.8 },
    { on: 'open', do: 'glow', at: 'eye', strength: 1.1, range: 1.8, seconds: 1.2 },
    { on: 'open', do: 'run', from: ['cleft', 'crown', 'hookL', 'hookR', 'lip'], frames: 26, many: 7, out: 2.4, of: ['ichor'] },
  ],

  // ---- spores and the alien light
  // "The column of unknown colour flared suddenly stronger and began to weave itself into fantastic suggestions of shape."
  colour_out_of_space: [
    { frame: 4, do: 'draw', at: 'heart', range: 0.8, frames: 32 },
    { frame: 36, do: 'stand', from: 0.1, to: 0.46, up: 0.56, seconds: 2.2 },
    { frame: 36, do: 'glow', at: 'heart', strength: 1.6, range: 2.6, seconds: 1.8 },
    { frame: 40, do: 'run', from: ['tipL', 'tipR', 'crown', 'wisp'], frames: 50, many: 6, out: 2, of: ['spore', 'star'] },
    { frame: 60, do: 'heave', from: 0.2, to: 0.8, hard: 0.6, of: ['spore'] },
  ],
  // He has fed: the hide is wrung three times and flung away, and the trumpet breaks out of him with the cold of the Noatak.
  rhan_tegoth: [
    { on: 'wring', do: 'run', from: ['hide', 'palmfL', 'palmfR'], frames: 14, many: 3, out: 0.8, of: ['ash'] },
    { on: 'fill', do: 'draw', at: 'proboscis', range: 0.4, frames: 36, of: ['frost'] },
    { on: 'crack', do: 'break', at: 'hide', size: 0.12, many: 12, of: ['ash'] },
    { on: 'trumpet', do: 'front', reach: 1.9 },
    { on: 'trumpet', do: 'breath', at: 'proboscis', many: 26, speed: 9, of: ['frost'] },
    { on: 'trumpet', do: 'run', from: ['brow', 'back', 'rump', 'breast'], frames: 34, many: 5, out: 3, of: ['frost'] },
    { on: 'trumpet', do: 'glow', at: 'eye0', strength: 1, range: 1.8, seconds: 1 },
    { on: 'heave', do: 'heave', from: 0.3, to: 0.7, hard: 0.9 },
    { on: 'crumble', do: 'run', from: ['hide'], frames: 24, many: 3, of: ['ash'] },
  ],
  nug: [ // it folds shut on itself, and lets itself out
    { on: 'clench', do: 'draw', at: 'maw', range: 0.4, frames: 74 },
    { on: 'clench', do: 'run', from: ['foldL', 'foldR'], frames: 26, many: 3, out: 1.6, of: ['ichor'] },
    { on: 'out', do: 'stand', from: 0.2, to: 0.5, up: 0.4, seconds: 1.9 },
    { on: 'out', do: 'break', at: 'maw', size: 0.2, many: 22, of: ['flame', 'spore'] },
    { on: 'out', do: 'glow', at: 'maw', strength: 1.2, range: 1.5, seconds: 1.2 },
    { on: 'out', do: 'run', from: ['foldL', 'foldR', 'shoulderL', 'shoulderR', 'back'], frames: 26, many: 7, out: 2.4 },
  ],

  // ---- wind, dust and the tomb
  // It draws the air in; two throats tear open; then it whistles with all of them.
  flying_polyp: [
    { on: 'draw', do: 'draw', at: 'throat', range: 0.7, frames: 28 },
    { on: 'split', do: 'break', at: 'flankL', size: 0.2, many: 18, of: ['ichor', 'ash'] },
    { on: 'tear', do: 'break', at: 'flankR', size: 0.2, many: 18, of: ['ichor', 'ash'] },
    { on: 'lids', do: 'glow', at: 'crown', strength: 0.8, range: 1.3, seconds: 0.6 },
    { on: 'chorus', do: 'front', reach: 2, of: ['sound'] },
    { on: 'chorus', do: 'stand', from: 0.24, to: 0.8, up: 0.41, seconds: 1.8 },
    { on: 'chorus', do: 'run', from: ['gustF', 'gustL', 'gustR', 'tipL2', 'tipR2'], frames: 50, many: 7, out: 6 },
  ],
  // The gown is torn off from within, and what sat in it opens its wings over the chair.
  whisperer: [
    { on: 'tear', do: 'break', at: 'spike', size: 0.3, many: 26, of: ['ash', 'spore'] },
    { on: 'limbs', do: 'run', from: ['clawL', 'clawR', 'nipperL', 'nipperR'], frames: 40, many: 4, out: 2, of: ['spore'] },
    { on: 'wings', do: 'stand', from: 0.2, to: 0.6, up: 0.4, seconds: 1.6, of: ['spore'] },
    { on: 'wings', do: 'run', from: ['wristL', 'wristR', 'tipL', 'tipR'], frames: 40, many: 5, out: 3, of: ['spore'] },
    { on: 'beat', do: 'heave', from: 0.2, to: 0.7, hard: 0.6, of: ['dust'] },
    { on: 'buzz', do: 'front', reach: 2, of: ['sound'] },
    { on: 'buzz', do: 'glow', at: 'crownTop', strength: 1, range: 1.8, seconds: 1 },
  ],
  the_unnamable: [ // "a gelatin—a slime", it comes up in the middle of itself, and the attic comes down
    { frame: 8, do: 'run', from: ['core', 'crown'], frames: 34, many: 3, out: 1.2, of: ['shadow'] },
    { frame: 40, do: 'stand', from: 0.16, to: 0.5, up: 0.46, seconds: 2, of: ['shadow'] },
    { frame: 40, do: 'front', reach: 1.4 },
    { frame: 42, do: 'break', at: 'crown', size: 0.28, many: 26, of: ['dust'] },
    { frame: 44, do: 'run', from: ['hornL', 'hornR', 'clawL', 'clawR'], frames: 40, many: 5, out: 2, of: ['dust'] },
    { frame: 46, do: 'glow', at: 'core', strength: 0.9, range: 1.7, seconds: 1 },
  ],
  the_outsider: [ // the mould of the vault falls from it, and it cries out at what it has touched
    { frame: 6, do: 'run', from: ['brow', 'palmL', 'palmR', 'kneeL', 'kneeR'], frames: 50, many: 3, out: 0.6 },
    { frame: 38, do: 'front', reach: 1.5 },
    { frame: 38, do: 'breath', at: 'mouth', many: 14, speed: 5 },
    { frame: 40, do: 'stand', from: 0.12, to: 0.42, up: 0.4, seconds: 1.6 },
    { frame: 42, do: 'heave', from: 0.14, to: 0.4, hard: 0.5, of: ['earth'] },
  ],

  // ---- signs
  black_man: [ // the book is held out open: the dark comes up, and the names stand in it
    { frame: 12, do: 'draw', at: 'palmL', range: 0.45, frames: 34, of: ['shadow'] },
    { frame: 46, do: 'stand', from: 0.12, to: 0.44, up: 0.49, seconds: 2, of: ['shadow'] },
    { frame: 50, do: 'stand', from: 0.2, to: 0.56, up: 0.4, seconds: 1.8, of: ['glyph'] },
    { frame: 46, do: 'glow', at: 'palmL', strength: 1.1, range: 2, seconds: 1.2 },
    { frame: 50, do: 'run', from: ['palmL', 'palmR'], frames: 40, many: 3, out: 1.2 },
  ],
  simon_orne: [ // the satchel is emptied, and the formula raised over what was in it
    { frame: 26, do: 'run', from: ['satchel', 'palmL'], frames: 34, many: 5, out: 1 },
    { frame: 58, do: 'stand', from: 0.14, to: 0.46, up: 0.45, seconds: 1.8, of: ['ash'] },
    { frame: 58, do: 'stand', from: 0.22, to: 0.58, up: 0.34, seconds: 1.5, of: ['glyph'] },
    { frame: 58, do: 'front', reach: 1.4 },
    { frame: 58, do: 'glow', at: 'swordTip', strength: 1.1, range: 2, seconds: 1 },
  ],
  // The silk slides off, and what was under it comes down on its paws; later a lamp is lit.
  high_priest: [
    { on: 'strain', do: 'run', from: ['hem', 'hemL', 'hemR'], frames: 40, many: 2, out: 0.8, of: ['dust'] },
    { on: 'slide', do: 'heave', from: 0.14, to: 0.4, hard: 0.4, of: ['dust'] },
    { on: 'heave', do: 'front', reach: 1.5, of: ['sound'] },
    { on: 'paws', do: 'fall', at: 'palmL', hard: 0.9, of: ['dust'] },
    { on: 'paws', do: 'fall', at: 'palmR', hard: 0.9, of: ['dust'] },
    { into: 2, on: 'lamp', do: 'break', at: 'flame', size: 0.12, many: 12, of: ['flame'] },
    { into: 2, on: 'lamp', do: 'glow', at: 'flame', strength: 1.3, range: 3, seconds: 1.6 },
    { into: 2, on: 'lamp', do: 'run', from: ['flame'], frames: 44, many: 1.5, out: 0.3, of: ['flame'] },
  ],
  // The mask comes loose; the seams of the coat go; and the Silver Key is still in it.
  zkauba: [
    { on: 'wax', do: 'run', from: ['snout', 'head'], frames: 36, many: 1.5, out: 0.4, of: ['dust'] },
    { on: 'ribs', do: 'break', at: 'breast', size: 0.16, many: 14, of: ['ash'] },
    { on: 'seams', do: 'break', at: 'breast', size: 0.24, many: 20, of: ['ash'] },
    { on: 'rattle', do: 'front', reach: 1.5, of: ['sound'] },
    { on: 'heap', do: 'heave', from: 0.12, to: 0.4, hard: 0.4, of: ['dust'] },
    { on: 'key', do: 'break', at: 'key', size: 0.24, many: 18 },
    { on: 'key', do: 'stand', from: 0.14, to: 0.5, up: 0.4, seconds: 1.7, of: ['glyph'] },
    { on: 'key', do: 'glow', at: 'key', strength: 1.2, range: 2.2, seconds: 1.2 },
  ],
  // A face comes up in the hood; then he opens the mantle, and it goes on opening.
  hastur: [
    { on: 'stir', do: 'draw', at: 'hood', range: 0.24, frames: 30, of: ['shadow'] },
    { on: 'dry', do: 'glow', at: 'face', strength: 0.9, range: 1.2, seconds: 0.9 },
    { on: 'wind', do: 'stand', from: 0.2, to: 0.6, up: 0.43, seconds: 2.2, of: ['ash'] },
    { on: 'wind', do: 'run', from: ['tip00', 'tip02', 'tip04', 'tip06', 'tip08', 'tip10', 'tip12'], frames: 60, many: 6, out: 3 },
    { into: 2, on: 'part', do: 'run', from: ['breast', 'hands', 'hem'], frames: 34, many: 4, out: 1.4, of: ['star', 'glyph'] },
    { into: 2, on: 'part', nth: 1, do: 'glow', at: 'breast', strength: 1.3, range: 1.7, seconds: 2 },
    { into: 2, on: 'wind', do: 'stand', from: 0.24, to: 0.7, up: 0.41, seconds: 2.4 },
    { into: 2, on: 'lash', do: 'run', from: ['tip01', 'tip03', 'tip05', 'tip07', 'tip09', 'tip11', 'tip13'], frames: 44, many: 9, out: 6 },
    { into: 2, on: 'lash', do: 'heave', from: 0.25, to: 0.7, hard: 0.8, of: ['ash'] },
    { into: 2, on: 'lash', do: 'front', reach: 1.6 },
  ],
  // The sphere is lit from within and the nimbus comes up behind him; and then all of it stops.
  umr_at_tawil: [
    { on: 'pulse', do: 'glow', at: 'sphere', strength: 0.9, range: 1.6, seconds: 0.7 },
    { on: 'swing', do: 'run', from: ['foldL', 'foldR', 'hem'], frames: 34, many: 3, out: 1.2, of: ['star'] },
    { on: 'chant', do: 'front', reach: 1.5, of: ['sound'] },
    { on: 'wake', do: 'stand', from: 0.14, to: 0.46, up: 0.52, seconds: 2.6 },
    { on: 'wake', do: 'stand', from: 0.3, to: 0.62, up: 0.3, seconds: 2.4, of: ['glyph'] },
    { on: 'wake', do: 'glow', at: 'nimbus', strength: 1.3, range: 2.2, seconds: 2 },
    { into: 2, on: 'wake', do: 'draw', at: 'sphere', range: 0.5, frames: 50 },
    { into: 2, on: 'swing', do: 'run', from: ['foldL', 'foldR'], frames: 40, many: 3, out: 0.6, of: ['dust'] },
    { into: 2, on: 'pulse', do: 'break', at: 'sphere', size: 0.24, many: 20 },
    { into: 2, on: 'pulse', do: 'glow', at: 'sphere', strength: 1.4, range: 2.4, seconds: 1.4 },
  ],

  // ---- eyes, dreams, the night
  haunter_of_the_dark: [ // every light in the place goes into it
    { frame: 6, do: 'draw', at: 'core', range: 0.9, frames: 50 },
    { frame: 56, do: 'stand', from: 0.2, to: 0.8, up: 0.46, seconds: 2.2, of: ['shadow'] },
    { frame: 56, do: 'glow', at: 'core', strength: 1.3, range: 2.2, seconds: 1.4 },
    { frame: 58, do: 'run', from: ['tipL', 'tipR', 'wristL', 'wristR', 'crown'], frames: 46, many: 6, out: 3 },
    { frame: 58, do: 'front', reach: 1.6 },
  ],
  // Erich Zann is set down at the sill: the chair, the shutter, the string that goes, and the glass.
  zann_window_thing: [
    { on: 'west', do: 'draw', at: 'depth', range: 0.6, frames: 100 },
    { on: 'chair', do: 'fall', at: 'sill', hard: 0.6, of: ['dust'] },
    { on: 'shutter', do: 'break', at: 'shutter', size: 0.24, many: 20, of: ['dust'] },
    { on: 'string', do: 'front', reach: 1.9, of: ['sound'] },
    { on: 'glass', do: 'break', at: 'casementL', size: 0.26, many: 26, of: ['frost'] },
    { on: 'glass', do: 'break', at: 'casementR', size: 0.26, many: 26, of: ['frost'] },
    { on: 'glass', do: 'stand', from: 0.14, to: 0.5, up: 0.43, seconds: 1.8, of: ['shadow'] },
    { on: 'glass', do: 'glow', at: 'head', strength: 0.9, range: 1.8, seconds: 1 },
  ],
  // His eyes come open; the white creeps through his hair; a clock strikes that is not theirs.
  hypnos: [
    { on: 'breath', do: 'draw', at: 'mouth', range: 0.4, frames: 54, of: ['shadow'] },
    { on: 'gasp', do: 'stand', from: 0.12, to: 0.4, up: 0.49, seconds: 1.8 },
    { on: 'gasp', do: 'glow', at: 'eyes', strength: 1.2, range: 2, seconds: 1.2 },
    { on: 'wither', do: 'run', from: ['lockAtip', 'lockCtip', 'lockEtip', 'lockGtip', 'beardtip', 'poppy0tip', 'poppy4tip'], frames: 54, many: 2.4, out: 0.6, of: ['ash'] },
    { on: 'clock', do: 'front', reach: 1.8, of: ['sound'] },
    { on: 'clock', do: 'heave', from: 0.14, to: 0.46, hard: 0.4, of: ['shadow'] },
  ],
  // The dance stops on a lifted foot, a rim of light closes round the summit; then all of them step together.
  other_gods: [
    { on: 'hush', do: 'stand', from: 1.7, to: 1.05, up: 0.16, seconds: 2.6, of: ['star'] },
    { on: 'hush', do: 'draw', at: 'gaze', range: 0.6, frames: 80 },
    { on: 'together', do: 'heave', from: 0.25, to: 0.8, hard: 1 },
    { on: 'together', do: 'front', reach: 1.6 },
    { on: 'slap', do: 'fall', at: 'padL', hard: 0.9, of: ['dust'] },
    { on: 'slap', do: 'fall', at: 'padR', hard: 0.9, of: ['dust'] },
    { on: 'breath', do: 'breath', at: 'snout', many: 20, speed: 6 },
  ],
  // The lamps go out, and in his robe there is a lit screen; then he takes off his face.
  nyarlathotep: [
    { on: 'dark', do: 'stand', from: 0.12, to: 0.7, up: 0.45, seconds: 2.4, of: ['shadow'] },
    { on: 'linen', do: 'run', from: ['hem', 'collar', 'heart'], frames: 30, many: 3, out: 1.2, of: ['ash'] },
    { on: 'screen', do: 'glow', at: 'screen', strength: 1.3, range: 2.6, seconds: 2 },
    { on: 'screen', do: 'run', from: ['screen', 'heart'], frames: 90, many: 2.5, out: 1.6, of: ['star'] },
    { into: 2, on: 'face', do: 'run', from: ['face', 'rim'], frames: 30, many: 3, out: 0.6, of: ['ash'] },
    { into: 2, on: 'fill', do: 'draw', at: 'hollow', range: 0.6, frames: 48, of: ['shadow'] },
    { into: 2, on: 'light', do: 'glow', at: 'rim', strength: 1.3, range: 2, seconds: 1 },
    { into: 2, on: 'hands', do: 'run', from: ['palm0', 'palm2', 'palm4', 'palm6', 'palm8'], frames: 18, many: 5, out: 2, of: ['ash'] },
    { into: 2, on: 'howl', do: 'front', reach: 2 },
    { into: 2, on: 'howl', do: 'stand', from: 0.16, to: 0.6, up: 0.45, seconds: 2.2 },
    { into: 2, on: 'howl', do: 'breath', at: 'hollow', many: 28, speed: 9, of: ['shadow', 'star'] },
  ],

  // ---- what lies outside
  // The drums stop being muffled; every mouth opens and one sees down the whirl; and the word is nearly made.
  azathoth: [
    { on: 'drum', do: 'front', reach: 0.8, of: ['sound'] },
    { on: 'bubble', do: 'run', from: ['mouth_0', 'mouth_2', 'mouth_4', 'mouth_6'], frames: 40, many: 7, out: 5 },
    { on: 'shudder', do: 'heave', from: 0.3, to: 0.55, hard: 0.8, of: ['dust', 'star'] },
    { into: 2, on: 'scream', do: 'front', reach: 1.2 },
    { into: 2, on: 'scream', do: 'run', from: ['mouth_0', 'mouth_1', 'mouth_2', 'mouth_3', 'mouth_4', 'mouth_5', 'mouth_6', 'mouth_7'], frames: 60, many: 10, out: 9 },
    { into: 2, on: 'whirl', do: 'draw', at: 'whirl', range: 0.45, frames: 60 },
    { into: 2, on: 'light', do: 'stand', from: 0.2, to: 0.5, up: 0.45, seconds: 2.6 },
    { into: 2, on: 'light', do: 'glow', at: 'whirl', strength: 1.8, range: 1.6, seconds: 2.2 },
    { into: 3, on: 'word', do: 'front', reach: 1.4, of: ['sound'] },
    { into: 3, on: 'word', do: 'draw', at: 'core', range: 0.6, frames: 50 },
    { into: 3, on: 'burst', do: 'break', at: 'core', size: 0.24, many: 40 },
    { into: 3, on: 'burst', do: 'heave', from: 0.3, to: 0.6, hard: 1, of: ['star', 'dust'] },
    { into: 3, on: 'burst', do: 'run', from: ['edge0', 'edge2', 'edge4', 'edge6', 'edge8', 'edge10'], frames: 50, many: 12, out: 10 },
    { into: 3, on: 'burst', do: 'glow', at: 'core', strength: 1.8, range: 1.6, seconds: 1.6 },
  ],
  // The globes stand in a ring and there is another place in it; later he is not one place any more.
  yog_sothoth: [
    { on: 'dim', do: 'draw', at: 'middle', range: 0.4, frames: 40, of: ['shadow'] },
    { on: 'open', do: 'stand', from: 0.4, to: 0.26, up: 0.41, seconds: 2.8 },
    { on: 'open', do: 'glow', at: 'ring', strength: 1.6, range: 1.5, seconds: 2 },
    { on: 'through', do: 'break', at: 'middle', size: 0.26, many: 34, of: ['shadow', 'star'] },
    { on: 'shut', do: 'heave', from: 0.2, to: 0.5, hard: 0.8, of: ['star', 'dust'] },
    { on: 'glass', do: 'run', from: ['globe_0', 'globe_2', 'globe_4', 'globe_6'], frames: 22, many: 6, out: 3, of: ['frost'] },
    { into: 2, on: 'hop', nth: 0, do: 'break', at: 'globe_1', size: 0.12, many: 16 },
    { into: 2, on: 'hop', nth: 1, do: 'break', at: 'globe_4', size: 0.12, many: 16 },
    { into: 2, on: 'hop', nth: 2, do: 'break', at: 'globe_2', size: 0.12, many: 16 },
    { into: 2, on: 'hop', nth: 3, do: 'break', at: 'globe_5', size: 0.12, many: 16 },
    { into: 2, on: 'hop', nth: 4, do: 'break', at: 'globe_0', size: 0.12, many: 16 },
    { into: 2, on: 'out', do: 'stand', from: 0.16, to: 0.5, up: 0.41, seconds: 1.8 },
    { into: 2, on: 'out', do: 'glow', at: 'middle', strength: 1.6, range: 1.5, seconds: 1.4 },
    { into: 2, on: 'glass', do: 'run', from: ['globe_1', 'globe_3', 'globe_5'], frames: 14, many: 6, out: 3, of: ['frost'] },
  ],
  // It goes to sleep: the light round its head gutters and is gone, and it is let down on its stone.
  ancient_ones: [
    { on: 'cloth', nth: 0, do: 'stand', from: 0.42, to: 0.16, up: 0.43, seconds: 2.2 },
    { on: 'breath', do: 'draw', at: 'hood', range: 0.5, frames: 44 },
    { on: 'slump', do: 'heave', from: 0.2, to: 0.44, hard: 0.5, of: ['dust'] },
    { on: 'stone', do: 'run', from: ['pedestal', 'hood'], frames: 26, many: 3, out: 1, of: ['dust'] },
    { on: 'stone', do: 'glow', at: 'mitre', strength: 0.9, range: 1.6, seconds: 0.8 },
  ],
};
