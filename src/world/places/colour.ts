/**
 * The Gardner place on the blasted heath, in the valley that is to be the reservoir ("The Colour Out of Space"; round 71, laid again 2026-11-28:
 * packs 01, 04, 05, 09, 19 and 31, Kenney's kits; docs/BOSS_PLACES.md). The text's own: the well in the front yard, which is the fight's own well at
 * its heart, and beside it the ragged pit where the stone from the sky bedded itself and shrank away; the house, low and two-storeyed with
 * small-paned windows and a brick chimney, here with its roof gone to rafters and one end fallen; the great barn; the "wooden sheds and bee-hives
 * near the stone wall on the west"; the orchard, whose trees went grey and brittle and whose boughs strained skyward tipped with a fire of no
 * earthly colour, as did the ridgepoles of house, barn and sheds; the stock that fell to pieces; the wagon; the dead trunks that "stood or lay
 * rotting at the rim"; and over it all "a fine grey dust or ash". Designed from its hints: the kitchen garden, the lane's rails, the woodpile, and a
 * trough's well in the barnyard (the tale has the one well; no sweep can stand at it, in the fight's ring). The dam, bank, sluice and spillway are
 * the basin's own (enclosureBasin.ts). Nothing here is lit: the only light is the Colour's. Pure: no Three.js.
 */

