/**
 * Curwen's catacombs (2026-12-13; "The Case of Charles Dexter Ward"): what is built into the rooms under the Pawtuxet bungalow and the
 * pieces of the laboratory's set, as Dr. Willett found them: masonry passages white with nitre; the room of the leaden jars, the one
 * kind lettered "Custodes" and the other "Materia", Phaleron jugs and lekythoi on their shelves; the deep stone wells "capped with pierced
 * slabs" from which things whined; the great pillared hall with its altar, the formulae on its walls, the Dragon's Head carved over the
 * altar and the Dragon's Tail over the way out, and on the altar the shallow kylix of greenish powder that was a man's essential saltes.
 * Render only.
 */

import { bowlFire } from '../fireSpot';
import { fitWallPatch, wash } from '../wallWash';
import * as THREE from 'three';
import { DUNGEON } from '../../data/tuning';
import type { Prop } from '../../world/props';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import type { Piece } from '../propShapes';
import type { RoomCtx, RoomOwnFn } from '../roomOwn';
import type { ShapeFn } from './types';
import { BONE, BRASS, CHALK, IRON, PAPER, ball, bar, bx, chain, cy, fuse, hash, lay, moved, rod, rough, spine, turn, turned, Quads, type G } from './wakingAKit';
import { alongWalls, onSide, stops, wallsOf, type Seg } from './wakingARoom';

const LEAD: Rgb = [0.4, 0.41, 0.43];
const NITRE: Rgb = [0.84, 0.84, 0.8];
const SALTES: Rgb = [0.4, 0.46, 0.3]; // the greenish powder: a dull grey-green, nothing of the anomaly's
const SLAB: Rgb = [0.58, 0.58, 0.54];
const BRONZE: Rgb = [0.42, 0.3, 0.16];

/** Nitre crusted white on the masonry, and running down it in streaks. */
function nitre(x: RoomCtx): void {
  alongWalls(x, 1.5, (s, w, k) => {
    if (hash(s, k, x.r.x) < 0.4) return null;
    const g: G[] = [];
    const y = 2.4 + hash(k, s) * 2.8;
    const r = 0.25 + hash(k, 1) * 0.4;
    g.push(wash(r * 1.8, r, s, y, 0.035, NITRE, k + s, { strength: 0.5 })); // (2026-12-14: worked into the masonry, its runs too: render/wallWash.ts)
    for (let j = 0; j < 3; j++) {
      const run = 0.6 + hash(k, j) * 1.4;
      g.push(wash(0.06 + hash(j, k) * 0.05, run / 2, s + (j - 1) * 0.2, y - 0.4 - hash(k, j) * 0.6, 0.036, NITRE, k * 3 + j, { strength: 0.42, rough: 0.2, foot: -0.6 }));
    }
    return fitWallPatch(fuse(g), w.s0, w.s1);
  }, 'trim', { edge: 0.6, door: 2.1 });
}

/** A lead jar of the shelves: a Phaleron jug (round-bellied, short-necked, a handle) or a lekythos (tall and narrow, one handle). */
function jar(s: number, y: number, d: number, k: number): G {
  // only the half of it that looks out from the shelf is turned: its back is to the wall and never seen
  const half = (pts: readonly (readonly [number, number])[]): G => tint(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 4, -Math.PI / 2, Math.PI).translate(s, y, d), LEAD);
  if (k % 2) return fuse([half([[0, 0], [0.11, 0.02], [0.14, 0.12], [0.07, 0.22], [0.06, 0.28], [0, 0.28]]), bar([s + 0.1, 0.18 + y, d], [s + 0.14, 0.1 + y, d], 0.025, LEAD)]);
  return fuse([half([[0, 0], [0.06, 0.02], [0.065, 0.26], [0.025, 0.33], [0.045, 0.43], [0, 0.43]]), bar([s + 0.03, 0.38 + y, d], [s + 0.07, 0.3 + y, d], 0.02, LEAD)]);
}

