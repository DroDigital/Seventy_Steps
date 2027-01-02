/**
 * The Starry Wisdom church's rooms ("The Haunter of the Dark", 2026-12-12): the tower room as Blake found it, its lancets "glazed
 * within their screening of decayed louver-boards" behind each of the seven images, dark panelling, the ladder "built into the wall,
 * leading up to the closed trap-door of the windowless steeple", Lillibridge's bones beside it, the yellowish metal box on the
 * stone's pillar with the Shining Trapezohedron held in its band and seven supports, and web everywhere: "titanic ropes of cobweb
 * stretching among the pointed arches" of the nave. Nothing here has a collider. Render only.
 */

import { letIn } from '../roomWindows';
import type { RoomOwnFn } from '../roomOwn';
import { doorsOn } from '../roomWalls';
import type { Side } from '../roomWalls';
import type { Rgb } from '../palette';
import { alongOf } from './wakingARoom';
import { ball, bx, cobwebs, dr, hsh, mul, pen, rod, sag, set, taper, veil, type Geo, type Pen } from './wakingBKit';

const PANEL: Rgb = [0.15, 0.115, 0.09];
const SLIT: Rgb = [0.36, 0.42, 0.54]; // the night through a rotted screen
const BONE: Rgb = [0.74, 0.68, 0.46]; // "strangely yellowed"
const WEB: Rgb = [0.46, 0.46, 0.48];

/** Dark panelling to a man's height and more along a wall, up to its doorways' jambs (2026-12-22: the board beside a doorway is cut to fit; it had been whole, was taken out to clear the way, and left its field on the air). */
function panelling(p: Pen, side: Side, top = 2.3): void {
  const ways = doorsOn(p.x.d, p.x.r, side);
  for (let at = -p.inner + 0.75; at < p.inner - 0.7; at += 1.5) {
    let [a, b] = [at - 0.75, at + 0.75];
    for (const way of ways) if (way - 1.7 < b && way + 1.7 > a) at < way ? (b = Math.min(b, way - 1.7)) : (a = Math.max(a, way + 1.7));
    const [w, s] = [b - a, (a + b) / 2];
    if (w < 0.45 || !p.clear(side, s, Math.max(0, w / 2 - 0.55))) continue;
    const k = 0.85 + 0.3 * hsh(at, top);
    p.put('beam', p.onWall(side, bx(w, top, 0.05, 0, 0, 0.025, mul(PANEL, k)), s), p.onWall(side, bx(0.1, top, 0.035, 0.05 - w / 2, 0, 0.07, mul(PANEL, 1.3)), s), p.onWall(side, bx(w, 0.12, 0.04, 0, top - 0.06, 0.075, mul(PANEL, 1.35)), s));
    p.put('beam', p.onWall(side, bx(w - 0.4, top - 0.9, 0.02, 0.05, 0.45, 0.06, mul(PANEL, 0.7 * k)), s)); // the sunk field of each panel
  }
}

/** The wall a lancet takes: its breadth with its sill, from the sill's foot to the point of its head. */
const LANCET = { wide: 2.12, sill: 2.28, head: 5.75 } as const;

