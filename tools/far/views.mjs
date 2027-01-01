/** Where the horizon and the sea are photographed from (tools/horizon_shots.mjs, tools/far_studio.mjs). */

/** A shot: where it is taken from, in metres from the realm's south-west corner (`h` over the ground or the sea there), and the bearing looked along (degrees: 0 north, 90 east) and how far up. */
export const SHOTS = [
  { name: 'hub_south', realm: 'hub', from: [250, -14], look: 180, up: 4 },
  { name: 'hub_northeast', realm: 'hub', from: [330, 330], look: 27, up: 9 },
  { name: 'arkham_west', realm: 'arkham', from: [-14, 260], look: 296, up: 9 },
  { name: 'dunwich_north', realm: 'dunwich', from: [250, 500], look: 0, up: 5 },
  { name: 'innsmouth_east', realm: 'innsmouth', from: [524, 200], look: 88, up: 5 },
  { name: 'innsmouth_titan', realm: 'innsmouth', from: [524, 330], look: 82, up: 10 },
  { name: 'providence_east', realm: 'providence', from: [522, 250], look: 80, up: 4 },
  { name: 'vermont_north', realm: 'vermont', from: [260, 516], look: 0, up: 6 },
  { name: 'mountains_north', realm: 'mountains', from: [250, 480], look: 0, up: 12 },
  { name: 'mountains_northeast', realm: 'mountains', from: [400, 400], look: 45, up: 12 },
  { name: 'pnakotus_north', realm: 'pnakotus', from: [300, 500], look: 40, up: 6 },
  { name: 'kn_yan_north', realm: 'kn_yan', from: [300, 500], look: 0, up: 6 },
  { name: 'dream_east', realm: 'dreamlands', from: [1036, 400], look: 90, up: 6 },
  { name: 'dream_north', realm: 'dreamlands', from: [520, 1034], look: 0, up: 14 },
  { name: 'dream_west', realm: 'dreamlands', from: [-14, 500], look: 270, up: 8 },
  { name: 'rlyeh_north', realm: 'rlyeh', from: [330, 520], look: 0, up: 10 },
  { name: 'rlyeh_west', realm: 'rlyeh', from: [-14, 400], look: 290, up: 7 },
  { name: 'yuggoth_north', realm: 'yuggoth', from: [300, 500], look: 0, up: 9 },
  { name: 'beyond_north', realm: 'beyond', from: [400, 500], look: 0, up: 8 },
  { name: 'cloud_north', realm: 'cloud_summit', from: [260, 480], look: 0, up: 10 },
  { name: 'wood_north', realm: 'black_wood', from: [250, 500], look: 0, up: 6 },
  { name: 'lattice_north', realm: 'pale_lattice', from: [260, 500], look: 0, up: 9 },
  { name: 'piping_north', realm: 'piping_dark', from: [240, 500], look: 0, up: 9 },
  { name: 'spheres_north', realm: 'spheres', from: [250, 500], look: 0, up: 8 },
];
