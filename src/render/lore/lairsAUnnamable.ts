/**
 * The deserted house by the old burying-ground in Arkham ("The Unnamable", 1923; 2026-12-12): the seventeenth-century house that
 * "no one had lived in", its "ancient attic window" with its swinging shutter whence the thing was seen and through which it came,
 * the willow whose trunk "has nearly engulfed an ancient, illegible slab", the papers Carter found and the bones in the attic — "a
 * skull with horns" — the dust, the boards gone silver, the paper peeling from its walls. The set pieces (`SHAPES`) and the rooms'
 * own builders (`ROOMS`). Render only.
 */

import { soft } from '../roomLedger';
import { fitWallPatch, wallWash } from '../wallWash';
import type { RoomOwnFn } from '../roomOwn';
import { moving } from '../motion';
import type { Rgb } from '../palette';
import { BONE, IRON, OAK, SOOT, bx, chain, cone, cy, gather, k, lathe, loc, lying, merged, rnd, sp, spike, tube, laneWalls, laneEnds, spans, stairAt, type G, type Frame, type Loc } from './lairsAKit';
import { blot, cobweb, picture, skull } from './lairsAParts';
import { tornPaper } from './tornPaper';
import type { ShapeFn } from './types';

const SILVER: Rgb = [0.5, 0.48, 0.45]; // boards gone grey with two centuries
const NIGHT: Rgb = [0.2, 0.24, 0.32];
const WILLOW: Rgb = [0.1, 0.11, 0.09];
const PAPERTONE: Rgb = [1, 0.92, 0.78];

/** The ancient attic window: its frame in the gable's boards, the small panes, some gone, the sash broken, the night and the willow's withes beyond, and the shutter hanging by one hinge, swinging. */
const window: ShapeFn = (p) => {
  const [w, h] = [1.3 * p.h / 3.2, p.h]; // the casement's own half breadth: the box is wider for the shutter swung open
  const [y0, y1] = [h * 0.32, h * 0.92];
  const wood: G[] = [bx(w * 2, 0.16, p.d * 2, 0, y0 - 0.08, 0, k(SILVER, 0.8)), bx(w * 2, 0.16, p.d * 2, 0, y1 + 0.08, 0, k(SILVER, 0.8)), bx(0.16, y1 - y0, p.d * 2, -w + 0.08, (y0 + y1) / 2, 0, k(SILVER, 0.8)), bx(0.16, y1 - y0, p.d * 2, w - 0.08, (y0 + y1) / 2, 0, k(SILVER, 0.8))];
  wood.push(bx(w * 2 + 0.3, 0.12, p.d * 2 + 0.3, 0, y0 - 0.2, 0.08, k(SILVER, 0.7))); // the sill
  const [cols, rows] = [3, 4];
  const [pw, ph] = [(w * 2 - 0.32) / cols, (y1 - y0) / rows];
  const panes: G[] = [];
  const dark: G[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const [x, y] = [-w + 0.16 + (c + 0.5) * pw, y0 + (r + 0.5) * ph];
    if (c > 0) wood.push(bx(0.04, ph, 0.05, x - pw / 2, y, 0, k(SILVER, 0.7)));
    if (r > 0 && c === 0) wood.push(bx(w * 2 - 0.3, 0.04, 0.05, 0, y - ph / 2, 0, k(SILVER, 0.7)));
    if (rnd(p.seed, r * 3 + c) > 0.3) panes.push(bx(pw - 0.05, ph - 0.05, 0.01, x, y, -0.01, k(NIGHT, 0.9 + 0.3 * rnd(p.seed, r + c * 7))));
    else dark.push(bx(pw - 0.05, ph - 0.05, 0.01, x, y, -0.03, k(NIGHT, 0.5)));
  }
  // the willow's withes against the night outside
  for (let i = 0; i < 7; i++) {
    const x = -w + 0.3 + (w * 2 - 0.6) * rnd(p.seed, i + 40);
    dark.push(tube([x, y1 - 0.05, -0.04], [x + (rnd(p.seed, i + 50) - 0.5) * 0.5, y0 + 0.1 + 0.6 * rnd(p.seed, i + 60), -0.04], 0.012, WILLOW, 3));
  }
  // the shutter, hung on its last hinge at the frame's left and swinging out over the room
  const shutter: G[] = [];
  for (let i = 0; i < 4; i++) shutter.push(bx(0.24, y1 - y0 - 0.1, 0.04, -w - 0.12 - i * 0.26, (y0 + y1) / 2 - 0.1, 0.12, k(SILVER, 0.75 + 0.15 * (i % 2))));
  for (const y of [y0 + 0.3, y1 - 0.4]) shutter.push(bx(1.06, 0.1, 0.03, -w - 0.5, y, 0.15, k(SILVER, 0.6)));
  shutter.push(bx(0.3, 0.04, 0.04, -w - 0.08, y1 - 0.4, 0.13, IRON));
  return gather({ wood, pane: panes, stone: dark }, [
    { mat: 'wood', geo: movingShutter(shutter, -w, y1 - 0.4, 0.12) },
    { mat: 'glow', light: 'window', at: [0, (y0 + y1) / 2, 0.4], glass: [0, (y0 + y1) / 2, 0.02] },
  ]);
};
const movingShutter = (g: G[], x: number, y: number, z: number): G => moving(merged(g), { pivot: [x, y, z], axis: [0.05, 1, 0], swing: 0.35, rate: 0.55, phase: 0.4 });

