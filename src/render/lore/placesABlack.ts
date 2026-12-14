/**
 * The sabbat on the island in the Miskatonic ("The Dreams in the Witch House"; 2026-12-12; world/places/blackman.ts stands them). Walpurgis:
 * the balefires the hill-folk lit, here one great pyre of logs stacked to a point behind the coven, the light the stones throw their shadows
 * from. The Black Man's book, "a book of disturbing size" that Gilman was to sign in his own blood: a great folio open on the white stone,
 * its boards black, its leaves close-written and on the open leaf the names in a column, the last in red; the iron pen laid across it and
 * the dish beside, two black candles at its corners, and a leaf lifting in no wind. And the witch-cult's cauldron on its tripod, hung on
 * a chain over the embers, swinging a little. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import type { Prop } from '../../world/props';
import { tint } from '../meshKit';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { lump } from '../propKit';
import type { Piece } from '../propShapes';
import { ball, bx, drum, gather, hang, live, rnd, rod, set, turned } from './placesAKit';

const CHAR: Rgb = [0.16, 0.13, 0.12];
const LOG: Rgb = [0.36, 0.29, 0.23];
const IRON: Rgb = [0.2, 0.19, 0.21];
const FIELD: Rgb = [0.42, 0.42, 0.44];

/** A great balefire: a ring of fieldstones, billets laid crosswise, and a stack of logs leaned together to a point, burning. */
export function bmPyre(p: Prop): Piece[] {
  const [r, h] = [p.w, p.h];
  const rng = createRng(p.seed * 31 + 9);
  const R = (i: number): number => rnd(p.seed + 0.25, i);
  const [logs, stones]: THREE.BufferGeometry[][] = [[], []];
  for (let i = 0; i < 14; i++) { // the ring of stones
    const a = (i / 14) * Math.PI * 2 + R(i) * 0.2;
    stones.push(lump(0.32 + 0.12 * R(i + 20), 0.3, rng, FIELD, scaleRgb(FIELD, 0.7), 0.3).translate(Math.cos(a) * r * 0.98, 0.05, Math.sin(a) * r * 0.98));
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { // the billets, three courses crosswise
    const across = k % 2 === 0;
    const off = (i - 1.5) * r * 0.42;
    const len = r * 1.7 * (0.85 + 0.15 * R(k * 7 + i));
    const y = 0.14 + k * 0.24;
    logs.push(across ? rod([-len / 2, y, off], [len / 2, y, off], 0.11, mixRgb(LOG, CHAR, 0.4 + 0.4 * R(i)), 6) : rod([off, y, -len / 2], [off, y, len / 2], 0.11, mixRgb(LOG, CHAR, 0.4 + 0.4 * R(i + 9)), 6));
  }
  const apex: [number, number, number] = [(R(40) - 0.5) * 0.3, h * 0.97, (R(41) - 0.5) * 0.3];
  for (let i = 0; i < 22; i++) { // the stack: logs leaned in to the apex, charred toward their feet
    const a = (i / 22) * Math.PI * 2 + (R(i + 50) - 0.5) * 0.25;
    const foot: [number, number, number] = [Math.cos(a) * r * (0.72 + 0.16 * R(i + 60)), 0.2, Math.sin(a) * r * (0.72 + 0.16 * R(i + 60))];
    const top = [apex[0] + Math.cos(a) * 0.25, apex[1] - R(i + 70) * h * 0.25, apex[2] + Math.sin(a) * 0.25];
    const g = rod(foot, top, 0.12 + 0.05 * R(i + 80), mixRgb(LOG, CHAR, 0.3), 6, 0.08);
    logs.push(shadeLow(g, h * 0.5, 0.35));
  }
  logs.push(rod([0, 0, 0], apex, 0.16, scaleRgb(LOG, 0.8), 6, 0.06)); // the pole the stack is built about
  const flames: Piece[] = [
    { mat: 'glow', light: 'fire', at: [0, 1.1, 0], flame: 3.2, halo: 2.4, haloGain: 0.9 },
    { mat: 'glow', light: 'fire', at: [0.4, h * 0.45, -0.3], flame: 2.2 },
    { mat: 'glow', light: 'fire', at: [-0.3, h * 0.68, 0.2], flame: 1.5 },
  ];
  // the embers in its heart, seen between the logs
  const embers = [tint(new THREE.CircleGeometry(r * 0.62, 12).rotateX(-Math.PI / 2).translate(0, 0.06, 0), [1, 0.42, 0.14])];
  return [...gather({ wood: logs, rock: stones }), ...gather({ glow: embers }), ...flames];
}

/** Darkens a part below `y` toward its foot by up to `k` (charred where the fire has had it). */
function shadeLow(g: THREE.BufferGeometry, y: number, k: number): THREE.BufferGeometry {
  const [pos, col] = [g.getAttribute('position'), g.getAttribute('color')];
  for (let i = 0; i < col.count; i++) {
    const f = 1 - k * Math.max(0, 1 - pos.getY(i) / y);
    col.setXYZ(i, col.getX(i) * f, col.getY(i) * f, col.getZ(i) * f);
  }
  return g;
}

/** The Black Man's book, open on the white stone (its feet on the stone's top): the folio, the names, the pen, the dish, two black candles, a leaf lifting. Its spine along z, its leaves open to either hand (x). */
export function bmBook(p: Prop): Piece[] {
  const [w, d] = [p.w, p.d]; // half its breadth open, half its height
  const board: Rgb = [0.09, 0.08, 0.09];
  const leaf: Rgb = [0.78, 0.74, 0.62];
  const ink: Rgb = [0.18, 0.15, 0.14];
  const blood: Rgb = [0.5, 0.06, 0.05];
  const [boards, pages, writing, iron, wax]: THREE.BufferGeometry[][] = [[], [], [], [], []];
  const thick = 0.12;
  for (const e of [-1, 1]) {
    boards.push(set(bx(w * 0.98, 0.025, d * 2, e * w * 0.49, 0.0125, 0, board), 0, 0, 0, 0, 0, e * -0.06)); // a board, lying open
    pages.push(set(bx(w * 0.92, thick, d * 1.9, e * w * 0.48, 0.025 + thick / 2, 0, leaf), 0, 0, 0, 0, 0, e * -0.06)); // the block of leaves on it
    // the lines of the leaf: close-written, a column of them
    for (let i = 0; i < 15; i++) {
      const len = w * (0.72 - (rnd(i, e + 3) < 0.2 ? 0.3 : 0)) ;
      writing.push(set(bx(len, 0.004, d * 0.035, e * w * 0.48, 0.025 + thick + 0.003, -d * 0.82 + i * d * 0.118, e > 0 && i > 8 ? (i === 14 ? blood : scaleRgb(ink, 1.3)) : ink), 0, 0, 0, 0, 0, e * -0.06));
    }
  }
  boards.push(drum(0.05, 0.05, d * 2, 8, -d, board).rotateX(Math.PI / 2).translate(0, 0.03, 0)); // the spine
  // the pen of iron across the right leaf, the dish beside, and its drops
  iron.push(rod([w * 0.25, 0.025 + thick + 0.02, d * 0.75], [w * 0.95, 0.025 + thick + 0.03, -d * 0.3], 0.012, IRON, 5));
  iron.push(turned([[0.001, 0], [0.09, 0.005], [0.13, 0.04], [0.14, 0.05], [0.001, 0.02]], 10, scaleRgb([0.7, 0.66, 0.56], 0.9)).translate(w * 1.25, 0, d * 0.7)); // a dish of bone
  writing.push(tint(new THREE.CircleGeometry(0.1, 10).rotateX(-Math.PI / 2).translate(w * 1.25, 0.03, d * 0.7), blood));
  // two black candles at its far corners, guttered
  for (const e of [-1, 1]) wax.push(drum(0.05, 0.045, 0.32 + 0.08 * (e + 1), 8, 0, [0.12, 0.1, 0.11]).translate(e * w * 1.15, 0, -d * 0.95), ball(0.07, e * w * 1.15, 0.02, -d * 0.95, [0.14, 0.12, 0.13], 1, 0.35, 1, 7));
  // a leaf lifting from the left block and settling, hinged at the spine
  // (laid at the spine and lifted by 0.34 rad, so its swing of 0.24 never sinks it into the block)
  const lift = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateZ(-0.34).translate(0, 0.025 + thick + 0.012, 0);
  const lifting = lift(bx(w * 0.9, 0.006, d * 1.86, -w * 0.45, 0, 0, leaf));
  const lines = Array.from({ length: 12 }, (_, i) => lift(bx(w * 0.6, 0.004, d * 0.03, -w * 0.45, 0.005, -d * 0.8 + i * d * 0.14, ink)));
  return [
    ...gather({ cloth: boards, wood: pages, trim: writing, metal: iron, wax }),
    { mat: 'wood', geo: live([lifting, ...lines], { pivot: [0, 0.025 + thick + 0.012, 0], axis: [0, 0, 1], swing: 0.24, rate: 0.55, phase: 0.8 }) },
    ...[-1, 1].map((e): Piece => ({ mat: 'glow', light: 'torch', at: [e * w * 1.15, 0.36 + 0.08 * (e + 1) + 0.04, -d * 0.95], flame: 0.35, halo: 0.5, haloGain: 0.5 })),
  ];
}

/** The cauldron on its tripod, hung on a chain over the embers and swinging a little. */
export function bmCauldron(p: Prop): Piece[] {
  const [r, h] = [p.w, p.h];
  const legs: THREE.BufferGeometry[] = [];
  const apex: [number, number, number] = [0, h, 0];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    legs.push(rod([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * 0.12, h + 0.12, Math.sin(a) * 0.12], 0.06, scaleRgb(LOG, 0.75), 5));
  }
  legs.push(drum(0.1, 0.1, 0.2, 8, h - 0.1, scaleRgb(IRON, 1.2))); // the binding at the head
  const hangY = 0.55;
  const pot = turned([[0.001, 0], [0.22, 0.02], [0.4, 0.16], [0.46, 0.36], [0.42, 0.56], [0.36, 0.62], [0.4, 0.66], [0.38, 0.68], [0.33, 0.64]], 12, IRON).translate(0, hangY, 0);
  const swingParts = [
    pot,
    tint(new THREE.CircleGeometry(0.34, 12).rotateX(-Math.PI / 2).translate(0, hangY + 0.58, 0), [0.16, 0.2, 0.12]), // what is in it, dark and thick
    hang(apex, [0, hangY + 1.05, 0], scaleRgb(IRON, 1.3), 0.02),
    rod([-0.4, hangY + 0.62, 0], [0, hangY + 1.05, 0], 0.016, IRON, 4), rod([0.4, hangY + 0.62, 0], [0, hangY + 1.05, 0], 0.016, IRON, 4),
  ];
  for (const e of [-1, 1]) for (const f of [-1, 1]) swingParts.push(bx(0.08, 0.04, 0.02, e * 0.22, hangY + 0.72 + f * 0.05, 0, IRON)); // its chain's links, at the bail
  const embers = [tint(new THREE.CircleGeometry(r * 0.45, 10).rotateX(-Math.PI / 2).translate(0, 0.05, 0), [0.95, 0.38, 0.12])];
  const brands: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) { const a = i * 1.26; brands.push(rod([Math.cos(a) * r * 0.5, 0.06, Math.sin(a) * r * 0.5], [Math.cos(a) * 0.05, 0.2, Math.sin(a) * 0.05], 0.06, CHAR, 5)); }
  return [
    ...gather({ wood: [...legs, ...brands] }),
    ...gather({ glow: embers }),
    { mat: 'metal', geo: live(swingParts, { pivot: apex, axis: [1, 0, 0.4], swing: 0.05, rate: 0.6, phase: 2.1 }) },
    { mat: 'glow', light: 'fire', at: [0, 0.25, 0], flame: 0.8 },
  ];
}