/** A lancet behind its rotted louvre-boards and screen: the night in slits, boards hanging askew, a pointed head of stone. */
function lancet(p: Pen, side: Side, s: number, seed: number): void {
  const [lo, hi, w] = [2.5, 4.9, 1.5];
  const g: Geo[] = [bx(w, hi - lo, 0.04, 0, lo, 0.03, [0.015, 0.016, 0.02])];
  const lit: Geo[] = [];
  for (let k = 0; k < 11; k++) { // where the screen has rotted through
    const y = lo + 0.12 + k * 0.21;
    if (hsh(seed, k) < 0.3) continue;
    const [a, b] = [-w / 2 + 0.08 + hsh(seed, k + 20) * 0.5, w / 2 - 0.08 - hsh(seed, k + 40) * 0.5];
    lit.push(bx(b - a, 0.035 + hsh(k, seed) * 0.04, 0.02, (a + b) / 2, y, 0.07, mul(SLIT, 0.5 + 0.6 * hsh(seed, k + 60))));
  }
  lit.push(bx(0.07, 0.5, 0.02, (hsh(seed, 3) - 0.5) * 0.8, lo + 0.8 + hsh(seed, 4), 0.07, mul(SLIT, 0.8))); // a board gone altogether
  const boards: Geo[] = [];
  for (let k = 0; k < 8; k++) boards.push(bx(w + 0.1, 0.13, 0.04, 0, 0, 0, mul(PANEL, 0.9 + 0.4 * hsh(k, seed))).rotateZ((hsh(seed, k + 80) - 0.5) * (k % 3 ? 0.06 : 0.5)).translate(0, lo + 0.2 + k * 0.3, 0.12));
  const stone = mul(p.x.c, 0.8);
  const frame: Geo[] = [bx(0.22, hi - lo + 0.1, 0.26, -w / 2 - 0.11, lo - 0.05, 0.13, stone), bx(0.22, hi - lo + 0.1, 0.26, w / 2 + 0.11, lo - 0.05, 0.13, stone), bx(w + 0.6, 0.14, 0.36, 0, lo - 0.19, 0.18, mul(stone, 1.1))];
  frame.push(rod([-w / 2 - 0.11, hi, 0.13], [0, hi + 0.8, 0.13], 0.13, stone, 4), rod([w / 2 + 0.11, hi, 0.13], [0, hi + 0.8, 0.13], 0.13, stone, 4));
  p.put('trim', ...[...g, ...frame].map((x) => p.onWall(side, x, s)));
  p.put('trim', p.onWall(side, taper(w, 0.04, 0.02, 0.04, 0.72, 0, hi, 0.03, [0.015, 0.016, 0.02]), s)); // the dark of its pointed head
  p.put('shine', ...lit.map((x) => p.onWall(side, x, s)));
  p.put('beam', ...boards.map((x) => p.onWall(side, x, s)));
}

/** The moon between a lancet's boards (2026-12-31), where it looks toward it: thin blades of light down through the dust and the webs. */
function slits(p: Pen, side: Side, s: number): void {
  letIn(p.x, side, p.inner, alongOf(side, s), 3.7, [0.75, 1.2], { slats: true, facing: true });
}

/** The ladder built into the wall and the closed trap-door of the windowless spire over it. */
function ladder(p: Pen, side: Side, s: number): void {
  const wood = mul(PANEL, 1.5);
  const g: Geo[] = [bx(0.09, p.h, 0.09, -0.3, 0, 0.14, wood), bx(0.09, p.h, 0.09, 0.3, 0, 0.14, wood)];
  for (let y = 0.32; y < p.h - 0.2; y += 0.31) g.push(bx(0.66, 0.05, 0.06, 0, y, 0.16, mul(wood, 0.8 + 0.3 * hsh(y, 2))));
  p.put('wood', ...g.map((x) => p.onWall(side, x, s)));
  const [u, v] = p.wallAt(side, s, 0.75);
  const top = p.h - 0.02;
  p.put('beam', bx(1.5, 0.14, 1.5, u, top - 0.14, v, mul(PANEL, 1.1)), bx(1.2, 0.05, 1.2, u, top - 0.19, v, [0.05, 0.04, 0.035])); // the trap's frame, and its door
  p.put('trim', bx(1.3, 0.03, 0.1, u, top - 0.22, v - 0.35, [0.2, 0.2, 0.22]), bx(1.3, 0.03, 0.1, u, top - 0.22, v + 0.35, [0.2, 0.2, 0.22]), ball(0.06, u + 0.45, top - 0.24, v, [0.26, 0.26, 0.28], 1, 0)); // its iron straps and ring
}

