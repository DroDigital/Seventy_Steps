/**
 * Every great adversary's motion, by the name of its model (docs/BOSS_MOTION.md; one file each, bosses/): what the life laid over its
 * clips (render/models/life) reads. A body with no entry has none, and plays its clips as they are.
 */

import { MOTION as ancient_ones } from './bosses/ancient_ones';
import { MOTION as azathoth } from './bosses/azathoth';
import { MOTION as black_man } from './bosses/black_man';
import { MOTION as bokrug } from './bosses/bokrug';
import { MOTION as brown_jenkin } from './bosses/brown_jenkin';
import { MOTION as charles_le_sorcier } from './bosses/charles_le_sorcier';
import { MOTION as colossus_pyramids } from './bosses/colossus_pyramids';
import { MOTION as colour_out_of_space } from './bosses/colour_out_of_space';
import { MOTION as cthulhu } from './bosses/cthulhu';
import { MOTION as curwen_pit_thing } from './bosses/curwen_pit_thing';
import { MOTION as daemon_pipers } from './bosses/daemon_pipers';
import { MOTION as dr_munoz } from './bosses/dr_munoz';
import { MOTION as dunwich_horror } from './bosses/dunwich_horror';
import { MOTION as edward_hutchinson } from './bosses/edward_hutchinson';
import { MOTION as ephraim_waite } from './bosses/ephraim_waite';
import { MOTION as father_dagon } from './bosses/father_dagon';
import { MOTION as flying_polyp } from './bosses/flying_polyp';
import { MOTION as flying_polyp_boss } from './bosses/flying_polyp_boss';
import { MOTION as ghatanothoa } from './bosses/ghatanothoa';
import { MOTION as great_ones } from './bosses/great_ones';
import { MOTION as hastur } from './bosses/hastur';
import { MOTION as haunter_of_the_dark } from './bosses/haunter_of_the_dark';
import { MOTION as high_priest } from './bosses/high_priest';
import { MOTION as high_priest_eldritch } from './bosses/high_priest_eldritch';
import { MOTION as hypnos } from './bosses/hypnos';
import { MOTION as joseph_curwen } from './bosses/joseph_curwen';
import { MOTION as keziah_mason } from './bosses/keziah_mason';
import { MOTION as lilith } from './bosses/lilith';
import { MOTION as martins_beach_horror } from './bosses/martins_beach_horror';
import { MOTION as medusa_gorgon } from './bosses/medusa_gorgon';
import { MOTION as mother_hydra } from './bosses/mother_hydra';
import { MOTION as nug } from './bosses/nug';
import { MOTION as nyarlathotep } from './bosses/nyarlathotep';
import { MOTION as nyarlathotep_eldritch } from './bosses/nyarlathotep_eldritch';
import { MOTION as other_gods } from './bosses/other_gods';
import { MOTION as rhan_tegoth } from './bosses/rhan_tegoth';
import { MOTION as shoggoth } from './bosses/shoggoth';
import { MOTION as shoggoth_boss } from './bosses/shoggoth_boss';
import { MOTION as shub_niggurath } from './bosses/shub_niggurath';
import { MOTION as shunned_house_entity } from './bosses/shunned_house_entity';
import { MOTION as simon_orne } from './bosses/simon_orne';
import { MOTION as terrible_old_man } from './bosses/terrible_old_man';
import { MOTION as the_hound } from './bosses/the_hound';
import { MOTION as the_outsider } from './bosses/the_outsider';
import { MOTION as the_unnamable } from './bosses/the_unnamable';
import { MOTION as tsathoggua } from './bosses/tsathoggua';
import { MOTION as umr_at_tawil } from './bosses/umr_at_tawil';
import { MOTION as whisperer } from './bosses/whisperer';
import { MOTION as whisperer_eldritch } from './bosses/whisperer_eldritch';
import { MOTION as wilbur_whateley } from './bosses/wilbur_whateley';
import { MOTION as yeb } from './bosses/yeb';
import { MOTION as yig } from './bosses/yig';
import { MOTION as yog_sothoth } from './bosses/yog_sothoth';
import { MOTION as zann_window_thing } from './bosses/zann_window_thing';
import { MOTION as zkauba } from './bosses/zkauba';
import { MOTION as zkauba_eldritch } from './bosses/zkauba_eldritch';
import type { Motion } from './motionTypes';

export const MOTIONS: Readonly<Record<string, Motion>> = {
  ancient_ones: ancient_ones,
  azathoth: azathoth,
  black_man: black_man,
  bokrug: bokrug,
  brown_jenkin: brown_jenkin,
  charles_le_sorcier: charles_le_sorcier,
  colossus_pyramids: colossus_pyramids,
  colour_out_of_space: colour_out_of_space,
  cthulhu: cthulhu,
  curwen_pit_thing: curwen_pit_thing,
  daemon_pipers: daemon_pipers,
  dr_munoz: dr_munoz,
  dunwich_horror: dunwich_horror,
  edward_hutchinson: edward_hutchinson,
  ephraim_waite: ephraim_waite,
  father_dagon: father_dagon,
  flying_polyp: flying_polyp,
  flying_polyp_boss: flying_polyp_boss,
  ghatanothoa: ghatanothoa,
  great_ones: great_ones,
  hastur: hastur,
  haunter_of_the_dark: haunter_of_the_dark,
  high_priest: high_priest,
  high_priest_eldritch: high_priest_eldritch,
  hypnos: hypnos,
  joseph_curwen: joseph_curwen,
  keziah_mason: keziah_mason,
  lilith: lilith,
  martins_beach_horror: martins_beach_horror,
  medusa_gorgon: medusa_gorgon,
  mother_hydra: mother_hydra,
  nug: nug,
  nyarlathotep: nyarlathotep,
  nyarlathotep_eldritch: nyarlathotep_eldritch,
  other_gods: other_gods,
  rhan_tegoth: rhan_tegoth,
  shoggoth: shoggoth,
  shoggoth_boss: shoggoth_boss,
  shub_niggurath: shub_niggurath,
  shunned_house_entity: shunned_house_entity,
  simon_orne: simon_orne,
  terrible_old_man: terrible_old_man,
  the_hound: the_hound,
  the_outsider: the_outsider,
  the_unnamable: the_unnamable,
  tsathoggua: tsathoggua,
  umr_at_tawil: umr_at_tawil,
  whisperer: whisperer,
  whisperer_eldritch: whisperer_eldritch,
  wilbur_whateley: wilbur_whateley,
  yeb: yeb,
  yig: yig,
  yog_sothoth: yog_sothoth,
  zann_window_thing: zann_window_thing,
  zkauba: zkauba,
  zkauba_eldritch: zkauba_eldritch,
};

export const motionOf = (model: string): Motion | undefined => MOTIONS[model];
