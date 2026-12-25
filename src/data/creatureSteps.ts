/**
 * A creature's footfalls heard (2026-12-02, the adversaries' models, Phase 3; render/audio/creatureSteps.ts). Until now no creature's
 * step was heard. A body drawn as its model is heard where its clips set a hand, a hoof or a foot down (their contact markers); a body
 * drawn as its picture by the ground it covers, at the stride its build gives it; both in one voice, so the switch between them changes
 * when a step falls and never how it sounds. Each is the ground's recorded step as the investigator's is taken (render/audio/footing.ts
 * `footFeel`), lower, duller and louder by the body's heft, softer for a hand, quieter than the investigator's own; placed and walled as
 * every placed sound is, and only the nearest few walkers. Nothing is heard of what does not walk: a body aloft, a spectre, the bodiless
 * (render/traceless.ts), or a build with no feet (`FEET`). Data only.
 */

import type { SampleSetId } from './samples';
import type { Silhouette } from './schema';

export const CREATURE_STEPS = {
  most: 3, // the walkers heard at once: the nearest
  range: 24, // metres a footfall carries (render/audio/cues.ts placeSound: whole within AUDIO.near, nothing at this)
  level: 0.5, // against the investigator's own step at the same pace on the same ground, for a body of his heft
  man: { height: 1.8, radius: 0.4 }, // the investigator's build (data/tuning.ts PLAYER), against which a body's heft is read
  heft: [0.15, 4] as readonly [number, number], // the lightest and the heaviest a body is heard as (its height x its girth, against his)
  heavier: 0.55, // of a footfall's level, the share that grows with the square root of its heft (the rest every body has)
  lower: 0.3, // its rate goes down by its heft to this power (a heavier body, a deeper step)...
  pitch: [0.6, 1.3] as readonly [number, number], // ...within these
  tread: { hz: 2800, by: 0.35, least: 900, most: 4200 }, // a pad, a claw or a hoof is no boot: its top end closed to `hz` x heft^-`by` Hz, within these
  fore: { gain: 0.7, pitch: 1.06 }, // a hand or a forefoot, against a hind foot
  soft: { gain: 0.8, tread: 0.8 }, // a hem over the feet, or a wet flop: quieter and duller
  thump: { from: 6, hard: [0.05, 0.3] as readonly [number, number] }, // a body of so many metres and more presses the ground under its step (data/landings.ts `thumpOf`): as a landing this hard, softest at a walk and hardest at a run (2026-12-24, the weight pass)
  run: [1.6, 3] as readonly [number, number], // metres a second over which a picture's walk becomes its run (render/models/modelPlayer.ts MODEL_PLAY.run)
  still: 0.12, // metres a second under which a body stands
  busy: 0.6, // of the one-shot voices (AUDIO.polyphony): with this many sounding, a step gives way to the blows and cries
} as const;

/** How a build comes down: its hind and fore feet a cycle, and how far a cycle carries it at a walk and at a run, in its own heights. */
export interface Feet {
  hind: number;
  fore: number;
  walk: number;
  run: number;
  soft?: boolean;
}

/**
 * Each build's footfalls (the pictures'; a model's are its clips'). A hunched body goes on its knuckles too, as the ghoul's clips do
 * (0.9 m a walk's cycle and 2.1 m a run's, for 1.87 m: hand and hoof in turn); a man's cycle is his stride's two steps (render/stridePhase.ts:
 * 1.36 m at the pace he is carried at, 3.2 m at a sprint). A serpent, a mass, a swarm, an orb, a cone that glides on its one foot, a
 * thing of tentacles and a spectre have no footfall.
 */
export const FEET: Readonly<Record<Silhouette, Feet | null>> = {
  humanoid: { hind: 2, fore: 0, walk: 0.75, run: 1.8 },
  hunched: { hind: 2, fore: 2, walk: 0.48, run: 1.12 },
  robed: { hind: 2, fore: 0, walk: 0.7, run: 1.6, soft: true },
  quadruped: { hind: 2, fore: 2, walk: 1.1, run: 2.4 },
  serpent: null,
  winged: { hind: 2, fore: 0, walk: 0.6, run: 1.3 },
  crustacean: { hind: 4, fore: 0, walk: 0.6, run: 1.2 },
  barrel: { hind: 4, fore: 0, walk: 0.5, run: 1 },
  cone: null,
  blob: null,
  orb: null,
  swarm: null,
  cephalopod: null,
  giant: { hind: 2, fore: 0, walk: 0.7, run: 1.6 },
  toad: { hind: 2, fore: 2, walk: 0.6, run: 1.3, soft: true },
  spectre: null,
};

/** Bodies whose build has feet and that never set one down: they hang off the floor, and nothing of them is heard on it or left in it
 * (render/traceless.ts). 'Umr at-Tawil's cloth ends 0.3 m over it ("seemed to glide"; 2026-12-24, Phase 19c); Nodens's shell rides on two
 * dolphins that swim a hand above it, and his tritons swim beside them ("floated into that room from the deep"; Phase 21a). */
