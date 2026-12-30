/**
 * Castle Ferenczy, where Edward Hutchinson of Salem-Village sat as the Baron ("The Case of Charles Dexter Ward"; round 71's keep on the road, rebuilt 2026-11-28 toward the tale). What the text says and what stands for it:
 * "the castle was on a crag in the dark wooded mountains, and the region was so shunned by the country folk": the donjon (Bl4ckGh0st's black castle, pack 25) is lifted a house's height on a rock revetted with masonry at the
 *   back of the ward, a broad stair climbing to it, a tall watch tower with a pointed roof behind it carrying the rod; crags and crooked pines stand against the curtain all round, and two peaks rise behind the donjon;
 * Hutchinson's letter of 7 March 1928, "Must digg deeper and have less Hearde": the dig in the ward's right side, a shaft's head under a derrick, spoil with the shovels left in it, the roofless stair-house of the vaults;
 * "M. got me ye Sarcophagus of ye Five Sphinxes from ye Acropolis": a stone sarcophagus by the gate with the cart and the crates it came in (the five sphinxes are not carved: no model has them);
 * the salts ("Saltes") in their two kinds of leaden jar, the tall lekythos of the "Custodes" and the Phaleron jug of the "Materia", ranked under a pentice along the left wall; the well-heads of what was kept below;
 * "lights seen from his windows not always of the same colour" (of his house at Salem-Village): the laboratory against the back wall, its glazed bays lit violet from within, its furnace's chimney smoking;
 * the vat, the blowers and the ring of pipe before it are the round's own (web parts), kept as the furnace's plant. The curtain, the gatehouse with its portcullis and the two rods that draw the lightning are round 67's, the
 * game's own; no text has them. The fight is in the ward; nothing solid stands in it. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';

const TOWER = 1.9; // the gate towers' scale: the opening between them is the gate's
const CRAG = 11; // metres the donjon stands over the ward, on its rock
const KEEP = { top: 18, base: 12.26, deep: 18.8, tower: 3.6 }; // the castle's height (the pack's body is 12.26 m high and 18.8 m deep, sized to the keep's width), and the watch tower's middle from the corner
const ROCK: Put = { tint: [0.34, 0.34, 0.36], keep: 0.1, dye: { wood: [0.3, 0.3, 0.32] } }; // (the nature kit's crag is drawn as bark: dyed to rock)
const IRON: Put = { tint: [0.2, 0.2, 0.22], keep: 0.25 };

// the crags against the curtain, outside it: [a, c, model, scale] (a + G for those before the front wall)
const CRAGS: readonly (readonly [number, number, 'rocks_tall' | 'rock_tall', number])[] = [
  [20, 47, 'rocks_tall', 2.4], [0, 48, 'rock_tall', 3], [-20, 47, 'rocks_tall', 2.8], [-38, 48, 'rock_tall', 3.4],
  [22, -47, 'rock_tall', 2.8], [2, -49, 'rocks_tall', 2.6], [-18, -48, 'rock_tall', 3.2], [-37, -49, 'rocks_tall', 3], [10, -56, 'rock_tall', 3.6], [-25, -57, 'rocks_tall', 3],
  [-47, 21, 'rock_tall', 3.6], [-47, -21, 'rock_tall', 3.8], [-60, 10, 'rocks_tall', 3.2], [-61, -9, 'rocks_tall', 3.4], [-52, 30, 'rocks_tall', 3], [-52, -31, 'rocks_tall', 3],
];
// the mountain conifers about the crags: [a, c, height, form] — grounded to the terrain (no floating y offsets)
const PINES: readonly (readonly [number, number, number, string])[] = [
  [30, 46, 12.5, 'spruce'], [12, 50, 14.5, 'hemlock'], [-8, 47, 11.5, 'fir'], [-28, 50, 15, 'spruce'], [-44, 52, 13, 'windswept'], [-10, 53, 13.5, 'hemlock'],
  [28, -47, 13.5, 'spruce'], [12, -52, 12, 'fir'], [-6, -50, 15, 'hemlock'], [-10, -57, 12.5, 'spruce'], [-28, -52, 13.5, 'fir'], [-30, -58, 15.5, 'spruce'], [-46, -54, 12.5, 'windswept'], [4, -58, 14, 'hemlock'],
  [-58, 20, 13.5, 'spruce'], [-57, -22, 14.5, 'hemlock'], [-64, 3, 12, 'snag'], [-63, -15, 13, 'windswept'],
];

export const hutchinson: PlaceFn = (c: Court, h: House) => {
  const b = h.bailey!;
  const k = b.keep!;
  const [G, S, B] = [c.R + b.ahead, c.R + b.side, c.R + b.behind];
  const stone: Put = { tint: h.tint, keep: 0.1 };
  const wall: Put = { ...stone, stretch: [1, 1, 1.5], height: 7.5 };
  const gx = h.gate.width / 2 + 2.2 * TOWER - HOUSE.lap; // the gate towers' middles
  const half = k.width / 2;
  const [kf, kb] = [-B, -B - k.depth];

  // the curtain: the front either side of the gate, the sides, and the back to the donjon's rock on either hand
  c.run('cs_wall', [G, -(gx + 3)], [G, -S], wall);
  c.run('cs_wall', [G, gx + 3], [G, S], wall);
  c.run('cs_wall', [G, S], [-B, S], wall);
  c.run('cs_wall', [G, -S], [-B, -S], wall);
  c.run('cs_wall', [-B, S], [-B, half - 0.5], wall);
  c.run('cs_wall', [-B, -S], [-B, -half + 0.5], wall);
  for (const [a, cc] of [[G, S], [G, -S], [-B, S], [-B, -S]] as const) c.add('cs_tower_corner', a, cc, { ...stone, s: 1.8, face: 'front' });
  for (const side of [-1, 1]) {
    for (let a = G - 22; a > -B + 12; a -= 22) c.add('cs_tower', a, side * S, { ...stone, s: 1.5, face: 'front' });
    c.add('cs_tower', G, side * (S / 2 + 4), { ...stone, s: 1.5, face: 'front' });
  }

  // the gatehouse: two great towers lit at their tops, a span of wall above the gate, a rod on it, and the portcullis between (the gate's own)
  const span = 6.9;
  for (const side of [-1, 1]) {
    c.add('cs_tower', G, side * gx, { ...stone, s: TOWER, face: 'front' });
    c.add('px_brazier', G, side * gx, { ...IRON, y: 5.3 * TOWER, s: 2.5, lit: 'fire', walk: true }); // on its leads, burning over the merlons (2026-12-22: the fire hung in the air between them)
  }
  c.run('cs_wall', [G, -gx + 1.5], [G, gx - 1.5], { ...stone, stretch: [1, 1, 1.5], height: 4.6, y: span, lap: 0.8 });
  const rodFoot = span + 4.6 - 1.5; // (2026-12-22: on the wall's walk, between its merlons: it stood at their height, over it)
  c.add('px_rod', G, 0, { y: rodFoot, height: 9 });
  const rods: V3[] = [{ ...c.put(G, 0), y: c.s.y + rodFoot + 9 }];

  // the crag: the donjon's rock, faced with masonry on its four sides to the donjon's foot (so nothing walks under it), a tower at each of its corners on the ward, rock showing at its feet
  const face: Put = { ...stone, stretch: [1, 1, 1.5], height: CRAG + 0.5 };
  c.run('cs_wall', [kf, half], [kf, -half], face);
  c.run('cs_wall', [kb, half], [kb, -half], face);
  for (const side of [-1, 1]) {
    c.run('cs_wall', [kf, side * half], [kb, side * half], face);
    c.add('cs_tower', kf, side * half, { ...stone, s: 2.05, face: 'front' });
    c.add('rock_tall', kf + 3.4, side * (half + 5.4), { ...ROCK, s: 1.5, turn: side * 40 });
    c.add('rocks_tall', kf + 3, side * (half - 6.4), { ...ROCK, s: 1.25, turn: side * 70 });
  }

  c.add('hx_mountain', (kf + kb) / 2, 0, { ...ROCK, face: 'front', stretch: [(half - 0.6) / 4, (CRAG - 0.5) / 8.691, (k.depth / 2 - 0.6) / 4.619] }); // the rock itself, within its facing: the crag is no hollow a body could be shut in (tests/enclosedAudit.test.ts)
  // the donjon on it: the black castle of the pack, its long front on the ward, and behind its corner the watch tower with the rod (the taller of the two)
  c.add('hc_castle', (kf + kb) / 2, 0, { tint: h.tint, keep: 0.3, face: 'front', y: CRAG, stretch: [1, KEEP.top / KEEP.base, k.depth / KEEP.deep] });
  const [ta, tc, ts] = [kb + KEEP.tower, half - KEEP.tower, 2.6];
  const tall = 12.31 * ts + CRAG + 8; // the watch tower's point: it rises out of the donjon's back corner
  c.add('cs_temple_tower', ta, tc, { ...stone, keep: 0.2, s: ts, y: CRAG + 8, face: 'front' });
  c.add('px_rod', ta, tc, { y: tall - 0.2, height: 9 });
  // the donjon's windows on the ward, lit "not always of the same colour" (high on its face: no collider): one in its middle block and one in
  // each recessed face beside it, each set on the face as the pack's castle has it (its middle 8.99 m and its sides 4.52 m before its middle)
  const depthS = k.depth / KEEP.deep;
  for (const [mz, cc] of [[8.99, 0], [4.52, -6.5], [4.52, 6.5]] as const) c.built('hut_window', (kf + kb) / 2 + mz * depthS + 0.04, cc, { face: 'front', y: CRAG + 7.5, s: 1.3 });
  rods.push({ ...c.put(ta, tc), y: c.s.y + tall - 0.2 + 9 });

  // the stair up the rock to the donjon's door (a block within it: a body does not walk into its steps), a brazier either side of its foot
  const rise = (CRAG + 0.4) / 5.1; // the stair's scale: its top at the rock's
  c.add('dg_stairs_wide', kf + 1.5 + 2 * rise, 0, { ...stone, face: 'front', s: rise });
  c.add('tp_wall_mid', kf + 1.5 + 2 * rise - 0.6, 0, { ...stone, face: 'front', stretch: [(7 * rise - 1.2) / 2.4, 1 / 2.4, (4 * rise - 1.2) / 0.48] });
  for (const side of [-1, 1]) c.add('px_brazier', kf + 1.5 + 4 * rise + 1.6, side * (3.5 * rise + 1.6), { ...IRON, s: 1.6, lit: 'fire', round: true });

  // the laboratory against the back wall at the donjon's left: a hall of glazed bays on the ward, a plank deck for a roof with a skylight, a hearth, and the furnace's chimney
  const [lf, lb, l0, l1] = [-B + 9.5, -B + 1.5, 21, 37];
  const labwall: Put = { ...stone, keep: 0.25 };
  const [mid, door] = [(l0 + l1) / 2, 1.9]; // (the door piece is stretched 1.9 times: its opening is 1.9 m wide and the wall either side meets the windows, so a body goes through with room to spare, never shut in)
  c.run('fh_wall_winl', [lf, l0], [lf, mid - door], { ...labwall, stretch: [1, 1, 1.1] });
  c.run('fh_wall_winl', [lf, mid + door], [lf, l1], { ...labwall, stretch: [1, 1, 1.1] });
  for (const cc of [l0, l1]) c.run('fh_wall', [lf, cc], [lb, cc], { ...labwall });
  c.add('fh_wall_door', lf, mid, { ...labwall, face: 'front', stretch: [door, 1, 1] });
  c.run('fh_floor', [lf + 0.4, l0 - 0.4], [lf + 0.4, l1 + 0.4], { y: 3.5, stretch: [1, 1, 10], length: 2, jitter: 0, walk: true, face: 'front' });
  for (let cc = l0 + 2; cc < l1 - 1; cc += 4.5) c.add('fh_pane', lf - 3, cc, { y: 3.55, s: 1.6, face: 'front', walk: true });
  c.add('fh_hearth', lb + 0.4, 33, { face: 'front', tint: h.tint, height: 3 });
  c.add('px_chimney', lb + 1.6, 33, { height: 15 });
  for (const [a, cc] of [[lf - 1.4, 22.8], [lf - 1.4, 35.2], [lb + 2.4, 28.6]] as const) c.built('hut_lamp', a, cc, { face: 'front' }); // lights not always of the same colour
  c.add('fh_table', lf - 3.2, 25, { face: 'front', s: 1.4 });
  c.add('fh_table', lf - 3.2, 31.5, { face: 'front', s: 1.4, turn: 90 });
  c.add('fh_shelf', lb + 0.5, 24.5, { face: 'front', s: 1.3 });
  c.add('fh_stove', lb + 0.8, 27.5, { face: 'front', s: 1.1 });
  // the furnace's plant before it (web parts, docs/WEB_PARTS.md): a blower either side of the door, a ring of pipe, the vat
  for (const [a, cc, id, yaw] of [[lf + 3, 23.6, 'wk_generator', 0.1], [lf + 3, 34.6, 'wk_generator', -0.1], [lf + 4.4, 27, 'wk_pipe_ring', 0], [lf + 9.5, 33.5, 'wk_tank', 0.4]] as const) c.add(id, a, cc, { ...IRON, yaw });

  // the salts, under a pentice along the left wall: the tall jars of the Custodes behind, the jugs of the Materia before them, a table between the ranks' halves
  const [p0, p1] = [-15, 15];
  for (let a = p0; a <= p1; a += 5) c.add('fh_post', a, S - 5.6, { stretch: [1.4, 1.3, 1.4] });
  c.run('fh_floor', [p0 - 0.6, S - 3.6], [p1 + 0.6, S - 3.6], { y: 3.2, stretch: [1, 1.4, 4.6], length: 2, walk: true });
  for (const [i, a] of [-12.2, -6.4, 6.4, 12.2].entries()) c.built('orn_rack', a, S - 2.2, { face: 'right', v: i % 2, s: 1.05 }); // the shelves of the Salts against the wall, 'Custodes' and 'Materia' by turns
  for (const [a, cc] of [[-9.4, S - 4.6], [9.2, S - 4.4]] as const) c.add('urn', a, cc, { tint: [0.3, 0.31, 0.34], keep: 0.2, s: 1.3, whole: true }); // a great jar of lead too tall for the shelves
  c.add('fh_table', 0, S - 3.4, { face: 'left', s: 1.4 });

  // the dig, on the right: the roofless stair-house of the vaults, a shaft's head under its derrick, the spoil with the shovels in it, and the head of an older well
  c.add('wk_crypt', -29, -(S - 8.6), { ...stone, keep: 0.2, s: 1.25, face: 'left' });
  c.built('hut_wheel', -11, -(S - 6.6) + 3.9, { face: 'front' }); // the treadwheel over the shaft, its jib out over the shaft's head, turning of itself
  c.add('px_derrick', -11, -(S - 3.2), { ...IRON, s: 1.05, face: 'left' });
  for (const [a, cc, s] of [[-7, -29.5, 2.4], [-15.5, -29, 2], [-19, -33.6, 2.8], [-5.5, -34.5, 1.8]] as const) c.add('shovel_dirt', a, cc, { s, turn: a * 37, keep: 0.5 });
  c.add('px_well', 6, -(S - 5.4), { ...stone, keep: 0.4, s: 1.3, round: true });

  // the sarcophagus, as it came in at the gate: the stone chest set down off its cart, the crates it was packed in
  c.built('hut_sarc', 27, -27, { turn: 24 }); // the Sarcophagus of the Five Sphinxes, its lid slid aside
  c.add('rn_cart', 31, -32, { yaw: c.yawAt(c.put(31, -32), 'front') + 0.5, s: 1.25 });
  for (const [a, cc, t] of [[24.5, -31.5, 10], [26, -33.6, 55], [23.2, -27.8, 80]] as const) c.add('crate', a, cc, { s: 1.3, turn: t });

  // the furnace's stores at the gate's left: logs, casks; and the one tree of the ward, dead
  for (const [a, cc, y] of [[27, 33.4, 0], [27, 31.2, 0], [27, 32.3, 1.25]] as const) c.add('nt_log', a, cc, { s: 0.9, face: 'front', y });
  for (const [a, cc] of [[22.6, 34.6], [21.2, 33.2], [22.4, 32.2]] as const) c.add('rn_barrel', a, cc, { jitter: 0.2, s: 1.3 });
  c.flora('tree', 34, 33.5, { form: 'dead', h: 8.5, turn: 30 });

  // the way from the gate is lit; the Baron's colours on the gatehouse
  for (const a of [G - 4, G - 12]) for (const side of [-1, 1]) c.add('rn_torch', a, side * 7, { s: 2.2, lit: 'fire', jitter: 0.2 });
  for (const side of [-1, 1]) c.add('rn_flag', G + 0.6, side * (gx + 2.4), { y: 5.5, s: 2.4, face: 'front', dye: { cloth: [0.34, 0.1, 0.1] }, walk: true });

  // the mountain: crags against the curtain and before the front wall either side of the road, pines among them, and two peaks behind the donjon
  for (const [a, cc, id, s] of CRAGS) c.add(id, a, cc, { ...ROCK, s, turn: (a * 31 + cc * 17) % 360 });
  for (const side of [-1, 1]) {
    for (const [a, cc, id, s] of [[G + 6, 20, 'rocks_tall', 2.6], [G + 9, 31, 'rock_tall', 2.8], [G + 3, 45, 'rock_tall', 3.2]] as const) c.add(id, a, side * cc, { ...ROCK, s, turn: side * (a + cc) * 23 });
    for (const [a, cc, ht, form] of [[G + 5, 25, 12.2, 'spruce'], [G + 11, 36, 14.2, 'hemlock'], [G + 4, 39, 11.4, 'fir'], [G + 12, 23, 10.8, 'windswept']] as const) c.flora('pine', a, side * cc, { form, h: ht + (side > 0 ? 1.1 : 0), y: -0.15, turn: a * 53 });
  }
  for (const [a, cc, ht, form] of PINES) c.flora('pine', a, cc, { form, h: ht, y: -0.15, turn: (a * 41 + cc * 7) % 360 });
  // (a peak is the hexagon kit's mountain drawn out: the tile it stands on, 1.6 m of its 8.7, is sunk out of sight; its box stays behind the curtain)
  // (2026-11-29: to either hand of the donjon, none straight behind it: the realm ends twenty metres past them, and a peak there stood over the sea)
  for (const [a, cc, [w, hh, d], turn] of [[-57, -34, [3.4, 9, 3], 0], [-57, 34, [3.3, 6.4, 2.6], 180], [-58, -15, [2.1, 5.6, 2.2], 0], [-58, 15, [2.1, 4.8, 2.2], 180]] as const) c.add('hx_mountain', a, cc, { ...ROCK, tint: [0.27, 0.28, 0.31], stretch: [w, hh, d], y: -1.6 * hh - 1, face: 'front', turn });

  // what comes off it: the furnace's smoke, the light behind the glass, the light that clings to the rods, and cloud drawn across the rock
  c.emit({ at: [lb + 1.6, 33], y: [15, 15.4], r: 0.5, rate: 4, life: [4, 6], size: [0.9, 1.5], grow: 2.6, colour: [0.36, 0.38, 0.34], alpha: 0.32, rise: 1.0, drift: 0.2, flow: { x: 0.3, z: 0.1 }, shape: 'wisp', reach: 90 });
  c.emit({ at: [lf - 1, l0 + 2], to: [lf - 1, l1 - 2], y: [0.8, 2.6], rate: 2.4, life: [2.5, 4], size: [0.12, 0.2], grow: 1.2, colour: [0.66, 0.5, 0.95], alpha: 0.7, rise: 0.15, drift: 0.12, shape: 'spark', glow: true, reach: 60 });
  for (const [a, cc, y] of [[G, 0, span + 13.4], [ta, tc, tall + 8.9]] as const) c.emit({ at: [a, cc], y: [y, y + 0.3], r: 0.2, rate: 5, life: [0.6, 1.2], size: [0.15, 0.3], grow: 0.4, colour: [0.7, 0.8, 1], alpha: 0.9, drift: 0.9, shape: 'spark', glow: true, reach: 120 });
  c.emit({ at: [kb - 4, -half - 12], to: [kb - 4, half + 12], y: [CRAG - 2, CRAG + 9], r: 4, rate: 3, life: [6, 10], size: [4, 7], grow: 1.6, colour: [0.5, 0.52, 0.58], alpha: 0.2, rise: 0.1, drift: 0.3, flow: { x: 0.5, z: 0.1 }, shape: 'wisp', reach: 140 });

  const outline: [number, number][] = [[G, -S], [G, S], [-B, S], [-B, half], [kb, half], [kb, -half], [-B, -half], [-B, -S]];
  return { outline, ahead: G, outer: 12, rods, fogHeight: 5 };
};
