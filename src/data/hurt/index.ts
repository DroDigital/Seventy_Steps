/** Every creature model's baked hurt shape, by its file's name. Written by tools/creatures/hurt_bake.mjs: do not edit. */
import type { HurtData } from './shape';
import s_algol_light_being from './shapes/algol_light_being';
import s_being_from_beyond from './shapes/being_from_beyond';
import s_black_man from './shapes/black_man';
import s_brown_jenkin from './shapes/brown_jenkin';
import s_charles_le_sorcier from './shapes/charles_le_sorcier';
import s_colour_out_of_space from './shapes/colour_out_of_space';
import s_cthulhu_cultist from './shapes/cthulhu_cultist';
import s_dagon_priest from './shapes/dagon_priest';
import s_deep_one from './shapes/deep_one';
import s_dr_munoz from './shapes/dr_munoz';
import s_ephraim_waite from './shapes/ephraim_waite';
import s_exham_troglodyte from './shapes/exham_troglodyte';
import s_father_dagon from './shapes/father_dagon';
import s_ghoul from './shapes/ghoul';
import s_innsmouth_hybrid from './shapes/innsmouth_hybrid';
import s_keziah_mason from './shapes/keziah_mason';
import s_martins_beach_horror from './shapes/martins_beach_horror';
import s_moon_bog_wraith from './shapes/moon_bog_wraith';
import s_mother_hydra from './shapes/mother_hydra';
import s_rat_swarm from './shapes/rat_swarm';
import s_reanimated_corpse from './shapes/reanimated_corpse';
import s_the_hound from './shapes/the_hound';
import s_the_outsider from './shapes/the_outsider';
import s_the_unnamable from './shapes/the_unnamable';
import s_voice_in_the_tomb from './shapes/voice_in_the_tomb';

export const HURT_DATA: Readonly<Record<string, HurtData>> = { algol_light_being: s_algol_light_being, being_from_beyond: s_being_from_beyond, black_man: s_black_man, brown_jenkin: s_brown_jenkin, charles_le_sorcier: s_charles_le_sorcier, colour_out_of_space: s_colour_out_of_space, cthulhu_cultist: s_cthulhu_cultist, dagon_priest: s_dagon_priest, deep_one: s_deep_one, dr_munoz: s_dr_munoz, ephraim_waite: s_ephraim_waite, exham_troglodyte: s_exham_troglodyte, father_dagon: s_father_dagon, ghoul: s_ghoul, innsmouth_hybrid: s_innsmouth_hybrid, keziah_mason: s_keziah_mason, martins_beach_horror: s_martins_beach_horror, moon_bog_wraith: s_moon_bog_wraith, mother_hydra: s_mother_hydra, rat_swarm: s_rat_swarm, reanimated_corpse: s_reanimated_corpse, the_hound: s_the_hound, the_outsider: s_the_outsider, the_unnamable: s_the_unnamable, voice_in_the_tomb: s_voice_in_the_tomb };
