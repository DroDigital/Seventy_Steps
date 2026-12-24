/**
 * The Starry Wisdom church's own set pieces ("The Haunter of the Dark", 2026-12-12): the "curiously angled stone pillar some four feet
 * high" with the asymmetrical box of yellowish metal on it, its lid thrown back on the Shining Trapezohedron, "held by a metal band
 * around its centre, with seven queerly designed supports extending horizontally to angles of the box's inner wall"; one of the
 * "seven colossal images of crumbling, black-painted plaster, resembling more than anything else the cryptic carven megaliths of
 * mysterious Easter Island"; one of the "seven high-backed Gothic chairs"; the nave's hour-glass pulpit under its sounding-board hung
 * with web; the vestry's rotting desk with the leather-bound record book in cryptogram; and the organ of the loft, its pipes furred
 * with dust. Each in its own frame, front toward +z. Render only.
 */

import type { Prop } from '../../world/props';
import type { Piece } from '../propShapes';
import type { Rgb } from '../palette';
import { ball, bx, dr, fit, hsh, mul, Parts, rod, taper, turned, type Geo } from './wakingBKit';

const BLACK: Rgb = [0.085, 0.085, 0.095];
const PLASTER: Rgb = [0.5, 0.48, 0.43];
const OAK: Rgb = [0.21, 0.155, 0.115];
const WEB: Rgb = [0.46, 0.46, 0.48];
const BOX: Rgb = [0.62, 0.52, 0.22]; // "yellowish metal"
const STONE_RED: Rgb = [0.5, 0.05, 0.05]; // "nearly black, with red striations"
const PIPE: Rgb = [0.42, 0.4, 0.36]; // organ metal under its dust

/** A colossal image: a long-headed figure to its waist on a plinth, its black paint fallen away in patches, the plaster's crumbs at its foot. Five metres. */
function image(p: Prop): Piece[] {
  const s = p.seed;
  const dark = mul(BLACK, 0.85 + 0.3 * hsh(s, 1));
  const out = new Parts();
  out.add('stone',
    bx(2.3, 0.45, 1.7, 0, 0, 0, mul(dark, 1.25)), // the plinth
    taper(1.9, 1.2, 1.5, 1.0, 1.9, 0, 0.45, 0, dark), // the trunk
    taper(1.1, 0.9, 1.0, 0.85, 0.32, 0, 2.35, 0, mul(dark, 0.9)), // the neck
    taper(1.35, 1.2, 1.15, 1.05, 2.2, 0, 2.65, 0.02, dark, 0, 0.08), // the long head
    taper(1.15, 1.05, 0.9, 0.8, 0.25, 0, 4.85, 0.1, mul(dark, 1.1)), // its flat crown
    bx(1.42, 0.28, 0.42, 0, 4.05, 0.52, mul(dark, 1.15)), // the heavy brow
    taper(0.34, 0.5, 0.22, 0.24, 1.0, 0, 3.12, 0.74, mul(dark, 1.1)), // the long nose
    bx(0.62, 0.12, 0.2, 0, 2.96, 0.66, mul(dark, 1.05)), // the thin pursed lips
    taper(0.8, 0.5, 0.92, 0.56, 0.3, 0, 2.66, 0.44, dark), // the jutting chin
    bx(0.9, 0.15, 0.1, 0, 0.82, 0.62, mul(dark, 1.15)), // the hands laid across the belly
  );
  for (const e of [-1, 1]) {
    out.add('stone', bx(0.14, 1.3, 0.42, e * 0.72, 3.1, 0, mul(dark, 0.95)), bx(0.36, 0.3, 0.1, e * 0.33, 3.74, 0.56, [0.02, 0.02, 0.025])); // the long ears, and the sockets' shadow under the brow
    out.add('stone', bx(0.16, 1.25, 0.1, e * 0.66, 0.78, 0.6, mul(dark, 1.1))); // an arm, in low relief
  }
  // how far its front and its side stand from its middle at a height, as its trunk, neck and head are cut above (2026-12-22: the patches were set by one measure for each, and stood off it where it draws in)
  const run = (y: number, y0: number, h: number, a: number, b: number): number => a + (b - a) * Math.min(1, Math.max(0, (y - y0) / h));
  const faceAt = (y: number): number => (y > 4.03 && y < 4.35 ? 0.73 : y > 2.66 ? run(y, 2.65, 2.2, 0.62, 0.625) : y > 2.35 ? run(y, 2.35, 0.32, 0.45, 0.425) : run(y, 0.45, 1.9, 0.6, 0.5));
  const sideAt = (y: number): number => (y > 2.66 ? run(y, 2.65, 2.2, 0.675, 0.575) : y > 2.35 ? run(y, 2.35, 0.32, 0.55, 0.5) : run(y, 0.45, 1.9, 0.95, 0.75));
  for (let i = 0; i < 9; i++) { // where the paint and the plaster's skin have fallen away: patches standing a little proud of the black
    const [j, n] = i % 2 ? [(i - 1) / 2, 4] : [i / 2, 5]; // each in a height of its own (2026-12-22: two that overlapped lay in one plane where the image leans)
    const [y, w] = [0.6 + ((j + hsh(s, i * 3 + 2) * 0.2) / n) * 3.9, 0.18 + hsh(s, i * 3 + 3) * 0.34];
    const side = i % 2 ? (hsh(s, i * 3 + 4) < 0.5 ? -1 : 1) : (j + (hsh(s, 4) < 0.5 ? 0 : 1)) % 2 ? 1 : -1;
    const pale = mul(PLASTER, 0.7 + 0.4 * hsh(i, 5));
    if (i % 2) {
      const tall = Math.min(w * (0.7 + hsh(s, i)), 0.74);
      out.add('stone', bx(w, tall, 0.04, side * (0.12 + hsh(i, s) * 0.3), y, faceAt(y + tall / 2) + i * 0.003, pale));
    } else {
      const foot = y > 2.0 && y < 2.7 ? 1.6 : y;
      out.add('stone', bx(0.04, w * 1.3, w, side * (sideAt(foot + w * 0.65) + i * 0.003), foot, (hsh(i, s) - 0.5) * 0.4, pale));
    }
  }
  for (let i = 0; i < 7; i++) out.add('stone', ball(0.07 + hsh(s, 40 + i) * 0.1, (hsh(s, 50 + i) - 0.5) * 2.0, 0.05, 0.95 + hsh(s, 60 + i) * 0.25, mul(PLASTER, 0.6 + 0.3 * hsh(i, 9)), 0.6, 0)); // crumbs before the plinth
  return fit(out.done(), p.w / 1.25, p.h / 5.1, p.d / 0.9);
}

