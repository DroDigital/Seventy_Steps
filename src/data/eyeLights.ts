/**
 * Whose eyes are lit, and how (2027-01-01; docs/EYES.md). The tales know two kinds of shining eye, and the game draws each as what it is:
 *
 *   - `burn`: a light of their own, which comes through the dark and the mist from further off than the body does ("one sees their weird eyes long
 *     before one can discern their small, slippery brown outlines");
 *   - `shine`: eyes that throw a light back to where it came from, as a cat's do ("two daemoniac reflections of my expiring lamp"). They flash as the
 *     head turns to the lantern and go out under its hood; `own` is the little the night alone shows of them.
 *
 * Each line is the tale's own word for those eyes. A creature whose tale gives its eyes no light has no line here, or a null where one would
 * otherwise be taken from its frames (data/reviewedLook.ts REVIEWED_GLINTS). Colours are display sRGB. No Three.js.
 */

type Rgb = readonly [r: number, g: number, b: number];

export interface EyeLight {
  kind: 'burn' | 'shine';
  /** Its colour; `right`, its right eye's, where the two are not alike. */
  rgb: Rgb;
  right?: Rgb;
  /** The lit eye's radius, metres, as the body stands in the game. */
  size: number;
  /** How bright it is against another of its kind (1). */
  power?: number;
  /** A burning eye: metres from the lens at which it is gone (EYE_LIGHT.reach, if not said). */
  reach?: number;
  /** An eye that only shines: the share of its light it has by the night alone, with no lantern on it. */
  own?: number;
  /** How tall it stands open against its width, if it is a slit. */
  slit?: number;
  /** Metres its ball stands out of the flesh before the bone it hangs on: its light is put so much nearer the lens. */
  proud?: number;
  /** It never closes: a fish's, a snake's, or one the tale calls unwinking. */
  lidless?: true;
  /** Where the eyes are, if not at the anchors named `eye...`: the bones so named, each as wide as its bone stands (one not open has none), or places on a bone, in the model's own rest, by the model's name. */
  bones?: string;
  places?: Readonly<Record<string, readonly { bone: string; at: Rgb }[]>>;
  /** What closes them: bones that turn so many degrees to shut, or shapes of the face, by the eye (in the anchors' order), or one for both. */
  lids?: { bones: readonly string[]; shut: number } | { shapes: readonly string[] };
}

const FISH: Rgb = [0.78, 0.86, 0.7]; // a fish's eye in a lamp: pale, a breath of green