/** Edwin M. Lillibridge of the Providence Telegram, as he was left in 1893: bones in the rags of a grey suit, the skull charred through its crown, a straw hat, a badge. */
function lillibridge(p: Pen, u: number, v: number): void {
  const suit: Rgb = [0.3, 0.3, 0.32];
  p.put('cloth', set(bx(0.5, 0.05, 0.75, 0, 0.03, 0, suit), u, 0, v, 0.5), set(bx(0.2, 0.045, 0.8, 0, 0.03, 0, mul(suit, 0.85)), u + 0.25, 0, v - 0.75, 0.2), set(bx(0.2, 0.045, 0.8, 0, 0.03, 0, mul(suit, 0.9)), u - 0.2, 0, v - 0.72, 0.75));
  const bones: Geo[] = [ball(0.11, u + 0.34, 0.12, v + 0.52, BONE, 1.05), ball(0.035, u + 0.34, 0.21, v + 0.52, [0.06, 0.05, 0.04], 0.5, 0)]; // the skull, and the charred hole in its top
  for (let k = 0; k < 6; k++) bones.push(rod([u - 0.16 + k * 0.03, 0.1, v - 0.2 + k * 0.1], [u + 0.2 + k * 0.03, 0.16, v - 0.12 + k * 0.1], 0.014, BONE, 4)); // ribs through the cloth
  for (const [a, b, c2, d2] of [[0.55, -0.3, 0.95, -0.42], [-0.5, 0.2, -0.85, 0.5], [0.1, -1.0, 0.36, -1.4], [-0.42, -0.95, -0.62, -1.3]] as const) bones.push(rod([u + a, 0.04, v + b], [u + c2, 0.04, v + d2], 0.022, mul(BONE, 0.9), 5)); // bones scattered, "oddly dissolved at the ends"
  p.put('wall', ...bones);
  p.put('cloth', dr(0.2, 0.2, 0.012, u - 0.6, 0.02, v + 0.9, [0.62, 0.55, 0.34], 10), dr(0.1, 0.09, 0.08, u - 0.6, 0.03, v + 0.9, [0.58, 0.5, 0.3], 10)); // the crumbling straw hat
  p.put('shine', ball(0.025, u + 0.1, 0.085, v + 0.12, [0.5, 0.46, 0.3], 0.5, 0)); // the reporter's badge
}

/** The spire's shaft over the middle of the tower room: an eight-sided well of rafters with only the dark in it, web hanging from its rim. */
function spireWell(p: Pen, rad: number, cv: number): void {
  const top = p.h - 0.02;
  const beam = mul(PANEL, 1.2);
  const ring: Geo[] = [];
  for (let k = 0; k < 8; k++) {
    const [a, b] = [(k / 8) * Math.PI * 2, ((k + 1) / 8) * Math.PI * 2];
    ring.push(rod([Math.sin(a) * rad, top - 0.2, cv + Math.cos(a) * rad], [Math.sin(b) * rad, top - 0.2, cv + Math.cos(b) * rad], 0.2, beam, 4));
    const out = Math.min((p.inner - 0.3 - Math.abs(cv) * Math.abs(Math.cos(a))) / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)), 0.01), p.inner * 1.3); // a rafter out to the wall
    ring.push(rod([Math.sin(a) * rad, top - 0.16, cv + Math.cos(a) * rad], [Math.sin(a) * out, top - 0.16, cv + Math.cos(a) * out], 0.15, mul(beam, 0.85), 4));
    veil(p, Math.sin(a + 0.39) * rad * 0.94, cv + Math.cos(a + 0.39) * rad * 0.94, top - 0.3, rad * 0.6, 0.9 + hsh(k, 5) * 1.2, a + 0.39, k * 3.1);
  }
  p.put('beam', ...ring);
  p.put('trim', dr(rad * 0.98, rad * 0.98, 0.03, 0, 0, 0, [0.006, 0.006, 0.008], 8).rotateY(Math.PI / 8).translate(0, top - 0.06, cv)); // the dark of the windowless spire
  // the bell's yoke across the well, its iron strap down to the crown of the bell the hall's set hangs there (data/hallSetsEarth.ts: its top at 5.3 m)
  p.put('beam', bx(rad * 2, 0.32, 0.36, 0, top - 0.56, cv, mul(beam, 1.1)), bx(0.5, 0.3, 0.5, 0, top - 0.86, cv, mul(beam, 0.9)));
  p.put('trim', bx(0.08, top - 0.86 - 5.25, 0.08, 0, 5.25, cv, [0.18, 0.17, 0.18]));
}