/** What Carter found in the attic: bones heaped on the boards, and the skull with its horns. */
const horned: ShapeFn = (p) => {
  const [w, d] = [p.w, p.d];
  const bone: G[] = [];
  for (let i = 0; i < 14; i++) {
    const [a, r, t] = [rnd(p.seed, i) * 6.28, w * 0.8 * Math.sqrt(rnd(p.seed, i + 20)), rnd(p.seed, i + 40) * 3.14];
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r * d / w];
    const len = 0.3 + 0.35 * rnd(p.seed, i + 60);
    bone.push(tube([x - Math.cos(t) * len / 2, 0.04 + 0.05 * rnd(p.seed, i + 3), z - Math.sin(t) * len / 2], [x + Math.cos(t) * len / 2, 0.04, z + Math.sin(t) * len / 2], 0.025, k(BONE, 0.7 + 0.25 * rnd(p.seed, i + 5)), 5));
  }
  const sk = skull(0.2 * w, 0.14, 0, 0.5, k(BONE, 0.9), 1.35);
  for (const e of [-1, 1]) sk.push(cone(0.035, 0.24, 0, 0, 0, k(BONE, 0.7), 5).rotateZ(-e * 0.7).rotateX(-0.3).translate(0.2 * w + e * 0.07, 0.3, -0.03)); // its horns, four inches and more
  for (let i = 0; i < 6; i++) bone.push(tube([-0.3 * w + i * 0.06, 0.06, -0.1], [-0.28 * w + i * 0.06, 0.1, 0.12], 0.012, k(BONE, 0.85), 4)); // ribs
  const dust: G[] = [blot(w * 1.1, 0, 0.012, 0, [0.22, 0.2, 0.18], p.seed, true, 0.3, 1, d / w)];
  return gather({ bone: [...bone, ...sk], stone: dust });
};

/** A chair or a dresser under its dust-sheet, the cloth fallen in folds to the floor. */
const sheeted: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const cloth: G[] = [sp(1, 0, h * 0.62, 0, [0.62, 0.6, 0.55], w, h * 0.42, d, 10), bx(w * 2, h * 0.62, d * 2, 0, h * 0.31, 0, [0.58, 0.56, 0.52])];
  for (let i = 0; i < 6; i++) cloth.push(cone(0.18, h * 0.5, (i / 5 - 0.5) * w * 1.8, 0, d + 0.02, [0.55, 0.53, 0.49], 5).scale(1, 1, 0.4));
  return gather({ cloth });
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = { unn_window: window, unn_horned: horned, unn_sheeted: sheeted };