/** A high-backed Gothic chair: a box seat, a tall back of three lights under a crocketed gable, a rotted cushion. */
function chair(p: Prop): Piece[] {
  const c = mul(OAK, 0.85 + 0.3 * hsh(p.seed, 2));
  const out = new Parts();
  out.add('wood', bx(0.74, 0.1, 0.7, 0, 0.5, 0, c), bx(0.7, 0.4, 0.06, 0, 0.1, 0.3, mul(c, 0.85))); // the seat, and the panel under its front
  for (const e of [-1, 1]) {
    out.add('wood', bx(0.09, 0.5, 0.09, e * 0.33, 0, 0.3, c), bx(0.1, 2.0, 0.1, e * 0.34, 0, -0.31, c)); // a leg, and the back's post
    out.add('wood', bx(0.08, 0.07, 0.6, e * 0.34, 0.86, 0, c), bx(0.07, 0.3, 0.07, e * 0.34, 0.6, 0.28, c)); // an arm on its stump
    out.add('wood', rod([e * 0.36, 1.96, -0.31], [0, 2.38, -0.31], 0.045, c, 4), dr(0.05, 0.005, 0.2, e * 0.34, 2.0, -0.31, mul(c, 1.1), 4)); // the gable's rake, a pinnacle on the post
    out.add('wood', bx(0.05, 1.3, 0.04, e * 0.115, 0.62, -0.31, mul(c, 0.9))); // a mullion of the back
  }
  out.add('wood', bx(0.62, 1.34, 0.025, 0, 0.6, -0.325, mul(c, 0.62)), bx(0.7, 0.07, 0.07, 0, 1.9, -0.31, c), bx(0.7, 0.07, 0.07, 0, 0.6, -0.31, c)); // the back's panel behind its lights, and its rails
  out.add('wood', dr(0.05, 0.005, 0.24, 0, 2.36, -0.31, mul(c, 1.1), 4)); // the finial
  out.add('cloth', bx(0.6, 0.05, 0.54, 0, 0.6, 0.02, [0.2, 0.07, 0.07])); // what is left of its cushion
  out.add('cloth', bx(0.66, 0.012, 0.5, 0, 0.651, 0.02, mul(WEB, 0.55))); // the dust lying on it
  return fit(out.done(), p.w / 0.45, p.h / 2.4, p.d / 0.45);
}

