/**
 * What a horror's fall does to the ground, the water and the air round it (docs/FX_FIDELITY.md, "The other moments"): one table for each,
 * written from the `lore` of its death (data/bossDeathsWaking.ts, data/bossDeathsDeep.ts) and hung on the marks and the frames of its last
 * body's own `death` clip, in place of the flat rings its death drew on the floor. What it leaves behind of itself (its eyes, its pages, its
 * salts), its light and its sounds are that death's cues still (render/bossDeathFx.ts), and the crown under what of it comes down is its
 * weight's (`land`). Data only; drawn by render/bossFallFx.ts.
 */

import type { BodyCue } from './bodyCues';

export const FALL_FX: Readonly<Record<string, readonly BodyCue[]>> = {
  // ---- the sea
  // "A bursting as of an exploded bladder, a slushy nastiness as of a cloven sunfish": and he goes down, and what he stood in shuts over him.
  cthulhu: [
    { frame: 1, do: 'break', at: 'belly', size: 0.3, many: 40, of: ['ichor'] },
    { on: 'heave', do: 'heave', from: 0.12, to: 0.42, hard: 1, of: ['water'] },
    { on: 'heave', do: 'shed', from: [['palmL', 'wristL'], ['palmR', 'wristR'], ['crown', 'mouth']], frames: 60 },
    { on: 'heave', do: 'run', from: ['belly', 'breast', 'mantle'], frames: 40, many: 6, out: 2, of: ['ichor'] },
    { frame: 40, do: 'stand', from: 0.55, to: 0.26, up: 0.16, seconds: 1.7, of: ['water'] },
    { on: 'paw', do: 'fall', at: 'palmR', hard: 1 },
    { on: 'paw', do: 'fall', at: 'palmL', hard: 1 },
    { on: 'drag', do: 'run', from: ['claw1L', 'claw3L', 'claw1R', 'claw3R'], frames: 14, many: 8, out: 3, of: ['dust'] },
    { frame: 82, do: 'stand', from: 0.4, to: 0.08, up: 0.2, seconds: 1.4, of: ['water'] },
  ],
  // He bows his head once more, and goes down with the sea rising over him.
  father_dagon: [
    { on: 'breath', do: 'breath', at: 'mouth', many: 20, speed: 4 },
    { frame: 16, do: 'heave', from: 0.14, to: 0.4, hard: 0.8, of: ['water'] },
    { frame: 40, do: 'stand', from: 0.44, to: 0.22, up: 0.16, seconds: 1.4, of: ['water'] },
    { on: 'cascade', do: 'shed', from: [['palmL', 'webL'], ['palmR', 'webR'], ['crown', 'muzzle']], frames: 26 },
    { on: 'cascade', do: 'run', from: ['chest', 'kneeL', 'kneeR', 'flankL', 'flankR'], frames: 28, many: 5, out: 1.2 },
    { frame: 86, do: 'stand', from: 0.46, to: 0.1, up: 0.24, seconds: 1.4, of: ['water'] },
  ],
  // She goes down into the whirl she rose from.
  mother_hydra: [
    { on: 'breath', do: 'breath', at: 'mouth', sides: true, many: 20, speed: 4 },
    { on: 'stride', do: 'heave', from: 0.18, to: 0.46, hard: 0.8, of: ['water'] },
    { on: 'stride', do: 'run', from: ['belly', 'hem', 'palmL', 'palmR'], frames: 60, many: 5, out: 1 },
    { frame: 56, do: 'stand', from: 0.6, to: 0.3, up: 0.16, seconds: 1.4, of: ['water'] },
    { frame: 88, do: 'stand', from: 0.5, to: 0.12, up: 0.24, seconds: 1.5, of: ['water'] },
  ],
  // Stone from the feet up, and the still lake takes it, its mist coming up.
  bokrug: [
    { frame: 30, do: 'stand', from: 0.6, to: 0.44, up: 0.14, seconds: 2.4, of: ['ash'] },
    { on: 'fin', do: 'heave', from: 0.24, to: 0.6, hard: 0.8, of: ['water'] },
    { on: 'fin', do: 'run', from: ['breast', 'belly', 'tail1', 'tail4'], frames: 30, many: 4, out: 1.4, of: ['water'] },
    { frame: 72, do: 'stand', from: 0.6, to: 0.24, up: 0.16, seconds: 1.4, of: ['water'] },
  ],
  // The line is let go of, and it goes down under the thunder.
  martins_beach_horror: [
    { on: 'hawser', do: 'run', from: ['rope_mid', 'rope_end'], frames: 26, many: 6, out: 0.8, of: ['water'] },
    { frame: 4, do: 'glow', at: 'eye', strength: 1.1, range: 1.4, seconds: 1 },
    { on: 'breach', do: 'heave', from: 0.2, to: 0.62, hard: 1, of: ['water'] },
    { on: 'breach', do: 'shed', from: [['crown', 'chin'], ['hump', 'gillL'], ['hump', 'gillR']], frames: 38 },
    { on: 'breach', do: 'run', from: ['hump', 'crown', 'chin', 'gillL', 'gillR'], frames: 40, many: 7, out: 2 },
    { frame: 72, do: 'stand', from: 0.6, to: 0.2, up: 0.22, seconds: 1.4, of: ['water'] },
  ],
  // She goes over with her pedestal into the black water, and her light goes out in it.
  lilith: [
    { frame: 14, do: 'heave', from: 0.16, to: 0.7, hard: 0.7, of: ['water'] },
    { frame: 16, do: 'run', from: ['footL', 'footR', 'heelL', 'heelR'], frames: 40, many: 2, out: 1.2, of: ['water'] },
    { frame: 40, do: 'run', from: ['glowNeck', 'glowChest', 'glowElbowL', 'glowElbowR', 'glowKneeL', 'glowKneeR'], frames: 32, many: 1, out: 0.4, of: ['spore'] },
    { frame: 58, do: 'stand', from: 0.7, to: 0.2, up: 0.26, seconds: 1, of: ['water'] },
  ],

  // ---- stone
  // Under the Sphinx again: the desert it was dug out of runs out of it.
  colossus_pyramids: [
    { on: 'joint', do: 'heave', from: 0.16, to: 0.5, hard: 0.6, of: ['dust'] },
    { on: 'sandshed', do: 'run', from: ['crown', 'mouth', 'palmL', 'palmR'], frames: 34, many: 9, out: 0.6, of: ['dust'] },
    { on: 'sandshed', do: 'shed', from: [['palmL', 'crown'], ['palmR', 'crown'], ['mouth', 'crown']], frames: 34, of: ['dust'] },
    { frame: 60, do: 'heave', from: 0.2, to: 0.6, hard: 1, of: ['dust'] },
  ],
  // Its lids are let down one after another, and the mountain shuts over it.
  ghatanothoa: [
    { on: 'strain', do: 'heave', from: 0.2, to: 0.46, hard: 0.6, of: ['dust'] },
    { on: 'lid', do: 'draw', at: 'gaze', range: 0.45, frames: 14, of: ['gaze'] },
    { on: 'grind', do: 'run', from: ['crown', 'brow', 'front', 'trunk_mid'], frames: 50, many: 9, out: 1.4, of: ['dust'] },
    { on: 'crush', do: 'heave', from: 0.24, to: 0.6, hard: 1, of: ['dust'] },
  ],
  // They set as the face on Ngranek is set, and the cloud they dance in comes down over the stone.
  great_ones: [
    { on: 'gust', do: 'stand', from: 0.75, to: 0.5, up: 0.16, seconds: 1.6, of: ['ash'] },
    { frame: 6, do: 'run', from: ['mantleAtip', 'mantleBtip', 'mantleDtip', 'sashAtip'], frames: 34, many: 1.4, out: 1.2, of: ['star'] },
    { frame: 38, do: 'glow', at: 'eyes', strength: 1.2, range: 1.4, seconds: 1.2 },
    { frame: 40, do: 'run', from: ['crown', 'palmL', 'palmR', 'hem', 'lobeLtip', 'lobeRtip'], frames: 34, many: 2.4, out: 0.8, of: ['dust'] },
    { frame: 46, do: 'stand', from: 0.6, to: 0.3, up: 0.55, seconds: 1.5, of: ['ash'] },
  ],
  // White marble from the feet up, and the rest falls away from about the face.
  hypnos: [
    { frame: 4, do: 'draw', at: 'brow', range: 0.6, frames: 26 },
    { frame: 44, do: 'run', from: ['palmL', 'palmR', 'tipL', 'tipR', 'neck'], frames: 30, many: 1.6, out: 0.6, of: ['dust'] },
    { frame: 58, do: 'heave', from: 0.1, to: 0.4, hard: 0.35, of: ['dust'] },
  ],

  // ---- earth and what grows in it
  // Torn, he comes down a joint at a time (his weight's crowns), and melts where he lies.
  wilbur_whateley: [
    { on: 'strain', do: 'break', at: 'chest', size: 0.18, many: 14, of: ['ichor'] },
    { frame: 6, do: 'run', from: ['hipEyeL', 'hipEyeR', 'throat'], frames: 50, many: 1.4, out: 0.9, of: ['ichor'] },
    { frame: 58, do: 'run', from: ['tip0', 'tip2', 'tip4', 'tip6', 'tip8'], frames: 26, many: 1.6, out: 0.5, of: ['ichor'] },
    { frame: 66, do: 'stand', from: 0.2, to: 0.5, up: 0.05, seconds: 1.4, of: ['ichor'] },
  ],
  // Seen whole in the powder, it cries out, and the sky takes it off the hill.
  dunwich_horror: [
    { frame: 0, do: 'stand', from: 0.62, to: 0.4, up: 0.3, seconds: 1.1, of: ['spore'] },
    { frame: 8, do: 'front', reach: 1.6 },
    { frame: 31, do: 'heave', from: 0.2, to: 0.66, hard: 1, of: ['earth'] },
    { frame: 31, do: 'break', at: 'crown', size: 0.3, many: 34, of: ['ichor', 'earth'] },
    { on: 'feet', do: 'run', from: ['sole1', 'sole5', 'sole9', 'sole13', 'sole17'], frames: 32, many: 5, out: 1.6, of: ['earth'] },
  ],
  // The ground boils yellow where the acid finds it, and its fungi fall to powder.
  shunned_house_entity: [
    { frame: 1, do: 'stand', from: 0.6, to: 0.34, up: 0.36, seconds: 1.4, of: ['venom'] },
    { frame: 4, do: 'run', from: ['lapTip', 'lapMid', 'mistTip', 'kneeL', 'kneeR'], frames: 56, many: 1.8, out: 0.9, of: ['venom'] },
    { frame: 48, do: 'run', from: ['fungus0', 'fungus1', 'fungus2', 'fungus3', 'fungus4', 'fungus5', 'fungus6', 'fungus7'], frames: 28, many: 2, out: 0.3, of: ['ash'] },
    { frame: 58, do: 'stand', from: 0.4, to: 0.12, up: 0.16, seconds: 1.1, of: ['venom'] },
  ],
  // The mound lies down in the black wood, and her young run out from under her.
  shub_niggurath: [
    { on: 'give', do: 'break', at: 'womb', size: 0.24, many: 26, of: ['ichor'] },
    { on: 'turn', do: 'run', from: ['root0', 'root2', 'root4', 'root6', 'root8', 'root10'], frames: 50, many: 4, out: 1.8, of: ['earth'] },
    { on: 'bleats', do: 'front', reach: 1.2 },
    { on: 'sink', do: 'heave', from: 0.14, to: 0.42, hard: 0.9, of: ['earth'] },
    { on: 'water', do: 'run', from: ['womb', 'belly'], frames: 28, many: 7, out: 1.6, of: ['ichor'] },
    { frame: 68, do: 'heave', from: 0.2, to: 0.56, hard: 1, of: ['earth'] },
  ],
  // The pale twin divides, and divides again.
  nug: [
    { on: 'out', do: 'break', at: 'maw', size: 0.2, many: 18, of: ['ichor', 'spore'] },
    { frame: 28, do: 'break', at: 'back', size: 0.24, many: 20, of: ['ichor', 'spore'] },
    { frame: 44, do: 'break', at: 'rump', size: 0.26, many: 22, of: ['ichor', 'spore'] },
    { frame: 28, do: 'run', from: ['foldL', 'foldR', 'rump', 'back'], frames: 44, many: 2, out: 2, of: ['spore'] },
  ],
  // His coils slacken, and he is off into the grass.
  yig: [
    { on: 'coil', do: 'heave', from: 0.16, to: 0.5, hard: 0.5, of: ['earth'] },
    { on: 'slither', do: 'run', from: ['coil', 'whip', 'tail'], frames: 42, many: 3, out: 1.6, of: ['earth'] },
    { frame: 56, do: 'heave', from: 0.14, to: 0.44, hard: 0.35, of: ['dust'] },
  ],
  // The wax he was taken for, too near the stove.
  rhan_tegoth: [
    { frame: 6, do: 'breath', at: 'proboscis', many: 12, speed: 3 },
    { on: 'crumble', do: 'run', from: ['breast', 'belly', 'back', 'tipAfL', 'tipAfR', 'tipAmL', 'tipAmR'], frames: 40, many: 2.6, out: 0.5 },
    { on: 'flop', do: 'heave', from: 0.18, to: 0.5, hard: 0.5, of: ['dust'] },
  ],

  // ---- slime
  // It runs out over the floor as what it left on the Elder Things.
  shoggoth: [
    { on: 'tear', do: 'break', at: 'crown', size: 0.24, many: 26, of: ['ichor'] },
    { on: 'settle', do: 'run', from: ['skirt', 'front', 'flankL', 'flankR', 'tipL1', 'tipL4', 'tipR1', 'tipR4'], frames: 46, many: 4, out: 1.4, of: ['ichor'] },
    { on: 'settle', do: 'heave', from: 0.26, to: 0.6, hard: 0.6, of: ['ichor'] },
    { frame: 54, do: 'stand', from: 0.36, to: 0.8, up: 0.07, seconds: 1.5, of: ['ichor'] },
  ],
  // "It was everywhere": it boils up here and there, and soaks in.
  the_unnamable: [
    { frame: 3, do: 'break', at: 'crown', size: 0.18, many: 14, of: ['ichor'] },
    { frame: 14, do: 'break', at: 'mawL', size: 0.16, many: 12, of: ['ichor'] },
    { frame: 24, do: 'break', at: 'mawR', size: 0.16, many: 12, of: ['ichor'] },
    { frame: 32, do: 'run', from: ['core', 'crown', 'hoof', 'clawL', 'clawR'], frames: 42, many: 2.6, out: 1, of: ['ichor'] },
    { frame: 58, do: 'stand', from: 0.2, to: 0.6, up: 0.06, seconds: 1.4, of: ['ichor'] },
  ],
  // His body slackens into the ooze his spawn are made of.
  tsathoggua: [
    { on: 'breath', do: 'breath', at: 'mouth', many: 14, speed: 2.4 },
    { on: 'shift', do: 'heave', from: 0.24, to: 0.6, hard: 0.7, of: ['ichor'] },
    { on: 'shift', do: 'run', from: ['belly', 'breast', 'handL', 'handR', 'haunchL', 'haunchR', 'chin'], frames: 42, many: 3.4, out: 0.8, of: ['ichor'] },
    { frame: 56, do: 'stand', from: 0.3, to: 0.76, up: 0.06, seconds: 1.8, of: ['ichor'] },
  ],
  // The coat stands a moment after what was in it has gone.
  ephraim_waite: [
    { frame: 22, do: 'run', from: ['heelL', 'heelR', 'palmL', 'palmR', 'muzzle'], frames: 48, many: 1.5, out: 0.3, of: ['ichor'] },
    { frame: 50, do: 'fall', at: 'chest', hard: 0.35, of: ['ichor'] },
  ],
  // The cold goes out of him, and nothing else was holding him.
  dr_munoz: [
    { frame: 1, do: 'break', at: 'brow', size: 0.16, many: 12, of: ['frost'] },
    { frame: 2, do: 'breath', at: 'mouth', many: 12, speed: 2 },
    { frame: 4, do: 'run', from: ['palmL', 'palmR', 'brow', 'footL', 'footR'], frames: 26, many: 1.4, out: 0.8, of: ['frost'] },
    { frame: 32, do: 'run', from: ['mouth', 'palmL', 'palmR', 'footL', 'footR'], frames: 44, many: 1.8, out: 0.2, of: ['ichor'] },
  ],
  // Willett's formula lays it down again, in lumps.
  curwen_pit_thing: [
    { frame: 6, do: 'run', from: ['chin', 'crown', 'tipLong', 'foreLong', 'stumpEnd'], frames: 56, many: 1.8, out: 0.6, of: ['ash'] },
    { frame: 36, do: 'fall', at: 'chin', hard: 0.5, of: ['dust'] },
    { frame: 56, do: 'stand', from: 0.5, to: 0.2, up: 0.12, seconds: 1.1, of: ['dust'] },
  ],

  // ---- fire, dust and salts
  // Ogthrod ai'f: a thin coating of fine bluish-grey dust.
  joseph_curwen: [
    { frame: 1, do: 'glow', at: 'brow', strength: 1, range: 1.8, seconds: 0.7 },
    { frame: 16, do: 'run', from: ['brow', 'crown', 'chest', 'fingerL', 'fingerR', 'palmL', 'palmR'], frames: 52, many: 2.6, out: 0.3, of: ['ash'] },
    { frame: 58, do: 'stand', from: 0.18, to: 0.5, up: 0.07, seconds: 1.4, of: ['ash'] },
  ],
  // Rakus comes down on him.
  edward_hutchinson: [
    { frame: 6, do: 'heave', from: 0.14, to: 0.95, hard: 1, of: ['earth'] },
    { frame: 6, do: 'stand', from: 0.2, to: 0.85, up: 0.5, seconds: 0.9, of: ['flame'] },
    { frame: 6, do: 'break', at: 'chest', size: 0.5, many: 26, of: ['flame', 'earth'] },
    { frame: 24, do: 'run', from: ['palmL', 'palmR', 'crown', 'chest'], frames: 40, many: 1.2, out: 0.8, of: ['flame'] },
  ],
  // The torch takes the tunic, and the phial breaks where he comes down.
  charles_le_sorcier: [
    { frame: 1, do: 'stand', from: 0.16, to: 0.36, up: 0.5, seconds: 1, of: ['flame'] },
    { frame: 32, do: 'heave', from: 0.1, to: 0.5, hard: 0.5, of: ['flame'] },
    { frame: 38, do: 'run', from: ['palmL', 'palmR', 'brow', 'footL', 'footR'], frames: 38, many: 1.4, out: 0.6, of: ['ash'] },
  ],

  // ---- the wind and the mist
  // A last gale, and the prints of its feet.
  flying_polyp: [
    { on: 'tear', do: 'break', at: 'crown', size: 0.24, many: 24, of: ['ash'] },
    { frame: 8, do: 'heave', from: 0.2, to: 0.8, hard: 1, of: ['ash'] },
    { on: 'gush', do: 'stand', from: 0.3, to: 0.7, up: 0.34, seconds: 1.3, of: ['ash'] },
    { on: 'gush', do: 'run', from: ['tipL0', 'tipR0', 'tipL2', 'tipR2', 'tipL4', 'tipR4', 'gustL', 'gustR'], frames: 44, many: 3.4, out: 3, of: ['ash'] },
  ],
  // What wore the face goes up on its wings: they beat the ground's dust down and out.
  whisperer: [
    { frame: 26, do: 'heave', from: 0.16, to: 0.7, hard: 0.5, of: ['ash'] },
    { frame: 28, do: 'run', from: ['tipL', 'tipR', 'wristL', 'wristR', 'belly'], frames: 46, many: 1.5, out: 0.9, of: ['spore'] },
    { frame: 46, do: 'heave', from: 0.16, to: 0.6, hard: 0.35, of: ['ash'] },
  ],
  // The mirror breaks, and the night-wind takes the pieces.
  the_outsider: [
    { frame: 2, do: 'break', at: 'muzzle', size: 0.24, many: 16, of: ['frost'] },
    { frame: 30, do: 'fall', at: 'kneeL', hard: 0.35 },
    { frame: 42, do: 'run', from: ['clawL', 'clawR', 'brow', 'kneeL', 'kneeR'], frames: 32, many: 1.8, out: 1.6, of: ['ash'] },
    { frame: 46, do: 'stand', from: 0.6, to: 0.34, up: 0.24, seconds: 1.1, of: ['ash'] },
  ],
  // He goes back into the Kingsport fog.
  terrible_old_man: [
    { frame: 2, do: 'stand', from: 0.95, to: 0.6, up: 0.24, seconds: 1.8, of: ['ash'] },
    { frame: 34, do: 'fall', at: 'caneTip', hard: 0.3, of: ['dust'] },
    { frame: 40, do: 'stand', from: 0.65, to: 0.3, up: 0.5, seconds: 1.5, of: ['ash'] },
  ],
  // The tatters stream off toward Carcosa, and the Sign burns out over him.
  hastur: [
    { on: 'stir', do: 'run', from: ['tip00', 'tip02', 'tip04', 'tip06', 'tip08', 'tip10', 'tip12', 'hem'], frames: 64, many: 2.4, out: 2.4, of: ['ash'] },
    { on: 'sink', do: 'heave', from: 0.16, to: 0.44, hard: 0.4, of: ['ash'] },
    { on: 'dry', do: 'draw', at: 'sign', range: 0.55, frames: 26, of: ['glyph'] },
    { frame: 50, do: 'stand', from: 0.5, to: 0.3, up: 0.3, seconds: 1.3, of: ['glyph'] },
    { frame: 50, do: 'glow', at: 'sign', strength: 1.3, range: 1.2, seconds: 1 },
  ],

  // ---- the dark
  // The dead black of him goes out of his shape.
  black_man: [
    { frame: 20, do: 'run', from: ['palmL', 'palmR', 'heelL', 'heelR', 'brow'], frames: 50, many: 1.6, out: 0.7, of: ['shadow'] },
    { frame: 28, do: 'stand', from: 0.16, to: 0.55, up: 0.4, seconds: 1.4, of: ['shadow'] },
  ],
  // The lamps come back: the light shuts on it from all round, and the eye is the last.
  haunter_of_the_dark: [
    { frame: 1, do: 'stand', from: 0.9, to: 0.36, up: 0.6, seconds: 1, of: ['star'] },
    { frame: 1, do: 'run', from: ['tipL', 'tipR', 'wristL', 'wristR', 'crown', 'rim'], frames: 66, many: 2.4, out: 1.4, of: ['shadow'] },
    { frame: 50, do: 'draw', at: 'core', range: 0.4, frames: 20, of: ['flame'] },
    { frame: 60, do: 'glow', at: 'core', strength: 1.2, range: 1.2, seconds: 0.6 },
  ],
  // It comes apart into its bats.
  the_hound: [
    { frame: 4, do: 'run', from: ['tipL', 'tipR', 'wristL', 'wristR', 'tailTip', 'handL', 'handR'], frames: 56, many: 1.8, out: 2.2, of: ['shadow'] },
    { frame: 38, do: 'fall', at: 'amulet', hard: 0.4, of: ['earth'] },
  ],
  // The mask slips; the priest goes down with the well.
  high_priest: [
    { frame: 10, do: 'run', from: ['hem', 'hemL', 'hemR', 'hemB'], frames: 56, many: 2, out: 0.8, of: ['shadow'] },
    { frame: 34, do: 'draw', at: 'hem', range: 0.6, frames: 40, of: ['shadow'] },
    { frame: 46, do: 'stand', from: 0.6, to: 0.14, up: 0.2, seconds: 1.2, of: ['shadow'] },
  ],
  // The dark draws back into its own space, and the panes go one after another.
  zann_window_thing: [
    { on: 'snap', do: 'break', at: 'strings', size: 0.12, many: 9, of: ['glyph'] },
    { on: 'out', do: 'draw', at: 'dark', range: 0.8, frames: 38, of: ['star'] },
    { on: 'glass', do: 'break', at: 'casementL', size: 0.14, many: 12, of: ['frost'] },
    { on: 'shut', do: 'break', at: 'casementR', size: 0.14, many: 12, of: ['frost'] },
    { on: 'shutter', do: 'heave', from: 0.1, to: 0.36, hard: 0.35, of: ['dust'] },
  ],
  // The black twin is drawn down into the earth.
  yeb: [
    { on: 'fold', do: 'stand', from: 0.6, to: 0.24, up: 0.3, seconds: 1.4, of: ['shadow'] },
    { on: 'ropes', do: 'draw', at: 'root', range: 0.6, frames: 46, of: ['shadow'] },
    { on: 'ropes', do: 'run', from: ['lip', 'cleft', 'hookL', 'hookR', 'lashL', 'lashR'], frames: 48, many: 2.6, out: 0.3, of: ['ichor'] },
    { frame: 58, do: 'stand', from: 0.44, to: 0.1, up: 0.14, seconds: 1.2, of: ['ichor'] },
  ],
  // The braid goes on alone, crawling off, and the rest runs down in black strands.
  medusa_gorgon: [
    { frame: 1, do: 'break', at: 'crown', size: 0.18, many: 12, of: ['ichor'] },
    { frame: 24, do: 'run', from: ['tip0', 'tip1', 'tip2', 'tip3', 'tip4', 'tip5', 'tip6', 'tip7'], frames: 46, many: 1.6, out: 0.5, of: ['ichor'] },
    { frame: 40, do: 'fall', at: 'chest', hard: 0.35, of: ['dust'] },
  ],
  // He smiles, and steps back into his shadow, and it goes off along the floor on its hands.
  nyarlathotep: [
    { on: 'smile', do: 'draw', at: 'heart', range: 0.6, frames: 22, of: ['shadow'] },
    { on: 'shadow', do: 'stand', from: 0.16, to: 0.7, up: 0.1, seconds: 1.8, of: ['shadow'] },
    { on: 'hands', do: 'run', from: ['palm0', 'palm2', 'palm4', 'palm6', 'palm8', 'wrist1', 'wrist5'], frames: 22, many: 2.2, out: 2.6, of: ['shadow'] },
  ],
  // A shadow goes over them, as over the moon on Hatheg-Kla.
  other_gods: [
    { on: 'stamp', do: 'fall', at: 'soleR', hard: 1 },
    { on: 'tumble', do: 'heave', from: 0.16, to: 0.5, hard: 0.9, of: ['dust'] },
    { on: 'slap', do: 'run', from: ['padL', 'padR', 'padLL', 'padRR'], frames: 14, many: 5, out: 2, of: ['dust'] },
    { on: 'breath', do: 'stand', from: 0.8, to: 0.2, up: 0.3, seconds: 1.4, of: ['shadow'] },
  ],
  // It sinks back into its slumber, and the dark shuts over it.
  azathoth: [
    { on: 'give', do: 'break', at: 'core', size: 0.3, many: 24, of: ['star', 'shadow'] },
    { on: 'sinks', do: 'draw', at: 'core', range: 0.8, frames: 42, of: ['shadow'] },
    { on: 'sinks', do: 'heave', from: 0.2, to: 0.6, hard: 0.7, of: ['shadow'] },
    { on: 'dim', do: 'stand', from: 0.8, to: 0.12, up: 0.4, seconds: 1.2, of: ['shadow'] },
  ],
  // It goes back under the slab with its last word.
  voice_in_the_tomb: [
    { frame: 1, do: 'front', reach: 1 },
    { frame: 20, do: 'draw', at: 'aperture', range: 0.6, frames: 46, of: ['shadow'] },
    { frame: 68, do: 'heave', from: 0.2, to: 0.6, hard: 0.5, of: ['dust'] },
  ],

  // ---- light, signs and doors
  // It goes up like the stream out of the well, and the grey spreads where it was.
  colour_out_of_space: [
    { frame: 1, do: 'draw', at: 'heart', range: 0.8, frames: 30, of: ['star'] },
    { frame: 14, do: 'stand', from: 0.44, to: 0.12, up: 1.1, seconds: 1.1, of: ['star'] },
    { frame: 34, do: 'stand', from: 0.3, to: 0.08, up: 1.5, seconds: 0.9, of: ['star'] },
    { frame: 60, do: 'heave', from: 0.1, to: 0.8, hard: 0.5, of: ['ash'] },
    { frame: 66, do: 'stand', from: 0.2, to: 1.2, up: 0.08, seconds: 1.8, of: ['ash'] },
  ],
  // The chain takes her by the throat, and the violet light goes in.
  keziah_mason: [
    { frame: 1, do: 'glow', at: 'brow', strength: 1.1, range: 2.4, seconds: 1.2 },
    { frame: 14, do: 'draw', at: 'mouth', range: 0.6, frames: 36, of: ['glyph'] },
    { frame: 44, do: 'fall', at: 'palmL', hard: 0.35, of: ['dust'] },
  ],
  // The names come off him a line at a time.
  simon_orne: [
    { frame: 10, do: 'run', from: ['brow', 'chest', 'palmL', 'palmR', 'satchel'], frames: 58, many: 1, out: 0.6, of: ['glyph'] },
    { frame: 40, do: 'fall', at: 'swordTip', hard: 0.35, of: ['dust'] },
    { frame: 60, do: 'stand', from: 0.16, to: 0.44, up: 0.06, seconds: 1.2, of: ['ash'] },
  ],
  // Kicked, it goes over the brink.
  brown_jenkin: [
    { frame: 3, do: 'break', at: 'muzzle', size: 0.3, many: 8, of: ['dust'] },
    { frame: 38, do: 'fall', at: 'footL', hard: 0.4, of: ['dust'] },
  ],
  // The key turns, and he goes from the room by the clock.
  zkauba: [
    { on: 'key', do: 'glow', at: 'key', strength: 1.2, range: 1.4, seconds: 1 },
    { on: 'key', do: 'draw', at: 'key', range: 0.7, frames: 36, of: ['star'] },
    { frame: 52, do: 'break', at: 'clock', size: 0.2, many: 14, of: ['star'] },
    { frame: 66, do: 'heave', from: 0.1, to: 0.44, hard: 0.4, of: ['dust'] },
  ],
  // The one thin note holds, and breaks, and they are gone with it.
  daemon_pipers: [
    { on: 'crack', do: 'break', at: 'crack_a', size: 0.14, many: 10 },
    { on: 'breath', do: 'breath', at: 'flute_a', many: 12, speed: 3 },
    { on: 'snap', do: 'break', at: 'flute_b', size: 0.18, many: 14, of: ['star'] },
    { on: 'wet', do: 'fall', at: 'mass', hard: 0.5, of: ['ichor'] },
    { on: 'flute', do: 'front', reach: 1.4 },
  ],
  // Its globes go out one by one, and the gate shuts to a point.
  yog_sothoth: [
    { on: 'knock', do: 'heave', from: 0.16, to: 0.5, hard: 0.6 },
    ...[0, 1, 2, 3, 4, 5].map((i): BodyCue => ({ on: 'glass', nth: i, do: 'break', at: `globe_${i}`, size: 0.18, many: 14, of: ['star'] })),
    { on: 'dim', do: 'draw', at: 'middle', range: 0.9, frames: 14, of: ['star'] },
    { on: 'last', do: 'break', at: 'middle', size: 0.3, many: 30, of: ['star'] },
    { on: 'last', do: 'glow', at: 'middle', strength: 1.6, range: 1.6, seconds: 0.6 },
  ],
  // The veil falls back over nothing.
  umr_at_tawil: [
    { on: 'wake', do: 'glow', at: 'nimbus', strength: 1.4, range: 1.8, seconds: 1.6 },
    { on: 'wake', do: 'stand', from: 0.7, to: 0.36, up: 0.4, seconds: 1.3, of: ['star'] },
    { on: 'swing', do: 'run', from: ['foldL', 'foldR', 'hem', 'breast'], frames: 46, many: 1.2, out: 0.6, of: ['star'] },
    { frame: 58, do: 'heave', from: 0.1, to: 0.4, hard: 0.3, of: ['ash'] },
  ],
  // The rocking stops, and the sceptre goes out.
  ancient_ones: [
    { on: 'breath', do: 'glow', at: 'sceptre_head', strength: 1.2, range: 1.4, seconds: 1 },
    { on: 'breath', do: 'break', at: 'sceptre_head', size: 0.14, many: 10, of: ['star'] },
    { on: 'cloth', do: 'run', from: ['hood', 'mitre', 'heart'], frames: 18, many: 1, out: 0.4, of: ['ash'] },
    { on: 'thump', do: 'fall', at: 'foot', hard: 0.4, of: ['dust'] },
    { frame: 58, do: 'stand', from: 0.44, to: 0.16, up: 0.3, seconds: 1.1, of: ['star'] },
  ],
};