/** What is left of the paper on the wall the frame looks at, coming off its silvered boards (render/lore/tornPaper.ts; 2026-12-23: it had been flat boxes). */
function peel(F: Frame, z: number, a: number, b: number, H: number, seed: number, n = 5): void {
  const [sheets, backs]: [G[], G[]] = [[], []];
  const bare: G[] = []; // the boards laid bare behind them
  for (let i = 0; i < n; i++) {
    const lengths = 1 + Math.floor(rnd(seed, i + 3) * 2.4);
    const reach = lengths * 0.25 + 0.2;
    const x = b - a > reach * 2 ? a + reach + (b - a - reach * 2) * ((i + 0.15 + 0.7 * rnd(seed, i)) / n) : (a + b) / 2; // (each its own stretch of the wall, so no two lie through one another)
    if (b - a > lengths * 0.5) {
      const torn = tornPaper(-x, 0.8 + 1.0 * rnd(seed, i + 10), Math.min(H - 0.4, 3 + 1.2 * rnd(seed, i + 20)), lengths, seed * 3 + i * 5.3, k(PAPERTONE, 0.8 + 0.2 * rnd(seed, i + 4)));
      for (const [g, to] of [[torn.sheet, sheets], [torn.back, backs]] as const) to.push(g.rotateY(Math.PI).translate(0, 0, z)); // (this frame looks at its wall: out of it is -z)
    }
    const r = 0.4 + 0.3 * rnd(seed, i + 30);
    bare.push(fitWallPatch(wallWash(r * 1.15, r * 1.8, x + 0.2, H - 1.1 - 1.2 * rnd(seed, i + 10), z - 0.016, k(SILVER, 0.6), seed + i, { strength: 0.95, rough: 0.6 }), a, b));
  }
  if (sheets.length) {
    F('paper', soft(merged(sheets)));
    F('cloth', soft(merged(backs)));
  }
  F('trim', merged(bare));
}

/** The same on every wall of a hall but `but`, on the stretches of it that stand: none across a doorway, where all that could be left of it was a crumb in the air by the sill. */
function papered(L: ReturnType<typeof loc>, seed: number, n: number, but?: string): void {
  for (const w of spans(L)) if (w.side !== but) peel(w.F, w.z, w.a, w.b, L.H, w.side.length * seed + (L.open[w.side] && w.a > 0 ? 1.7 : 0), L.open[w.side] ? 2 : n);
}

/** Its roof where that is a flat one: the frame drawn under it, cobweb in sheets along the rafters, wasps' nests (a raised roof has its own: data/hallVaults.ts). */
function atticRoof(L: ReturnType<typeof loc>): void {
  const H = L.H;
  // the roof's frame: rafters from the side walls up to the ridge over the room's middle (the ridge is the dressing's own, render/dungeonRoofs.ts), the collar beams the dressing's ties, hung with cobweb (2026-12-22: it had beams of its own, each inside a tie)
  const wood: G[] = [];
  for (let v = -21; v <= 21; v += 3) {
    for (const e of [-1, 1]) if (!(e > 0 && v === 0)) wood.push(tube([e * L.inner, 1.4, v], [e * 2, H - 0.25, v], 0.14, k(SILVER, 0.6 + 0.1 * (v % 2 === 0 ? 1 : 0)), 4));
  }
  for (const e of [-1, 1]) wood.push(bx(0.24, 0.24, L.inner * 2, e * 12, H - 2.6, 0, k(SILVER, 0.55))); // the purlins
  L.add('beam', merged(wood));
  const sheets: G[] = [];
  for (let i = 0; i < 9; i++) {
    const [u, v] = [(rnd(1.4, i) - 0.5) * 30, -L.half + 3.1 + 6 * Math.floor(rnd(2.6, i) * 8) + (i - 4) * 0.012]; // (each from under a tie; two along one hang apart)
    sheets.push(bx(2.2, 0.6, 0.01, u, H - 1.95, v, [0.4, 0.4, 0.38]), tube([u - 1.1, H - 1.65, v], [u + 1.1, H - 2.25, v], 0.02, [0.5, 0.5, 0.48], 4));
  }
  L.add('faint', merged(sheets));
  // wasps' nests under the purlins, grey paper lanterns
  for (const [u, v] of [[12, -15], [-12, 4], [12, 18]] as const) L.add('wall', sp(0.35, u, H - 3.05, v, [0.46, 0.44, 0.4], 1, 1.3, 1, 8), spike(0.12, 0.25, u, H - 3.45, v, [0.4, 0.38, 0.35], 6));
}

