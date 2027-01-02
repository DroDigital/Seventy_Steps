/**
 * The budgets of the standard enemies' own movesets (tests/foeMovesets.test.ts): the shared blows each struck before, what its own may weigh,
 * and the jobs done now by a blow built on another. Kept apart so the test stays under 300 lines (2026-12-07, Phase 9).
 */
import type { AttackId, LibraryId } from '../src/data/schema';

/** The shared blows each creature struck before its own were written: the jobs its own set does, and the budget it shares. */
export const WAS: Readonly<Record<string, readonly LibraryId[]>> = {
  ghoul: ['bite', 'sweep', 'lunge', 'combo'],
  reanimated_corpse: ['grab', 'sweep'], // (2026-12-02, Phase 3)
  cthulhu_cultist: ['sweep', 'lunge', 'combo'],
  exham_troglodyte: ['bite', 'grab'],
  rat_swarm: ['bite'],
  moon_bog_wraith: ['roar', 'grab'],
  being_from_beyond: ['grab', 'tentacle_burst'],
  deep_one: ['sweep', 'lunge'], // (2026-12-07, Phase 9)
  innsmouth_hybrid: ['sweep', 'grab', 'combo'],
  dagon_priest: ['projectile', 'summon', 'roar'],
  winged_hybrid: ['grab', 'dive'], // (2026-12-07, Phase 10)
  martense_degenerate: ['bite', 'sweep', 'combo'], // (2026-12-08, Phase 11)
  thousand_young: ['charge', 'bite', 'tentacle_burst'], // (2026-12-08, Phase 11)
  mi_go: ['projectile', 'grab', 'beam'], // (2026-12-11, Phase 11)
  gnoph_keh: ['sweep', 'bite', 'combo'], // (2026-12-16, Phase 13a)
  nameless_city_reptile: ['bite', 'lunge', 'combo'], // (2026-12-17, Phase 14a)
  hybrid_mummy: ['slam', 'grab'], // (2026-12-17, Phase 14a)
  elder_thing: ['tentacle_burst', 'sweep', 'projectile'], // (2026-12-16, Phase 13a)
  shoggoth: ['tentacle_burst', 'grab', 'slam', 'aoe_ring'], // (2026-12-17, Phase 13b)
  star_spawn: ['tentacle_burst', 'slam', 'grab'], // (2026-12-21, Phase 17a)
  yithian: ['projectile', 'beam', 'sweep'], // (2026-12-17, Phase 14a)
  serpent_man: ['spit', 'bite', 'projectile'], // (2026-12-18, Phase 15a)
  kn_yan_dweller: ['sweep', 'teleport', 'combo'], // (2026-12-18, Phase 15a)
  ym_bhi: ['slam', 'grab'], // (2026-12-18, Phase 15a)
  gyaa_yothn: ['charge', 'bite'], // (2026-12-18, Phase 15b)
  beast_in_the_cave: ['grab', 'bite', 'combo'], // (2026-12-18, Phase 15b)
  child_of_yig: ['bite'], // (2026-12-18, Phase 15b)
  formless_spawn: ['tentacle_burst', 'grab', 'spit'], // (2026-12-18, Phase 15b)
  flying_polyp: ['wind_push', 'grab', 'tentacle_burst'], // (2026-12-17, Phase 14b)
  ghast: ['bite', 'lunge', 'combo'], // (2026-12-21, Phase 16a)
  zoog: ['bite'], // (2026-12-21, Phase 16a)
  night_gaunt: ['grab', 'dive'], // (2026-12-21, Phase 16a)
  moon_beast: ['tentacle_burst', 'slam'], // (2026-12-21, Phase 16a)
  man_of_leng: ['sweep', 'lunge', 'combo'], // (2026-12-21, Phase 16a)
  cat_from_saturn: ['bite', 'lunge'], // (2026-12-21, Phase 16a)
  wamp: ['bite'], // (2026-12-21, Phase 16b)
  gnorri: ['sweep', 'spit', 'combo'], // (2026-12-21, Phase 16b)
  being_of_ib: ['bite', 'spit', 'combo'], // (2026-12-21, Phase 16b)
  gug: ['slam', 'seize', 'sweep'], // (2026-12-21, Phase 16b)
  dhole: ['bite', 'slam', 'spit'], // (2026-12-21, Phase 16b)
  shantak: ['dive', 'bite', 'charge'], // (2026-12-21, Phase 16b)
  venusian_man_lizard: ['projectile', 'sweep'], // (2026-12-22, Phase 18a)
  yekubian: ['projectile', 'gaze', 'grab'], // (2026-12-22, Phase 18a)
};