/** The pillar and its box: a leaning, irregular prism of stone four feet high, carved in bands, the yellow box on its top with its lid thrown back, the stone held in its band. */
function altar(p: Prop, c: Rgb): Piece[] {
  const stone = mul(c, 0.55);
  const out = new Parts();
  const top = 1.22;
  out.add('stone',
    taper(1.05, 0.95, 0.98, 0.9, 0.16, 0, 0, 0, mul(stone, 0.9)), // its foot
    taper(0.82, 0.74, 0.62, 0.7, top - 0.16, 0, 0.16, 0, stone, 0.07, -0.03), // the shaft, leaning and narrowing unevenly: "curiously angled"
    taper(0.74, 0.8, 0.78, 0.84, 0.08, 0.07, top - 0.08, -0.03, mul(stone, 1.15)), // its cap, askew to the shaft
  );
  for (let k = 0; k < 3; k++) { // the bands of worn hieroglyphs about it
    const y = 0.32 + k * 0.28;
    const t = y / top;
    const [w, d] = [0.82 + (0.62 - 0.82) * t, 0.74 + (0.7 - 0.74) * t];
    out.add('stone', bx(w + 0.04, 0.05, d + 0.04, 0.07 * t, y, -0.03 * t, mul(stone, 0.7)));
    for (let i = 0; i < 5; i++) out.add('stone', bx(0.05, 0.1, 0.03, 0.07 * t - w / 2 + 0.1 + i * (w - 0.2) / 4, y + 0.07, -0.03 * t + d / 2 + 0.01, mul(stone, 1.25 + 0.2 * hsh(k, i))));
  }
  // the box: asymmetrical, its sides out of square, figures in low relief on them
  const [bx0, by0, bz0] = [0.08, top, -0.02];
  out.add('metal', taper(0.52, 0.4, 0.58, 0.46, 0.24, bx0, by0, bz0, BOX, 0.04, 0.02));
  for (let i = 0; i < 4; i++) out.add('metal', ball(0.04, bx0 - 0.2 + i * 0.13, by0 + 0.11, bz0 + 0.225 + i * 0.004, mul(BOX, 0.8 + 0.1 * (i % 2)), 1.4, 0)); // its figures
  out.add('metal', bx(0.5, 0.025, 0.37, bx0 + 0.04, by0 + 0.235, bz0 + 0.02, mul(BOX, 0.32))); // the dark of its inside, seen over its rim
  const lid = taper(0.58, 0.035, 0.56, 0.035, 0.46, 0, 0, 0, mul(BOX, 0.9)).rotateX(-0.35).translate(bx0 + 0.04, by0 + 0.25, bz0 - 0.23); // the lid, thrown back on its hinge
  out.add('metal', lid);
  // the band and its seven supports
  const [gx, gy, gz] = [bx0 + 0.04, by0 + 0.34, bz0 + 0.02];
  out.add('metal', dr(0.15, 0.15, 0.03, gx, gy - 0.015, gz, mul(BOX, 1.1), 7));
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + 0.3;
    out.add('metal', rod([gx + Math.sin(a) * 0.15, gy, gz + Math.cos(a) * 0.15], [gx + Math.sin(a) * 0.27, gy - 0.08, gz + Math.cos(a) * 0.2], 0.012, mul(BOX, 1.05), 4));
  }
  // the Shining Trapezohedron: a polyhedron of many irregular faces, nearly black, red-striated; it turns very slowly in its band
  const gem: Geo[] = [ball(0.11, gx, gy, gz, STONE_RED, 1.2, 0)];
  gem.push(bx(0.014, 0.26, 0.014, 0, -0.13, 0, [0.9, 0.22, 0.16]).rotateZ(0.5).translate(gx, gy, gz), bx(0.19, 0.014, 0.014, gx, gy, gz, [0.9, 0.22, 0.16])); // its striae
  out.move('glow', gem, { pivot: [gx, gy, gz], axis: [0.2, 1, 0.1], spin: 0.12 });
  // the dust of decades on the stone's foot, and the stain the box's metal has left running down the shaft
  out.add('stone', bx(0.04, 0.6, 0.12, 0.38, top - 0.66, 0.1, mul(BOX, 0.32)));
  return fit(out.done(), p.w / 0.62, p.h / 1.9, p.d / 0.62);
}