/** Dead gasoliers on their rods, never quite still. */
function gasoliers(p: Pen, at: readonly (readonly [number, number])[]): void {
  const top = p.h - 0.02;
  at.forEach(([u, v], i) => {
    const y = top - 1.9;
    const g: Geo[] = [bx(0.05, 1.9, 0.05, u, y, v, [0.2, 0.2, 0.22]), dr(0.5, 0.5, 0.04, u, y, v, [0.22, 0.2, 0.16], 8)];
    for (let k = 0; k < 4; k++) g.push(dr(0.07, 0.1, 0.16, u + Math.sin(k * 1.57) * 0.5, y + 0.04, v + Math.cos(k * 1.57) * 0.5, [0.3, 0.3, 0.28], 6));
    p.move('wall', g, { pivot: [u, top, v], axis: [hsh(i, 1) - 0.5, 0, 1], swing: 0.03, rate: 0.7 + 0.2 * hsh(i, 2), phase: i * 2.1 });
    veil(p, u, v, y, 0.9, 0.8, i * 1.3, 40 + i);
  });
}

/** Where the hall's set stands six of the seven images (data/hallSetsEarth.ts: at 0.89 of its radius, 35, 85 and 135 degrees either side of the way in), in the room's frame. */
const IMAGE_R = 0.89 * 23;
const images = (): [number, number][] => [35, 85, 135, 225, 275, 325].map((d) => {
  const a = d * (Math.PI / 180);
  return [Math.sin(a) * IMAGE_R, -Math.cos(a) * IMAGE_R];
});
/** The wall nearest a point, and where along it. */
const nearestWall = (u: number, v: number): [Side, number] => (Math.abs(u) > Math.abs(v) ? [u > 0 ? 'u+' : 'u-', v] : [v > 0 ? 'v+' : 'v-', u]);
const BLACK: Rgb = [0.075, 0.075, 0.085];
const PLASTER: Rgb = [0.5, 0.48, 0.43];

/** The seventh image, greatest of them, leaning out of the far wall over the stone in high relief: its head and shoulders, black paint fallen from the plaster in patches. Built in the wall's frame. */
function farImage(p: Pen): void {
  const g: Geo[] = [
    taper(3.4, 0.5, 3.0, 0.5, 1.1, 0, 1.4, 0.25, mul(BLACK, 1.1)), // the shoulders
    taper(1.3, 0.6, 1.2, 0.62, 0.4, 0, 2.5, 0.3, BLACK), // the neck
    taper(1.7, 0.75, 1.5, 0.8, 2.6, 0, 2.85, 0.4, BLACK, 0, 0.05), // the long head
    taper(1.5, 0.8, 1.2, 0.7, 0.3, 0, 5.45, 0.42, mul(BLACK, 1.15)), // its crown, flat
    bx(1.7, 0.32, 0.4, 0, 4.4, 0.85, mul(BLACK, 1.2)), // the brow
    taper(0.42, 0.6, 0.26, 0.3, 1.2, 0, 3.3, 0.95, mul(BLACK, 1.15)), // the nose
    bx(0.74, 0.14, 0.24, 0, 3.1, 0.88, mul(BLACK, 1.1)), // the lips
    taper(1.0, 0.6, 1.1, 0.66, 0.36, 0, 2.78, 0.64, BLACK), // the chin
  ];
  for (const e of [-1, 1]) g.push(bx(0.18, 1.6, 0.5, e * 0.88, 3.3, 0.3, mul(BLACK, 0.95)), bx(0.42, 0.34, 0.06, e * 0.4, 4.05, 0.98, [0.015, 0.015, 0.02])); // the ears, and the dark under the brow
  for (let i = 0; i < 10; i++) { // the paint fallen away
    const [y, w] = [1.5 + hsh(i, 7) * 3.8, 0.2 + hsh(7, i) * 0.4];
    g.push(bx(w, w * 0.8, 0.04, (hsh(i, 3) - 0.5) * (y > 2.6 ? 1.2 : 2.8), y, y > 2.6 ? (y > 4.3 && y < 4.7 ? 1.07 : 0.81) : 0.52, mul(PLASTER, 0.65 + 0.4 * hsh(i, 1))).translate(0, 0, i * 0.006)); // (none in another's plane)
  }
  p.put('wall', ...g.map((q) => p.onWall('v+', q, 0)));
}

/** The seventh chair, fallen to pieces before the far image: its back on its face, a post, the seat's boards, lying flat in the dust. */
function fallenChair(p: Pen, u: number, v: number): void {
  const c = mul(PANEL, 1.3);
  p.put('wood', set(bx(0.7, 0.08, 2.0, 0, 0, 0, c), u, 0, v, 0.4), set(bx(0.1, 0.1, 1.9, 0, 0, 0, mul(c, 0.9)), u + 0.9, 0, v - 0.5, 1.2), set(bx(0.74, 0.07, 0.3, 0, 0, 0, c), u - 0.8, 0, v + 0.7, 2.2), set(bx(0.74, 0.055, 0.28, 0, 0, 0, mul(c, 1.1)), u - 0.6, 0, v + 1.1, 2.0));
}

