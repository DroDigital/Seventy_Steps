/**
 * What each creature is weak to and what it withstands (2026-12-29, asked: "all enemies should exhibit strengths and weaknesses aligned with
 * their lore, although some may lack specific vulnerabilities or resistances"; docs/AFFLICTIONS.md §3). In one table, so that the whole land can be read and weighed at once;
 * `tier()` (data/entities/kit.ts) lays each line on its creature. Every line says in its comment what in the tale it comes from.
 *
 * - `weak`, `resist`: kinds of damage. A blade cuts or is thrust, an axe cuts and crushes, a revolver shoots; silver, fire and light are what they
 *   were. What is weak to a blow takes AFFINITY.weak of it, what resists it AFFINITY.resist (systems/combat.ts; fire and light: saltedFire.ts; silver: revolver.ts).
 * - `frail`, `hardy`, `immune`: the five afflictions (data/afflictions.ts TEMPER).
 *
 * Data only.
 */

import type { AfflictionId } from './afflictions';
import type { DamageType } from './schema';

export interface Affinity {
  weak?: readonly DamageType[];
  resist?: readonly DamageType[];
  frail?: readonly AfflictionId[];
  hardy?: readonly AfflictionId[];
  immune?: readonly AfflictionId[];
}

/** What a blow of a kind weighs on one weak to it, and on one that resists it. */
export const AFFINITY = { weak: 1.25, resist: 0.8 } as const;

