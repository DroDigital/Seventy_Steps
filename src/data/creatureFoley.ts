/**
 * The sounds a creature's clips mark as their own (2026-12-19, asked for: a boss's change of phase "smooth but visceral", and "specialized
 * sound design should accompany these phases"; docs/CREATURE_MODELS.md §8, docs/BOSS_WEIGHT.md "How they are heard"). A clip's marker
 * `snd_<name>` (render/models/modelMarks.ts) plays `CLIP_SOUNDS[creature][name]`: a recorded set (data/samples.ts), heard from the body,
 * placed and walled as every placed sound is, `range` metres at most. Every marker a model's clips carry has its sound here
 * (tests/creatureFoley.test.ts). Data only.
 */

import { SAMPLE_SETS, type SampleSetId } from './samples';

export interface ClipSound {
  set: SampleSetId;
  gain: number; // over the set's own level
  range: number; // metres it is heard to
}

const near = (set: SampleSetId, gain = 1): ClipSound => ({ set, gain, range: 28 }); // a body's own sound: a man's, close
const far = (set: SampleSetId, gain = 1): ClipSound => ({ set, gain, range: 48 }); // its change of phase: over the arena

const recorded = (name: string): name is SampleSetId => Object.hasOwn(SAMPLE_SETS, name);

const take = (name: string, fallback: SampleSetId): SampleSetId => recorded(name) ? name : fallback;

export const CLIP_SOUNDS: Readonly<Record<string, Readonly<Record<string, ClipSound>>>> = {
  wilbur_whateley: { // (rework 1, his `phase`: the coat strained and burst, the feelers gushing out of his belly, the saurian legs cracking as they swell, the hip eyes opening)
    strain: near('coatStrain'),
    burst: far('coatBurst'),
    spill: far('tentacleSpill'),
    crack: far('boneSwell'),
    eyes: near('eyelidPeel'),
  },
  charles_le_sorcier: { // (rework 2, his `phase`: the elixir fails in him; he retches blood, his skin withers on the bone, he draws the phial, his bent spine cracks straight and he hisses)
    retch: near('bloodRetch'),
    wither: near('skinWither'),
    phial: near('phialDraw'),
    crack: far('spineCrack'),
    hiss: far('serpentHiss'),
  },
  whisperer: { // (rework 3, his change into the Mi-Go, on its `whisperer_unfold`: the gown strains over what swells in it and is torn open with the waxen face, the jointed limbs crack out pair by pair, the wings snap taut and fill, and it gives its buzzing cry)
    strain: near('gownStrain'),
    tear: far('gownTear'),
    limbs: far('chitinUnfold'),
    wings: far('membraneSnap'),
    beat: far('wingThump'),
    buzz: far('buzzCry'),
  },
  flying_polyp: { // (rework 4, the Polyp Swarm's `phase` alone, flying_polyp_boss.s7m: it draws the air in, two throats tear open in black blood, their lids peel back, and the new throats take up the whistle; the standard Flying Polyp marks none)
    draw: far('polypDraw'),
    split: far('polypSplit'),
    tear: far('polypTear'),
    gush: far('polypGush'),
    lids: near('polypLids'),
    chorus: far('polypChorus'),
  },
  father_dagon: { // (the boss rework programme, his `phase`: the scales split along his flanks and the ichor comes, he heaves up out of the flood and the water falls from him, the sail's spines snap erect down his back, the gill covers rip open, and he gives the three measured sounds)
    split: far('scaleSplit'),
    gush: near('ichorGush'),
    heave: far('deepHeave'),
    cascade: far('waterCascade'),
    spines: far('finSpines'),
    gills: near('gillFlare'),
    call: far('measuredCall'),
  },
  colossus_pyramids: {
    // Use the existing library until the commissioned takes are registered.
    sandstrain: far(take('sandstrain', 'rumble')),
    hookclack: near(take('hookclack', 'crunch')),
    pitbellow: far(take('pitbellow', 'roar')),
    sandshed: far(take('sandshed', 'stepDirt')),
  },
};
