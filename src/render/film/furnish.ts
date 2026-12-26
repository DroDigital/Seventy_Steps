/**
 * The furniture of the films' rooms (2026-12-25): a green-shaded lamp, a reading table, a long bench, an iron bed with someone's shape
 * under its blanket, a longcase clock, an open book, the investigator's lamp. Laid into a kit (setKit.ts), or made as things that move.
 * Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { box, tint } from '../meshKit';
import { readerChair } from '../npcFurniture';
import type { Rgb } from '../palette';
import { drawnOn, drawnSheet, type Drawn } from './paper';
import { printed } from './print';
import { placed, sheet, slab, type Kit, type Place } from './setKit';

export const WALNUT: Rgb = [0.4, 0.25, 0.15];
export const OAK: Rgb = [0.52, 0.36, 0.21];
export const BRASS: Rgb = [0.8, 0.6, 0.3];
export const IRON: Rgb = [0.3, 0.3, 0.33];
export const LINEN: Rgb = [0.82, 0.8, 0.76];

type P = readonly [number, number];
export const turned = (points: readonly P[], c: Rgb, n = 36): THREE.BufferGeometry => tint(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n), c);
export const rod = (a: readonly [number, number, number], b: readonly [number, number, number], r: number, c: Rgb, n = 14): THREE.BufferGeometry => {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const way = to.clone().sub(from);
  const g = new THREE.CylinderGeometry(r, r, way.length(), n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
  return tint(g.translate(...from.add(to).multiplyScalar(0.5).toArray()), c);
};

/** More points along the same curve: what was blown, spun or cast has no corners in it. */
const eased = (points: readonly P[], n = 5): P[] =>
  new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y))).getPoints((points.length - 1) * n).map(({ x, y }) => [Math.max(0, x), y] as const);

/** A brass table lamp under a green glass shade: its light is at `y` + 0.36 over where it stands. */
export function tableLamp(kit: Kit, p: Place, shade: Rgb = [0.2, 0.52, 0.3]): void {
  kit.put('metal', p, turned([[0, 0], [0.1, 0], [0.105, 0.015], [0.06, 0.03], [0.025, 0.045], [0.018, 0.07], [0.026, 0.1], [0.014, 0.13], [0.012, 0.4], [0.02, 0.41], [0.02, 0.44], [0, 0.45]], BRASS), rod([0.05, 0.36, 0], [0.05, 0.24, 0], 0.002, BRASS, 4));
  kit.put('faint', p, turned(eased([[0.045, 0.445], [0.09, 0.43], [0.15, 0.385], [0.178, 0.325]]), shade, 56), turned(eased([[0.172, 0.325], [0.145, 0.38], [0.088, 0.424], [0.045, 0.438]]), [0.86, 0.84, 0.7], 56));
}

/** A long table of polished oak on turned legs, `w` by `d`, 0.76 m high. */
export function readingTable(kit: Kit, p: Place, w = 3, d = 1.2, c: Rgb = WALNUT): void {
  const leg = (x: number, z: number): THREE.BufferGeometry => turned([[0, 0], [0.035, 0], [0.05, 0.05], [0.03, 0.09], [0.045, 0.2], [0.052, 0.4], [0.034, 0.55], [0.055, 0.58], [0.055, 0.7], [0, 0.7]], c, 10).translate(x, 0, z);
  kit.put('polish', p, slab(-w / 2, w / 2, 0.72, 0.765, -d / 2, d / 2, c), slab(-w / 2 + 0.06, w / 2 - 0.06, 0.62, 0.72, -d / 2 + 0.06, d / 2 - 0.06, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8]), ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => leg(sx * (w / 2 - 0.12), sz * (d / 2 - 0.12)))));
}

/** A chair of the reading room's, facing +z. */
export const chair = (kit: Kit, p: Place): void => kit.put('leather', p, readerChair(false));