/** By the creature's sprite key (`id` or `id#variant`), or by its id for every form of it. */
export const EYE_LIGHTS: Readonly<Record<string, EyeLight | null>> = {
  ghoul: { kind: 'burn', rgb: [0.95, 0.16, 0.07], size: 0.02 }, // "glaring red eyes" (Pickman's Model)
  the_hound: { kind: 'burn', rgb: [0.42, 1, 0.5], size: 0.02, power: 1.1, places: {
    the_hound: [{ bone: 'head', at: [0.078, 1.251, 0.841] }, { bone: 'head', at: [-0.051, 1.248, 0.847] }], // (its own marks hang before the sockets)
  } }, // "leering sentiently at me with phosphorescent sockets" (The Hound)
  martense_degenerate: { kind: 'shine', rgb: [0.55, 0.33, 0.12], right: [0.3, 0.55, 0.95], size: 0.018, power: 1.25, own: 0.22 }, // "one eye was blue, the other brown"; "two daemoniac reflections of my expiring lamp ... glowing with a baneful and unmistakable effulgence" (The Lurking Fear)
  deep_one: { kind: 'shine', rgb: FISH, size: 0.03, power: 0.6, own: 0.5, lidless: true, places: {
    deep_one: [{ bone: 'head', at: [0.174, 1.798, 0.299] }, { bone: 'head', at: [-0.161, 1.797, 0.301] }], // (its own marks stand on the balls, over the pupils)
  } }, // "prodigious bulging eyes that never closed" (The Shadow over Innsmouth)
  innsmouth_hybrid: { kind: 'shine', rgb: FISH, size: 0.015, own: 0.12, lidless: true }, // "bulging, watery-blue eyes that seemed never to wink"
  rat_swarm: { kind: 'shine', rgb: [0.95, 0.5, 0.3], size: 0.006, power: 0.8, own: 0 }, // no light of their own (2026-12-04): what a lantern finds of them
  charles_le_sorcier: null, // "twin caves of abysmal blackness" (The Alchemist): nothing lit in them, where his frames have magenta ones in a hood
  black_man: null, // "no trace of expression on his small, regular features" (The Dreams in the Witch House; 2026-12-05)
  ...(__DEMO__ ? {} : {
    gug: { kind: 'burn', rgb: [1, 0.47, 0.52], size: 0.06, power: 1.15, reach: 58 }, // "two pink eyes shone, and the head of the awakened gug sentry, large as a barrel, wobbled into view" (The Dream-Quest of Unknown Kadath)
    ghast: { kind: 'burn', rgb: [1, 0.46, 0.14], size: 0.015, power: 1.1, reach: 52 }, // "there glowed in the gloom ... two yellowish-red eyes" (the same)
    zoog: { kind: 'burn', rgb: [1, 0.72, 0.3], size: 0.014, reach: 52, lidless: true }, // "one sees their weird eyes long before one can discern their small, slippery brown outlines" (the same)
    cat_from_saturn: { kind: 'shine', rgb: [0.72, 0.9, 0.42], size: 0.014, own: 0 }, // (a cat's, and no more: the tale gives them no light)
    cats_of_ulthar: { kind: 'shine', rgb: [0.8, 0.88, 0.4], size: 0.011, own: 0 },
    shoggoth: { kind: 'burn', rgb: [0.42, 0.88, 0.42], size: 0.08, power: 0.9, proud: 0.2, bones: 'eye', lidless: true }, // "temporary eyes forming and unforming as pustules of greenish light" (At the Mountains of Madness)
    haunter_of_the_dark: { kind: 'burn', rgb: [0.93, 0.16, 0.55], size: 0.1, power: 1.2, reach: 60, bones: 'eye', lidless: true }, // "the three-lobed burning eye" (The Haunter of the Dark), in the game's magenta
    hypnos: { kind: 'burn', rgb: [0.72, 0.8, 0.86], size: 0.014, power: 1, lids: { shapes: ['lids'] } }, // "immense, sunken, and wildly luminous black eyes", "its burning eyes" (Hypnos): a cold light in the black, and none while he sleeps
    ephraim_waite: { kind: 'burn', rgb: [0.95, 0.86, 0.62], size: 0.011, power: 0.75 }, // "the blaze of his eyes ... was phenomenal" (The Thing on the Doorstep)
    joseph_curwen: { kind: 'burn', rgb: [0.98, 0.62, 0.3], size: 0.011, power: 0.6 }, // "a monster with burning eyes" (The Case of Charles Dexter Ward)
    tsathoggua: { kind: 'burn', rgb: [0.72, 0.9, 0.34], size: 0.12, power: 0.95, slit: 0.5, reach: 70, lidless: true, lids: { bones: ['lidL', 'lidR'], shut: 34 }, places: {
      tsathoggua: [{ bone: 'head', at: [0.46, 2.93, 2.13] }, { bone: 'head', at: [-0.46, 2.93, 2.13] }], // (its own marks stand on its temples)
    } }, // "two slits of oozing phosphor in the black, browless face" (The Seven Geases)
    cthulhu: { kind: 'burn', rgb: [1, 0.68, 0.26], size: 0.34, power: 0.7, reach: 130, lidless: true, lids: { bones: ['lidL1', 'lidL2', 'lidL3', 'lidR1', 'lidR2', 'lidR3'], shut: 42 } }, // "luminous eyes"; "a glimpse of shining eyes and a mountainous white bulk beyond the remotest trees" (The Call of Cthulhu)
    martins_beach_horror: { kind: 'burn', rgb: [0.86, 0.92, 0.8], size: 0.16, power: 0.9, reach: 70, lidless: true }, // "a single eye, equally alight" (The Horror at Martin's Beach)
    shunned_house_entity: { kind: 'burn', rgb: [0.98, 0.84, 0.3], size: 0.035, power: 0.7, lidless: true }, // "It was all eyes—wolfish and mocking" (The Shunned House)
    zkauba: { kind: 'burn', rgb: [0.95, 0.34, 0.12], size: 0.011, power: 0.5, places: {
      zkauba: [{ bone: 'head', at: [0.0365, 1.6345, 0.1] }, { bone: 'head', at: [-0.0365, 1.6345, 0.1] }],
      zkauba_eldritch: [{ bone: 'head', at: [0.07, 1.659, 0.155] }, { bone: 'head', at: [-0.07, 1.659, 0.155] }],
    } }, // "night-black, burning, almost irisless eyes" (Through the Gates of the Silver Key), in the mask and in the face under it
    father_dagon: { kind: 'shine', rgb: FISH, size: 0.17, own: 0.3, lidless: true }, // "glassy, bulging eyes" (Dagon)
    mother_hydra: { kind: 'shine', rgb: FISH, size: 0.14, own: 0.3, lidless: true, places: {
      mother_hydra: [{ bone: 'head', at: [0.39, 8.925, 0.672] }, { bone: 'head', at: [-0.284, 8.925, 0.658] }], // (the mark of her right eye hangs beside her head)
    } },
    rhan_tegoth: { kind: 'shine', rgb: [0.86, 0.84, 0.6], size: 0.07, own: 0.4, lidless: true, lids: { shapes: ['lid0', 'lid1', 'lid2'] } }, // "three staring, fishy eyes" (The Horror in the Museum)
    terrible_old_man: { kind: 'shine', rgb: [0.95, 0.74, 0.3], size: 0.011, own: 0.3, lidless: true }, // "Mr. Czanek had never before noticed the colour of that man's eyes; now he saw that they were yellow", in the pallid glow of a street-lamp (The Terrible Old Man)
    the_outsider: { kind: 'shine', rgb: [0.93, 0.9, 0.8], size: 0.012, own: 0.4, lidless: true, places: {
      the_outsider: [{ bone: 'head', at: [0.032, 1.641, 0.159] }, { bone: 'head', at: [-0.046, 1.636, 0.158] }], // (its own marks stand over the orbs)
    } }, // "the glassy orbs which stared loathsomely into them" (The Outsider)
    medusa_gorgon: { kind: 'shine', rgb: [0.86, 0.71, 0.66], size: 0.012, own: 0.4 }, // "the eyes of some unholy forest creature" (Medusa's Coil)
    dunwich_horror: { kind: 'shine', rgb: [0.95, 0.2, 0.12], size: 0.16, own: 0.3, lidless: true, places: {
      dunwich_horror: [{ bone: 'face', at: [0.43, 7.345, 2.21] }, { bone: 'face', at: [-0.47, 7.27, 2.21] }], // (its own marks hang before them)
    } }, // "that face with the red eyes an' crinkly albino hair" (The Dunwich Horror)
    shantak: { kind: 'shine', rgb: [0.86, 0.78, 0.5], size: 0.035, own: 0.1 }, // (a horse's, for its head is one's: "heads like a horse's")
    serpent_man: { kind: 'shine', rgb: [1, 0.72, 0.12], size: 0.015, own: 0.4, lidless: true },
    winged_hybrid: { kind: 'shine', rgb: [0.72, 0.72, 0.68], size: 0.02, own: 0.4 },
    'serpent_man#eldritch': { kind: 'shine', rgb: [1, 0.58, 0.12], size: 0.02, own: 0.4, lidless: true, places: {
      serpent_man_eldritch: [{ bone: 'head', at: [0.11, 1.651, 0.275] }, { bone: 'head', at: [-0.058, 1.644, 0.303] }], // (its own marks stand a little out of the slits of its pupils)
    } }, // the amber its model's eyes are painted (2026-12-24)
    albino_penguin: null, // "atrophied their eyes to mere useless slits" (At the Mountains of Madness; 2026-12-16)
    gnoph_keh: null, // small deep-set animal eyes under matted fur: no light is told of (2026-12-16)
    nameless_city_reptile: null, // none is told of (The Nameless City; 2026-12-17)
    hybrid_mummy: null, // empty pitch-crusted sockets (Under the Pyramids; 2026-12-17)
    yithian: null, // "three great dark eyes" (The Shadow out of Time; 2026-12-17)
    flying_polyp: null, // "their senses did not include that of sight" (the same; 2026-12-17)
    colossus_pyramids: null, // none is told of (Under the Pyramids; 2026-12-17)
    star_spawn: null, // octopus eyes, amber with a black bar: no light is told of (At the Mountains of Madness; 2026-12-22)
    ghatanothoa: null, // "octopus-eyed": none is told of, and one may not look (Out of the Aeons; 2026-12-22)
  } satisfies Record<string, EyeLight | null>),
};