/** The hour-glass pulpit: an eight-sided tub on a waist of wood, its stair up its side, and over it the sounding-board on its post, hung with web. */
function pulpit(p: Prop): Piece[] {
  const c = mul(OAK, 1.1);
  const out = new Parts();
  const x0 = 0.6; // the tub stands to one side of the piece's middle, its stair to the other
  out.add('wood', turned([[0, 0], [0.85, 0], [0.85, 0.12], [0.5, 0.3], [0.3, 0.9], [0.36, 1.15], [0.9, 1.55], [0.92, 2.55], [0.84, 2.55], [0.84, 1.62], [0, 1.6]], 8, c, x0)); // foot, waist and tub
  out.add('wood', bx(0.16, 3.9, 0.16, x0, 0, -0.9, mul(c, 0.9)), bx(0.5, 0.06, 0.4, x0, 2.6, 0.72, mul(c, 1.1))); // the board's post behind, and the book-rest on the tub's front
  for (let i = 0; i < 6; i++) out.add('wood', bx(0.26, (i + 1) * 0.26, 0.7, x0 - 2.3 + i * 0.26, 0, -0.1, mul(c, 0.8 + 0.04 * (i % 2)))); // its stair, climbing to the tub's side
  out.add('wood', rod([x0 - 2.4, 0.9, 0.25], [x0 - 0.9, 2.45, 0.25], 0.03, mul(c, 1.2), 5), dr(0.04, 0.04, 0.9, x0 - 2.4, 0, 0.25, mul(c, 1.2), 6)); // its rail
  out.add('wood', turned([[0, 3.7], [1.15, 3.7], [1.2, 3.86], [0.3, 4.1], [0, 4.2]], 8, mul(c, 0.95), x0), dr(0.07, 0.01, 0.3, x0, 3.4, 0, c, 6), bx(0.12, 0.14, 0.9, x0, 3.62, -0.5, mul(c, 0.9))); // the sounding-board, its pendant, and the arm that holds it to the post
  out.add('cloth', bx(0.46, 0.03, 0.34, x0, 2.66, 0.72, [0.6, 0.57, 0.48])); // a book left open on the rest
  const web: Geo[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const l = 0.4 + hsh(p.seed, i) * 0.9;
    web.push(bx(0.34, l, 0.012, 0, -l, 0, mul(WEB, 0.8 + 0.3 * hsh(i, 1))).rotateY(a + Math.PI / 2).translate(x0 + Math.sin(a) * 1.1, 3.72, Math.cos(a) * 1.1));
  }
  out.move('cloth', web, { pivot: [x0, 3.72, 0], axis: [1, 0, 0.4], swing: 0.03, rate: 0.6, phase: p.seed });
  return fit(out.done(), p.w / 1.8, p.h / 4.2, p.d / 1.2);
}

/** The vestry's desk: a slant-topped desk gone soft with rot, its record book open, a guttered candle, papers fallen about its feet. */
function desk(p: Prop): Piece[] {
  const c = mul(OAK, 1.2);
  const out = new Parts();
  out.add('wood', bx(1.7, 0.08, 0.9, 0, 0.82, 0, c), bx(1.7, 0.5, 0.06, 0, 0.32, -0.42, mul(c, 0.8)), bx(0.5, 0.6, 0.8, -0.58, 0.22, 0, mul(c, 0.9)), bx(0.5, 0.6, 0.8, 0.58, 0.22, 0, mul(c, 0.9)));
  for (const e of [-1, 1]) for (const f of [-1, 1]) out.add('wood', bx(0.08, 0.22, 0.08, e * 0.78, 0, f * 0.38, c));
  out.add('wood', bx(1.6, 0.3, 0.2, 0, 0.9, -0.34, mul(c, 0.9))); // the pigeon-holes at its back
  for (let i = 0; i < 4; i++) out.add('wood', bx(0.4, 0.14, 0.03, (i % 2 ? 0.58 : -0.58), 0.3 + Math.floor(i / 2) * 0.24, 0.41, mul(c, 0.7))); // its drawers' fronts
  out.add('cloth', bx(0.5, 0.05, 0.36, 0.1, 0.9, 0.16, [0.3, 0.2, 0.14]), bx(0.22, 0.012, 0.32, -0.02, 0.95, 0.16, [0.74, 0.7, 0.58]), bx(0.22, 0.012, 0.32, 0.22, 0.95, 0.16, [0.7, 0.66, 0.54])); // the record book, open
  for (let i = 0; i < 5; i++) out.add('cloth', bx(0.2, 0.01, 0.27, (hsh(p.seed, i) - 0.5) * 1.4, 0.012 + i * 0.002, 0.5 + hsh(i, p.seed) * 0.15, mul([0.7, 0.66, 0.54], 0.7 + 0.3 * hsh(i, 3))).rotateY((hsh(i, 7) - 0.5) * 0.5)); // leaves on the floor
  out.add('wax', dr(0.035, 0.03, 0.1, -0.62, 0.9, 0.2, [0.8, 0.76, 0.62], 6));
  out.add('metal', dr(0.08, 0.05, 0.03, -0.62, 0.87, 0.2, [0.4, 0.34, 0.2], 8));
  return fit(out.done(), p.w / 0.9, p.h / 1.2, p.d / 0.5);
}