/** The attic: the gable's boards rising over the far wall, the roof's rafters and collar beams, dust, wasps' nests and cobweb in sheets, the papers, the old trunks' clutter. */
const attic: RoomOwnFn = (x) => {
  const L = loc(x);
  const H = L.H;
  if (!x.raised) atticRoof(L);
  // the far gable: boards over the wall (the window is a dormer in the right wall, data/hallSetsLairs.ts: the far wall's middle is the gate's)
  const far = L.to('far');
  const boards: G[] = [];
  for (let i = -22; i <= 22; i++) boards.push(bx(1.0, H - 0.2, 0.05, i * 1.04, H / 2, L.inner, k(SILVER, 0.5 + 0.25 * rnd(i, 4.4)))); // (2.5 cm proud: the papers pinned on that wall hang before them)
  far('trim', merged(boards));
  // cobweb in the corners
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) cobweb(L.add, sx * L.inner, sz * L.inner, H, (-sx) as 1 | -1, (-sz) as 1 | -1, 2.4, sx * 5 + sz);
  // the papers scattered from a burst trunk, and the dust's long drifts
  const papers: G[] = [];
  for (let i = 0; i < 30; i++) papers.push(bx(0.22, 0.008, 0.3, (rnd(3.1, i) - 0.5) * 38, 0.025 + 0.002 * (i % 4), (rnd(5.2, i) - 0.5) * 38, [0.72, 0.68, 0.56]).rotateY(rnd(6.3, i) * 6));
  L.add('cloth', merged(papers.map((g, i) => g.translate(0, 0, 0 * i))));
  for (let i = 0; i < 6; i++) L.add('trim', blot(1.5 + 2 * rnd(4.4, i), (rnd(7.7, i) - 0.5) * 36, 0.02, (rnd(8.8, i) - 0.5) * 36, [0.26, 0.25, 0.23], 20 + i, true, 0.4, 1.5, 0.8));
  // the moonlight laid on the boards from the dormer window in the right wall
  L.add('shine', blot(2.2, L.inner - 4.2, 0.025, 0, [0.24, 0.27, 0.32], 3.9, true, 0.2, 2.4, 0.8));
};

/** The porch: its roof's boards sagging, a lantern long out on its hook, the willow's withes come in over the rail. */
const porch: RoomOwnFn = (x) => {
  const L = loc(x);
  const H = L.H;
  for (let i = -3; i <= 3; i++) L.add('beam', bx(0.16, 0.2, 4.0, i * 0.66, H - 0.3 - 0.25 * Math.cos(i * 0.5) + 0.25, 0, k(SILVER, 0.6)).rotateZ(0));
  L.add('beam', bx(0.4, 0.06, 2.8, 1.6, H - 0.6, 0.6, k(SILVER, 0.5)).rotateX(0.0));
  const lamp = [tube([0, H - 0.3, 0], [0, H - 1.2, 0], 0.012, IRON, 4), bx(0.22, 0.32, 0.22, 0, H - 1.38, 0, k(IRON, 0.8)), cone(0.18, 0.14, 0, H - 1.22, 0, k(IRON, 0.7), 4)];
  L.add.mov('trim', { pivot: [0, H - 0.3, 0], axis: [1, 0, 0.3], swing: 0.06, rate: 0.6 }, ...lamp);
  const withes: G[] = [];
  for (let i = 0; i < 18; i++) {
    const [u, v] = [(rnd(2.1, i) - 0.5) * 3.6, (rnd(3.3, i) - 0.5) * 3.6];
    withes.push(tube([u, H, v], [u + (rnd(4.1, i) - 0.5) * 0.4, H - 1.5 - 2.0 * rnd(5.2, i), v + 0.2], 0.01, WILLOW, 3));
  }
  L.add.mov('wood', { pivot: [0, H, 0], axis: [1, 0, 0], swing: 0.025, rate: 0.5 }, ...withes);
  for (const w of spans(L)) peel(w.F, w.z, w.a, w.b, H, w.a + 3, 2);
};