/** Shelves of the leaden jars along a wall, from `y0` up, each jar with its paper label (Custodes, Materia). */
/** Where along the right-hand wall (u+) the altar stands: in the bay between its two middle pillars (data/hallSetsEarth.ts, side 5.5),
 * the Dragon's Head over it; the Tail across is cut at the left-hand wall's middle. */
const ALTAR_S = 5.5;
const signAt = (w: Seg): number => (w.side === 'u+' ? ALTAR_S : 0);

function jarShelves(x: RoomCtx, y0: number, rows: number, step: number, o: { sides?: readonly Seg['side'][]; edge?: number; bare?: number; clear?: number } = {}): void {
  const [wood, jars, labels]: G[][] = [[], [], []];
  for (const w of wallsOf(x)) {
    if (o.sides && !o.sides.includes(w.side)) continue;
    for (const s of stops(x, w, step, o.edge ?? 1, 2.4)) {
      if (o.bare && hash(s, w.inner, 31) < o.bare) continue; // a bay of bare nitred wall between the shelves
      if (o.clear && Math.abs(s - signAt(w)) < o.clear) continue; // kept clear about what is cut there
      const len = step - 0.2;
      const shelf: G[] = [];
      const jj: G[] = [];
      const ll: G[] = [];
      for (let r = 0; r < rows; r++) {
        const y = y0 + r * 0.62;
        shelf.push(bx(len, 0.05, 0.38, s, y, 0.19, [0.3, 0.24, 0.18])); // (clear of a lane's doorway at its end, 2026-12-22: there a deeper shelf was taken out and its jars left standing on the air)
        for (let k = 0; k < Math.floor(len / 0.3); k++) {
          if (hash(k, r, s) < 0.12) continue;
          const px = s - len / 2 + 0.18 + k * 0.3;
          jj.push(jar(px, y + 0.05, 0.22, k + r));
          ll.push(bx(0.08, 0.06, 0.005, px, y + 0.16, 0.22 + ((k + r) % 2 ? 0.138 : 0.066), PAPER)); // on its jar, round-bellied or tall
        }
      }
      shelf.push(bx(0.06, rows * 0.62, 0.38, s - len / 2, y0 - 0.1, 0.19, [0.26, 0.2, 0.15]), bx(0.06, rows * 0.62, 0.38, s + len / 2, y0 - 0.1, 0.19, [0.26, 0.2, 0.15]));
      wood.push(onSide(fuse(shelf), w.side, w.inner));
      jars.push(onSide(fuse(jj), w.side, w.inner));
      labels.push(onSide(fuse(ll), w.side, w.inner));
    }
  }
  if (wood.length) lay(x, 'wood', fuse(wood));
  if (jars.length) lay(x, 'trim', fuse(jars));
  if (labels.length) lay(x, 'cloth', fuse(labels));
}

/** One of the deep stone wells, its pierced slab over it: a kerb of dressed stone, the slab, its round holes black. Its middle at (u, v). */
function well(u: number, v: number, r: number, open: number): { stone: G; holes: G } {
  const stone: G[] = [];
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    stone.push(turn(bx(r * 0.56, 0.12, 0.3, u + Math.cos(a) * (r + 0.15), 0, v + Math.sin(a) * (r + 0.15), [SLAB[0] * 0.9, SLAB[1] * 0.9, SLAB[2] * 0.88]), [u + Math.cos(a) * (r + 0.15), 0, v + Math.sin(a) * (r + 0.15)], 0, -a + Math.PI / 2, 0));
  }
  const holes: G[] = [];
  const [cx, cz, tilt] = [u + open * r * 0.9, v + open * 0.2, open ? 0.08 : 0];
  stone.push(turn(cy(r, r, 0.12, 20, cx, 0.02, cz, SLAB), [cx, 0.08, cz], 0, 0, tilt));
  for (let k = 0; k < 7; k++) {
    const [hx, hz] = k === 0 ? [0, 0] : [Math.cos((k / 6) * Math.PI * 2) * r * 0.55, Math.sin((k / 6) * Math.PI * 2) * r * 0.55];
    holes.push(turn(tint(new THREE.CircleGeometry(r * 0.12, 8).rotateX(-Math.PI / 2).translate(cx + hx, 0.15, cz + hz), [0.02, 0.02, 0.02]), [cx, 0.08, cz], 0, 0, tilt));
  }
  if (open) holes.push(tint(new THREE.CircleGeometry(r, 16).rotateX(-Math.PI / 2).translate(u, 0.04, v), [0.01, 0.01, 0.01]));
  return { stone: fuse(stone), holes: fuse(holes) };
}