/** The line for a creature's form: its own, or its kind's; undefined where neither has any. */
export const eyeLightOf = (key: string): EyeLight | null | undefined => (key in EYE_LIGHTS ? EYE_LIGHTS[key] : EYE_LIGHTS[key.split('#')[0]!]);

/** How the light of an eye is drawn (render/eyeLights.ts, shaders/eyeLight.ts). */
export const EYE_LIGHT = {
  burn: 4, // how bright a burning eye is, in whites: more than the picture can show, so that a mist that lets a third of it through still shows it
  shine: 4.2, // and one in the lantern's whole light, looking at it
  reach: [0.55, 46] as const, // a burning eye goes out between this share of its reach and the whole of it, metres
  least: 0.8, // pixels: the least a lit eye's radius is drawn, however far it stands...
  spent: 0.62, // ...and what it pays for it: its light goes by (its own size over that drawn) to this power
  shape: { from: 1.4, to: 4.5, power: 0.3 }, // an eye so many pixels in radius begins to be seen as the eye it is, and by so many is: its light has then this share of its power, and is strongest at its middle
  glare: { wide: 3.4, share: 0.085, most: 0.34 }, // the eye's own glare about a light, in radii of it; its share of the light; metres at the most
  mist: {
    gain: 0.42, // the share of the light that the mist before it scatters into an aureole
    wide: [0.1, 0.03] as const, // the aureole's radius, metres, in the thickest mist: so much, and so much more a metre of the way
    most: 1.1, // and its most
    steps: 14, // looks the march takes from the lens to the eye...
    tail: 6, // ...and past the march's reach
  },
  pair: { apart: 3.4, most: 2.8 }, // two eyes are drawn so many pixels apart at the least, and for that at most so many times as far apart as they are: a pair in the mist reads as two
  lantern: { half: 9, turn: [0.3, 0.9] as const, back: 0.42 }, // an eye that shines: metres at which the lantern's light in it is halved; how squarely it must look at the flame (cosines: none, all); radians between flame and lens at which it has thrown two thirds of it past
  blink: { every: [2.6, 7.5] as const, shut: 0.13 }, // seconds from one blink to the next, and that one takes
  dies: 1.1, // seconds from a creature's death until they have gone out
  near: [0.35, 1.1] as const, // metres from the lens within which it goes: no eye burns over the whole screen
} as const;

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** How far a creature's eyes are open at `time` (1: open): now and then it blinks, each at times of its own, never two by the same beat. */
export function blinkOpen(id: number, time: number): number {
  const { every, shut } = EYE_LIGHT.blink;
  const span = every[1]; // one blink in each span, somewhere in the room the shortest wait leaves it
  const at = time / span + hash(id) * 7;
  const n = Math.floor(at);
  const begins = hash(id * 3.7 + n) * (1 - every[0] / span - shut / span);
  const through = ((at - n - begins) * span) / shut;
  return through <= 0 || through >= 1 ? 1 : Math.abs(2 * through - 1) ** 0.7;
}

/** How much of the lantern's light an eye throws back to the lens: `metres` from the flame, `turned` the cosine between where it looks and the flame, `aside` the angle between flame and lens as the eye has them. */
export function thrownBack(metres: number, turned: number, aside: number): number {
  const { half, turn, back } = EYE_LIGHT.lantern;
  const t = Math.min(1, Math.max(0, (turned - turn[0]) / (turn[1] - turn[0])));
  return (t * t * (3 - 2 * t) * Math.exp(-((aside / back) ** 2))) / (1 + (metres / half) ** 2);
}