/** A hall of the house: its paper peeling, the plaster fallen from the lath overhead, a portrait gone dark. */
const parlourOf = (seed: number, picture0 = true): RoomOwnFn => (x) => {
  const L = loc(x);
  const H = L.H;
  for (const { F, z, a, b, side } of spans(L)) {
    peel(F, z, a + 0.3, b - 0.3, H, seed + side.length * 3 + a, Math.max(1, Math.round((b - a) / 3)));
    F('trim', bx(b - a, 0.08, 0.06, (a + b) / 2, 0.9, z - 0.03, k(SILVER, 0.6)), bx(b - a, 0.16, 0.1, (a + b) / 2, H - 0.08, z - 0.05, k(SILVER, 0.65)));
    if (picture0 && !L.open[side] && b - a > 6) picture(F, z, 2.6, 2.6, 1.0, 1.3, [0.08, 0.07, 0.06], [0.4, 0.32, 0.18], 0.06);
  }
  // the lath bared where the plaster fell, and the plaster on the floor under it
  const lath: G[] = [];
  for (let i = 0; i < 9; i++) lath.push(bx(2.6, 0.02, 0.05, -1.5, H - 0.04, -2 + i * 0.12, [0.42, 0.36, 0.28]));
  L.add('beam', merged(lath));
  L.add('trim', blot(1.6, -1.5, H - 0.025, -1.5, [0.2, 0.18, 0.16], seed, false, 0.4));
  const rubble: G[] = [];
  for (let i = 0; i < 16; i++) rubble.push(bx(0.2 + 0.2 * rnd(seed, i), 0.05, 0.15 + 0.2 * rnd(seed, i + 3), 0, 0.03, 0, [0.66, 0.64, 0.6]).rotateY(rnd(seed, i + 12) * 3).translate(-1.5 + (rnd(seed, i + 6) - 0.5) * 2.8, 0.004 * (i % 3), -1.5 + (rnd(seed, i + 9) - 0.5) * 2.8)); // (2026-12-22: each turned where it lies, under its hole, and over the rug, not in its face)
  L.add('trim', merged(rubble)); // (2026-12-14: flat on the floor, relief: as the wall's own stone it fought the boards, tests/dungeonView)
  if (x.r.def.kind === 'hall') cobweb(L.add, L.inner, L.inner, H, -1, -1, 1.3, seed);
};

/** The kitchen: the great hearth's crane and its pot, the bake-oven, the herbs gone to dust on a beam. */
const kitchen: RoomOwnFn = (x) => {
  const L = loc(x);
  const H = L.H;
  const side = (['far', 'right', 'left', 'entry'] as const).find((s) => !L.open[s]) ?? 'far';
  const F = L.to(side);
  const z = L.inner;
  const brick: Rgb = [0.4, 0.26, 0.2];
  F('wall', bx(3.6, 2.4, 0.9, 0, 1.2, z - 0.45, k(brick, 0.9)), bx(4.2, 0.3, 1.0, 0, 2.55, z - 0.5, k(SILVER, 0.6)), bx(2.0, H - 2.7, 0.8, 0, 2.7 + (H - 2.7) / 2, z - 0.4, k(brick, 0.85)));
  F('trim', bx(2.6, 1.8, 0.02, 0, 0.9, z - 0.91, k(SOOT, 0.7)));
  F('trim', tube([-1.1, 0.2, z - 1.0], [-1.1, 1.9, z - 1.0], 0.04, IRON, 5), tube([-1.1, 1.8, z - 1.0], [0.4, 1.8, z - 1.0], 0.03, IRON, 5));
  F.mov('trim', { pivot: [0.2, 1.8, z - 1.0], axis: [0, 0, 1], swing: 0.05, rate: 0.8 }, chain(0.2, 1.8, z - 1.0, 0.6), lathe([[0.02, 0], [0.24, 0.04], [0.28, 0.2], [0.24, 0.36], [0.2, 0.38]], 0.2, 0.84, z - 1.0, k(IRON, 0.8), 10));
  F('trim', ...[0, 1, 2].map((i) => bx(0.25, 0.1, 0.2, -0.6 + i * 0.5, 0.08, z - 1.0, [0.12, 0.1, 0.09]))); // the cold brands
  L.add('beam', bx(L.inner * 2 - 1, 0.22, 0.22, 0, H - 0.8, -2, k(SILVER, 0.55)));
  for (let i = 0; i < 7; i++) {
    const u = -5 + i * 1.6;
    const g: G[] = [tube([u, H - 0.9, -2], [u, H - 1.4, -2], 0.006, [0.5, 0.44, 0.3], 3)];
    for (let j = 0; j < 5; j++) g.push(cone(0.05, 0.4, u + Math.cos(j) * 0.05, H - 1.8, -2 + Math.sin(j) * 0.05, [0.3, 0.28, 0.2], 4));
    L.add.mov('cloth', { pivot: [u, H - 0.9, -2], axis: [1, 0, 0], swing: 0.04, rate: 0.5, phase: i }, ...g);
  }
  papered(L, 4.1, 3, side);
};