const steeple: RoomOwnFn = (x) => {
  const p = pen(x);
  for (const side of ['u+', 'u-', 'v+', 'v-'] as const) panelling(p, side); // (as high as the lancets' sills)
  const six = images();
  six.forEach(([u, v], k) => { // a lancet behind each image: the night in slits about its black head
    const [side, s] = nearestWall(u, v);
    lancet(p, side, s + Math.sign(s) * 0.06, 11 + k * 7); // (its jamb clear of the roof's tie beside it)
  });
  lancet(p, 'v+', -5.5, 3);
  lancet(p, 'v+', 5.5, 5);
  farImage(p);
  fallenChair(p, 2.2, 17.4);
  ladder(p, 'u-', 6);
  lillibridge(p, -p.inner + 2.4, 8.6);
  if (x.raised) p.put('trim', bx(0.1, p.h - 4.6, 0.1, 0, 4.6, 3.45, [0.18, 0.17, 0.18])); // the iron the bell hangs by, drawn up into the spire (render/vaults/hang.ts)
  else spireWell(p, 5.5, 3.45);
  cobwebs(p, 30, 3.4);
  const heads: [number, number][] = [six[2]!, [0, p.inner - 0.6], six[3]!]; // "titanic ropes of cobweb" from the head of each image to the next, sagging over the chairs, and up to the spire's rafters
  const ring: [number, number][] = [six[0]!, six[1]!, ...heads, six[4]!, six[5]!];
  for (let k = 0; k < ring.length - 1; k++) {
    const [a, b] = [ring[k]!, ring[k + 1]!];
    sag(p, 'cloth', [a[0] * 0.97, 4.85, a[1] * 0.97], [b[0] * 0.97, 4.85, b[1] * 0.97], 1.0 + hsh(k, 3) * 0.6, 0.04, mul(WEB, 0.9), k);
    sag(p, 'cloth', [a[0] * 0.97, 4.7, a[1] * 0.97], [Math.sign(a[0]) * 3.5, p.h - 0.25, 3.45 + Math.sign(a[1]) * 3], 0.9, 0.03, mul(WEB, 0.8), k + 20, 0.05);
  }
};

const nave: RoomOwnFn = (x) => {
  const p = pen(x);
  cobwebs(p, 14);
  for (let k = 0; k < 5; k++) sag(p, 'cloth', [-p.inner, 5.2, -5.6 + k * 2.8], [p.inner, 5.0, -6 + k * 3 + hsh(k, 1) * 1.5], 1.3 + hsh(k, 2) * 0.5, 0.045, WEB, k + 10); // "titanic ropes of cobweb stretching among the pointed arches"
  gasoliers(p, [[0, -3.5], [0, 3.5]]);
  for (const side of ['u+', 'u-'] as const) for (const s of p.places(side, LANCET.wide, LANCET.sill, LANCET.head, 1.7)) {
    lancet(p, side, s, Math.round(s * 10) + (side === 'u+' ? 9 : 17));
    slits(p, side, s);
  } // its great windows, their glass "blackened by soot"
  for (const side of ['u+', 'u-'] as const) panelling(p, side, 1.3);
};

const SPINES: readonly Rgb[] = [[0.3, 0.16, 0.12], [0.18, 0.22, 0.16], [0.36, 0.3, 0.2], [0.2, 0.18, 0.2]];