/** A line of the formulae, chalked across the stone: words of strokes, the hooks and loops of an alphabet older than the Arabic (flat
 * strokes on the wall's face, gathered straight into one geometry: a wall of them is thousands). */
function formula(s0: number, s1: number, y: number, seed: number): G {
  const q = new Quads();
  const z = 0.034;
  const stroke = (x0: number, y0: number, x1: number, y1: number, t: number): void => { // a stroke of width t from (x0, y0) to (x1, y1)
    const [dx, dy] = [x1 - x0, y1 - y0];
    const l = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [(-dy / l) * t, (dx / l) * t];
    q.quad([x0 - nx / 2, y0 - ny / 2, z], [dx, dy, 0], [nx, ny, 0], CHALK);
  };
  for (let s = s0, k = 0; s < s1; k++) {
    const word = 3 + Math.floor(hash(k, seed) * 5);
    for (let j = 0; j < word && s < s1; j++, s += 0.13) {
      const kind = Math.floor(hash(j, k, seed) * 4);
      if (kind === 0) stroke(s, y, s, y + 0.12, 0.02);
      else if (kind === 1) for (let a = 0; a < 5; a++) { // a hook, open below
        const [t0, t1] = [-0.3 + a * 0.84, -0.3 + (a + 1) * 0.84];
        stroke(s + Math.cos(t0) * 0.045, y + 0.06 + Math.sin(t0) * 0.045, s + Math.cos(t1) * 0.045, y + 0.06 + Math.sin(t1) * 0.045, 0.018);
      }
      else if (kind === 2) { stroke(s - 0.045, y + 0.03, s + 0.045, y + 0.09, 0.02); stroke(s - 0.03, y, s - 0.03, y + 0.06, 0.02); }
      else { stroke(s - 0.05, y + 0.11, s + 0.05, y + 0.11, 0.02); stroke(s + 0.04, y, s + 0.04, y + 0.1, 0.02); }
    }
    s += 0.18;
  }
  return q.geo();
}

/** The Dragon's Head (☊), cut deep over the altar: a ring open below, a knob at each foot; turned over, it is the Dragon's Tail (☋). Built in a wall's frame. */
function dragon(s: number, y: number, size: number, tail: boolean, c: Rgb): G {
  const parts: G[] = [tint(new THREE.TorusGeometry(size, size * 0.11, 8, 28, Math.PI * 1.3).rotateZ(-Math.PI * 0.15).translate(0, 0, 0), c)];
  for (const e of [-1, 1]) {
    const a = e < 0 ? Math.PI * 1.15 : -Math.PI * 0.15;
    parts.push(tint(new THREE.TorusGeometry(size * 0.24, size * 0.09, 6, 18).translate(Math.cos(a) * size, Math.sin(a) * size - size * 0.24, 0), c));
  }
  const g = fuse(parts);
  if (tail) g.rotateZ(Math.PI);
  return g.translate(s, y, size * 0.12 + 0.03);
}

/** The laboratory, the great pillared hall: the Dragon's Head over the altar on the right-hand wall, in the bay between its middle pillars
 * (the far wall's middle is kept for the hall's own gate, world/hallSet.ts), the formulae in rows, the room's leaden jars, the wells. */