/** The bench of the reading room: a long seat under a buttoned cushion, a scroll at either end, along x, its seat 0.5 m up. */
export function bench(kit: Kit): void {
  const c = WALNUT;
  const w = 2.3;
  kit.lay('polish', slab(-w / 2, w / 2, 0.3, 0.38, -0.34, 0.34, c), slab(-w / 2 + 0.03, w / 2 - 0.03, 0.24, 0.3, -0.31, 0.31, [0.32, 0.2, 0.12]));
  for (const s of [-1, 1]) {
    for (const z of [-0.27, 0.27]) kit.lay('polish', turned([[0, 0], [0.03, 0], [0.045, 0.04], [0.025, 0.08], [0.04, 0.17], [0.05, 0.25], [0, 0.25]], c, 10).translate(s * (w / 2 - 0.09), 0, z));
    kit.lay('polish', tint(new THREE.CylinderGeometry(0.085, 0.085, 0.68, 28).rotateX(Math.PI / 2).translate(s * (w / 2 + 0.02), 0.6, 0), c), slab(s * w / 2 - 0.035, s * w / 2 + 0.035, 0.36, 0.6, -0.33, 0.33, c));
    for (const z of [-0.345, 0.345]) kit.lay('metal', tint(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 28).rotateX(Math.PI / 2).translate(s * (w / 2 + 0.02), 0.6, z), BRASS));
  }
  const pad = sheet(46, 14, (u, v) => {
    const [x, z] = [(u - 0.5) * (w - 0.12), (0.5 - v) * 0.66];
    const edge = Math.min(1, Math.min(u, 1 - u) * 26, Math.min(v, 1 - v) * 9);
    const tuft = Math.cos(x * 9.4) * Math.cos(z * 14);
    return [x, 0.375 + 0.12 * Math.sqrt(edge) - 0.014 * Math.max(0, tuft) ** 4 * edge, z];
  }, [0.27, 0.12, 0.09]);
  kit.lay('leather', pad);
}

/** An iron bed along z, its head at -z: rails, a mattress and a pillow. The top of the mattress is 0.56 m up. */
export function ironBed(kit: Kit, p: Place, c: Rgb = [0.72, 0.72, 0.7]): void {
  const parts: THREE.BufferGeometry[] = [];
  const [w, l] = [0.46, 1.0];
  for (const [z, h] of [[-l, 1.18], [l, 0.86]] as const) {
    for (const s of [-1, 1]) parts.push(rod([s * w, 0, z], [s * w, h, z], 0.02, c), tint(new THREE.SphereGeometry(0.034, 24, 16).translate(s * w, h + 0.02, z), BRASS));
    parts.push(rod([-w, h - 0.06, z], [w, h - 0.06, z], 0.015, c), rod([-w, 0.42, z], [w, 0.42, z], 0.015, c));
    for (let i = 1; i < 6; i++) parts.push(rod([-w + (2 * w * i) / 6, 0.42, z], [-w + (2 * w * i) / 6, h - 0.06, z], 0.008, c, 12));
  }
  for (const s of [-1, 1]) parts.push(rod([s * w, 0.4, -l], [s * w, 0.4, l], 0.018, c));
  kit.put('metal', p, ...parts);
  kit.put('cloth', p, slab(-w + 0.02, w - 0.02, 0.4, 0.56, -l + 0.04, l - 0.04, LINEN));
  kit.put('cloth', p, sheet(44, 30, (u, v) => { // the pillow: full at its sides, a hollow where the head lies, drawn in at the corners, creased from the hollow out
    const [a, b] = [2 * u - 1, 2 * v - 1];
    const drawn = 1 - 0.055 * (a * b) ** 2 * 2;
    const [x, z] = [a * 0.335 * drawn, -l + 0.33 - b * 0.215 * drawn];
    const full = Math.sqrt(Math.max(0, (1 - a ** 6) * (1 - b ** 6)));
    const hollow = Math.exp(-((a * 1.9) ** 2) - (b * 1.35 - 0.1) ** 2);
    const about = Math.atan2(b, a);
    const crease = 0.006 * Math.sin(about * 11 + 3 * a) * Math.exp(-((Math.hypot(a, b) - 0.75) ** 2) * 9) + 0.004 * Math.sin(about * 23 + 5 * b) * Math.abs(a);
    return [x, 0.552 + 0.125 * full - 0.05 * hollow + crease * full, z];
  }, [0.9, 0.88, 0.84]));
}

