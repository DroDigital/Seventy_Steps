/**
 * What of its own blow a creature carries through a cut (2026-12-29, asked: "open-world encounters excessively simple and not cautious enough for a
 * souls-like"; docs/REBALANCE.md, "The land's rebalance"). Whoever only struck and struck felled a lone creature before it had raised a hand twice: a
 * light blow that broke its poise took the swing out of it at any frame. Now the last frames of its wind-up are its own. A light blow there hurts it
 * and wears its poise as ever, but it reels only at the next one after its own has fallen; a heavy blow, a critical one, a shot, a flask and a parry
 * stop it as they always did. The sign is the wind-up itself: arms already coming round are not to be traded with.
 *
 * Frames before its blow lands, by creature, from what its tale says it can bear: the dead feel nothing, a beast in its rage very little, and a
 * worshipper is a man. One not named here gives way as before (vermin, and what is soft as jelly). Data only.
 */

export const NERVE: Readonly<Record<string, number>> = {
  reanimated_corpse: 16, // it "had to be subdued" by six bullets
  ym_bhi: 20, // the dead of Tsath, headless some of them, at work still
  hybrid_mummy: 20, // the dead of Khephren
  gnoph_keh: 20, // six-limbed, hairy, and no man's match
  moon_beast: 18, // great blubbery masses
  gyaa_yothn: 18,
  ghast: 14, // they tear a gug between them, hurt or no
  martense_degenerate: 14, // the cannibal devils, mad with it
  beast_in_the_cave: 14,
  deep_one: 14, // they never die unless killed by violence
  venusian_man_lizard: 12,
  nameless_city_reptile: 12,
  kn_yan_dweller: 12,
  serpent_man: 10,
  night_gaunt: 10, // rubbery, and without a face to wince
  winged_hybrid: 10,
  ghoul: 10,
  dagon_priest: 10,
  man_of_leng: 8,
  gnorri: 8,
  cthulhu_cultist: 8,
  innsmouth_hybrid: 8,
  exham_troglodyte: 6,
  // The greater ones: a cane does not turn a body of that mass once it is moving.
  mi_go: 16,
  elder_thing: 22,
  yithian: 16,
  yekubian: 20,
  formless_spawn: 24,
  shantak: 22,
  thousand_young: 24,
  flying_polyp: 24,
  shoggoth: 30,
  star_spawn: 30,
  gug: 30,
  dhole: 30,
};