function laboratory(x: RoomCtx): void {
  const F = x.half - 0.5;
  lay(x, 'trim', onSide(dragon(ALTAR_S, 4.1, 1.35, false, [0.66, 0.66, 0.62]), 'u+', F)); // over the altar (data/hallSetsEarth.ts stands it at 90 degrees, side 5.5)
  lay(x, 'trim', onSide(dragon(0, 4.6, 0.8, true, [0.6, 0.6, 0.56]), 'u-', F)); // the Tail across from it
  lay(x, 'shine', onSide(fuse([formula(-9.5, 9.5, 4.9, 1), formula(-9.5, 9.5, 4.4, 2), formula(-9.5, 9.5, 3.9, 3), formula(-6, 6, 3.4, 7)]), 'v+', F));
  // the formulae chalked along the side walls too, a band of them high, as Ward copied them out (clear of the two signs)
  alongWalls(x, 7, (s, w) => (Math.abs(s - signAt(w)) < 5 ? null : fuse([formula(s - 3, s + 3, 4.7, Math.round(s)), formula(s - 3, s + 3, 4.25, Math.round(s) + 1)])), 'shine', { sides: ['u+', 'u-'], edge: 3.5 });
  // the room of the leaden jars along both sides, high, over the cases of saltes that stand at the walls (2.2 m); none behind the altar or under the Tail
  jarShelves(x, 2.52, 3, 2.6, { sides: ['u+', 'u-'], edge: 2, bare: 0.4, clear: 4.2 });
  // the braziers either side of the altar are the hall set's (wa_cur_brazier: a dressing's light is a fire only where the kit keeps flames); the censers swing before it
  const H = x.top - x.floor;
  for (const [u, v, k] of [[F - 3.4, ALTAR_S - 2.4, 0], [F - 3.4, ALTAR_S + 2.4, 1], [F - 5.2, ALTAR_S, 2]] as const) {
    const g = fuse([chain(u, H, v, H - 3.9, IRON, 0.14), bar([u, 3.95, v - 0.18], [u, 3.95, v + 0.18], 0.02, BRONZE), turned([[0, 0], [0.16, 0.02], [0.2, 0.14], [0.12, 0.26], [0.03, 0.34], [0, 0.34]], 10, u, 3.6, v, BRONZE)]);
    lay(x, 'trim', moved(g, { pivot: [u, H, v], axis: [0.3, 0, 1], swing: 0.05, rate: 0.6, phase: k * 2.1 }));
  }
  // the wells in the hall's floor beyond the fight, their slabs on, one of them pushed aside
  const [stone, holes]: G[][] = [[], []];
  for (const [u, v, open] of [[-17, 17, 0], [17, 17, 1], [-17.5, -12, 0], [17.5, -12, 0]] as const) {
    const w = well(u, v, 1.0, open);
    stone.push(w.stone);
    holes.push(w.holes);
  }
  lay(x, 'trim', fuse(stone));
  lay(x, 'trim', fuse(holes));
  nitre(x);
}