/** A cabinet to stand by a bed, 0.76 m high, facing +z: a drawer over a door, each with its knob, and a tumbler and an enamel cup on it. */
export function bedside(kit: Kit, p: Place, c: Rgb): void {
  const d: Rgb = [c[0] * 0.82, c[1] * 0.82, c[2] * 0.82];
  kit.put('paint', p,
    ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => slab(sx * 0.175 - 0.018, sx * 0.175 + 0.018, 0, 0.12, sz * 0.165 - 0.018, sz * 0.165 + 0.018, d))),
    slab(-0.2, 0.2, 0.1, 0.72, -0.19, 0.17, c), slab(-0.225, 0.225, 0.72, 0.752, -0.205, 0.205, c),
    slab(-0.17, 0.17, 0.56, 0.69, 0.168, 0.186, c), slab(-0.17, 0.17, 0.14, 0.53, 0.168, 0.182, c), slab(-0.125, 0.125, 0.185, 0.485, 0.18, 0.19, d));
  kit.put('metal', p, tint(new THREE.SphereGeometry(0.014, 24, 16).translate(0, 0.625, 0.2), BRASS), tint(new THREE.SphereGeometry(0.012, 24, 16).translate(0.14, 0.36, 0.196), BRASS));
  kit.put('glass', p, turned([[0, 0.753], [0.03, 0.753], [0.036, 0.85], [0.034, 0.85], [0.028, 0.758], [0, 0.758]], [0.75, 0.8, 0.82], 16));
  kit.put('glazed', p, turned([[0, 0.753], [0.036, 0.753], [0.041, 0.83], [0.038, 0.83], [0.034, 0.76], [0, 0.76]], [0.85, 0.86, 0.84], 16).translate(-0.1, 0, 0.05));
}

/** How high somebody sitting up in such a bed comes over the mattress, `down` metres of blanket from where their chin was: their thighs, their shins, their feet on end. */
function seated(size: number, down: number): number {
  const k = down / (size * 1.46);
  const legs = 0.2 - 0.06 * THREE.MathUtils.smoothstep(k, 0.4, 0.85);
  return (legs + 0.15 * Math.exp(-(((k - 0.965) / 0.05) ** 2))) * (0.45 + 0.55 * size) * (k < 1 ? 1 : Math.exp(-(((k - 1) / 0.05) ** 2)));
}
const FOLDED = 0.016; // half of how high a blanket's folded edge stands
const waistOf = (size: number): number => 0.72 * size - 0.23; // metres of blanket from their chin to where it is turned back over somebody sitting up
/** How high over the floor the turned-back blanket lies on their lap: a hand rests there. */
export const lapOver = (size: number): number => 0.585 + seated(size, waistOf(size) + 0.15) + 2 * FOLDED;

/** The blanket over someone in such a bed, from their chin to the bed's foot, their shape under it. `size`: how much of the bed they fill (a child less); `thrown`: they have sat up, and what covered them
 *  to the chin is turned back over their lap. */
