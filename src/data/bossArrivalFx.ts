/**
 * What a horror's arrival does to the ground, the water and the air it comes by (docs/FX_FIDELITY.md, "The other moments"): one table for
 * each, written from its tale as its scene tells it (data/cutscenesBoss.ts, cutscenesMore.ts, cutscenesRest.ts, cutscenesDeep.ts) and hung on
 * the marks and the frames of its model's own `arrive` clip, in place of the round specks its scene threw about it. `comes` is what stands in
 * for a table, for any of them that is met again, when no scene is played and it only comes into view (render/bossArrival.ts). Data only; drawn by render/bossArrivalFx.ts.
 */

import { MIDDLE, type BodyCue } from './bodyCues';

/** One that comes into view with no act of its own, `frames` long: what it is made of is drawn in to it out of the air, and stands round it as it is there. */
export const comes = (frames: number): readonly BodyCue[] => [
  { frame: 0, do: 'draw', at: MIDDLE, range: 0.85, frames: Math.round(frames * 0.8) },
  { frame: Math.round(frames * 0.25), do: 'stand', from: 0.55, to: 0.3, up: 0.16, seconds: 0.9 },
  { frame: Math.round(frames * 0.7), do: 'heave', from: 0.12, to: 0.32, hard: 0.55 },
  { frame: Math.round(frames * 0.7), do: 'glow', at: MIDDLE, strength: 0.6, range: 1, seconds: 0.6 },
];

/**
 * Those whose model has no act for it, and what is about them for all that: from the frame their scene begins, or, for the one that is not
 * seen and has no scene, from the frame it is woken.
 */
export const COMING_FX: Readonly<Record<string, readonly BodyCue[]>> = {
  // There is nothing there, "as big as a barn": the ground goes in under one foot and another, and it blows.
  dunwich_horror: [
    { frame: 0, do: 'fall', at: 'sole0', hard: 0.9, of: ['earth'] },
    { frame: 14, do: 'fall', at: 'sole11', hard: 0.8, of: ['earth'] },
    { frame: 27, do: 'fall', at: 'sole5', hard: 0.9, of: ['earth'] },
    { frame: 40, do: 'fall', at: 'sole16', hard: 1, of: ['earth'] },
    { frame: 4, do: 'run', from: ['sole0', 'sole5', 'sole9', 'sole13', 'sole17'], frames: 60, many: 2, out: 1.6, of: ['earth'] },
    { frame: 58, do: 'heave', from: 0.2, to: 0.56, hard: 0.8, of: ['earth'] },
    { frame: 62, do: 'front', reach: 1.6 },
  ],
  // The dark comes off its wings on the moor; it throws its head back, and the baying goes out over the ground it was dug from.
  the_hound: [
    { frame: 6, do: 'run', from: ['tipL', 'tipR', 'wristL', 'wristR'], frames: 150, many: 0.7, out: 1.1, of: ['shadow'] },
    { frame: 12, do: 'stand', from: 0.7, to: 0.42, up: 0.14, seconds: 2.4, of: ['shadow'] },
    { frame: 150, do: 'glow', at: 'brow', strength: 0.9, range: 1.4, seconds: 1.6 },
    { frame: 180, do: 'front', reach: 3 },
    { frame: 180, do: 'breath', at: 'mouth', many: 14, speed: 3.4, of: ['ash'] },
    { frame: 182, do: 'heave', from: 0.16, to: 0.62, hard: 0.5, of: ['earth'] },
  ],
  // Out of the wall, with the plaster of it.
  brown_jenkin: [
    { frame: 2, do: 'stand', from: 0.9, to: 0.4, up: 0.5, seconds: 1.3, of: ['dust'] },
    { frame: 4, do: 'run', from: ['handL', 'handR', 'footL', 'footR'], frames: 60, many: 0.7, out: 0.9, of: ['dust'] },
    { frame: 70, do: 'draw', at: 'muzzle', range: 0.9, frames: 50, of: ['shadow'] },
  ],
};