export const AFLOAT: ReadonlySet<string> = new Set(__DEMO__ ? [] : ['umr_at_tawil', 'nodens', 'tritons']);

/**
 * A body heard by its own sound at each footfall rather than the ground's (2026-12-05, docs/CREATURE_REVIEWS.md §6): the Black Man, "His
 * feet were indistinguishable ... but he must have been shod, since there was a clicking whenever he changed position." A hard, high
 * sound: no pad closes its top, and its pitch is its own, not his heft's. `gain` against its set's own level, as a step's is. And
 * (2026-12-12) the Dunwich Horror, unseen or seen: "a kind o' mushy saound, like a elephant puffin' an' treadin'", "a sort of muffled
 * swishing or lapping sound": a wet, deep, slow slap, its feet (a body drawn as no sprite has none of a silhouette's), and at most one
 * heard in `gap` seconds of its two dozen soles.
 */
export const OWN_STEP: Readonly<Record<string, { set: SampleSetId; gain: number; pitch: number; feet?: Feet; gap?: number }>> = {
  black_man: { set: 'click', gain: 1.6, pitch: 0.9 },
  ...(__DEMO__ ? {} : {
    dunwich_horror: { set: 'slime', gain: 2.6, pitch: 0.42, feet: { hind: 4, fore: 0, walk: 0.4, run: 0.8, soft: true }, gap: 0.42 }, // (none in the demo, which has no Horror)
    wamp: { set: 'smack', gain: 0.3, pitch: 1.05, feet: { hind: 4, fore: 4, walk: 0.11, run: 0.4, soft: true }, gap: 0.12 }, // "web-footed": eight small webs slapping in a quick scuttle, at most eight heard a second (2026-12-21, Phase 16b)
    venusian_man_lizard: { set: 'smack', gain: 0.5, pitch: 0.7, feet: { hind: 2, fore: 0, walk: 0.56, run: 1.06, soft: true } }, // "the suction discs on its stumps": each pulled wet off the ground (2026-12-22, Phase 18a)
    yekubian: { set: 'click', gain: 0.5, pitch: 1.25, feet: { hind: 6, fore: 0, walk: 0.44, run: 0.53 }, gap: 0.07 }, // "glided on its rear pairs of legs": the dry patter of twelve hard claws, at most one heard in four frames (2026-12-22, Phase 18a)
    albino_penguin: { set: 'smack', gain: 0.45, pitch: 0.72, feet: { hind: 2, fore: 0, walk: 0.24, run: 0.36, soft: true } }, // broad webbed feet slapping snow and cavern stone ("occasional penguin tracks"; 2026-12-16, Phase 13a)
    nug: { set: 'flesh', gain: 2.2, pitch: 0.5, feet: { hind: 2, fore: 2, walk: 0.31, run: 0.5, soft: true } }, // the pale twin's model goes on its knuckles and folded hind legs, a wet weight of flesh (2026-12-21, Phase 15d; its sprite is a blob, which has none)
    high_priest: { set: 'flesh', gain: 1.4, pitch: 0.62, feet: { hind: 2, fore: 0, walk: 0.34, run: 0.6, soft: true } }, // "the stealthy padding of shapeless paws on the stones behind him", under the silk and out of it (2026-12-22, Phase 16c)
    bokrug: { set: 'smack', gain: 2.4, pitch: 0.5 }, // a great water-lizard's broad webbed feet, wet from the lake, slapped down one after another (2026-12-22, Phase 16d)
    other_gods: { set: 'smack', gain: 2.6, pitch: 0.42, feet: { hind: 2, fore: 0, walk: 0.98, run: 1.52, soft: true } }, // two short legs and feet too large for them, set down flat (2026-12-23, Phase 20a)
    shub_niggurath: { set: 'hoofLeaf', gain: 1.5, pitch: 0.8, feet: { hind: 4, fore: 4, walk: 0.34, run: 0.78 }, gap: 0.1 }, // eight cloven hoofs found under her one by one, each as wide as a man is tall, on wet leaf (2026-12-24, Phase 20b)
    great_ones: { set: 'smack', gain: 0.7, pitch: 0.88 }, // a dancer's bare soles, light on the onyx, where its height would have it tread like a giant (2026-12-22, Phase 16d)
    rhan_tegoth: { set: 'smack', gain: 0.7, pitch: 0.5, feet: { hind: 2, fore: 4, walk: 0.3, run: 0.62, soft: true }, gap: 0.08 }, // wet paws on stone, six of them, each heavy as a man (2026-12-22, Phase 18b)
    yeb: { set: 'click', gain: 2, pitch: 0.55, feet: { hind: 2, fore: 2, walk: 0.35, run: 0.55 } }, // the black twin's model steps its four thorned supports, talons on stone (2026-12-21, Phase 15d)
    star_spawn: { set: 'slime', gain: 2.3, pitch: 0.5, feet: { hind: 2, fore: 4, walk: 0.6, run: 0.9, soft: true }, gap: 0.16 }, // the model's great arms, side arms and hind ones laid down and pulled off wet stone in turn (2026-12-22, Phase 17a; its sprite is a cephalopod, which has none)
  }),
};