/** The pits: the wells' slabs heaved off and leant at the walls, the iron rings and chains, a windlass at the edge with its rope gone down. */
function pits(x: RoomCtx): void {
  alongWalls(x, 3, (s, _w, k) => {
    const g: G[] = [turn(cy(0.85, 0.85, 0.12, 18, 0, 0, 0, SLAB).rotateX(Math.PI / 2).translate(s, 0.85, 0.3), [s, 0, 0.3], -0.22, 0, 0)];
    for (let j = 0; j < 7; j++) {
      const [hx, hy] = j === 0 ? [0, 0] : [Math.cos((j / 6) * Math.PI * 2) * 0.47, Math.sin((j / 6) * Math.PI * 2) * 0.47];
      g.push(turn(tint(new THREE.CircleGeometry(0.1, 8).translate(s + hx, 0.85 + hy, 0.425), [0.02, 0.02, 0.02]), [s, 0, 0.3], -0.22, 0, 0)); // (2026-12-22: cut in the slab's face: they were sunk in its middle, never seen)
    }
    g.push(tint(new THREE.TorusGeometry(0.12, 0.025, 5, 10).translate(s + 1.3, 1.9, 0.06), IRON));
    if (k % 2) g.push(chain(s + 1.3, 1.78, 0.08, 1.0, IRON, 0.1));
    return fuse(g);
  }, 'trim', { edge: 1.2, door: 2.3 });
  const [U, V] = [-4.7, x.half - DUNGEON.ledge + 0.6]; // at the pit's edge, to one side of the way on (2026-12-22: it stood across the far doorway, and lost its crank and a post to it)
  lay(x, 'beam', fuse([bx(0.14, 1.1, 0.14, U - 1, 0, V, [0.3, 0.24, 0.18]), bx(0.14, 1.1, 0.14, U + 1, 0, V, [0.3, 0.24, 0.18]), rod([U - 1.1, 0.95, V], [U + 1.1, 0.95, V], 0.09, 0.09, 8, [0.32, 0.26, 0.18])]));
  lay(x, 'trim', bar([U, 0.95, V - 0.1], [U, -3, V - 0.95], 0.03, [0.46, 0.4, 0.3]));
  nitre(x);
}

/** The pens: iron grilles across the alcoves where things were kept, straw rotting behind them, chains at the walls. */
function pens(x: RoomCtx): void {
  alongWalls(x, 2.6, (s, _w, k) => {
    const g: G[] = [bx(2.2, 0.08, 0.08, s, 2.6, 0.32, IRON), bx(2.2, 0.08, 0.08, s, 0.05, 0.32, IRON), ...[-1, 1].flatMap((e) => [bx(0.06, 2.72, 0.06, s + e * 1.13, 0, 0.32, IRON), ...[0.3, 2.61].map((y) => bx(0.05, 0.05, 0.3, s + e * 1.13, y, 0.15, IRON))])]; // hung between posts stayed to the wall
    for (let j = 0; j <= 9; j++) if (!(k % 3 === 0 && j > 2 && j < 6)) g.push(bx(0.035, 2.6, 0.035, s - 1.1 + j * 0.244, 0.05, 0.32, IRON)); // one with bars bent out
    if (k % 3 === 0) for (let j = 3; j < 6; j++) g.push(turn(bx(0.035, 2.4, 0.035, s - 1.1 + j * 0.244, 0.1, 0.32, IRON), [s - 1.1 + j * 0.244, 1.3, 0.32], 0.35, 0, (j - 4) * 0.25));
    return fuse(g);
  }, 'trim', { edge: 1.2, door: 2.3 });
  nitre(x);
}

/** The charnel and the ossuary: bones stacked at the walls' feet, skulls in rows on them. */
function charnel(x: RoomCtx): void {
  alongWalls(x, 1.2, (s, _w, k) => {
    const g: G[] = [];
    for (let row = 0; row < 12; row++) for (let m = 0; m < 4; m++) { // laid like cordwood, twelve courses of four (2026-12-22: one to a course hung clear of the next)
      const [j, z] = [row * 4 + m, 0.085 + m * 0.075 + (row % 2) * 0.025]; // (nowhere past 39 cm: by a doorway the last of them stood in the way through it)
      g.push(rod([s - 0.5, 0.03 + row * 0.052, z + (hash(j, k) - 0.5) * 0.04], [s + 0.5, 0.03 + row * 0.052, z + (hash(k, j) - 0.5) * 0.04], 0.03, 0.028, 5, [BONE[0] * (0.85 + hash(j, 2) * 0.1), BONE[1] * 0.86, BONE[2] * 0.8]));
    }
    for (let j = 0; j < 4; j++) g.push(ball(0.1, s - 0.38 + j * 0.25, 0.73, 0.25, BONE, 1.1));
    return fuse(g);
  }, 'trim', { edge: 0.6, door: 2.1 });
  nitre(x);
}