export const ARRIVAL_FX: Readonly<Record<string, readonly BodyCue[]>> = {
  // ---- the sea
  // "With only a slight churning to mark its rise to the surface, the thing slid into view above the dark waters": it churns, no more, and
  // the water it came up through runs down off him while he stands with his head bowed; then he breathes.
  father_dagon: [
    { frame: 0, do: 'stand', from: 0.34, to: 0.2, up: 0.12, seconds: 1.2, of: ['water'] },
    { on: 'cascade', do: 'heave', from: 0.16, to: 0.36, hard: 0.5, of: ['water'] },
    { on: 'cascade', do: 'shed', from: [['handL', 'armL'], ['handR', 'armR'], ['crown', 'jaw']], frames: 70 },
    { on: 'cascade', do: 'run', from: ['handL', 'handR', 'jaw', 'chest', 'hips', 'kneeL', 'kneeR'], frames: 100, many: 4, out: 0.8 },
    { on: 'breath', do: 'breath', at: 'mouth', many: 22, speed: 5 },
  ],
  // He gropes up out of the court where he stands, a claw over the edge and then the other, and the bulk squeezed up after them: "It
  // lumbered slobberingly into sight and gropingly squeezed its gelatinous green immensity through the black doorway".
  cthulhu: [
    { frame: 24, do: 'heave', from: 0.08, to: 0.22, hard: 0.8, of: ['dust', 'water'] },
    { on: 'slop', do: 'run', from: ['belly', 'breast', 'mantle'], frames: 34, many: 6, out: 2.4 },
    { on: 'paw', nth: 0, do: 'fall', at: 'palmR', hard: 1 },
    { on: 'paw', nth: 1, do: 'fall', at: 'palmL', hard: 1 },
    { on: 'drag', do: 'run', from: ['palmL', 'palmR', 'claw1L', 'claw1R'], frames: 30, many: 6, out: 4, of: ['dust'] },
    { on: 'heave', nth: 0, do: 'heave', from: 0.12, to: 0.32, hard: 1, of: ['water', 'dust'] },
    { on: 'heave', nth: 0, do: 'shed', from: [['palmL', 'wristL'], ['palmR', 'wristR'], ['crown', 'mouth']], frames: 80 },
    { on: 'heave', nth: 1, do: 'heave', from: 0.16, to: 0.36, hard: 0.7, of: ['water'] },
    { on: 'heave', nth: 1, do: 'glow', at: 'brow', strength: 0.8, range: 0.9, seconds: 1 },
  ],
  // She draws herself up out of the water between her tendrils, the gills working.
  mother_hydra: [
    { frame: 0, do: 'stand', from: 0.4, to: 0.24, up: 0.14, seconds: 1.3, of: ['water'] },
    { on: 'cascade', do: 'heave', from: 0.18, to: 0.42, hard: 0.6 },
    { on: 'cascade', do: 'shed', from: [['clawL', 'palmL'], ['clawR', 'palmR'], ['head', 'jaw']], frames: 70 },
    { on: 'cascade', do: 'run', from: ['belly', 'hem', 'palmL', 'palmR'], frames: 90, many: 5, out: 1 },
    { on: 'breath', do: 'breath', at: 'head', sides: true, many: 24, speed: 5 },
  ],
  // Half buried in the rushes, "an exceedingly ancient idol coated with seaweed", until it croaks; and it comes up out of the marsh on one foot after another.
  bokrug: [
    { frame: 12, do: 'stand', from: 0.5, to: 0.42, up: 0.1, seconds: 2.4, of: ['ash'] }, // the mist that lies on the lake, round it and still
    { frame: 200, do: 'heave', from: 0.2, to: 0.6, hard: 0.6, of: ['water'] },
    { frame: 206, do: 'run', from: ['breast', 'belly', 'crown', 'tail1', 'tail3'], frames: 90, many: 5, out: 1.6 },
    { frame: 206, do: 'fall', at: 'handL', hard: 0.4 },
    { frame: 218, do: 'fall', at: 'handR', hard: 0.4 },
    { frame: 230, do: 'shed', from: [['mouth', 'throat'], ['breast', 'belly']], frames: 60 },
    { frame: 316, do: 'fall', at: 'handL', hard: 0.5 },
    { frame: 330, do: 'front', reach: 1.6 },
  ],
  // It rises out of the flood, the fore-body and the forelegs, and only then its one eye lights; the hawser comes up taut behind it.
  martins_beach_horror: [
    { on: 'breach', do: 'heave', from: 0.2, to: 0.62, hard: 0.9, of: ['water'] },
    { on: 'breach', do: 'shed', from: [['crown', 'chin'], ['hump', 'gillL'], ['hump', 'gillR']], frames: 60 },
    { on: 'breach', do: 'run', from: ['hump', 'crown', 'chin', 'gillL', 'gillR'], frames: 80, many: 7, out: 2 },
    { on: 'hawser', do: 'run', from: ['rope_mid', 'rope_end'], frames: 26, many: 6, out: 0.6, of: ['water'] },
    { frame: 96, do: 'glow', at: 'eye', strength: 1.1, range: 1.4, seconds: 1.2 },
    { frame: 96, do: 'draw', at: 'eye', range: 0.5, frames: 26, of: ['gaze'] },
  ],

  // ---- stone
  // It comes up out of the sand it lies under: one five-headed hand, the other, and then the whole forepart of it hauled up behind them.
  colossus_pyramids: [
    { on: 'sandstrain', nth: 0, do: 'heave', from: 0.05, to: 0.16, hard: 0.5, of: ['dust'] },
    { on: 'hookclack', nth: 0, do: 'fall', at: 'palmR', hard: 0.8 },
    { on: 'hookclack', nth: 3, do: 'fall', at: 'palmL', hard: 0.8 },
    { on: 'sandstrain', nth: 1, do: 'heave', from: 0.14, to: 0.36, hard: 1, of: ['dust'] },
    { on: 'sandshed', do: 'run', from: ['crown', 'neck', 'spine', 'armL', 'armR', 'mouth'], frames: 60, many: 9, out: 0.6, of: ['dust'] }, // the desert running off it
    { on: 'sandshed', nth: 2, do: 'shed', from: [['armL', 'neck'], ['armR', 'neck'], ['crown', 'mouth']], frames: 80, of: ['dust'] },
    { frame: 352, do: 'fall', at: 'palmR', hard: 1 },
  ],
  // The skirt of it comes up out of the paving end by end, the heap wells up between them, blind; and its lids are drawn back one after another.
  ghatanothoa: [
    { on: 'suck', do: 'fall', at: 'rootL1_tip', hard: 0.6 },
    { on: 'suck', do: 'fall', at: 'rootR1_tip', hard: 0.6 },
    { on: 'grind', nth: 1, do: 'fall', at: 'rootL2_tip', hard: 0.7 },
    { on: 'grind', nth: 2, do: 'fall', at: 'rootR2_tip', hard: 0.7 },
    { on: 'grind', nth: 3, do: 'heave', from: 0.16, to: 0.44, hard: 0.7, of: ['dust'] },
    { on: 'crush', do: 'heave', from: 0.24, to: 0.56, hard: 1, of: ['dust'] },
    { on: 'crush', do: 'run', from: ['crown', 'brow', 'front', 'trunk_mid'], frames: 70, many: 9, out: 2, of: ['dust'] },
    { on: 'lid', do: 'draw', at: 'gaze', range: 0.45, frames: 26, of: ['gaze'] },
    { on: 'lid', do: 'glow', at: 'gaze', strength: 0.8, range: 0.7, seconds: 0.7 },
  ],
  // It dances a slow turn on the bell and stops with its face on you: "the light of a sunset" on Ngranek's rock about its feet.
  great_ones: [
    { frame: 22, do: 'draw', at: 'eyes', range: 0.7, frames: 90, of: ['star'] },
    { frame: 45, do: 'fall', at: 'toesL', hard: 0.35 },
    { frame: 70, do: 'fall', at: 'toesR', hard: 0.35 },
    { frame: 110, do: 'fall', at: 'toesL', hard: 0.35 },
    { frame: 152, do: 'fall', at: 'toesR', hard: 0.35 },
    { frame: 120, do: 'run', from: ['mantleAtip', 'mantleBtip', 'mantleDtip', 'sashAtip'], frames: 190, many: 1.2, out: 1.4, of: ['star'] }, // off the mantle as it is swept round
    { frame: 328, do: 'heave', from: 0.14, to: 0.4, hard: 0.6 },
    { frame: 328, do: 'glow', at: 'eyes', strength: 1.1, range: 1.2, seconds: 1.4 },
  ],

  // ---- earth and what grows in it
  // He turns a page and lifts his eyes; hearkens to the birds; and bends down to you over the book. The reek of him comes first.
  wilbur_whateley: [
    { frame: 6, do: 'run', from: ['heelL', 'heelR'], frames: 60, many: 0.6, out: 0.4, of: ['ichor'] },
    { frame: 10, do: 'draw', at: 'book', range: 0.4, frames: 60, of: ['glyph'] },
    { frame: 80, do: 'glow', at: 'book', strength: 0.7, range: 0.9, seconds: 0.9 },
    { frame: 80, do: 'run', from: ['book'], frames: 40, many: 1.4, out: 1.2, of: ['glyph'] },
    { frame: 230, do: 'run', from: ['hipEyeL', 'hipEyeR'], frames: 80, many: 0.7, out: 0.5, of: ['ichor'] },
  ],
  // "A subtle, sickish, almost luminous vapour": it steams up off the nitre's figure on the cellar floor, thin, then laps up to its height; and there are eyes in it.
  shunned_house_entity: [
    { frame: 0, do: 'stand', from: 0.75, to: 0.5, up: 0.22, seconds: 2.2 },
    { frame: 10, do: 'draw', at: 'heart', range: 0.8, frames: 110 },
    { frame: 70, do: 'stand', from: 0.6, to: 0.36, up: 0.5, seconds: 1.6 },
    { frame: 150, do: 'glow', at: 'heart', strength: 1, range: 1.4, seconds: 1.4 },
    { frame: 150, do: 'run', from: ['eye1', 'eye2', 'eye3', 'eye4', 'eye5', 'eye6'], frames: 40, many: 1.2, out: 0.5 },
  ],
  // She leans over the altar, dark over the trees, and the first cloven leg is put down out of the cloud; then her young are let fall.
  shub_niggurath: [
    { on: 'breath', nth: 0, do: 'draw', at: 'belly', range: 0.7, frames: 120, of: ['shadow'] },
    { on: 'creak', do: 'run', from: ['root0', 'root2', 'root4', 'root6'], frames: 60, many: 3, out: 1.2, of: ['earth'] },
    { on: 'stamp', do: 'heave', from: 0.1, to: 0.34, hard: 1, of: ['earth'] },
    { on: 'stamp', do: 'run', from: ['root0', 'root8', 'root10'], frames: 20, many: 9, out: 4, of: ['earth'] },
    { on: 'young', do: 'run', from: ['womb', 'belly'], frames: 46, many: 7, out: 1.4, of: ['ichor'] },
    { on: 'bleat', do: 'front', reach: 1.2 },
  ],

  // ---- fire
  // She is there edgewise, off the floor and out of true with it, and turns out of the angle: "She seemed to crystallise at a point closer to the ceiling than to the floor".
  keziah_mason: [
    { frame: 0, do: 'draw', at: 'chest', range: 0.9, frames: 60, of: ['glyph'] },
    { frame: 10, do: 'glow', at: 'chest', strength: 1.2, range: 1.8, seconds: 0.9 },
    { frame: 60, do: 'stand', from: 0.75, to: 0.2, up: 1.1, seconds: 0.9, of: ['glyph'] }, // the lines of it close on her
    { frame: 120, do: 'heave', from: 0.16, to: 0.5, hard: 0.3, of: ['dust'] }, // let down onto the boards
    { frame: 230, do: 'glow', at: 'knife', strength: 0.5, range: 0.8, seconds: 0.5 },
  ],
  // Bowed over his table, he turns from it and raises both forefingers as the face comes close; what he has been at burns up behind him.
  joseph_curwen: [
    { frame: 40, do: 'run', from: ['palmL', 'palmR'], frames: 60, many: 0.8, out: 0.5, of: ['ash'] }, // the Saltes on his hands
    { frame: 92, do: 'draw', at: 'fingerL', range: 0.3, frames: 26, of: ['flame'] },
    { frame: 92, do: 'draw', at: 'fingerR', range: 0.3, frames: 26, of: ['flame'] },
    { frame: 108, do: 'stand', from: 0.3, to: 0.75, up: 0.34, seconds: 0.9, of: ['flame'] },
    { frame: 108, do: 'glow', at: 'brow', strength: 1.3, range: 2, seconds: 0.9 },
    { frame: 112, do: 'run', from: ['fingerL', 'fingerR'], frames: 30, many: 1.6, out: 1.4, of: ['flame'] },
  ],
  // "Strangely bent and almost lost within the voluminous folds of his peculiar garment", in the fumes; and the phial held up between his eyes and yours.
  charles_le_sorcier: [
    { frame: 0, do: 'stand', from: 0.5, to: 0.62, up: 0.42, seconds: 1.6, of: ['ash'] },
    { frame: 110, do: 'stand', from: 0.46, to: 0.6, up: 0.26, seconds: 1.1, of: ['flame'] }, // what burns before him, as the hands go up over it
    { frame: 110, do: 'glow', at: 'brow', strength: 0.9, range: 1.8, seconds: 1 },
    { frame: 330, do: 'run', from: ['phial'], frames: 60, many: 0.8, out: 0.4, of: ['venom'] },
    { frame: 340, do: 'glow', at: 'phial', strength: 0.8, range: 1, seconds: 0.9 },
  ],

  // ---- cold
  // Bowed in the ash of the fire that did not kill him, wrapped in the cloak, rising to his height as it clears; he looks up on the thunder.
  edward_hutchinson: [
    { frame: 0, do: 'stand', from: 0.3, to: 0.8, up: 0.6, seconds: 1.5, of: ['ash'] },
    { frame: 4, do: 'run', from: ['crown', 'chest', 'sleeveL', 'sleeveR'], frames: 60, many: 3, out: 1.2, of: ['ash'] },
    { frame: 66, do: 'heave', from: 0.2, to: 0.75, hard: 0.6, of: ['frost'] },
    { frame: 66, do: 'glow', at: 'crown', strength: 1.5, range: 2.4, seconds: 0.35 },
    { frame: 96, do: 'draw', at: 'chest', range: 0.7, frames: 30, of: ['glyph'] },
  ],
  // "A rush of cool air": the cold comes in with whoever it is, and lies about his feet; and it is on the hand that he holds out, and takes back.
  dr_munoz: [
    { frame: 0, do: 'stand', from: 0.35, to: 0.95, up: 0.2, seconds: 1.4, of: ['frost'] },
    { frame: 0, do: 'run', from: ['handL', 'handR', 'chest'], frames: 80, many: 0.7, out: 0.5, of: ['frost'] },
    { frame: 200, do: 'breath', at: 'mouth', many: 12, speed: 1.2 },
    { frame: 330, do: 'run', from: ['palmR'], frames: 70, many: 0.8, out: 0.3, of: ['frost'] },
  ],
  // At his table, bent over a bottle, "and in each a small piece of lead suspended pendulum-wise": he turns, and only then smiles, and they answer him.
  terrible_old_man: [
    { frame: 8, do: 'draw', at: 'chest', range: 0.5, frames: 60, of: ['frost'] },
    { frame: 88, do: 'fall', at: 'caneTip', hard: 0.35 },
    { frame: 112, do: 'front', reach: 2.4 },
    { frame: 112, do: 'glow', at: 'brow', strength: 0.6, range: 1.4, seconds: 0.8 },
  ],

  // ---- the coil
  // Turned from them, and only the ropes of her hair move; the eyes come round on the gold, and what she looks at first goes to stone at her feet.
  medusa_gorgon: [
    { frame: 14, do: 'run', from: ['tip0', 'tip2', 'tip4', 'tip6'], frames: 110, many: 0.5, out: 0.4, of: ['venom'] },
    { frame: 134, do: 'stand', from: 0.3, to: 1, up: 0.16, seconds: 1.3, of: ['dust'] },
    { frame: 134, do: 'glow', at: 'eyeL', strength: 1.2, range: 1.8, seconds: 1 },
    { frame: 330, do: 'run', from: ['tip0', 'tip1', 'tip2', 'tip3', 'tip4', 'tip5', 'tip6', 'tip7'], frames: 20, many: 3, out: 2.4, of: ['venom'] },
  ],
  // "The grass is moving. It is not the wind": down in it and under it, and then the head comes up on the hiss, and all the rest.
  yig: [
    { on: 'slither', nth: 0, do: 'stand', from: 0.2, to: 0.5, up: 0.1, seconds: 1.4, of: ['earth'] },
    { frame: 80, do: 'heave', from: 0.16, to: 0.5, hard: 0.8, of: ['earth'] },
    { frame: 80, do: 'run', from: ['brow', 'chin', 'flankL', 'flankR'], frames: 60, many: 5, out: 1.6, of: ['earth'] },
    { frame: 84, do: 'breath', at: 'mouth', many: 18, speed: 5 },
    { on: 'slither', nth: 1, do: 'run', from: ['coil', 'tail'], frames: 40, many: 3, out: 2, of: ['earth'] },
    { on: 'slither', nth: 2, do: 'run', from: ['coil', 'tail'], frames: 40, many: 3, out: 2, of: ['earth'] },
    { on: 'rattle', do: 'run', from: ['rattle'], frames: 50, many: 1.6, out: 1.2, of: ['earth'] },
    { on: 'rattle', do: 'run', from: ['fang'], frames: 50, many: 0.6, out: 0.4, of: ['venom'] },
  ],
  // "Thin, monotonous piping, from nowhere": one of them, low in its heap; and a second stands up out of the first.
  daemon_pipers: [
    { on: 'pipe', nth: 0, do: 'front', reach: 1.6 },
    { on: 'wet', do: 'run', from: ['mass', 'crack_a', 'crack_b'], frames: 30, many: 3, out: 1, of: ['ichor'] },
    { on: 'stand', do: 'break', at: 'parting', size: 0.22, many: 18 },
    { on: 'stand', do: 'draw', at: 'flute_b', range: 0.6, frames: 60, of: ['shadow'] },
    { on: 'pipe2', do: 'front', reach: 2.2 },
    { on: 'pipe2', do: 'run', from: ['flute_a', 'flute_b'], frames: 70, many: 0.6, out: 1.6, of: ['sound'] },
  ],

  // ---- slime, blood and the dark
  // It lies low and eyeless in the dark; "myriads of temporary eyes forming and unforming"; it comes on in three surges, and pipes.
  shoggoth: [
    { on: 'gather', do: 'draw', at: 'front', range: 0.6, frames: 40, of: ['spore'] },
    { on: 'erupt', do: 'break', at: 'crown', size: 0.18, many: 20 },
    { on: 'erupt', do: 'glow', at: 'crown', strength: 0.8, range: 1, seconds: 0.6 },
    { on: 'settle', do: 'heave', from: 0.36, to: 0.72, hard: 0.6, of: ['ichor'] },
    { on: 'settle', do: 'run', from: ['front', 'flankL', 'flankR'], frames: 20, many: 6, out: 3, of: ['ichor'] },
    { on: 'tekeli', do: 'front', reach: 2.2 },
    { on: 'tekeli', do: 'run', from: ['front', 'gullet'], frames: 40, many: 4, out: 2, of: ['spore'] },
  ],
  // She stands still, the head down; and then the eyes come up and blaze.
  ephraim_waite: [
    { frame: 20, do: 'draw', at: 'brow', range: 0.6, frames: 74 },
    { frame: 100, do: 'glow', at: 'brow', strength: 1.4, range: 2.2, seconds: 0.8 },
    { frame: 100, do: 'stand', from: 0.25, to: 0.9, up: 0.5, seconds: 1.1, of: ['shadow'] },
    { frame: 100, do: 'run', from: ['eyeL', 'brow'], frames: 40, many: 0.8, out: 0.8, of: ['gaze'] },
  ],
  // Squatted low as she climbed up onto the pedestal, leering, "a naked phosphorescent thing"; the titter, and she rises into her crouch.
  lilith: [
    { frame: 0, do: 'run', from: ['clawL', 'clawR', 'footL', 'footR'], frames: 60, many: 2, out: 0.8, of: ['water'] }, // she has come up out of the tide under the crypts
    { frame: 54, do: 'front', reach: 2 },
    { frame: 60, do: 'glow', at: 'glowChest', strength: 1.1, range: 2, seconds: 1.2 },
    { frame: 90, do: 'stand', from: 0.3, to: 0.95, up: 0.45, seconds: 1.2, of: ['shadow'] },
    { frame: 100, do: 'run', from: ['clawL', 'clawR'], frames: 50, many: 1, out: 0.8, of: ['flame'] },
  ],
  // Asleep on its haunches; it opens one lid, then the other, and groans in the throat.
  tsathoggua: [
    { on: 'breath', do: 'breath', at: 'mouth', many: 14, speed: 1.6 },
    { on: 'shift', nth: 0, do: 'run', from: ['haunchL', 'haunchR', 'belly'], frames: 40, many: 3, out: 1.4, of: ['earth'] },
    { on: 'shift', nth: 0, do: 'glow', at: 'eyeL', strength: 0.5, range: 1, seconds: 0.8 },
    { on: 'shift', nth: 1, do: 'heave', from: 0.3, to: 0.6, hard: 0.6, of: ['earth'] },
    { on: 'shift', nth: 1, do: 'run', from: ['chin', 'cheekL', 'cheekR'], frames: 60, many: 1.4, out: 0.4, of: ['ichor'] },
    { frame: 192, do: 'breath', at: 'mouth', many: 20, speed: 5 },
  ],
  // Its two lashes come up out of the ground first; the crown stands up between them, the cleft already open; the limbs lift it, no two together; and it answers its twin.
  yeb: [
    { frame: 16, do: 'heave', from: 0.1, to: 0.34, hard: 0.5, of: ['earth'] },
    { frame: 40, do: 'draw', at: 'cleft', range: 0.5, frames: 50, of: ['shadow'] },
    { frame: 84, do: 'break', at: 'cleft', size: 0.14, many: 16, of: ['shadow', 'ichor'] },
    { on: 'lift', do: 'heave', from: 0.2, to: 0.5, hard: 0.8, of: ['earth'] },
    { on: 'lift', do: 'run', from: ['hookL', 'hookR', 'crown', 'lip'], frames: 70, many: 5, out: 1.4, of: ['ichor'] },
    { frame: 211, do: 'front', reach: 1.6 },
  ],

  // ---- spores and the alien light
  // "It was no longer shining out; it was pouring out": the vapour wells up low, the column stands up, turning, tries one shape and another, and flares.
  colour_out_of_space: [
    { frame: 0, do: 'stand', from: 0.12, to: 0.55, up: 0.14, seconds: 1.8, of: ['spore'] },
    { frame: 20, do: 'draw', at: 'heart', range: 0.8, frames: 130, of: ['star'] },
    { frame: 40, do: 'glow', at: 'heart', strength: 0.9, range: 1.8, seconds: 2.4 },
    { frame: 150, do: 'run', from: ['tipL', 'tipR', 'wisp', 'crown'], frames: 110, many: 1.4, out: 1.2, of: ['star'] },
    { frame: 262, do: 'stand', from: 0.16, to: 0.6, up: 0.7, seconds: 1.1, of: ['star'] },
    { frame: 262, do: 'glow', at: 'crown', strength: 1.6, range: 2.4, seconds: 0.9 },
  ],
  // At his meal: the small mouths at it, the lids opening, the proboscis finding you, and the hide drawn in to him.
  rhan_tegoth: [
    { on: 'drink', do: 'draw', at: 'proboscis', range: 0.3, frames: 36, of: ['ichor'] },
    { on: 'drink', do: 'run', from: ['proboscis', 'palmfL', 'palmfR'], frames: 24, many: 1.6, out: 0.6, of: ['ichor'] },
    { on: 'lids', do: 'glow', at: 'eye0', strength: 0.7, range: 1.2, seconds: 0.9 },
    { on: 'draw', do: 'stand', from: 0.7, to: 0.32, up: 0.2, seconds: 1.1, of: ['frost'] },
    { on: 'sniff', do: 'breath', at: 'proboscis', many: 12, speed: 3 },
    { frame: 300, do: 'heave', from: 0.24, to: 0.6, hard: 0.6, of: ['frost'] },
  ],
  // "The mound is breathing": the ground breaks over its back, the fists come over the edge of it and haul the rest out, and it calls to the other.
  nug: [
    { on: 'heave', do: 'heave', from: 0.2, to: 0.6, hard: 1, of: ['earth'] },
    { on: 'heave', do: 'run', from: ['back', 'shoulderL', 'shoulderR'], frames: 60, many: 8, out: 2.4, of: ['earth'] },
    { frame: 120, do: 'fall', at: 'handR', hard: 0.7, of: ['earth'] },
    { frame: 150, do: 'fall', at: 'handL', hard: 0.7, of: ['earth'] },
    { frame: 170, do: 'run', from: ['foldL', 'foldR', 'back'], frames: 80, many: 2.4, out: 0.8, of: ['spore'] },
    { frame: 211, do: 'front', reach: 1.6 },
    { frame: 211, do: 'breath', at: 'maw', many: 22, speed: 6 },
  ],

  // ---- wind, dust and the tomb
  // "The air is whistling. There is nothing there to whistle": nothing of it but the wind; it is overhead, is gone twice, each time nearer, and lets itself down.
  flying_polyp: [
    { frame: 8, do: 'stand', from: 0.9, to: 0.45, up: 0.3, seconds: 1.4, of: ['ash'] },
    { on: 'draw', do: 'draw', at: 'throat', range: 0.9, frames: 48 },
    { frame: 142, do: 'front', reach: 2.6 },
    { frame: 142, do: 'break', at: 'crown', size: 0.24, many: 18, of: ['ash'] },
    { frame: 240, do: 'stand', from: 0.3, to: 0.9, up: 0.24, seconds: 1.3, of: ['ash'] },
    { frame: 330, do: 'heave', from: 0.24, to: 0.7, hard: 0.8, of: ['ash'] },
  ],
  // It does not stir, but for one stiff nod as it talks: "a loathsome buzzing" that has the dust of the gown jump off it.
  whisperer: [
    { frame: 14, do: 'draw', at: 'crownTop', range: 0.5, frames: 34, of: ['spore'] },
    { frame: 54, do: 'front', reach: 2.6 },
    { frame: 54, do: 'run', from: ['mask', 'handL', 'handR', 'chest'], frames: 60, many: 1.4, out: 0.7, of: ['spore'] },
  ],
  // Its heap draws itself up in the attic's dark, "a gelatin—a slime", and its eyes open.
  the_unnamable: [
    { frame: 4, do: 'draw', at: 'core', range: 0.8, frames: 60, of: ['shadow'] },
    { frame: 20, do: 'run', from: ['clawL', 'clawR', 'hornL', 'hornR'], frames: 50, many: 2.4, out: 0.8, of: ['dust'] },
    { frame: 40, do: 'glow', at: 'core', strength: 0.6, range: 1.4, seconds: 0.8 },
    { frame: 78, do: 'heave', from: 0.24, to: 0.7, hard: 0.7 },
  ],
  // "Something is climbing up out of the dark": a paw through the ground, and the other; the head between them; and it learns to stand.
  the_outsider: [
    { frame: 6, do: 'break', at: 'palmR', size: 0.18, many: 20, of: ['earth'] },
    { frame: 60, do: 'break', at: 'palmL', size: 0.18, many: 20, of: ['earth'] },
    { frame: 100, do: 'heave', from: 0.14, to: 0.42, hard: 0.6, of: ['earth'] },
    { frame: 100, do: 'run', from: ['brow', 'chest', 'palmL', 'palmR'], frames: 110, many: 3, out: 0.7, of: ['earth'] },
    { frame: 220, do: 'fall', at: 'kneeL', hard: 0.35 },
    { frame: 300, do: 'run', from: ['mouth', 'palmL', 'palmR', 'tailL', 'tailR'], frames: 90, many: 1, out: 0.4, of: ['ash'] },
  ],

  // ---- signs
  // His head comes up from the page; two clicking steps; and he points to the book.
  black_man: [
    { frame: 12, do: 'draw', at: 'chest', range: 0.8, frames: 90, of: ['shadow'] },
    { on: 'step', nth: 0, do: 'fall', at: 'footL', hard: 0.35 },
    { on: 'step', nth: 1, do: 'fall', at: 'footR', hard: 0.35 },
    { frame: 230, do: 'draw', at: 'palmL', range: 0.4, frames: 60, of: ['glyph'] },
    { frame: 290, do: 'glow', at: 'palmL', strength: 0.7, range: 1.2, seconds: 0.8 },
  ],
  // He reads over his open left hand, the head bowed, and looks up at you before he is gone.
  simon_orne: [
    { frame: 6, do: 'draw', at: 'palmL', range: 0.5, frames: 90, of: ['glyph'] },
    { frame: 40, do: 'run', from: ['satchel'], frames: 70, many: 0.8, out: 0.4, of: ['ash'] },
    { frame: 118, do: 'glow', at: 'palmL', strength: 0.9, range: 1.6, seconds: 0.7 },
    { frame: 142, do: 'stand', from: 0.6, to: 0.2, up: 0.9, seconds: 0.6, of: ['ash'] }, // and nobody is there
  ],
  // The lump under the silk raises its flute into the hanging mask and pipes, and the lamps answer.
  high_priest: [
    { frame: 62, do: 'front', reach: 2.4 },
    { frame: 62, do: 'run', from: ['flute', 'reed'], frames: 90, many: 0.7, out: 1.4, of: ['sound'] },
    { frame: 70, do: 'stand', from: 0.95, to: 0.8, up: 0.3, seconds: 1.5, of: ['flame'] },
    { frame: 200, do: 'glow', at: 'mask', strength: 0.6, range: 1.6, seconds: 1 },
    { frame: 230, do: 'front', reach: 2.4 },
  ],
  // The clock; the buzzing under the mask; the wax of the face slips; and the Silver Key held out.
  zkauba: [
    { on: 'clock', do: 'draw', at: 'chest', range: 0.8, frames: 70, of: ['glyph'] },
    { on: 'buzz', do: 'front', reach: 2 },
    { on: 'wax', do: 'run', from: ['head', 'breast'], frames: 40, many: 1.6, out: 0.6, of: ['dust'] },
    { on: 'key', do: 'glow', at: 'key', strength: 1.2, range: 2, seconds: 1.2 },
    { on: 'key', do: 'run', from: ['key'], frames: 60, many: 1.2, out: 1.2, of: ['star', 'glyph'] },
  ],
  // A heap of yellow cloth with nobody in it, lifted up from the inside, the hood last; and the Sign is held out to you.
  hastur: [
    { on: 'rise', nth: 0, do: 'stand', from: 0.5, to: 0.26, up: 0.2, seconds: 1.5, of: ['ash'] },
    { on: 'rise', do: 'run', from: ['hem', 'tip00', 'tip04', 'tip08', 'tip12'], frames: 40, many: 3, out: 1.6, of: ['ash'] },
    { on: 'wind', do: 'stand', from: 0.26, to: 0.75, up: 0.3, seconds: 1.4, of: ['ash'] },
    { on: 'stir', do: 'draw', at: 'hood', range: 0.4, frames: 60, of: ['glyph'] },
    { on: 'drag', do: 'run', from: ['tip02', 'tip05', 'tip07', 'tip10'], frames: 44, many: 2, out: 1.2, of: ['ash'] },
    { frame: 270, do: 'draw', at: 'sign', range: 0.3, frames: 90, of: ['glyph'] },
    { frame: 330, do: 'glow', at: 'sign', strength: 1.3, range: 1.2, seconds: 1.4 },
  ],
  // No one, only a length of cloth hanging in the air by its middle; then it is filled from inside, and the sphere in it wakes.
  umr_at_tawil: [
    { on: 'pulse', nth: 0, do: 'draw', at: 'sphere', range: 0.7, frames: 80, of: ['star'] },
    { on: 'swing', do: 'run', from: ['hem', 'foldL', 'foldR'], frames: 22, many: 1.4, out: 1, of: ['glyph'] },
    { on: 'hum', do: 'front', reach: 1.6 },
    { on: 'wake', do: 'stand', from: 0.2, to: 0.6, up: 0.8, seconds: 1.2, of: ['star'] },
    { on: 'wake', do: 'glow', at: 'sphere', strength: 1.5, range: 1.8, seconds: 1.4 },
  ],

  // ---- eyes, dreams, the night
  // The dark; then the three lobes of its eye, one after another; and the wings are thrown open.
  haunter_of_the_dark: [
    { frame: 0, do: 'draw', at: 'core', range: 1, frames: 60, of: ['shadow'] },
    { frame: 34, do: 'glow', at: 'crown', strength: 1.2, range: 1.8, seconds: 0.9 },
    { frame: 78, do: 'stand', from: 0.25, to: 1.1, up: 0.5, seconds: 1.2, of: ['shadow'] },
    { frame: 78, do: 'run', from: ['tipL', 'tipR', 'wristL', 'wristR'], frames: 30, many: 5, out: 3, of: ['shadow'] },
  ],
  // Shut, a curtain drawn over it and a light behind that is no lamp; the shutter slams, the glass goes, the west wind takes the pages; and there is only the dark.
  zann_window_thing: [
    { on: 'shutter', do: 'run', from: ['shutter', 'casementL', 'casementR'], frames: 10, many: 5, out: 3, of: ['dust'] },
    { on: 'glass', do: 'break', at: 'depth', size: 0.3, many: 34, of: ['frost'] },
    { on: 'glass', do: 'glow', at: 'depth', strength: 1.3, range: 2, seconds: 0.5 },
    { on: 'paper', do: 'run', from: ['depth', 'sill'], frames: 50, many: 2, out: 3, of: ['ash'] },
    { frame: 150, do: 'draw', at: 'depth', range: 0.9, frames: 110, of: ['shadow'] },
    { on: 'west', do: 'stand', from: 0.3, to: 0.85, up: 0.3, seconds: 1.4, of: ['shadow'] },
  ],
  // He stands asleep, "the deep, steady, sinister breathing"; and his eyes open as the picture's do.
  hypnos: [
    { frame: 10, do: 'run', from: ['poppy0tip', 'poppy4tip'], frames: 120, many: 0.4, out: 0.4, of: ['ash'] },
    { frame: 40, do: 'draw', at: 'eyes', range: 0.7, frames: 80, of: ['shadow'] },
    { frame: 124, do: 'glow', at: 'eyes', strength: 1.5, range: 2.2, seconds: 1.4 },
    { frame: 124, do: 'stand', from: 0.25, to: 0.85, up: 0.9, seconds: 1.3, of: ['star'] },
  ],
  // "The cloud on Hatheg-Kla is dancing": it stands in the riven rock with one foot lifted, and puts it down late.
  other_gods: [
    { frame: 6, do: 'stand', from: 0.8, to: 0.6, up: 0.24, seconds: 2, of: ['shadow'] },
    { on: 'drag', do: 'fall', at: 'footL', hard: 0.6 },
    { on: 'stamp', do: 'heave', from: 0.2, to: 0.62, hard: 1 },
    { on: 'stamp', do: 'run', from: ['snout', 'padL', 'padR'], frames: 40, many: 3, out: 2, of: ['star'] },
    { on: 'slap', do: 'fall', at: 'padR', hard: 0.6 },
    { on: 'breath', do: 'breath', at: 'snout', many: 26, speed: 5 },
  ],
  // He comes on as at the head of a procession, and stops, and what he has bought is put together for you: "strange instruments of glass and metal".
  nyarlathotep: [
    { on: 'step', do: 'fall', at: 'hem', hard: 0.4 },
    { on: 'glass', do: 'run', from: ['screen', 'heart'], frames: 12, many: 4, out: 1.6, of: ['frost'] },
    { on: 'glass', do: 'draw', at: 'screen', range: 0.5, frames: 30, of: ['star'] },
    { on: 'spark', do: 'break', at: 'screen', size: 0.24, many: 20, of: ['star'] },
    { on: 'spark', do: 'glow', at: 'screen', strength: 1.5, range: 2.4, seconds: 0.8 },
    { on: 'linen', do: 'stand', from: 0.35, to: 1, up: 0.24, seconds: 1.3, of: ['ash'] },
  ],

  // ---- what lies outside
  // It lies there and seethes, and gnaws; and for nobody the hollow of it opens on what turns in it.
  azathoth: [
    { on: 'drag', do: 'heave', from: 0.36, to: 0.6, hard: 0.5, of: ['star'] },
    { on: 'bubble', do: 'run', from: ['mouth_0', 'mouth_2', 'mouth_4', 'mouth_6'], frames: 40, many: 4, out: 3 },
    { on: 'gnaw', do: 'front', reach: 1.4 },
    { on: 'whirl', do: 'draw', at: 'whirl', range: 0.6, frames: 70, of: ['star'] },
    { on: 'whirl', do: 'glow', at: 'core', strength: 1.4, range: 1.1, seconds: 1.6 },
  ],
  // He is there, all of him, and was; and each globe shows this place a moment off.
  yog_sothoth: [
    { on: 'open', do: 'draw', at: 'middle', range: 0.7, frames: 80, of: ['star'] },
    { on: 'glass', nth: 0, do: 'glow', at: 'globe_1', strength: 1.2, range: 0.7, seconds: 0.7 },
    { on: 'glass', nth: 1, do: 'glow', at: 'globe_3', strength: 1.2, range: 0.7, seconds: 0.7 },
    { on: 'glass', nth: 2, do: 'glow', at: 'globe_5', strength: 1.2, range: 0.7, seconds: 0.7 },
    { on: 'glass', do: 'run', from: ['globe_0', 'globe_1', 'globe_2', 'globe_3', 'globe_4', 'globe_5', 'globe_6'], frames: 26, many: 3, out: 2, of: ['star'] },
    { on: 'near', do: 'stand', from: 0.2, to: 0.6, up: 0.24, seconds: 1.5, of: ['star'] },
    { on: 'near', do: 'front', reach: 1.2 },
  ],
  // One more heap of cloth on a stone, until it sits up straighter, and has a mitre; its sceptre is dipped to him, once.
  ancient_ones: [
    { on: 'stone', nth: 0, do: 'heave', from: 0.3, to: 0.6, hard: 0.6, of: ['dust'] },
    { on: 'cloth', do: 'run', from: ['hood', 'capeL', 'capeR', 'kneeL', 'kneeR'], frames: 26, many: 1.6, out: 0.7, of: ['dust'] }, // the ages it has sat there
    { on: 'breath', do: 'draw', at: 'mitre', range: 0.6, frames: 70, of: ['star'] },
    { on: 'stone', nth: 1, do: 'stand', from: 0.3, to: 0.8, up: 0.5, seconds: 1.3, of: ['star'] },
    { on: 'stone', nth: 1, do: 'glow', at: 'mitre', strength: 1.2, range: 1.8, seconds: 1.2 },
  ],
};