/** The organ of the loft: a case of dark oak against the wall, its towers of pipes in three flats, the console below with its keys and stops, all furred with dust and hung with web. Its back to −z. */
function organ(p: Prop): Piece[] {
  const c = mul(OAK, 0.95);
  const out = new Parts();
  out.add('wood', bx(4.2, 1.1, 1.3, 0, 0, -0.15, mul(c, 0.85)), bx(4.4, 0.12, 1.4, 0, 1.1, -0.15, c)); // the case's foot and its ledge
  out.add('wood', bx(4.2, 3.5, 0.5, 0, 1.22, -0.55, mul(c, 0.7))); // the case's back, behind the pipes
  out.add('wood', bx(1.6, 0.9, 0.7, 0, 0.4, 0.75, mul(c, 1.1)), bx(1.7, 0.08, 0.8, 0, 1.3, 0.72, c)); // the console, before the case
  out.add('bone', bx(1.3, 0.04, 0.16, 0, 0.92, 1.08, [0.66, 0.62, 0.5]), bx(1.3, 0.04, 0.14, 0, 1.04, 1.06, [0.62, 0.58, 0.46])); // its two manuals, the ivory gone yellow
  for (let i = 0; i < 12; i++) {
    const x = -0.7 + (i % 6) * 0.06 + (i >= 6 ? 1.04 : 0);
    out.add('wood', rod([x, 1.42, 0.7], [x, 1.42, 0.82], 0.022, [0.5, 0.42, 0.3], 6)); // its stops, either side of the music desk
  }
  const flats = [[-1.45, 9, 3.4], [0, 11, 3.75], [1.45, 9, 3.4]] as const;
  for (const [x, n, tall] of flats) {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const h = tall * (0.62 + 0.38 * Math.sin(t * Math.PI)); // longest in the middle of each flat
      const px = x + (t - 0.5) * 1.15;
      out.add('metal', dr(0.05, 0.05, h, px, 1.22, -0.12, mul(PIPE, 0.85 + 0.25 * hsh(i, x)), 8), taper(0.1, 0.06, 0.01, 0.01, 0.16, px, 1.22 + 0.14, -0.06, [0.05, 0.05, 0.05])); // a pipe, and its mouth
    }
    out.add('wood', bx(1.28, 0.24, 0.5, x, 1.22 + tall - 0.03, -0.3, mul(c, 1.1)), dr(0.06, 0.005, 0.3, x, 1.22 + tall + 0.2, -0.3, mul(c, 1.1), 4)); // the flat's cornice and its pinnacle
  }
  out.add('cloth', bx(4.1, 0.012, 0.9, 0, 1.235, -0.15, mul(WEB, 0.5))); // the dust lying on the ledge
  const web: Geo[] = [];
  for (let i = 0; i < 7; i++) web.push(bx(0.5 + hsh(i, p.seed) * 0.4, 0.5 + hsh(p.seed, i) * 1.1, 0.012, -1.9 + i * 0.63, 4.6 - (0.5 + hsh(p.seed, i) * 1.1), 0.12 + (i % 2) * 0.016, mul(WEB, 0.8 + 0.3 * hsh(i, 2))));
  out.move('cloth', web, { pivot: [0, 4.6, 0.12], axis: [1, 0, 0], swing: 0.04, rate: 0.5, phase: p.seed * 0.3 });
  return fit(out.done(), p.w / 2.2, p.h / 4.9, p.d / 1.1);
}

export const SW_SHAPES = { sw_image: image, sw_chair: chair, sw_altar: altar, sw_pulpit: pulpit, sw_desk: desk, sw_organ: organ };