export function blanketed(size: number, c: Rgb, seed: number, thrown = false): THREE.BufferGeometry {
  const rng = createRng(seed);
  const [lean, wrinkle] = [(rng() - 0.5) * 0.06, 4 + rng() * 3];
  const from = -0.55;
  const long = size * 1.46; // metres of them under it
  /** How high they come over the mattress, `down` metres from the chin: the shoulders, the breast, the legs, the feet. */
  const height = (down: number): number => {
    if (thrown) return seated(size, down);
    const k = down / long;
    const legs = 0.39 - 0.15 * Math.min(1, Math.max(0, (k - 0.22) / 0.42));
    const feet = 0.13 * Math.exp(-(((k - 0.965) / 0.045) ** 2));
    return (legs + feet) * (0.45 + 0.55 * size) * (k < 1 ? 1 : Math.exp(-(((k - 1) / 0.05) ** 2))) * Math.min(1, 0.4 + down * 1.9); // (low under the chin, so that a face is seen)
  };
  const [half, turn, hang] = [0.505, 0.05, 0.25]; // it lies to the mattress's edge, goes over it in a bend, and hangs
  const reach = half - turn + (turn * Math.PI) / 2 + hang;
  const bend = Math.PI * FOLDED;
  /** Where the cloth `drawn` metres from its edge lies: how far down the bed, and how far off what it covers (turned back, it lies on itself). */
  const laid = (drawn: number, s: number): readonly [down: number, off: number] => {
    const waist = waistOf(size) + 0.018 * Math.sin(s * 4 + seed) - 0.05 * s * s;
    const past = waist - drawn; // metres of cloth over the fold
    if (!thrown || past <= 0) return [drawn, 0];
    if (past < bend) return [waist - FOLDED * 1.4 * Math.sin(past / FOLDED), FOLDED * (1 - Math.cos(past / FOLDED))];
    const back = past - bend;
    const loose = 0.007 * (1 + Math.sin(back * 24 + s * 5 + seed)) * Math.min(1, back * 9);
    return [waist + back * (0.94 + 0.05 * Math.sin(s * 3 + seed * 2)), 2 * FOLDED + loose];
  };
  return sheet(96, 132, (u, v) => {
    const along = Math.abs(u - 0.5) * 2 * reach;
    const round = Math.min(Math.PI / 2, Math.max(0, along - half + turn) / turn);
    const x = Math.sign(u - 0.5) * (along < half - turn ? along : half - turn + turn * Math.sin(round));
    const falls = turn * (1 - Math.cos(round)) + Math.max(0, along - (reach - hang));
    const s = x / 0.47;
    const [down, off] = laid((1 - v) * (0.98 - from), s);
    const k = down / long;
    const parted = k > 0.5 && k < 1.02 ? 1 - 0.22 * Math.exp(-((s / 0.11) ** 2)) : 1; // between the legs
    const broad = (0.8 - 0.2 * Math.min(1, k)) * (0.6 + 0.4 * size);
    const hump = Math.exp(-(Math.abs((s - lean) / broad) ** 5)) * height(down) * parted;
    const fold = 0.012 * Math.sin(s * wrinkle + down * 8 + seed) * Math.min(1, down * 4) + 0.008 * Math.sin(down * 19 + s * 3 + seed * 2);
    const drop = Math.min(1, falls / 0.08);
    const swing = 0.012 * drop * (1 + Math.sin(down * 11 + seed * 1.3 + Math.sin(down * 5 + s))) * Math.min(1, falls / 0.2); // (its hanging side in long folds)
    const out = swing + off * Math.sin(round);
    return [x + Math.sign(x) * out, 0.58 + hump + fold * (1 - drop) + Math.abs(fold) * 0.4 + off * Math.cos(round) - falls * (1 - 0.06 * Math.sin(down * 4 + seed)), from + down];
  }, (_u, v) => (v > 0.9 ? [0.8, 0.79, 0.76] : c)); // (the sheet turned down over its edge)
}

export interface Clock {
  root: THREE.Group;
  /** Its hands at an hour (11.07 is four minutes past eleven) and its pendulum. */
  at(hour: number, time: number): void;
}