import type { ExtraFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';

const ASH: Put = { tint: [0.6, 0.6, 0.63], keep: 0.22 };
const WOOD: Put = { tint: [0.52, 0.5, 0.5], keep: 0.3 };
const BRITTLE: Put = { tint: [0.56, 0.55, 0.57], keep: 0.25 };
const ASH_FLORA = [0.54, 0.53, 0.55] as const;
const COLOUR = { colour: [0.9, 0.35, 0.8], alpha: 0.7, shape: 'spark', glow: true } as const;
const TREES = ['dead', 'blasted', 'dead', 'dead', 'blasted', 'dead', 'blasted'] as const;

/** The farmhouse, its back wall at `rear`: two low storeys, the left end and its gable standing, the right end down, rafters over the part that stands. Returns its eaves' height. */
function farmhouse(c: Court, rear: number, front: number, half: number): number {
  const [low, top, mid] = [3.2, 5.8, (rear + front) / 2];
  const lower: Put = { ...WOOD, height: low, stretch: [1, 1, 1.2] };
  const upper: Put = { ...WOOD, height: top - low, y: low, stretch: [1, 1, 1.1] };
  c.run('fh_wall', [rear, -half], [rear, half], lower);
  c.run('fh_wall_win', [rear, -1.6], [rear, half], upper);
  c.run('fh_wall', [rear, half], [front, half], lower); // the left end, whole, with its gable
  c.run('fh_wall_win', [rear, half], [front, half], upper);
  c.add('fh_roof_c', mid, half, { ...WOOD, face: 'left', length: front - rear + 0.5, height: 2.3, y: top, stretch: [1, 1, 1.6] });
  c.run('fh_wall', [rear, -half], [front, -half], { ...lower, to: 0.45 }); // the right end: half of it stands, a stretch is broken low, and the corner is open (a way out as well as the door)
  c.run('rn_wall_broken', [rear, -half], [front, -half], { ...ASH, from: 0.45, to: 0.72, stretch: [1, 0.8, 1.2] });
  c.run('fh_wall_win', [front, -half], [front, -1.5], lower); // the front on the yard: small-paned windows either side of the door
  c.add('fh_wall_door', front, 0, { ...WOOD, face: 'front', stretch: [1.5, low / 3.5, 1.2] });
  c.run('fh_wall_win', [front, 1.5], [front, half], lower);
  c.run('fh_wall_win', [front, -1.5], [front, half], upper);
  c.add('rn_wall_broken', front, -2.5, { ...ASH, y: low, face: 'front', stretch: [1, 1.1, 1.2] }); // where the upper storey breaks off
  for (const [a, cc] of [[front - 0.6, -half - 0.9], [front + 0.9, -half + 1.2], [front - 2.6, -half - 1.4], [rear + 3, -half - 1.1]] as const) c.add('rn_bricks', a, cc, { ...ASH, jitter: 0.3, s: 0.9, walk: true });

  // the roof is rafters: couples over the left two thirds with their ridge pole, the others down inside; the brick chimney stands through them
  const span = (front - rear) / 2;
  const k = span / 1.86; // (the leaning beam is 1.86 m along and 1.12 up: its high end at its own -x)
  const first = half - 0.6;
  let last = first;
  for (let cc = first; cc > -1.2; cc -= 1.9) {
    c.add('fh_beam_lean', front - span / 2, cc, { ...WOOD, face: 'left', s: k, stretch: [1, 1, 1.6], y: top - 0.15 });
    c.add('fh_beam_lean', rear + span / 2, cc, { ...WOOD, face: 'right', s: k, stretch: [1, 1, 1.6], y: top - 0.15 });
    last = cc;
  }
  c.add('fh_beam', mid, (first + last) / 2, { ...WOOD, face: 'front', length: first - last + 1.2, stretch: [1, 1.5, 3], y: top + 1.12 * k - 0.35 });
  c.built('col_ridge', mid, (first + last) / 2, { face: 'front', size: [(first - last + 1.2) / 2, 0.15, 0.8], y: top + 1.12 * k + 0.01, walk: true }); // the Colour's fire along the ridge pole
  c.add('px_chimney', mid, 1.2, { height: 14.5, tint: [0.62, 0.6, 0.58], keep: 0.15 });
  c.add('fh_hearth', mid + 1.6, 1.2, { face: 'front', tint: [0.62, 0.58, 0.55], keep: 0.2, s: 1.4 });
  c.add('fh_beam_lean', mid - 0.4, -4.4, { ...WOOD, face: 'front', s: 2.4, turn: 12 });
  c.add('fh_beam_drop', mid + 1.2, -5.6, { ...WOOD, face: 'left', s: 1.8, turn: 24 });
  c.add('fh_beam', mid + 0.8, -3.2, { ...WOOD, face: 'front', s: 2.2, turn: 70, y: 0.12, walk: true });
  c.add('fh_floor', mid, 0, { ...WOOD, stretch: [half * 2 - 1, 1, front - rear - 1], y: 0.04, face: 'front', walk: true });
  c.add('fh_bed', rear + 1.4, 5.4, { ...WOOD, face: 'front', turn: 90, s: 1.3 });
  c.add('fh_table', front - 2, -4.2, { ...WOOD, face: 'front', turn: 20, s: 1.2 });
  c.add('fh_shelf', rear + 0.6, 3, { ...WOOD, face: 'front', s: 1.3 });
  c.add('fh_stove', rear + 0.8, -2.6, { face: 'front', s: 1.2 });
  c.add('fh_trunk', front - 1, 5.6, { ...WOOD, face: 'back', s: 1.3 });
  return top;
}

export const colour: ExtraFn = (c, h, base) => {
  const R = c.R;
  const within = (a: number, cc: number, clear: number): boolean => base.gap(c.put(a, cc)) < -(h.thick / 2 + clear); // inside the bank, clear of its inner face by so much
  const rear = -(R + h.basin!.behind) + h.thick / 2 + 3.4; // the farmhouse's back wall: clear of the bank's inner face wherever the bank leans in
  const [front, half] = [rear + 7.2, 7.6];
  const mid = (rear + front) / 2;
  const top = farmhouse(c, rear, front, half);

  // the pit beside the well (the well is the fight's own, at its heart): scorched earth walked over, and what little is left of the stone
  const pit: readonly [number, number] = [-6.2, -5.4];
  c.add('wk_crater', pit[0], pit[1], { tint: [0.3, 0.29, 0.33], keep: 0.3, s: 0.72, stretch: [1, 0.34, 1], walk: true }); // (2026-12-22: its rim a low bank a foot is lifted over: a metre and more tall, it was sunk till nothing of it showed)
  c.add('wk_meteor', pit[0] + 2.2, pit[1] - 1.6, { s: 0.22, yaw: 0.6, tint: [0.36, 0.3, 0.3], keep: 0.3, walk: true }); // a flake of it, flung out
  c.built('col_stone', pit[0] + 0.2, pit[1] - 0.2, { size: [1.1, 1, 0.3], face: 'in', turn: 30, walk: true }); // what is left of the stone, split and sunk in the pit's floor to the ankle (it is walked over: no collider in the fight), its globules in the break
  c.built('col_shaft', 0, 0, { face: 'front', turn: 20 }); // the well's frame, and the Colour pouring up out of it into the sky (the well's own collider holds it)
  // what was drawn up out of the well, laid out on the grey grass beyond the ring toward the house: Merwin's and Zenas's bones, the deer's, the dog's
  c.add('bn_ribcage', -(R + 2.6), -6.4, { tint: [0.68, 0.66, 0.64], keep: 0.4, yaw: 2.1, walk: true, s: 1.2 });
  c.add('bn_ribcage', -(R + 4.4), -1.6, { tint: [0.66, 0.64, 0.62], keep: 0.4, yaw: 3.6, walk: true, s: 0.9 }); // (only the ribcage: the skull pile and spine are ids the demo's bundle may not hold, tests/demoLeak.test.ts)

  // the great barn in the front corner, its gable on the lane (the dark within is a block: no body is shut in a barn that has no door), and its yard: the wagon, hay, a trough and its well, what is left of the stock
  const [ba, bc, bs] = [26, 31.4, 1.6];
  c.add('wf_barn', ba, bc, { tint: [0.5, 0.48, 0.48], keep: 0.4, face: 'right', s: bs });
  c.add('ms_platform', ba, bc, { face: 'right', stretch: [1.9, 1.3, 2.1], tint: [0.07, 0.07, 0.08], keep: 0 });
  c.built('col_ridge', ba, bc, { face: 'front', size: [4 * bs, 0.15, 0.9], y: 6.05 * bs - 0.1, walk: true }); // and along the barn's (2026-12-23: it lay across it, its ends in the air five metres over the roof's slopes)
  const yard = bc - 4.135 * bs - 0.2; // the barn's front
  const pen = ba - 8.4; // the cow yard's fence: rails from the barn's corner, then a few boards still up
  for (const y of [0.6, 1.1]) c.run('ms_rail', [pen, yard], [pen, yard - 8.5], { ...BRITTLE, y, stretch: [1, 2, 2], walk: true });
  for (let cc = yard; cc > yard - 9; cc -= 2.83) c.add('fh_post', pen, cc, { ...WOOD, height: 1.4, stretch: [1.6, 1, 1.6] });
  c.run('fh_wall_thin', [pen, yard - 8.5], [pen + 4.2, yard - 8.5], { ...WOOD, height: 1.5 });
  c.add('rn_cart', ba + 2.4, yard - 7, { yaw: c.yawAt(c.put(ba, yard), 'right') + 0.5, s: 1.15, ...WOOD });
  for (const [a, cc, y] of [[ba - 6.4, yard - 1.2, 0], [ba - 4.4, yard - 1.3, 0], [ba - 5.4, yard - 1.25, 1.1], [ba - 6.6, yard - 3, 0]] as const) c.add('hay_bale', a, cc, { ...BRITTLE, y, face: 'front', jitter: 0.1 });
  c.add('px_well', ba + 9, yard - 9.6, { tint: [0.55, 0.55, 0.58], keep: 0.3, face: 'right' });
  c.add('bn_ribcage', ba - 1.5, yard - 11, { ...ASH, s: 1.5, yaw: 0.9, walk: true });
  c.add('fh_crate', ba + 6.2, yard - 1, { ...WOOD, jitter: 0.2, s: 1.5 });
  c.add('rn_barrel', ba + 7.4, yard - 1.1, { ...WOOD, jitter: 0.2, s: 1.2 });

  // "wooden sheds and bee-hives near the stone wall on the west": the wall along the yard's side, a shed at either end of it, the hives in a row between
  const west = 30;
  c.run('gy_wall', [-12, west], [13, west], { tint: [0.52, 0.52, 0.55], keep: 0.4 });
  c.add('ms_shack', -9.4, west - 1.85, { ...WOOD, face: 'front', s: 0.6 });
  c.add('ms_leanto', 10, west - 1.85, { ...WOOD, face: 'front', s: 0.6 });
  for (let a = -3.6; a < 4; a += 2.4) c.add('fh_crate', a, west - 1.1, { tint: [0.66, 0.66, 0.68], keep: 0.15, face: 'right', stretch: [1.3, 2, 1.3] });

  // the kitchen garden by the house, in rows gone to grey stalks, and the woodpile at its other end
  for (const [i, a] of [rear + 1.4, rear + 3.6, rear + 5.8].entries()) for (let cc = half + 2.4; cc < half + 9.4 - i * 0.6; cc += 1.5) if (within(a, cc, 1.2)) c.flora('bush', a, cc, { form: i % 2 ? 'thorn' : 'scrub', h: 0.85, r: 0.65, tint: ASH_FLORA, face: 'front', turn: (cc * 61) % 90 });
  c.add('nt_log', rear + 3.2, -half - 4.6, { ...WOOD, yaw: 0.4, s: 1.05 });
  c.add('nt_log', rear + 5.6, -half - 4.2, { ...WOOD, yaw: 0.2, s: 0.9 });
  c.add('nt_stump', rear + 5.4, -half - 8.2, { ...WOOD, s: 1.1 });

  // the lane from the gate: rails either side, one length down, and a great dead tree at each hand inside the dam
  for (const side of [-1, 1]) {
    for (const y of [0.6, 1.1]) c.run('ms_rail', [38.6, side * 7.2], [27.4, side * 7.2], { ...BRITTLE, y, stretch: [1, 2, 2], walk: true, ...(side < 0 && y > 1 && { to: 0.75 }) });
    for (let a = 38.6; a > 27; a -= 2.8) c.add('fh_post', a, side * 7.2, { ...WOOD, height: 1.4, stretch: [1.6, 1, 1.6] });
    c.built('col_tree', 35.4, side * 12.4, { size: [0.46, 0.46, 11.5], s: 1.4, face: 'front', turn: side * 40, v: side + 2 });
  }

  // the orchard: grey brittle trees in their rows down the other side and across the front corner, a stump where one is down
  let n = 0;
  for (const cc of [-18, -23.5, -29, -34.5, -40]) for (let a = -19; a <= 36; a += 5.5) {
    if (Math.hypot(a, cc) < R + 4 || !within(a, cc, 2.6) || (cc > -20 && a > 31)) continue; // (the corner by the gate is the great tree's)
    n++;
    if (n === 9) { c.add('nt_stump', a, cc, { ...WOOD, s: 1.2 }); c.add('nt_log', a + 2.6, cc + 0.6, { ...WOOD, yaw: 0.4, s: 1 }); continue; }
    const hh = 5.4 + (n % 3) * 0.6;
    if (n % 4 === 3) c.flora('tree', a, cc, { form: TREES[n % TREES.length]!, h: hh, tint: ASH_FLORA, jitter: 0.35, face: 'front', turn: n * 77 }); // (one in four dead and still)
    else c.built('col_tree', a + ((n * 37) % 7) / 10 - 0.3, cc + ((n * 53) % 7) / 10 - 0.3, { size: [Math.max(0.2, hh * 0.048), Math.max(0.2, hh * 0.048), hh], face: 'front', turn: n * 77, v: n });
  }

  // the rim: dead trunks standing beyond the bank, tall against the sky all the way round the back
  for (let i = 0; i < 11; i++) {
    const t = Math.PI * (0.14 + (0.72 * i) / 10);
    const [a, cc] = [h.basin!.ahead + R - (R * 2 + h.basin!.ahead + h.basin!.behind) * Math.sin(t), (R + h.basin!.side) * Math.cos(t)];
    const [na, nc] = [-Math.sin(t) / (R * 2 + h.basin!.ahead + h.basin!.behind), Math.cos(t) / (R + h.basin!.side)]; // (the ellipse's outward normal, not yet of unit length)
    const len = Math.hypot(na, nc);
    c.flora('tree', a + (na / len) * 5.2, cc + (nc / len) * 5.2, { form: TREES[(i * 3 + 1) % TREES.length]!, h: 10 + (i % 3) * 1.1, tint: ASH_FLORA, face: 'front', turn: i * 53 });
  }

  // what breathes: the shaft of the Colour out of the well, its fire along the ridgepoles and the orchard's boughs, the pit's last sparks, dust off the chimney and the barn
  c.emit({ at: [0, 0], y: [0.9, 1.6], r: 1.2, rate: 6, life: [2.4, 3.8], size: [0.25, 0.5], grow: 1.4, colour: [0.82, 0.2, 0.7], end: [0.5, 0.1, 0.6], alpha: 0.7, rise: 1.1, drift: 0.2, shape: 'wisp', glow: true, reach: 100 });
  c.emit({ ...COLOUR, at: [mid, half - 0.6], to: [mid, -1], y: [top + 2.2, top + 2.8], rate: 2.6, life: [1.4, 2.6], size: [0.1, 0.18], rise: 0.5, drift: 0.3, reach: 100 });
  c.emit({ ...COLOUR, at: [ba, bc - 6], to: [ba, bc + 6], y: [6.05 * bs, 6.05 * bs + 0.6], rate: 3, life: [1.4, 2.6], size: [0.1, 0.18], rise: 0.5, drift: 0.3, reach: 110 });
  for (const cc of [-29, -34.5]) c.emit({ ...COLOUR, at: [-8, cc], to: [36, cc], y: [3.4, 5.6], rate: 3, life: [2, 3.6], size: [0.09, 0.16], rise: 0.35, drift: 0.3, reach: 90 });
  c.emit({ at: [0, 0], y: [2, 6], r: 0.9, rate: 7, life: [5, 8], size: [0.12, 0.22], colour: [0.95, 0.5, 0.9], end: [0.55, 0.2, 0.85], alpha: 0.85, rise: 5.5, drift: 0.15, shape: 'streak', glow: true, reach: 160 }); // the Colour going up the shaft into the sky, "pouring out"
  c.emit({ at: [0, 30], to: [0, -30], y: [0.1, 0.6], r: 14, rate: 3, life: [6, 9], size: [1.6, 2.6], grow: 1.6, colour: [0.6, 0.6, 0.62], alpha: 0.16, rise: 0.05, drift: 0.2, flow: { x: 0.25, z: 0.05 }, shape: 'wisp', reach: 90 }); // the grey dust blowing low over the heath
  c.emit({ ...COLOUR, at: pit, y: [0.2, 1.6], r: 3, rate: 2.4, life: [2.4, 4], size: [0.09, 0.15], rise: 0.4, drift: 0.4, reach: 80 });
  c.emit({ at: [mid, 1.2], y: [14.5, 15], r: 0.5, rate: 3, life: [4, 6.5], size: [0.8, 1.4], grow: 2.4, colour: [0.55, 0.55, 0.58], alpha: 0.28, rise: 0.9, drift: 0.2, flow: { x: 0.35, z: 0.1 }, shape: 'wisp', reach: 110 });
  c.emit({ at: [ba, bc - 7], y: [0.3, 2], r: 4, rate: 2, life: [3, 5], size: [0.7, 1.2], grow: 1.4, colour: [0.5, 0.5, 0.52], alpha: 0.18, rise: 0.3, drift: 0.3, shape: 'wisp', reach: 80 });
  return { fogHeight: 3.4 };
};