/**
 * What each set's blows may weigh in all, their powers summed (2026-12-02, Phase 3, the lead's call: the brief's "its total threat stays" is
 * what a lone one and a pack take in a minute, measured in docs/creature_models/movesets_phase3.md, not the old blows' sum). Where five or six
 * blows now do what two or three did, each is lifted near the blow it replaced, none past the shared blow it is built on; the rest weigh what
 * their old blows did.
 */
export const WEIGHS: Readonly<Record<string, number>> = {
  ghoul: 6.3, // as its bite, sweep, lunge and chain of three
  reanimated_corpse: 3.75, // its grab and sweep had 2.4
  cthulhu_cultist: 6.5, // its sweep, lunge and chain of three had 5.4 (its two blows from afar are cries since 2026-12-03, its tale's)
  exham_troglodyte: 3.8, // its bite and grab had 2.3
  rat_swarm: 0.9, // as its bite
  moon_bog_wraith: 1.4, // as its roar and grab
  being_from_beyond: 3.6, // its grab and tentacles had 2.6 (2027-01-02: and it goes through him; its grab comes seldom since, data/grips.ts `GRASP`)
  deep_one: 4, // its sweep and lunge had 2.3 (2026-12-07, Phase 9: its sheet, as the troglodyte's went from 2.3 to 3.8)
  innsmouth_hybrid: 5.5, // as its sweep, grab and chain of three
  dagon_priest: 3.1, // its bolt had 0.9 and a summons: its close blows are new, and light (decided 2026-12-07, §15)
  winged_hybrid: 4.55, // its grab and dive had 3 (2026-12-07, Phase 10: its sheet, as the Deep One's went from 2.3 to 4)
  martense_degenerate: 5.4, // its bite, sweep and chain of three had 5 (2026-12-08, Phase 11: its sheet; the drop and the clod are new jobs)
  thousand_young: 4.7, // its charge, bite and burst had 3.6 (2026-12-08, Phase 11: its sheet, as the Deep One's 2.3 went to 4; the trample and the retch are new jobs)
  mi_go: 4, // its bolt, grab and beam had 3.7 (2026-12-11, Phase 11: its sheet; the nipper and the clatter are new jobs, the beam's buzz takes the mind alone)
  gnoph_keh: 5.35, // its sweep, bite and chain of three had 5 (2026-12-16, Phase 13a: its sheet; the six-limb rush, ice chunk and howl are new jobs)
  nameless_city_reptile: 5.35, // its bite, lunge and chain of three had 5.3 (2026-12-17, Phase 14a: its sheet; tail whip, sandstone shard and hiss are new jobs)
  hybrid_mummy: 4.1, // its slam and grab had 3 (2026-12-17, Phase 14a: its sheet; animal snap, two-beat wrap swipe, offering jar and groan are new jobs)
  elder_thing: 4.1, // its burst, sweep and bolt had 3.1 (2026-12-16, Phase 13a: its sheet; the gliding two-beat and piping cry are new jobs, cooldown [70, 120] kept)
  shoggoth: 5.5, // as its tentacle_burst, grab, slam and aoe_ring (1.2 + 1.5 + 1.4 + 1.4 = 5.5; 2026-12-17, Phase 13b)
  star_spawn: 4.2, // its burst, slam and grab had 4.2 (2026-12-21, Phase 17a: its sheet; the great arm's lash, the arm under the paving and the thought are new jobs, at the same power)
  yithian: 4.1, // its bolt, beam and sweep had 3.3 (2026-12-17, Phase 14a: its sheet; twin pincer sweeps, scissor clamp, arc and 3-eyed probe)
  serpent_man: 2.5, // its spit, bite and bolt had 2.5 (2026-12-18, Phase 15a: its sheet; the brow's butt and the neck's weave are new jobs, at the same power)
  kn_yan_dweller: 4.1, // its sweep, step and chain of three had 4.1 (2026-12-18, Phase 15a: its sheet; the step is a link after the long cut, the thought and the command new jobs)
  ym_bhi: 3, // its slam and grab had 3 (2026-12-18, Phase 15a: its sheet; the bar, the throw and the tread are new jobs, at the same power)
  gyaa_yothn: 2.4, // its charge and bite had 2.4 (2026-12-18, Phase 15b: its sheet; the brow, the lean, the stamp and the alarm are new jobs, at the same power)
  beast_in_the_cave: 5.4, // its grab, bite and chain of three had 5.4 (2026-12-18, Phase 15b: its sheet; the palms' ring and the cry are new jobs, at the same power)
  child_of_yig: 0.9, // as its bite (2026-12-18, Phase 15b: the second swarm)
  formless_spawn: 3.3, // its burst, grab and spit had 3.3 (2026-12-18, Phase 15b: its sheet; the crest and the thread are new jobs, at the same power)
  flying_polyp: 3.7, // its wind_push, grab and tentacle_burst had 3.0 (2026-12-17, Phase 14b: its sheet; 5 circular toe-pad stomp, slicing squall and whistling cry)
  ghast: 5.3, // its bite, lunge and chain of three had 5.3 (2026-12-21, Phase 16a: its sheet; the forehooves, the cough and the kicked shard are new jobs, at the same power)
  zoog: 0.9, // its bite had 0.9 (2026-12-21, Phase 16a, decision 2: a full set at its current power; the weight is in being several)
  night_gaunt: 3, // its grab and dive had 3 (2026-12-21, Phase 16a: its sheet; the tickle, the tail, the knead, the dropped stone and the blank are new jobs)
  moon_beast: 2.8, // its tentacles and slam had 2.8 (2026-12-21, Phase 16a: its sheet; the cuff, the pole, the javelin and the flute are new jobs)
  man_of_leng: 5.4, // its sweep, lunge and chain of three had 5.4 (2026-12-21, Phase 16a: its sheet; the jab, the butt, the javelin and the brand are new jobs)
  cat_from_saturn: 2.2, // its bite and lunge had 2.2 (2026-12-21, Phase 16a: its sheet; the pin, the rakes, the yowl and the stare are new jobs)
  wamp: 0.9, // its bite had 0.9 (2026-12-21, Phase 16b, decision 2: a full set at its current power; the weight is in the pack)
  gnorri: 4.8, // its sweep, spit and chain of three had 4.8 (2026-12-21, Phase 16b: its sheet; the block set, the surge and the thrown stone are new jobs)
  being_of_ib: 4.7, // its bite, spit and chain of three had 4.7 (2026-12-21, Phase 16b: its sheet; the platter, the lurch and the mist are new jobs)
  gug: 4, // its slam, seize and sweep had 4 (2026-12-21, Phase 16b: its sheet; the standing stone and the grimace are new jobs)
  dhole: 3.2, // its bite, slam and spit had 3.2 (2026-12-21, Phase 16b: its sheet; the writhe and the tunnel are new jobs)
  shantak: 4, // its dive, bite and charge had 4 (2026-12-21, Phase 16b: its sheet; the buffet, the toss, the scream and the nitre are new jobs)
  venusian_man_lizard: 1.9, // its bolt and sweep had 1.9 (2026-12-22, Phase 18a: its sheet; the thrust, the tread and the laugh are new jobs)
  yekubian: 2.3, // its bolt, gaze and grab had 2.3 (2026-12-22, Phase 18a: its sheet; the rake and the topple with its tail are new jobs)
};