/** Curwen's study: his books on their shelves, his star charts and diagrams pinned, a reading lamp. */
function study(x: RoomCtx): void {
  const [wood, books, charts]: G[][] = [[], [], []];
  for (const w of wallsOf(x)) {
    for (const s of stops(x, w, 2.2, 1.2, 2.4)) {
      if (w.side === 'v+' && Math.abs(s) < 2) { // the charts on the far wall
        charts.push(onSide(fuse([bx(1.2, 0.9, 0.01, s, 1.9, 0.04, PAPER), tint(new THREE.TorusGeometry(0.32, 0.01, 3, 24).translate(s, 2.35, 0.05), [0.3, 0.24, 0.2]), tint(new THREE.TorusGeometry(0.18, 0.01, 3, 24).translate(s, 2.35, 0.05), [0.3, 0.24, 0.2])]), w.side, w.inner));
        continue;
      }
      const sh: G[] = [];
      const bk = new Quads();
      for (let r = 0; r < 6; r++) {
        sh.push(bx(2.0, 0.04, 0.32, s, 0.3 + r * 0.45, 0.16, [0.24, 0.16, 0.1]));
        for (let px = s - 0.95, k = 0; px < s + 0.92; k++) { const bw = 0.04 + hash(k, r, s) * 0.05; spine(bk, bw, 0.24 + hash(r, k) * 0.14, 0.24, px + bw / 2, 0.34 + r * 0.45, 0.14, [0.18 + hash(k, 1) * 0.2, 0.12 + hash(k, 2) * 0.08, 0.08]); px += bw + 0.005; }
      }
      wood.push(onSide(fuse(sh), w.side, w.inner));
      books.push(onSide(bk.geo(), w.side, w.inner));
    }
  }
  if (wood.length) lay(x, 'wood', fuse(wood));
  if (books.length) lay(x, 'cloth', fuse(books));
  if (charts.length) lay(x, 'cloth', fuse(charts));
  nitre(x);
}

/** The cellar of the bungalow and its storeroom: the stout beams that carry the floor overhead, crates stencilled from the ships. */
function cellar(x: RoomCtx): void {
  const H = x.top - x.floor;
  for (let v = -x.half + 1; v < x.half - 0.5; v += 2) lay(x, 'beam', bar([-2, H - 0.2, v], [2, H - 0.2, v], 0.24, [0.26, 0.2, 0.15], 0.3));
  nitre(x);
}

const crypt = (extra?: (x: RoomCtx) => void): RoomOwnFn => (x) => { nitre(x); extra?.(x); };

export const CURWEN_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'curwen_catacombs/laboratory': laboratory,
  'curwen_catacombs/pits': pits,
  'curwen_catacombs/pens': pens,
  'curwen_catacombs/charnel': charnel,
  'curwen_catacombs/ossuary': charnel,
  'curwen_catacombs/study': study,
  'curwen_catacombs/saltes': (x) => { jarShelves(x, 0.4, 4, 1.8, { bare: 0.3 }); nitre(x); },
  'curwen_catacombs/cellar': cellar,
  'curwen_catacombs/storeroom': cellar,
  'curwen_catacombs/cistern': crypt(),
  'curwen_catacombs/steps': crypt(),
  'curwen_catacombs/crypt': crypt(),
  'curwen_catacombs/catacomb': crypt(),
  'curwen_catacombs/niches': crypt(),
  'curwen_catacombs/cloister': crypt(),
  'curwen_catacombs/vestibule': crypt((x) => alongWalls(x, 9, (s) => formula(s - 1.4, s + 1.4, 3.6, Math.round(s * 3)), 'shine', { edge: 1 })),
  'curwen_catacombs/passage': crypt(),
};