/** A longcase clock, 2.5 m high, facing +z. */
export function longcase(kit: Kit): Clock {
  const root = new THREE.Group();
  kit.root.add(root);
  const c: Rgb = [0.34, 0.2, 0.12];
  const d: Rgb = [0.24, 0.14, 0.09];
  kit.thing('polish', [
    slab(-0.3, 0.3, 0, 0.5, -0.2, 0.2, c), slab(-0.33, 0.33, 0, 0.1, -0.22, 0.22, d), slab(-0.32, 0.32, 0.5, 0.55, -0.21, 0.21, d),
    slab(-0.23, -0.17, 0.55, 1.65, -0.17, 0.17, c), slab(0.17, 0.23, 0.55, 1.65, -0.17, 0.17, c), slab(-0.23, 0.23, 0.55, 1.65, -0.17, -0.14, d), slab(-0.17, 0.17, 0.55, 0.64, 0.08, 0.17, c), slab(-0.17, 0.17, 1.56, 1.65, 0.08, 0.17, c),
    slab(-0.32, 0.32, 1.65, 1.72, -0.21, 0.21, d), slab(-0.3, 0.3, 1.72, 2.3, -0.2, 0.1, c), slab(-0.3, -0.25, 1.72, 2.3, 0.1, 0.2, c), slab(0.25, 0.3, 1.72, 2.3, 0.1, 0.2, c), slab(-0.3, 0.3, 2.24, 2.3, 0.1, 0.2, c), slab(-0.3, 0.3, 1.72, 1.77, 0.1, 0.2, c),
    slab(-0.34, 0.34, 2.3, 2.36, -0.22, 0.22, d), box(0.36, 0.07, 0.34, -0.15, 2.45, 0, c), turned([[0, 0], [0.04, 0], [0.05, 0.03], [0.02, 0.06], [0.035, 0.1], [0, 0.16]], BRASS, 10).translate(0, 2.36, 0.1),
  ], root);
  const dial: Drawn = drawnSheet(0.5, 0.5, 900);
  const { ctx } = dial;
  const n = ctx.canvas.width;
  ctx.fillStyle = '#4a3520';
  ctx.fillRect(0, 0, n, n);
  ctx.translate(n / 2, n / 2);
  const face = ctx.createRadialGradient(0, 0, 0, 0, 0, n * 0.46);
  face.addColorStop(0, '#efe6cd');
  face.addColorStop(0.8, '#e0d3b0');
  face.addColorStop(1, '#b89f6d');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(0, 0, n * 0.46, 0, 7);
  ctx.fill();
  ctx.strokeStyle = '#1c130a';
  ctx.fillStyle = '#1c130a';
  for (const [r, w] of [[0.455, 0.008], [0.43, 0.004], [0.3, 0.003]]) {
    ctx.lineWidth = n * w;
    ctx.beginPath();
    ctx.arc(0, 0, n * r, 0, 7);
    ctx.stroke();
  }
  for (let i = 0; i < 60; i++) {
    ctx.save();
    ctx.rotate((i / 60) * Math.PI * 2);
    ctx.fillRect(-n * 0.0015, -n * 0.45, n * (i % 5 ? 0.003 : 0.007), n * 0.022);
    ctx.restore();
  }
  ctx.font = `${Math.round(n * 0.105)}px "IM Fell English", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => {
    ctx.save();
    ctx.rotate((i / 12) * Math.PI * 2);
    ctx.fillText(s, 0, -n * 0.365);
    ctx.restore();
  });
  dial.changed();
  dial.mesh.position.set(0, 2.01, 0.115);
  root.add(dial.mesh);
  const hand = (long: number, wide: number): THREE.Mesh => kit.thing('metal', [box(wide, long, 0.006, 0, long / 2 - 0.02, 0, [0.07, 0.06, 0.07]), tint(new THREE.CylinderGeometry(wide * 0.9, wide * 0.9, 0.007, 28).rotateX(Math.PI / 2).translate(0, long * 0.72, 0), [0.07, 0.06, 0.07])], root);
  const [hours, minutes] = [hand(0.125, 0.014), hand(0.19, 0.009)];
  hours.position.set(0, 2.01, 0.13);
  minutes.position.set(0, 2.01, 0.14);
  const bob = new THREE.Group();
  bob.position.set(0, 1.6, 0);
  root.add(bob);
  kit.thing('metal', [rod([0, 0, 0], [0, -0.78, 0], 0.006, BRASS), tint(new THREE.CylinderGeometry(0.085, 0.085, 0.025, 28).rotateX(Math.PI / 2).translate(0, -0.8, 0), [0.95, 0.72, 0.36])], bob);
  return {
    root,
    at(hour, time) {
      hours.rotation.z = -(hour / 12) * Math.PI * 2;
      minutes.rotation.z = -hour * Math.PI * 2;
      bob.rotation.z = 0.075 * Math.sin(time * Math.PI);
    },
  };
}

/** A book lying open, its spine along z, `w` metres across both pages: its leaves in their two heaps, and the pages it is open at. */
export function openBook(kit: Kit, p: Place, w = 0.5): void {
  const rise = (x: number): number => 0.016 + 0.034 * Math.sin(Math.min(1, x * 1.7) * Math.PI) ** 0.8 * (1 - x * 0.55) + 0.006 * (1 - x);
  const long = w * 0.68;
  kit.put('leather', p, slab(-w / 2 - 0.012, w / 2 + 0.012, 0, 0.007, -w * 0.355, w * 0.355, [0.22, 0.1, 0.08]));
  const leaves: Rgb = [0.74, 0.66, 0.5];
  const dark: Rgb = [0.56, 0.47, 0.33];
  for (const s of [-1, 1]) { // the edges of the leaves under them, a line for every few
    const edge = (at: (u: number) => [number, number, number]): THREE.BufferGeometry => sheet(20, 10, (u, v) => {
      const [x, y, z] = at(u);
      return [x, 0.007 + (y - 0.0075) * v, z];
    }, (_, v) => (Math.round(v * 10) % 2 ? leaves : dark));
    const side = (z: number) => (u: number): [number, number, number] => [s * u * (w / 2), rise(u), z];
    kit.put('paper', p, s > 0 ? edge(side(long / 2)) : edge((u) => side(long / 2)(1 - u)), s > 0 ? edge((u) => side(-long / 2)(1 - u)) : edge(side(-long / 2)), edge((u) => [s * (w / 2), rise(1), s * (0.5 - u) * long]));
  }
  const page = sheet(48, 2, (u, v) => {
    const x = Math.abs(u - 0.5) * 2;
    return [(u - 0.5) * w, rise(x) + 0.0006, (0.5 - v) * long];
  }, [1, 1, 1]);
  const print = drawnOn(placed(page, p), 1536, 1536 * 0.68);
  printed(print.ctx);
  print.changed();
  kit.root.add(print.mesh);
}

export interface HandLamp {
  root: THREE.Group;
  /** Where its flame stands, in the world. */
  flame(): THREE.Vector3;
}

/** The lamp the investigator is given: a brass lantern with four panes, standing on its foot, 0.34 m high. */
export function handLamp(kit: Kit, parent: THREE.Object3D = kit.root): HandLamp {
  const root = new THREE.Group();
  parent.add(root);
  const [r, lo, hi] = [0.066, 0.05, 0.215];
  const posts = [0, 1, 2, 3].map((i) => (i + 0.5) * (Math.PI / 2)).map((a) => rod([Math.sin(a) * r, lo, Math.cos(a) * r], [Math.sin(a) * r, hi, Math.cos(a) * r], 0.005, BRASS, 12));
  kit.thing('metal', [
    turned([[0, 0], [0.085, 0], [0.09, 0.012], [0.078, 0.03], [0.074, 0.05], [0, 0.05]], BRASS, 40), ...posts,
    turned([[0, 0.3], [0.018, 0.292], [0.022, 0.27], [0.04, 0.255], [0.085, 0.222], [0.088, 0.212], [0.04, 0.215]], BRASS, 40),
    turned([[0, 0.05], [0.026, 0.05], [0.03, 0.066], [0.012, 0.078], [0, 0.078]], [0.6, 0.44, 0.24], 12),
    ...[-1, 1].map((s) => rod([s * 0.072, 0.232, 0], [s * 0.086, 0.236, 0], 0.0055, IRON, 10)), // the ears its bail turns in
    tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1, -0.98, -0.8, -0.45, 0, 0.45, 0.8, 0.98, 1].map((x) => new THREE.Vector3(x * 0.082, 0.234 + 0.102 * Math.sqrt(Math.max(0, 1 - x * x)) ** 1.1, 0))), 40, 0.0032, 8), IRON),
  ], root);
  kit.thing('glass', [0, 1, 2, 3].map((i) => box(0.092, hi - lo, 0.002, 0, (lo + hi) / 2, 0.05, [0.9, 0.85, 0.7]).rotateY((i * Math.PI) / 2)), root);
  const at = new THREE.Vector3();
  return { root, flame: () => root.localToWorld(at.set(0, 0.078, 0)) };
}

/** A felt hat lying where it was put down. */
export function feltHat(kit: Kit, p: Place, c: Rgb = [0.34, 0.25, 0.17]): void {
  kit.put('leather', { scale: [1.16, 1, 0.98], ...p }, turned([[0.092, 0.004], [0.13, 0], [0.165, 0.008], [0.168, 0.014], [0.13, 0.008], [0.093, 0.014]], c, 28), turned([[0.094, 0.01], [0.092, 0.06], [0.086, 0.1], [0.07, 0.122], [0.035, 0.118], [0, 0.104]], c, 28), turned([[0.0955, 0.012], [0.0945, 0.04]], [0.14, 0.09, 0.07], 28));
}
