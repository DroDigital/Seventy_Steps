/** Allies (spec §4): non-hostile by default; they follow the player and fight what threatens them. */

import { st, tier } from './kit';

export const ALLIES = tier('ally', [
  {
    id: 'nodens', name: 'Nodens', source: 'The Strange High House in the Mist', regions: ['dreamlands', 'providence'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'bone', scale: 3.2, eyes: 2, gear: ['beard'], body: [0.9, 0.3] }, model: { asset: 'nodens', approved: true }, // (2026-12-24, Phase 21a: 0.96 m round, the shell he rides in; 0.58 as the painted man on foot)
    behavior: { archetype: 'ally', attacks: ['nodens_hand', 'nodens_palm', 'nodens_dolphins', 'nodens_ribbons', 'nodens_bellow', 'nodens_thunder'] }, // his own blows (2026-12-24, Phase 21a: data/allyMoves.ts)
    stats: st(6000, 1000, 70, 3, 0, 0), drops: { echoes: 0 }, insightOnSight: 2,
  },
  {
    id: 'tritons', name: "Tritons of Nodens' Court", source: 'The Strange High House in the Mist', regions: ['providence'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'sea', scale: 2.2, eyes: 2 }, model: { asset: 'tritons', approved: true },
    behavior: { archetype: 'ally', params: { hover: 0.25 }, attacks: ['triton_fluke', 'triton_conch', 'triton_sport', 'triton_dart', 'triton_blast', 'triton_tune'] }, // his own blows (2026-12-24, Phase 21a: data/allyMoves.ts)
    stats: st(400, 60, 22, 3.6, 0, 0), drops: { echoes: 0 }, insightOnSight: 0,
  },
  {
    id: 'cats_of_ulthar', name: 'Cats of Ulthar', source: 'The Cats of Ulthar', regions: ['dreamlands'], canonLooks: true, voice: 'meow',
    sprite: { silhouette: 'quadruped', palette: 'sand', scale: 1, eyes: 2 }, model: { asset: 'cats_of_ulthar', approved: true },
    behavior: { archetype: 'ally', params: { range: [0, 1.4] }, attacks: ['ulthar_bite', 'ulthar_throat', 'ulthar_cuff', 'ulthar_spring', 'ulthar_leap', 'ulthar_clan'] }, // his own blows (2026-12-24, Phase 21b: data/allyMoves.ts)
    stats: st(300, 20, 14, 5.5, 0, 0), drops: { echoes: 0 }, insightOnSight: 0,
  },
  {
    id: 'pickman', name: 'Richard Upton Pickman', source: "Pickman's Model", regions: ['dreamlands', 'providence'], canonLooks: true, voice: 'meep',
    sprite: { silhouette: 'hunched', palette: 'mold', scale: 2.2, eyes: 2 }, model: { asset: 'pickman', approved: true, over: 0.08 },
    behavior: { archetype: 'ally', attacks: ['pickman_butt', 'pickman_lever', 'pickman_gnaw', 'pickman_thrust', 'pickman_javelin', 'pickman_meep'] }, // his own blows (2026-12-24, Phase 21b: data/allyMoves.ts)
    stats: st(900, 80, 26, 4, 0, 0), drops: { echoes: 0 }, insightOnSight: 1,
  },
  {
    id: 'nasht_kaman_thah', name: 'Nasht & Kaman-Thah', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands', 'slumber_stairs'], canonLooks: true,
    sprite: { silhouette: 'robed', palette: 'bone', scale: 2.4, eyes: 2, gear: ['cowl'] }, model: { asset: 'nasht_kaman_thah', approved: true },
    behavior: { archetype: 'ally', params: { range: [5, 10] }, attacks: ['nasht_flame', 'nasht_pillar', 'nasht_ward', 'nasht_palms', 'nasht_step'] }, // their own blows (2026-12-24, Phase 21c: data/allyMoves.ts)
    stats: st(1200, 120, 26, 2.6, 0, 0), drops: { echoes: 0 }, insightOnSight: 1,
  },
  {
    id: 'algol_light_being', name: 'The Brother of Light', source: 'Beyond the Wall of Sleep', regions: ['hub'], canonLooks: false,
    sprite: { silhouette: 'orb', palette: 'bone', scale: 2.6, eyes: 0, glow: 'green' }, model: { asset: 'algol_light_being', approved: true }, // a luminous thing of no human shape, white: light and its trailing strands (docs/creature_models/algol_light_being.md)
    behavior: { archetype: 'ally', params: { range: [4, 9], hover: 1.5 }, attacks: ['brother_burning'] }, // (2026-12-06: its thrown bolt cut, its share to the beam, its own: data/bossMovesFirst.ts)
    stats: st(2000, 1000, 50, 4, 0, 0), drops: { echoes: 0 }, insightOnSight: 2,
  },
  {
    id: 'yithian_archivist', name: 'Yithian Archivist', source: 'The Shadow out of Time', regions: ['pnakotus'], canonLooks: true,
    sprite: { silhouette: 'cone', palette: 'bone', scale: 3.4, eyes: 3 }, model: { asset: 'yithian_archivist', approved: true },
    behavior: { archetype: 'ally', params: { range: [4, 9] }, attacks: ['archive_thought', 'archive_nip', 'archive_case', 'archive_clack', 'archive_reach'] }, // his own blows (2026-12-24, Phase 21d: data/allyMoves.ts)
    stats: st(700, 90, 24, 2.6, 0, 0), drops: { echoes: 0 }, insightOnSight: 1,
  },
]);