/** Shelves of books from the floor to the roof along a wall, between its doorways: "ceiling-high shelves of mildewed books". */
function bookshelves(p: Pen, side: Side, seed: number): void {
  const wood = mul(PANEL, 1.4);
  const lift = Math.min(p.h - 0.3, 4.2);
  for (const s of p.places(side, 1.2, 0, Math.min(p.h - 0.3, 4.2), 0).map((at) => at - 0.6)) {
    const g: Geo[] = [bx(1.1, lift, 0.04, 0, 0, 0.02, mul(wood, 0.6)), bx(0.06, lift, 0.34, -0.57, 0, 0.17, wood), bx(0.06, lift, 0.34, 0.57, 0, 0.17, wood)];
    const books: Geo[] = [];
    for (let y = 0.1; y < lift - 0.3; y += 0.46) {
      g.push(bx(1.14, 0.04, 0.32, 0, y, 0.18, wood));
      let b = -0.52;
      for (let n = 0; b < 0.5 && n < 20; n++) {
        const w = 0.04 + hsh(seed + s, y * 10 + n) * 0.05;
        const h = 0.24 + hsh(n, s + y) * 0.14;
        if (hsh(s * 3 + n, y + seed) < 0.12) { b += w * 2; continue; } // a gap where one was taken
        const lean = hsh(n + 3, s) < 0.1 ? 0.25 : 0;
        const c = mul(SPINES[n % 4]!, 0.7 + 0.4 * hsh(n, seed));
        const over = h * Math.sin(lean); // (a leaning one's foot stands out by as much as its head lies over)
        books.push(bx(w, h, 0.24, 0, 0, 0, mul(c, 0.9)).rotateZ(lean).translate(b + over + w / 2, y + 0.04, 0.17));
        b += over + w + 0.004;
      }
    }
    p.put('wood', ...g.map((q) => p.onWall(side, q, s + 0.6)));
    p.put('cloth', ...books.map((q) => p.onWall(side, q, s + 0.6)));
  }
}

/** The vestry: its ceiling-high shelves of mildewed books along both walls of its passage, web in the corners of the cases. */
const vestry: RoomOwnFn = (x) => {
  const p = pen(x);
  for (const side of ['u+', 'u-'] as const) bookshelves(p, side, side === 'u+' ? 3 : 7);
  cobwebs(p, 6);
};

/** A room of the church with only its webs and its dark panelling. */
const dusty = (webs: number, panelled = true, windows = 0): RoomOwnFn => (x) => {
  const p = pen(x);
  cobwebs(p, webs);
  if (panelled && x.r.def.kind === 'hall') for (const side of ['u+', 'u-', 'v+', 'v-'] as const) panelling(p, side, 1.5);
  if (windows) for (const side of ['u+', 'u-'] as const) for (const s of p.places(side, LANCET.wide, LANCET.sill, LANCET.head, windows === 1 ? 6 : 1.7)) {
    lancet(p, side, s, Math.round(s * 10) + windows * 5 + (side === 'u+' ? 3 : 0));
    slits(p, side, s);
  }
};

/** The choir: stalls of dark oak in a row along each wall of its passage, their canopies hung with web. */
const choir: RoomOwnFn = (x) => {
  const p = pen(x);
  cobwebs(p, 6);
  for (const side of ['u+', 'u-'] as const) {
    for (const s of p.places(side, 0.985, 0, 3, 0.015)) {
      const c = mul(PANEL, 1.2 + 0.2 * hsh(s, 4));
      p.put('wood', p.onWall(side, bx(0.96, 2.6, 0.06, 0, 0, 0.03, mul(c, 0.8)), s), p.onWall(side, bx(0.08, 2.6, 0.12, -0.448, 0, 0.1, c), s), p.onWall(side, bx(0.985, 0.1, 0.38, 0, 2.6, 0.19, c), s)); // its back, its post, its canopy (2026-12-22: 38 cm deep: at 42 the one by a doorway stood in the way through it)
      p.put('wood', p.onWall(side, taper(0.985, 0.18, 0.04, 0.04, 0.4, 0, 2.7, 0.28, mul(c, 1.1)), s)); // the canopy's gablet
    }
  }
};

/** The undercroft: the crypt's low vault, bones of the sect's dead in heaps along its walls, the web thick under its ribs. */
const undercroft: RoomOwnFn = (x) => {
  const p = pen(x);
  cobwebs(p, 10, 2.8);
  const rng = x.rng;
  for (const side of ['u+', 'u-', 'v+', 'v-'] as const) {
    for (const s of p.places(side, 1.8, 0, 0.6, 1.3)) {
      const g: Geo[] = [];
      for (let k = 0; k < 9; k++) g.push(rod([-0.7 + rng() * 1.4, 0.025, 0.1 + rng() * 0.4], [-0.7 + rng() * 1.4, 0.025 + rng() * 0.2, 0.1 + rng() * 0.4], 0.025, mul(BONE, 0.7 + 0.3 * rng()), 4));
      for (let k = 0; k < 3; k++) g.push(ball(0.1, -0.5 + k * 0.5 + rng() * 0.2, 0.1, 0.3 + rng() * 0.15, mul(BONE, 0.75 + 0.2 * rng()), 1.1, 1));
      p.put('wall', ...g.map((q) => p.onWall(side, q, s)));
    }
  }
};