// ---------------------------------------------------------------- the laboratory's set piece

/** The altar of the great hall on its stepped dais: the slab, candles guttered on it, and the shallow kylix of greenish powder. */
function altar(p: Prop): Piece[] {
  const [w, d, h] = [p.w, p.d, p.h];
  const stone: G[] = [rough(bx(w * 2, 0.22, d * 2, 0, 0, 0, [SLAB[0] * 0.8, SLAB[1] * 0.8, SLAB[2] * 0.78]), 0.02, p.seed), rough(bx(w * 1.7, 0.22, d * 1.6, 0, 0.22, 0, [SLAB[0] * 0.88, SLAB[1] * 0.88, SLAB[2] * 0.86]), 0.02, p.seed + 1), bx(w * 1.1, h - 0.66, d * 0.8, 0, 0.44, 0, [SLAB[0] * 0.92, SLAB[1] * 0.92, SLAB[2] * 0.9]), bx(w * 1.3, 0.2, d * 1.0, 0, h - 0.22, 0, SLAB)];
  const metal: G[] = [turned([[0, 0], [0.06, 0], [0.04, 0.05], [0.03, 0.09], [0.24, 0.12], [0.26, 0.16], [0, 0.135]], 16, 0, h - 0.02, 0, BRONZE), bar([0.22, h + 0.13, 0], [0.32, h + 0.14, 0], 0.02, BRONZE), bar([-0.22, h + 0.13, 0], [-0.32, h + 0.14, 0], 0.02, BRONZE)];
  const powder = tint(new THREE.CircleGeometry(0.22, 14).rotateX(-Math.PI / 2).translate(0, h + 0.125, 0), SALTES);
  const wax: G[] = [];
  for (const e of [-1, 1]) for (const f of [-1, 1]) wax.push(cy(0.04, 0.035, 0.1 + hash(e, f, p.seed) * 0.2, 8, e * w * 0.5, h - 0.02, f * d * 0.3, [0.82, 0.78, 0.64]));
  return [{ mat: 'slab', geo: fuse(stone) }, { mat: 'metal', geo: fuse(metal) }, { mat: 'glow', geo: powder }, { mat: 'wax', geo: fuse(wax) }];
}

/** A bronze tripod brazier, its legs ending in claws, a wide bowl of coals burning on it: one of the two by the altar. */
function brazier(p: Prop): Piece[] {
  const k = p.h / 1.6;
  const legs: G[] = [];
  for (let j = 0; j < 3; j++) {
    const a = (j / 3) * Math.PI * 2;
    const [fx, fz] = [Math.cos(a) * 0.42 * k, Math.sin(a) * 0.42 * k];
    legs.push(rod([fx, 0.06 * k, fz], [0, 1.25 * k, 0], 0.04 * k, 0.03 * k, 5, BRONZE), ball(0.06 * k, fx, 0.05 * k, fz, BRONZE, 0.7, 0));
  }
  legs.push(tint(new THREE.TorusGeometry(0.2 * k, 0.018 * k, 4, 12).rotateX(Math.PI / 2).translate(0, 0.62 * k, 0), BRONZE));
  const bowl = turned([[0, 0], [0.12, 0], [0.42, 0.06], [0.5, 0.24], [0.46, 0.28], [0.4, 0.2], [0, 0.16]].map(([a, b]) => [a * k, b * k] as [number, number]), 14, 0, 1.28 * k, 0, BRONZE);
  return [{ mat: 'metal', geo: fuse([...legs, bowl]) }, { mat: 'glow', ...bowlFire('fire', [0, 1.53 * k, 0], 0.39 * k, 1.2 * k), halo: 1.6 }]; // (2026-12-22: on its coals: it burnt under the bowl)
}

export const CURWEN_SHAPES: Readonly<Record<string, ShapeFn>> = {
  wa_cur_altar: altar,
  wa_cur_brazier: brazier,
};

void BRASS;