export const AFFINITIES: Readonly<Record<string, Affinity>> = {
  // --- The lesser ---------------------------------------------------------------------------------------------------------------------
  deep_one: { weak: ['fire'], frail: ['burn'], hardy: ['frost'] }, // slippery and scaly out of the cold deep; Innsmouth's were burned out with fire and dynamite
  innsmouth_hybrid: { frail: ['bleed'], hardy: ['frost'] }, // half a man yet, and his blood runs like one's; the sea already calls him
  dagon_priest: { frail: ['burn'], hardy: ['delirium', 'frost'] }, // a hybrid further gone, whose mind is the Order's
  cthulhu_cultist: { frail: ['bleed', 'poison'], hardy: ['delirium'] }, // men: they bleed as men do, and what drives others mad they call on
  ghoul: { weak: ['silver'], resist: ['blunt'], hardy: ['poison'] }, // a "rubbery" hide a club bounces from, and a stomach for the grave
  ghast: { weak: ['light'], hardy: ['frost', 'poison'] }, // it is one of those that "die in the light"; out of the vaults of Zin, and it eats what dies there
  zoog: { weak: ['blunt'], frail: ['burn', 'bleed'] }, // small and brown, in burrows and the trunks of a wood
  night_gaunt: { weak: ['slash'], resist: ['blunt'], hardy: ['frost'], immune: ['delirium'] }, // "smooth, oily, whale-like" and rubbery, with thin wings; faceless, it never speaks or laughs: no mind to turn
  moon_beast: { weak: ['slash'], resist: ['blunt'], hardy: ['frost', 'delirium'] }, // "great greyish-white slippery things which could expand and contract at will": a blow sinks in, an edge opens it; they pipe the horror themselves
  man_of_leng: { frail: ['bleed', 'poison'], hardy: ['frost'] }, // almost human, off a cold desert plateau
  cat_from_saturn: { weak: ['slash'], hardy: ['frost'] }, // the cats of earth beat them with claw and tooth; Saturn is no warm place
  wamp: { frail: ['burn'], immune: ['poison'] }, // it is born of the dead of ruined cities
  gnorri: { weak: ['thrust'], frail: ['burn'], hardy: ['frost'] }, // bearded and finned, builders under the sea: speared like any fish
  serpent_man: { frail: ['frost'], hardy: ['delirium'], immune: ['poison'] }, // Valusia's: cold blood, venom of its own, and sorcerers
  kn_yan_dweller: { resist: ['shot'], frail: ['frost'], hardy: ['delirium', 'poison'] }, // Tsath's people make their bodies thin at will, never sicken, live in blue-litten warmth and speak by thought
  ym_bhi: { weak: ['silver'], frail: ['burn'], hardy: ['bleed'], immune: ['poison', 'delirium'] }, // a dead slave worked by another's will
  gyaa_yothn: { resist: ['blunt'], frail: ['delirium'], hardy: ['poison'] }, // a heavy beast with a trace of man in it, and that is the part that breaks
  reanimated_corpse: { weak: ['fire', 'silver'], frail: ['burn'], hardy: ['bleed'], immune: ['poison', 'delirium'] }, // West's: dead blood, dead brain, and quicklime and the furnace to be rid of them
  martense_degenerate: { weak: ['silver', 'light'], frail: ['bleed'], hardy: ['poison'] }, // two centuries under the hill, out of the light, feeding on their own
  exham_troglodyte: { weak: ['light'], frail: ['bleed', 'poison'] }, // the "flabby" herd of the twilit grotto
  rat_swarm: { weak: ['fire'], resist: ['thrust', 'shot'], frail: ['burn', 'poison'], hardy: ['bleed'] }, // a point or a ball finds one rat of a thousand; fire and bane find them all
  winged_hybrid: { weak: ['thrust'], hardy: ['frost'], immune: ['delirium'] }, // Kingsport's: hollow webbed wings, bred for a Yuletide under the snow, and it hears that flute gladly
  moon_bog_wraith: { weak: ['light', 'silver'], resist: ['slash', 'blunt', 'thrust'], hardy: ['frost', 'delirium'], immune: ['bleed', 'poison'] }, // a drowned naiad of moonlight: nothing for a blade to find
  being_of_ib: { weak: ['thrust', 'shot'], frail: ['bleed'], hardy: ['frost'] }, // "soft as jelly to the touch of stones and spears and arrows"
  nameless_city_reptile: { frail: ['frost'], hardy: ['burn', 'poison'] }, // a crawling reptile of the Arabian desert
  hybrid_mummy: { weak: ['fire', 'silver'], resist: ['thrust'], frail: ['burn'], hardy: ['delirium'], immune: ['bleed', 'poison'] }, // resin, linen and dust: a torch to that, and no blood in it
  venusian_man_lizard: { weak: ['fire'], frail: ['frost'], immune: ['poison'] }, // a reptile of a steaming world, felled there by flame pistols; the darts are its own
  beast_in_the_cave: { weak: ['silver', 'light'], frail: ['bleed', 'delirium'] }, // a man once, and lost in the dark so long that he is white as the stone
  child_of_yig: { frail: ['frost'], immune: ['poison'] }, // a rattlesnake: the cold puts them under the ground
  albino_penguin: { hardy: ['frost'] }, // blind and white, under the Antarctic
  gnoph_keh: { weak: ['fire'], resist: ['blunt'], frail: ['burn'], immune: ['frost'] }, // the hairy, cannibal thing of the Greenland ice
  // --- The greater --------------------------------------------------------------------------------------------------------------------
  mi_go: { weak: ['blunt'], resist: ['shot'], frail: ['burn'], immune: ['frost'] }, // crusts that crack, of matter not of this space, so that a ball goes astray in it; they "fly through" the cold between the stars
  elder_thing: { resist: ['blunt', 'shot'], hardy: ['frost', 'poison', 'bleed'] }, // "tough" past all belief: thawed whole after forty million years. Nothing but its own servants ever undid it
  shoggoth: { weak: ['fire'], resist: ['slash', 'thrust', 'shot'], frail: ['burn'], hardy: ['frost', 'poison'], immune: ['bleed'] }, // a shapeless "congeries of protoplasmic bubbles": what is cut closes
  star_spawn: { resist: ['blunt', 'thrust'], hardy: ['bleed', 'poison', 'frost'], immune: ['delirium'] }, // the spawn of Cthulhu: "gelatinous", and it comes together again
  yithian: { weak: ['slash'], resist: ['blunt'], frail: ['frost'], hardy: ['delirium'] }, // "rugose cones" of a semi-elastic stuff, from a hot young world, with the oldest minds there are
  flying_polyp: { weak: ['light'], resist: ['slash', 'blunt', 'thrust', 'shot'], frail: ['burn'], hardy: ['frost'], immune: ['bleed', 'poison'] }, // "only partly material"; the great race's electrical weapons alone drove them under
  gug: { weak: ['blunt'], frail: ['bleed'], hardy: ['poison', 'frost'] }, // ghouls lever a tombstone at them; hairy, huge, and fed on whatever there is
  dhole: { resist: ['blunt', 'thrust'], frail: ['burn'], hardy: ['poison', 'bleed'], immune: ['delirium'] }, // a bleached viscous mountain that no one has seen whole
  shantak: { weak: ['light'], resist: ['slash'], frail: ['delirium'], hardy: ['frost'] }, // scales, not feathers, thick with rime and nitre; and there is one thing it fears past reason
  formless_spawn: { weak: ['fire'], resist: ['slash', 'blunt', 'thrust'], frail: ['frost'], immune: ['bleed', 'poison'] }, // black slime out of lightless N'kai: it parts round a blade, and stiffens in the cold
  yekubian: { weak: ['blunt'], resist: ['slash'], frail: ['burn'], hardy: ['delirium'] }, // a great pale centipede in rings of horn, whose race sends out its minds
  being_from_beyond: { weak: ['light'], resist: ['blunt', 'shot'], hardy: ['delirium'], immune: ['bleed', 'poison'] }, // "jellyfish" things that pass through one another and through the walls; the machine's light undoes the veil
  thousand_young: { weak: ['fire'], resist: ['thrust'], frail: ['burn'], hardy: ['poison', 'delirium'] }, // the Black Goat of the Woods' own: wood and rope, and fire knows what to do with it
  // --- The named ----------------------------------------------------------------------------------------------------------------------
  colour_out_of_space: { resist: ['slash', 'blunt', 'thrust', 'shot'], hardy: ['frost'], immune: ['bleed', 'poison', 'burn', 'delirium'] }, // "just a colour": nothing chemists tried touched it
  wilbur_whateley: { weak: ['slash'], hardy: ['delirium'] }, // the watchdog's teeth were enough (bleeding as any man does: sooner, whoever strikes without a thought won of him: docs/REBALANCE.md)
  dunwich_horror: { resist: ['shot', 'blunt'], hardy: ['bleed', 'poison', 'frost'], immune: ['delirium'] }, // guns and dynamite were no use to them, and it is his father's son
  keziah_mason: { weak: ['silver'], frail: ['bleed'], hardy: ['delirium'] }, // the crucifix's chain about her throat; she has walked behind the angles
  brown_jenkin: { weak: ['silver'], frail: ['poison', 'burn'], hardy: ['delirium'] }, // a rat, whatever else: Gilman laid down poison for him
  black_man: { hardy: ['bleed', 'poison'], immune: ['burn', 'delirium'] }, // the messenger of the Other Gods, in the shape the witches knew
  joseph_curwen: { weak: ['silver'], frail: ['burn'], hardy: ['delirium', 'frost'], immune: ['poison'] }, // raised out of his salts, with vitriol all about him
  simon_orne: { weak: ['silver'], frail: ['bleed'], hardy: ['poison', 'delirium'] }, // Salem's, in Prague: never raised, only never dead, so his blood still runs
  edward_hutchinson: { weak: ['silver'], frail: ['burn'], hardy: ['frost', 'delirium', 'poison'] }, // "Baron Ferenczy", his castle blown to pieces on its Transylvanian crag
  curwen_pit_thing: { weak: ['silver'], frail: ['burn'], hardy: ['poison', 'bleed'] }, // raised from imperfect salts, and a century and a half unfed
  ephraim_waite: { weak: ['silver'], frail: ['burn'], hardy: ['delirium'], immune: ['poison'] }, // a will that wears bodies; the last word on him was cremation
  haunter_of_the_dark: { weak: ['light'], resist: ['shot'], frail: ['burn'], hardy: ['frost', 'poison'], immune: ['delirium'] }, // light sends it off: a street of people with candles held it in its steeple
  whisperer: { weak: ['blunt'], resist: ['shot'], frail: ['burn'], hardy: ['delirium'], immune: ['frost'] }, // the mask of wax, and what of Yuggoth sat under it
  the_hound: { weak: ['silver'], resist: ['blunt'], hardy: ['poison', 'frost'], immune: ['delirium'] }, // a thing of bones and of the corpse-eating cult of Leng
  the_unnamable: { weak: ['light'], resist: ['blunt', 'thrust'], frail: ['burn'], hardy: ['bleed', 'poison'] }, // a slime and a vapour that had shapes
  shunned_house_entity: { weak: ['fire', 'silver'], resist: ['thrust'], frail: ['burn'], hardy: ['poison', 'frost'], immune: ['bleed'] }, // six carboys of acid down the hole ended it
  lilith: { weak: ['silver'], frail: ['bleed'], hardy: ['delirium', 'burn'], immune: ['poison'] }, // the leprous phosphorescent thing of Red Hook, fed on blood
  zann_window_thing: { resist: ['slash', 'blunt', 'thrust', 'shot'], hardy: ['frost', 'burn'], immune: ['bleed', 'poison', 'delirium'] }, // a window, and "only the blackness of space illimitable"
  voice_in_the_tomb: { weak: ['silver'], resist: ['thrust', 'shot'], hardy: ['poison', 'delirium'], immune: ['bleed'] }, // Harley Warren went down to it with a light and a wire
  high_priest: { weak: ['slash'], resist: ['blunt'], hardy: ['frost', 'delirium'] }, // a moon-beast, as Carter guessed, under yellow silk
  colossus_pyramids: { resist: ['slash', 'thrust'], hardy: ['burn', 'poison', 'bleed'] }, // out of the sun of forty centuries, and older
  martins_beach_horror: { weak: ['thrust'], frail: ['burn'], hardy: ['frost', 'poison'] }, // its young was killed with the harpoon after forty hours' fight
  dr_munoz: { weak: ['fire', 'silver'], frail: ['burn'], hardy: ['bleed'], immune: ['frost', 'poison'] }, // dead eighteen years, and kept by the cold alone: heat is the end of him
  charles_le_sorcier: { weak: ['silver'], frail: ['burn'], immune: ['poison'] }, // his father's poisons and his own; he went as his father did, by fire
  medusa_gorgon: { weak: ['silver', 'slash'], frail: ['bleed'], hardy: ['delirium', 'burn'], immune: ['poison'] }, // Marceline's braids were cut from her with a machete
  hypnos: { resist: ['shot'], hardy: ['frost', 'bleed'], immune: ['delirium'] }, // the lord of sleep is not to be put to sleep
  the_outsider: { weak: ['silver'], frail: ['burn'], hardy: ['bleed', 'poison'], immune: ['frost'] }, // long dead, and at home in the cold and the damp
  terrible_old_man: { frail: ['frost'], hardy: ['poison', 'delirium'] }, // very old, and three who came to rob him found out how feeble he is not
  zkauba: { resist: ['slash'], frail: ['frost'], hardy: ['delirium'] }, // a Yaddithian wizard's squamous hide, and a hot, dying world
  // --- The great old ones -------------------------------------------------------------------------------------------------------------
  cthulhu: { resist: ['blunt', 'shot'], hardy: ['bleed', 'poison', 'frost'], immune: ['delirium'] }, // rammed, burst and "nebulously recombining"
  father_dagon: { weak: ['fire'], frail: ['burn'], hardy: ['frost', 'poison'] }, // the deep's own giant
  mother_hydra: { weak: ['fire'], frail: ['burn'], hardy: ['frost', 'poison'] }, // and his mate
  hastur: { resist: ['shot'], hardy: ['burn', 'bleed'], immune: ['delirium', 'frost'] }, // under the black stars by Hali
  tsathoggua: { weak: ['fire'], resist: ['blunt'], frail: ['burn'], hardy: ['poison', 'frost'] }, // the toad-god asleep in N'kai
  ghatanothoa: { resist: ['slash', 'thrust', 'shot'], hardy: ['poison', 'bleed'], immune: ['burn', 'delirium'] }, // shut in a volcano's crypt on Yaddith-Gho
  rhan_tegoth: { weak: ['fire'], frail: ['burn'], hardy: ['poison', 'bleed'], immune: ['frost'] }, // three million years in the arctic ice
  yig: { resist: ['blunt'], frail: ['frost'], immune: ['poison'] }, // the father of serpents, quiet all the winter
  bokrug: { resist: ['slash'], frail: ['burn'], hardy: ['frost'] }, // the water-lizard of the grey lake
  nug: { weak: ['fire'], resist: ['thrust'], frail: ['burn'], hardy: ['poison'], immune: ['delirium'] }, // the Black Goat's children, worshipped in Irem and in K'n-yan: the one of the wood...
  yeb: { weak: ['light'], resist: ['thrust'], hardy: ['burn', 'poison'], immune: ['delirium'] }, // ...and the one of the dark and its own flames
  great_ones: { resist: ['blunt'], hardy: ['frost', 'burn'], immune: ['poison'] }, // earth's mild gods, on a cold mountain, stone-faced
  // --- The outer gods -----------------------------------------------------------------------------------------------------------------
  azathoth: { hardy: ['bleed', 'poison', 'frost'], immune: ['burn', 'delirium'] }, // the "nuclear chaos": mindless, so that nothing can madden it
  daemon_pipers: { weak: ['blunt'], hardy: ['frost', 'poison'], immune: ['delirium'] }, // the flutes break
  other_gods: { resist: ['slash', 'blunt'], hardy: ['bleed', 'poison'], immune: ['frost', 'delirium'] }, // on the ice of Hatheg-Kla
  yog_sothoth: { resist: ['shot', 'thrust'], hardy: ['burn', 'frost'], immune: ['bleed', 'poison', 'delirium'] }, // globes, and all of time and space
  umr_at_tawil: { resist: ['blunt'], hardy: ['burn', 'poison'], immune: ['frost', 'delirium'] }, // a thing under a cloth, the Guide
  ancient_ones: { weak: ['blunt'], hardy: ['poison', 'frost'], immune: ['delirium'] }, // on their pedestals, asleep in one dream
  shub_niggurath: { weak: ['fire'], frail: ['burn'], hardy: ['poison', 'bleed'], immune: ['delirium'] }, // the Black Goat of the Woods
  nyarlathotep: { hardy: ['bleed', 'poison', 'frost', 'burn'], immune: ['delirium'] }, // the Crawling Chaos has a thousand forms, and none of them minds
};