/** A bedroom: the tester's rotten canopy is the room's set; here the paper peels, a sampler hangs crooked, a cradle rocks of itself in the corner's dark. */
const bedroom: RoomOwnFn = (x) => {
  const L = loc(x);
  papered(L, 7.7, 4);
  const side = (['right', 'left', 'far'] as const).find((s) => !L.open[s]);
  if (side) {
    const F = L.to(side);
    picture(F, L.inner, -3.2, 2.4, 0.6, 0.5, [0.7, 0.64, 0.5], [0.36, 0.26, 0.16], 0.12);
  }
};

/** A stair of the house: its paper, its rail on the wall, its treads worn hollow. */
const houseStair = (seed: number): RoomOwnFn => (x) => {
  const L = loc(x);
  for (const s of ['right', 'left'] as const) {
    const F = L.to(s);
    peel(F, 3, -7, 7, L.H, seed + s.length, 4);
    const sgn = s === 'right' ? -1 : 1; // the frame's x runs against v on the right wall
    F('trim', tube([-7.5, stairAt(L, -7.5 * sgn) + 1.0, 2.9], [7.5, stairAt(L, 7.5 * sgn) + 1.0, 2.9], 0.035, k(SILVER, 0.7), 6));
  }
};

/** The cellar: the willow's roots come through its wall, the old barrels, the earth and the damp. */
const cellar: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const s of ['far', 'right', 'left', 'entry'] as const) {
    const F = L.to(s);
    const g: G[] = [];
    for (let i = 0; i < 4; i++) {
      const [x0, y0] = [-5 + 10 * rnd(s.length, i), L.H - 0.4 - 1.5 * rnd(i, s.length)];
      if (L.open[s] && x0 > -2.4 && x0 < 1.9) continue; // (none down across a doorway)
      g.push(tube([x0, y0, L.inner - 0.05], [x0 + 0.5, y0 - 1.6, L.inner - 0.7], 0.12, [0.28, 0.22, 0.16], 5, 0.06), tube([x0 + 0.5, y0 - 1.6, L.inner - 0.7], [x0 + 0.2, 0.1, L.inner - 1.1], 0.06, [0.28, 0.22, 0.16], 5, 0.02));
    }
    F('wood', merged(g));
    F('trim', merged([0, 1, 2].map((i) => { const r = 0.8 + 0.6 * rnd(i, 3); return wallWash(r * 1.7, r * 0.8, -5 + 5 * i, 0.9, L.inner - 0.015, [0.24, 0.26, 0.2], s.length + i, { strength: 0.6, foot: 0.5 }); }))); // (2026-12-14: the damp worked into the wall: render/wallWash.ts)
  }
};

export const ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'deserted_house/attic': attic, 'deserted_house/porch': porch, 'deserted_house/front_room': parlourOf(3.3), 'deserted_house/stair_hall': parlourOf(5.5, false),
  'deserted_house/back_room': parlourOf(7.1, false), 'deserted_house/kitchen': kitchen, 'deserted_house/upstairs': parlourOf(9.2, false), 'deserted_house/bedroom': bedroom,
  'deserted_house/landing': parlourOf(2.4, false), 'deserted_house/attic_stair': houseStair(4.2), 'deserted_house/cellar_stair': houseStair(8.6), 'deserted_house/cellar': cellar,
};

export type _L = Loc;
void cy; void lying; void laneEnds; void OAK; void laneWalls;