/**
 * A job of the old blows done now by a blow built on another (decided 2026-12-07, Phase 9, docs/CREATURE_REVIEWS.md §15): the priest's bolt,
 * which its tale does not give, is replaced by its rite, the sea rising under the feet (`great_mark`): the blow from afar on the body.
 */
export const DONE_BY: Readonly<Record<string, Readonly<Partial<Record<LibraryId, LibraryId>>>>> = {
  dagon_priest: { projectile: 'great_mark' },
  winged_hybrid: { grab: 'lunge' }, // (decided 2026-12-07, Phase 10, ¶24: nothing in its tale seizes; the flop, its whole weight let down on the prey, is its heavy blow)
  mi_go: { beam: 'roar' }, // (decided 2026-12-08, Phase 11, its sheet: nothing in its tale gives it a beam; its head's colours and its buzz are what it does from afar)
};

/**
 * A summons that is also heard (decided 2026-12-07, Phase 9, §15): the priest's lead charm is dropped "with the right kind o' prayers", and
 * the prayers take a little of the mind, so it is a blow from afar (data/foePace.ts `fromAfar`). The engine carries both on one blow
 * (data/attacks.ts `compileAttack`: its effect and its sanity); the library's summons takes none, so its toll is held to the roar's instead.
 */
export const HEARD: readonly AttackId[] = ['order_call'];