/** The sacristy where Bowen's journal was hidden: the sect's robes on their pegs along the wall, stirring in the draught. */
const sacristy: RoomOwnFn = (x) => {
  const p = pen(x);
  cobwebs(p, 5);
  for (const side of ['u+', 'u-'] as const) {
    for (const s of p.places(side, 1.3, 0.6, 2.4, 0.1)) {
      p.put('wood', p.onWall(side, bx(1.3, 0.1, 0.08, 0, 2.15, 0.05, mul(PANEL, 1.3)), s), p.onWall(side, rod([0, 2.1, 0.06], [0, 2.1, 0.22], 0.025, mul(PANEL, 1.6), 5), s));
      const robe = [bx(0.6, 1.5, 0.06, 0, 0.6, 0, [0.1, 0.09, 0.12]), bx(0.5, 0.2, 0.18, 0, 1.9, 0, [0.1, 0.09, 0.12]), bx(0.12, 0.5, 0.02, 0, 1.35, 0.04, [0.38, 0.3, 0.14])]; // a black robe, its yoke, the star-figured stole
      const [u, v] = p.wallAt(side, s, 0.22);
      const turn = side === 'u+' ? -Math.PI / 2 : Math.PI / 2;
      p.move('cloth', robe.map((q) => set(q, u, 0, v, turn)), { pivot: [u, 2.1, v], axis: [Math.cos(turn), 0, -Math.sin(turn)], swing: 0.05, rate: 0.6 + 0.2 * hsh(s, 1), phase: s });
    }
  }
};

/** The belfry: the bell-frame's timbers overhead and the ropes, which stir though no bell rings. */
const belfry: RoomOwnFn = (x) => {
  const p = pen(x);
  cobwebs(p, 5);
  const top = p.h - 0.02;
  p.put('beam', bx(3.6, 0.22, 0.22, 0, top - 0.5, -0.9, PANEL), bx(3.6, 0.22, 0.22, 0, top - 0.5, 0.9, PANEL), bx(0.2, 0.2, 2.0, -1.2, top - 0.3, 0, mul(PANEL, 1.2)), bx(0.2, 0.2, 2.0, 1.2, top - 0.3, 0, mul(PANEL, 1.2)));
  for (let k = 0; k < 3; k++) {
    const u = -1.2 + k * 1.2;
    const len = 1.5 + hsh(k, 4) * 0.7;
    p.move('cloth', [bx(0.05, len, 0.05, u, top - 0.5 - len, 0.9, [0.44, 0.38, 0.28]), bx(0.09, 0.3, 0.09, u, top - 0.5 - len, 0.9, [0.4, 0.14, 0.12])], { pivot: [u, top - 0.5, 0.9], axis: [1, 0, 0.3], swing: 0.09, rate: 0.9 + k * 0.13, phase: k * 2 });
  }
  for (const side of ['u+', 'u-'] as const) if (p.free(side, 0, 1)) lancet(p, side, 0, side === 'u+' ? 61 : 67);
};

export const SW_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'starry_wisdom/steeple': steeple,
  'starry_wisdom/nave': nave,
  'starry_wisdom/aisle': dusty(8, true, 1),
  'starry_wisdom/chapel': dusty(9, true, 2),
  'starry_wisdom/loft': dusty(10),
  'starry_wisdom/undercroft': undercroft,
  'starry_wisdom/vestry': vestry,
  'starry_wisdom/sacristy': sacristy,
  'starry_wisdom/cloister': dusty(4, false, 2),
  'starry_wisdom/gallery': dusty(5, false, 2),
  'starry_wisdom/balcony': dusty(4),
  'starry_wisdom/choir': choir,
  'starry_wisdom/catacomb': dusty(4, false),
  'starry_wisdom/belfry': belfry,
};
