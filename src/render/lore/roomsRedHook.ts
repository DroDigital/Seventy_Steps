/**
 * The vaults under Red Hook, room by room ("The Horror at Red Hook"; 2026-12-12): the tumbledown stone church used as a dance-hall, the
 * Greek inscription on its wall ("O friend and companion of night..."), its panels of sacred faces with worldly and sardonic expressions
 * and its organ; the cells of the crypt where the chained things were kept; the black canal with the boat that came with a lantern in
 * its prow; and, behind the onyx quay, the arcades where "avenues of limitless night seemed to radiate in every direction".
 * No colliders (render/roomOwn.ts): what is here hangs, is on a wall, lies below the floor or within a buttress's depth. Render only.
 */

import * as THREE from 'three';
import { bowlFire, fireLight } from '../fireSpot';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import type { RoomOwnFn } from '../roomOwn';
import { pool } from '../spill';
import { arch, archFill, ball, bar, bx, BRASS, cy, ends, face, GOLD, hoop, IRON, laneWalls, locOf, mix, mul, PAPER, rod, ROPE, strand, turned, ways, type Geo, type Side } from './lairsBKit';
import { alongWall, flightOf, wallRail } from './flightLairsB';

const ONYX: Rgb = [0.13, 0.13, 0.16];
const NIGHT: Rgb = [0.012, 0.014, 0.022];
const FAR: Rgb = [0.34, 0.4, 0.5]; // the arches seen down an avenue of night
const PHOS: Rgb = [0.74, 0.84, 0.8]; // a far, cold, bone-pale light
const WATER: Rgb = [0.014, 0.022, 0.026];
const RIPPLE: Rgb = [0.1, 0.14, 0.15];
const CRIMSON: Rgb = [0.5, 0.1, 0.1];
const SIDES: readonly Side[] = ['far', 'entry', 'right', 'left'];

/** A flat of the night with an arch cut in it: the ring between an arch `out` (half as wide, springing at `spring`, `rise` high) and a lesser one within it, its foot at `foot`. */
function flat(out: readonly [number, number, number], within: readonly [number, number, number], foot: number, z: number, c: Rgb): Geo {
  const line = ([hw, spring, rise]: readonly [number, number, number], y0: number): [number, number][] => [[-hw, y0], ...Array.from({ length: 13 }, (_, k): [number, number] => [-Math.cos((k / 12) * Math.PI) * hw, spring + Math.sin((k / 12) * Math.PI) * rise]), [hw, y0]];
  const [a, b] = [line(out, 0), line(within, foot)];
  const pos: number[] = [];
  a.forEach((p, i) => {
    const j = (i + 1) % a.length;
    const [q, r, s] = [a[j]!, b[j]!, b[i]!];
    pos.push(...p, z, ...r, z, ...q, z, ...p, z, ...s, z, ...r, z);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((v, i) => (i % 3 === 2 ? [] : [v / 2])), 2));
  g.computeVertexNormals();
  return tint(g, c);
}

/**
 * An avenue of night seen through an arch `hw` half as wide, springing at `spring`: flats set one behind another in the depth of its reveal, each
 * with an arch cut in it smaller and dimmer than the last's, and a far light at the end. (2026-12-22: the arches had been hung in the air, the least
 * of them foremost: from beside it they stood out of the wall one over another.)
 */
function avenue(hw: number, spring: number, rise: number, glint: number): { night: Geo[]; faint: Geo[]; glow: Geo[] } {
  const [eye, faint, night] = [1.6, [] as Geo[], [] as Geo[]];
  for (let j = 1; j <= 5; j++) {
    const f = 0.68 ** j;
    const c = mul(FAR, 0.9 * 0.62 ** (j - 1));
    const [yb, ys, z] = [eye * (1 - f), eye + (spring - eye) * f, 0.13 + (5 - j) * 0.13]; // the greatest foremost, each a hand and more behind the last
    const t = 0.16 * f + 0.03;
    const half = (hw - 0.3) * f;
    night.push(flat([hw, spring, rise], [half, ys, rise * f], yb, z - 0.015, NIGHT));
    for (const e of [-1, 1]) faint.push(bx(t, ys - yb, 0.02, e * half, (ys + yb) / 2, z, c));
    faint.push(...arch(half, ys, rise * f, t, 0.02, 0, z, c, 9), bx(half * 2, 0.03, 0.02, 0, yb, z, mul(c, 0.7)));
  }
  return { night, faint, glow: [ball(glint, 0, eye, 0.08, PHOS, 1, 0)] };
}

/** Lilith's shrine: five arches between the hall's buttresses, each an avenue of limitless night, bells hung before the greatest. */
const shrine: RoomOwnFn = (x) => {
  const L = locOf(x);
  const far = face('far', L.half - 0.5);
  const bays: readonly (readonly [number, number, number])[] = [[0, 7.3, 0.09], [-12, 3.3, 0.05], [12, 3.3, 0.05], [-20.1, 3.4, 0.04], [20.1, 3.4, 0.04]];
  for (const [cx, hw, glint] of bays) {
    const [spring, rise] = [3.3, 2.25];
    const at = (g: Geo): Geo => far.g(g.translate(cx, 0, 0));
    L.add('trim', ...archFill(hw - 0.06, spring, rise, 0.03, NIGHT, 9).map(at));
    L.add('wall', ...arch(hw, spring, rise, 0.5, 0.8, 0, 0.46, ONYX, hw > 5 ? 17 : 9).map(at));
    const a = avenue(hw, spring, rise, glint);
    L.add('trim', ...a.night.map(at));
    L.add('faint', ...a.faint.map(at));
    L.add('glow', ...a.glow.map(at));
  }
  for (const bu of [-16, -8, 8, 16]) { // the buttresses the arches spring from: a gilt impost on each, and a foot of black stone
    L.add('cloth', far.g(bx(1.62, 0.24, 0.12, bu, 3.3, 0.92, mul(GOLD, 0.62))), far.g(bx(1.5, 0.08, 0.1, bu, 3.52, 0.92, mul(GOLD, 0.45))));
    L.add('trim', far.g(bx(1.56, 0.5, 0.1, bu, 0.25, 0.92, ONYX)));
  }
  for (const bu of [-8, 8]) { // a cresset on each of the two that flank the great arch
    L.add('trim', far.g(bar([bu, 1.95, 0.86], [bu, 2.33, 1.34], 0.05, 0.05, IRON)), far.g(turned([[0.001, 0], [0.1, 0.01], [0.21, 0.06], [0.33, 0.19], [0.37, 0.3], [0.395, 0.31], [0.39, 0.34], [0.34, 0.335], [0.26, 0.2], [0.001, 0.12]], bu, 2.3, 1.38, IRON, 16)));
    const f = bowlFire('fire', [0, 2.63, 0], 0.31); // (2026-12-22: in it: the fire's foot was under a bowl a hand across)
    const [u, y, v] = far.p(bu, f.at[1], 1.38);
    L.light('fire', u, y, v, fireLight(f));
  }
  for (let k = 0; k < 9; k++) { // the tinkling bells, on their chains before the great arch
    const [u, v] = [-6 + k * 1.5, L.half - 1.9 - (k % 2) * 0.5];
    const len = 1.1 + ((k * 7) % 5) * 0.22;
    const y = L.h - len;
    L.sway('cloth', { pivot: [u, L.h, v], axis: [0.3 + (k % 3) * 0.3, 0, 1], swing: 0.09 + (k % 4) * 0.02, rate: 1.1 + (k % 5) * 0.13, phase: k * 1.7 },
      ...strand(u, L.h, v, len, IRON, 0.025, 3),
      turned([[0.15, 0], [0.13, 0.05], [0.09, 0.16], [0.05, 0.22], [0.03, 0.25]], u, y - 0.25, v, BRASS, 10), ball(0.04, u, y - 0.26, v, IRON, 1, 0));
  }
};

/** A panel of a sacred face with a worldly and sardonic expression, in its frame, on a wall's frame about x = 0. */
function facePanel(k: number): { trim: Geo[]; cloth: Geo[] } {
  const ground: Rgb = k % 2 ? [0.3, 0.2, 0.14] : [0.2, 0.22, 0.3];
  const skin: Rgb = [0.74, 0.62, 0.46];
  const cloth = [bx(1.3, 0.1, 0.09, 0, 3.72, 0.06, mul(GOLD, 0.5)), bx(1.3, 0.1, 0.09, 0, 1.98, 0.06, mul(GOLD, 0.5)), bx(0.1, 1.64, 0.09, -0.65, 2.85, 0.06, mul(GOLD, 0.45)), bx(0.1, 1.64, 0.09, 0.65, 2.85, 0.06, mul(GOLD, 0.45))];
  const trim = [
    bx(1.2, 1.66, 0.03, 0, 2.85, 0.03, ground),
    bx(0.62, 0.5, 0.02, 0, 2.36, 0.05, mul(CRIMSON, 0.8)), // the robe's shoulders
    bx(0.4, 0.56, 0.02, 0, 2.96, 0.055, skin), bx(0.3, 0.14, 0.02, 0, 3.3, 0.055, skin), // the long face
    bx(0.7, 0.07, 0.02, 0, 3.32 + 0.14, 0.05, mul(GOLD, 0.7)), // the nimbus, a flat bar of it
    bx(0.09, 0.03, 0.02, -0.1, 3.06, 0.07, [0.05, 0.04, 0.04], 0, 0, -0.3), bx(0.09, 0.03, 0.02, 0.1, 3.06, 0.07, [0.05, 0.04, 0.04], 0, 0, 0.3), // the eyes, slanted
    bx(0.2, 0.03, 0.02, 0.02, 2.8, 0.07, [0.3, 0.08, 0.08], 0, 0, 0.22), // the mouth, drawn up at one side
  ];
  return { trim, cloth };
}

/** The dance-hall church: the inscription over the way down, the organ's pipes, the pulpit, the faces in their panels, and the dance's lanterns strung across. */
const danceHall: RoomOwnFn = (x) => {
  const L = locOf(x);
  const open = ways(x);
  const far = face('far', L.half - 0.5);
  // The inscription: five lines of Greek capitals, dark and gilt, above where the pulpit was (and the way down is).
  L.add('trim', far.g(bx(4.3, 1.7, 0.03, 0, 4.55, 0.03, [0.2, 0.17, 0.15])));
  for (let row = 0; row < 5; row++) {
    for (let s = -1.95 + (row % 2) * 0.1; s < 1.9 - (row === 4 ? 1.1 : 0); ) {
      const w = 0.06 + ((Math.round(s * 37 + row * 11) & 7) / 7) * 0.12;
      const kind = Math.round(s * 53 + row * 17) & 3;
      const c: Rgb = kind === 0 ? mul(GOLD, 0.75) : [0.62, 0.5, 0.3];
      const [y, z] = [5.2 - row * 0.3, 0.055];
      if (kind === 1) L.add('trim', far.g(bx(0.03, 0.2, 0.02, s, y, z, c)), far.g(bx(w, 0.03, 0.02, s + w / 2, y + 0.085, z, c))); // a gamma, a pi's post
      else if (kind === 2) L.add('trim', far.g(bx(w, 0.03, 0.02, s + w / 2, y + 0.085, z, c)), far.g(bx(w, 0.03, 0.02, s + w / 2, y - 0.085, z, c)), far.g(bx(0.03, 0.2, 0.02, s + w / 2, y, z, c))); // an iota between bars
      else L.add('trim', far.g(bx(0.03, 0.22, 0.02, s + w * 0.25, y, z, c, 0, 0, -0.3)), far.g(bx(0.03, 0.22, 0.02, s + w * 0.75, y, z, c, 0, 0, 0.3))); // a lambda
      s += w + 0.07;
    }
  }
  L.add('cloth', far.g(bx(4.5, 0.09, 0.08, 0, 5.46, 0.055, mul(GOLD, 0.4))), far.g(bx(4.5, 0.09, 0.08, 0, 3.66, 0.055, mul(GOLD, 0.4))));
  // The organ: a rank of pipes on the far wall, to the left of the way.
  if (L.clear(4.6, L.half - 0.8, 0.9)) for (let k = 0; k < 9; k++) {
    const h = 2.2 + Math.abs(4 - k) * 0.42;
    const px = -5.6 + k * 0.26;
    L.add('cloth', far.g(cy(0.1, 0.1, h, px, 1.15, 0.2, [0.5, 0.5, 0.46], 8)), far.g(cy(0.105, 0.03, 0.2, px, 0.95, 0.2, [0.36, 0.36, 0.34], 8)));
    L.add('trim', far.g(bx(0.1, 0.05, 0.02, px, 1.5, 0.31, [0.04, 0.04, 0.04])));
  }
  if (L.clear(4.6, L.half - 0.8, 0.9)) L.add('wood', far.g(bx(2.7, 0.95, 0.5, -4.56, 0.475, 0.26, [0.26, 0.19, 0.14])), far.g(bx(2.8, 0.08, 0.56, -4.56, 0.97, 0.29, [0.2, 0.15, 0.11])));
  // The pulpit, to the right of it: a tub on a stem with its sounding board.
  if (L.clear(-4.5, L.half - 0.9, 0.9)) {
    L.add('wood', far.g(cy(0.16, 0.2, 1.2, 4.5, 0, 0.62, [0.24, 0.18, 0.13], 8)), far.g(cy(0.62, 0.5, 1.0, 4.5, 1.2, 0.62, [0.3, 0.22, 0.16], 8)), far.g(bx(1.5, 0.1, 1.1, 4.5, 3.6, 0.56, [0.22, 0.16, 0.12])), far.g(bx(0.14, 1.5, 0.1, 4.5, 2.9, 0.06, [0.22, 0.16, 0.12])));
    L.add('cloth', far.g(bx(0.5, 0.5, 0.03, 4.5, 1.72, 1.13, mul(CRIMSON, 0.7))));
  }
  // The faces, on the walls that have room for them.
  let k = 0;
  for (const side of SIDES) {
    if (side === 'far') continue;
    const w = face(side, L.half - 0.5);
    for (const s of [-3.1, 3.1]) {
      const [u, , v] = w.p(s, 0, 0.5);
      if (!L.clear(u, v, 0.8)) continue;
      const p = facePanel(k++);
      L.add('trim', ...p.trim.map((g) => w.g(g.translate(s, 0, 0))));
      L.add('cloth', ...p.cloth.map((g) => w.g(g.translate(s, 0, 0))));
    }
  }
  // The dance's paper lanterns, on two lines strung from corner to corner under the beams.
  for (const [du, dv] of [[1, 1], [1, -1]] as const) {
    const [a, b] = [[-6.6 * du, L.h - 0.1, -6.6 * dv] as const, [6.6 * du, L.h - 0.1, 6.6 * dv] as const];
    const parts: Geo[] = [];
    const lit: Geo[] = [];
    for (let i = 0; i < 12; i++) {
      const [t0, t1] = [i / 12, (i + 1) / 12];
      const sag = (t: number): number => L.h - 0.1 - 1.3 * Math.sin(t * Math.PI);
      parts.push(rod([a[0] + (b[0] - a[0]) * t0, sag(t0), a[2] + (b[2] - a[2]) * t0], [a[0] + (b[0] - a[0]) * t1, sag(t1), a[2] + (b[2] - a[2]) * t1], 0.012, ROPE, 4));
      if (i % 2 === 0 || i === 11) continue;
      const [px, py, pz] = [a[0] + (b[0] - a[0]) * t0, sag(t0), a[2] + (b[2] - a[2]) * t0];
      parts.push(bx(0.012, 0.16, 0.012, px, py - 0.08, pz, ROPE), cy(0.07, 0.07, 0.03, px, py - 0.19, pz, IRON, 8), cy(0.07, 0.07, 0.03, px, py - 0.5, pz, IRON, 8));
      lit.push(ball(0.15, px, py - 0.34, pz, i % 4 === 1 ? [0.62, 0.2, 0.12] : [0.7, 0.5, 0.2], 1.05, 1));
    }
    const move = { pivot: a, axis: [b[0] - a[0], 0, b[2] - a[2]] as const, swing: 0.07, rate: 0.7 + (dv > 0 ? 0.13 : 0), phase: dv * 1.4 };
    L.sway('beam', move, ...parts);
    L.sway('faint', move, ...lit);
  }
  void open;
};

/** A barred cell in a wall's frame about x = 0: the dark within, its bars, a chain and its manacle. */
function cell(k: number): Geo[] {
  const out: Geo[] = [bx(2.3, 2.5, 0.03, 0, 1.25, 0.03, [0.02, 0.02, 0.022])];
  for (let b = 0; b < 9; b++) out.push(bx(0.05, 2.5, 0.05, -1.04 + b * 0.26, 1.25, 0.09, IRON));
  out.push(bx(2.4, 0.09, 0.07, 0, 0.5, 0.1, IRON), bx(2.4, 0.09, 0.07, 0, 2.0, 0.1, IRON), bx(2.5, 0.16, 0.12, 0, 2.58, 0.08, mul(IRON, 1.3)));
  const cx = k % 2 ? 0.5 : -0.4;
  for (let j = 0; j < 6; j++) out.push(bx(j % 2 ? 0.07 : 0.03, 0.14, j % 2 ? 0.03 : 0.07, cx, 2.3 - j * 0.14, 0.055, mul(IRON, 1.5)));
  out.push(bx(0.16, 0.07, 0.05, cx, 1.42, 0.055, mul(IRON, 1.6)));
  return out;
}

/** The crypt: cells in every wall that has room for them, hooks and chains from the vault, a stained block. */
const crypt: RoomOwnFn = (x) => {
  const L = locOf(x);
  let k = 0;
  for (const side of SIDES) {
    const w = face(side, L.half - 0.5);
    for (const s of [-2.9, 2.9]) {
      const [u, , v] = w.p(s, 0, 0.4);
      if (!L.clear(u, v, 1.0)) continue;
      L.add('trim', ...cell(k++).map((g) => w.g(g.translate(s, 0, 0))));
    }
  }
  for (let j = 0; j < 7; j++) {
    const a = j * 2.4 + 0.5;
    const [u, v, len] = [Math.sin(a) * (3.2 + (j % 3)), Math.cos(a) * (3.2 + (j % 2) * 1.5), 1.2 + (j % 4) * 0.3];
    L.sway('trim', { pivot: [u, L.h, v], axis: [Math.cos(a), 0, Math.sin(a)], swing: 0.05, rate: 0.8 + (j % 3) * 0.2, phase: j * 1.3 }, ...strand(u, L.h, v, len, IRON, 0.035, 5), bar([u, L.h - len, v], [u + 0.1, L.h - len - 0.16, v], 0.04, 0.04, mul(IRON, 1.4)));
  }
};

/** A boat as the tale has it come down the canal, a lantern in its prow, in its own frame (its length along z, afloat at y = 0). */
function boat(): { hull: Geo[]; lamp: Geo } {
  const tar: Rgb = [0.13, 0.1, 0.08];
  const oval = (g: Geo): Geo => g.scale(0.78, 1, 2.1);
  const hull = [
    oval(cy(0.55, 1, 0.5, 0, -0.22, 0, tar, 14)),
    oval(cy(0.88, 0.88, 0.04, 0, 0.275, 0, [0.03, 0.025, 0.02], 14)), // the dark within it
    oval(hoop(0.97, 0.05, 0, 0.3, 0, [0.24, 0.19, 0.14], 18)),
    bx(1.3, 0.05, 0.24, 0, 0.34, -0.5, [0.26, 0.2, 0.15]), bx(1.2, 0.05, 0.24, 0, 0.34, 0.6, [0.26, 0.2, 0.15]),
    bx(0.07, 0.9, 0.07, 0, 0.7, 1.9, [0.2, 0.15, 0.11]), bar([0, 1.12, 1.9], [0, 1.12, 2.2], 0.04, 0.04, IRON),
    bar([0.5, 0.4, -0.9], [1.5, 0.22, 0.9], 0.05, 0.05, [0.3, 0.24, 0.18]), // an oar shipped across it
    bx(0.55, 0.3, 1.5, -0.1, 0.42, -0.1, [0.4, 0.38, 0.34], 0.1), // the long burden swathed in bedding
  ];
  return { hull, lamp: ball(0.11, 0, 0.98, 2.2, [1, 0.74, 0.36], 1.2, 0) };
}

/** The canal: black water under the span, and the boat made fast below the far ledge. */
const canal: RoomOwnFn = (x) => {
  const L = locOf(x);
  const y = -2.3;
  L.add('shine', bx(15.9, 0.08, 8.9, 0, y, 0, WATER));
  for (let k = 0; k < 22; k++) { // what light there is, on its ripples
    const [u, v] = [-7 + ((k * 5.3) % 14), -4 + ((k * 3.7) % 8)];
    if (Math.abs(u) < 1.6) continue;
    L.sway('glow', { pivot: [u, y, v], bob: 0.035, bobRate: 0.5 + (k % 5) * 0.12, phase: k * 2.1 }, bx(0.7 + (k % 4) * 0.5, 0.012, 0.05, u, y + 0.045 + (k % 4) * 0.006, v, mul(RIPPLE, 0.6 + (k % 3) * 0.3), (k % 5) * 0.12 - 0.2));
  }
  const b = boat();
  const [bu, bv, turn] = [4.4, 2.4, 0.5];
  const place = (g: Geo): Geo => g.rotateY(turn).translate(bu, y + 0.1, bv);
  const move = { pivot: [bu, y + 0.1, bv] as const, axis: [Math.sin(turn), 0, Math.cos(turn)] as const, swing: 0.045, rate: 0.9, phase: 0.7, bob: 0.05, bobRate: 0.9 };
  L.sway('wood', move, ...b.hull.map(place));
  L.sway('glow', move, place(b.lamp));
  L.light('lamp', bu + Math.sin(turn) * 2.2, y + 1.1, bv + Math.cos(turn) * 2.2);
  for (const e of [-1, 1]) L.add('trim', bx(0.1, 0.5, 0.4, e * 7.45, y + 0.9, 3.9, [0.2, 0.26, 0.18])); // weed on the wall at the water's line
};

/** A culvert's mouth in a wall's frame: a ring of brick about the dark, bars, what runs from it. */
function culvert(c: Rgb): { wall: Geo[]; trim: Geo[]; faint: Geo[] } {
  const wall = arch(0.95, 1.5, 0.95, 0.3, 0.24, 0, 0.1, mul(c, 0.8), 9);
  wall.push(bx(0.3, 1.5, 0.24, -0.95, 0.75, 0.1, mul(c, 0.8)), bx(0.3, 1.5, 0.24, 0.95, 0.75, 0.1, mul(c, 0.8)));
  const trim = archFill(0.86, 1.5, 0.86, 0.03, [0.015, 0.016, 0.018], 6);
  for (const s of [-0.5, 0, 0.5]) trim.push(bx(0.05, 2.3 - Math.abs(s) * 0.25, 0.05, s, (2.3 - Math.abs(s) * 0.25) / 2, 0.12, IRON));
  trim.push(bx(1.7, 0.06, 0.05, 0, 0.9, 0.13, IRON));
  const faint = [bx(0.5, 0.5, 0.02, 0.1, 0.26, 0.06, [0.1, 0.16, 0.13]), tint(pool(0.5, 0.36, [{ x: 0.12, z: 0.25, r: 0.22 }, { x: -0.3, z: 0.1, r: 0.2 }], 0.055), [0.08, 0.12, 0.11]).translate(0.1, 0, 0.4)];
  return { wall, trim, faint };
}

/** A mooring ring and its line on a wall's frame, and the long bundle laid by it. */
function mooring(): { trim: Geo[]; wood: Geo[] } {
  const ring = hoop(0.16, 0.03, 0, 0, 0, mul(IRON, 1.5), 12).rotateX(Math.PI / 2).translate(0, 1.0, 0.07);
  return {
    trim: [ring, bx(0.14, 0.14, 0.06, 0, 1.18, 0.04, IRON), rod([0, 0.86, 0.08], [0.5, 0.06, 0.5], 0.025, ROPE, 5), hoop(0.26, 0.05, 0.6, 0.06, 0.6, ROPE, 10), hoop(0.2, 0.05, 0.6, 0.14, 0.6, mul(ROPE, 0.9), 10)],
    wood: [],
  };
}


const sewer: RoomOwnFn = (x) => {
  const L = locOf(x);
  ends(x, (side) => {
    const w = face(side, 2);
    const c = culvert(x.c);
    L.add('wall', ...c.wall.map(w.g));
    L.add('trim', ...c.trim.map(w.g));
    L.add('faint', ...c.faint.map(w.g));
  });
};

const landing: RoomOwnFn = (x) => {
  const L = locOf(x);
  ends(x, (side, k) => {
    const w = face(side, 2);
    for (const s of [-1.1, 1.1]) L.add('trim', ...mooring().trim.map((g) => w.g(g.translate(s, 0, 0))));
    if (k === 0) { // a lantern left on its hook
      L.add('trim', w.g(bar([0, 2.5, 0.02], [0, 2.5, 0.34], 0.04, 0.04, IRON)), w.g(bx(0.02, 0.2, 0.02, 0, 2.39, 0.32, IRON)));
      L.add('glow', w.g(ball(0.09, 0, 2.2, 0.32, [1, 0.72, 0.34], 1.3, 0)));
      const [u, y, v] = w.p(0, 2.2, 0.36);
      L.light('lamp', u, y, v);
    }
  });
};

/** The bar: its back shelves of bottles, a cracked glass, the lamp over the crossing. */
const bar_: RoomOwnFn = (x) => {
  const L = locOf(x);
  ends(x, (side, k) => {
    const w = face(side, 2);
    L.add('wood', w.g(bx(3.4, 1.05, 0.42, 0, 0.525, 0.23, [0.24, 0.17, 0.12])), w.g(bx(3.6, 0.07, 0.52, 0, 1.085, 0.27, [0.16, 0.11, 0.08])));
    for (const sy of [1.7, 2.25, 2.8]) {
      L.add('beam', w.g(bx(3.2, 0.05, 0.22, 0, sy, 0.13, [0.2, 0.15, 0.11])));
      for (let b = 0; b < 11; b++) {
        if ((b * 7 + k * 3 + Math.round(sy * 4)) % 5 === 0) continue;
        const h = 0.24 + ((b * 13 + Math.round(sy * 10)) % 4) * 0.04;
        const glass: Rgb = b % 3 === 0 ? [0.3, 0.2, 0.08] : b % 3 === 1 ? [0.12, 0.24, 0.16] : [0.2, 0.22, 0.24];
        L.add('beam', w.g(cy(0.045, 0.045, h * 0.65, -1.45 + b * 0.29, sy + 0.025, 0.14, glass, 7)), w.g(cy(0.02, 0.016, h * 0.35, -1.45 + b * 0.29, sy + 0.025 + h * 0.65, 0.14, glass, 6)));
      }
    }
    L.add('shine', w.g(bx(1.3, 0.7, 0.02, 0, 1.36, 0.04, [0.2, 0.22, 0.24])));
    L.add('trim', w.g(bx(0.9, 0.012, 0.02, 0.1, 1.4, 0.06, [0.03, 0.03, 0.03], 0, 0, 0.5)), w.g(bx(0.5, 0.012, 0.02, -0.2, 1.3, 0.06, [0.03, 0.03, 0.03], 0, 0, -0.7)));
  });
  const len = 1.9;
  const move = { pivot: [0, L.h, 0] as const, axis: [1, 0, 0.4] as const, swing: 0.06, rate: 1.0, phase: 0.4 };
  L.sway('trim', move, ...strand(0, L.h, 0, len, IRON, 0.03, 4), cy(0.3, 0.1, 0.16, 0, L.h - len - 0.16, 0, [0.2, 0.3, 0.22], 10));
  L.sway('glow', move, ball(0.1, 0, L.h - len - 0.24, 0, [1, 0.76, 0.4], 1.2, 0));
  L.light('lamp', 0, L.h - len - 0.3, 0);
};

/** The quay before the shrine: a small black idol of her in each closed end, gilt, and bells over the crossing. */
const quay: RoomOwnFn = (x) => {
  const L = locOf(x);
  ends(x, (side) => {
    const w = face(side, 2);
    L.add('trim', ...archFill(0.7, 1.9, 0.7, 0.03, NIGHT, 6).map((g) => w.g(g.translate(0, 0.9, 0))));
    L.add('wall', ...arch(0.82, 2.8, 0.8, 0.24, 0.2, 0, 0.1, ONYX, 9).map(w.g), w.g(bx(0.24, 1.9, 0.2, -0.82, 1.85, 0.1, ONYX)), w.g(bx(0.24, 1.9, 0.2, 0.82, 1.85, 0.1, ONYX)), w.g(bx(2.0, 0.9, 0.5, 0, 0.45, 0.25, ONYX)));
    L.add('cloth', w.g(turned([[0.2, 0], [0.24, 0.1], [0.14, 0.34], [0.2, 0.6], [0.17, 0.78], [0.08, 0.86]], 0, 0.9, 0.3, mul(GOLD, 0.8), 8)), w.g(ball(0.12, 0, 1.88, 0.3, mul(GOLD, 0.8), 1.1, 1)), w.g(bx(2.04, 0.06, 0.54, 0, 0.93, 0.25, mul(GOLD, 0.45))));
    L.add('shine', w.g(ball(0.022, -0.045, 1.9, 0.41, PHOS, 1, 0)), w.g(ball(0.022, 0.045, 1.9, 0.41, PHOS, 1, 0)));
  });
  for (let k = 0; k < 4; k++) {
    const [u, v] = [k % 2 ? 0.9 : -0.9, k < 2 ? 0.9 : -0.9];
    const len = 1.2 + k * 0.25;
    L.sway('cloth', { pivot: [u, L.h, v], axis: [1, 0, k % 2 ? 0.6 : -0.6], swing: 0.1, rate: 1.2 + k * 0.17, phase: k * 1.9 }, ...strand(u, L.h, v, len, IRON, 0.025, 3), turned([[0.13, 0], [0.11, 0.05], [0.07, 0.15], [0.03, 0.22]], u, L.h - len - 0.22, v, BRASS, 10));
  }
};

/** The lower steps down from the back stair to the crypt: the old church's crypt stair, its rail of rusted iron on staples, the wet
 *  running down the walls in streaks of niter, and the cult's red marks daubed at a man's height as the stair goes down. */
const lowerSteps: RoomOwnFn = (x) => {
  const F = flightOf(x);
  const L = F.L;
  for (const wall of F.walls) {
    L.add('trim', ...wallRail(F, wall, 0.95, 0.12, mul(IRON, 0.8), mul(IRON, 0.7), 2.4, 0.05));
    alongWall(F, wall, 1.35, (s, y, k) => {
      const len = 1.4 + ((k * 7) % 5) * 0.45;
      L.add('trim', wall.w.g(bx(0.05 + (k % 3) * 0.03, len, 0.02, s + 0.3, y + 5.2 - len / 2, 0.035, [0.62, 0.64, 0.6])));
      if (k % 3 === 1) {
        const yy = y + 1.75;
        L.add('trim', wall.w.g(bx(0.5, 0.05, 0.02, s, yy, 0.04, CRIMSON, 0, 0, 0.5)), wall.w.g(bx(0.5, 0.05, 0.02, s, yy, 0.04, CRIMSON, 0, 0, -0.5)), wall.w.g(bx(0.05, 0.42, 0.02, s, yy - 0.3, 0.04, mul(CRIMSON, 0.8))));
      }
    }, 0.7);
  }
};

/** The stair up from the quay to its barred head under the dance hall: the floor's joists overhead, the trapdoor's frame and its chain, and the
 *  block and tackle they hauled the boxes up with. */
const trapdoor: RoomOwnFn = (x) => {
  const F = flightOf(x);
  const L = F.L;
  const top = L.h - 0.25;
  const hi = F.y(L.half) > F.y(-L.half) ? 1 : -1; // the head of the flight, at +v or -v
  for (let v = -L.half + 0.7; v < L.half - 0.4; v += 1.1) L.add('beam', bx(6.1, 0.28, 0.2, 0, top - 0.17, v, [0.24, 0.19, 0.15]));
  const hv = hi * (L.half - 2.6);
  L.add('beam', bx(1.9, 0.12, 0.16, 0, top - 0.34, hv - 0.9, [0.3, 0.23, 0.17]), bx(1.9, 0.12, 0.16, 0, top - 0.34, hv + 0.9, [0.3, 0.23, 0.17]));
  L.add('wood', bx(1.7, 0.08, 1.7, 0, top - 0.32, hv, [0.2, 0.15, 0.11]));
  for (const k of [-0.5, 0.5]) L.add('trim', bx(0.06, 0.04, 1.8, k, top - 0.39, hv, IRON));
  L.sway('trim', { pivot: [0.6, top - 0.36, hv], axis: [1, 0, 0], swing: 0.06, rate: 0.6 }, ...strand(0.6, top - 0.36, hv, 1.6, IRON, 0.025, 8));
  const bv = -hi * 1.2;
  L.sway('trim', { pivot: [1.4, top - 0.3, bv], axis: [0, 0, 1], swing: 0.04, rate: 0.5, phase: 1 }, ...strand(1.4, top - 0.3, bv, 0.9, IRON, 0.03, 3), bx(0.2, 0.36, 0.14, 1.4, top - 1.38, bv, [0.3, 0.24, 0.18]), hoop(0.13, 0.025, 1.4, top - 1.38, bv, IRON, 12).rotateX(0));
  L.sway('trim', { pivot: [1.4, top - 1.5, bv], axis: [0, 0, 1], swing: 0.07, rate: 0.5, phase: 1.3 }, ...strand(1.3, top - 1.5, bv, 2.2, ROPE, 0.03, 0), ...strand(1.5, top - 1.5, bv, 1.4, ROPE, 0.03, 0));
  for (const wall of F.walls) L.add('trim', ...wallRail(F, wall, 0.9, 0.1, ROPE, IRON, 2.0, 0.045));
};

/** The back stair's passage from the dance hall: what was a church's, a pointed window boarded at its end, the dancers' coats on pegs along
 *  the lanes, and the bills of the hall pasted over its old saints. */
const backStair: RoomOwnFn = (x) => {
  const L = locOf(x);
  ends(x, (side) => {
    const w = face(side, 2);
    L.add('wall', ...arch(0.8, 2.6, 1.0, 0.18, 0.2, 0, 0, mul(x.c, 0.8)).map(w.g), w.g(bx(0.18, 2.6, 0.2, -0.89, 1.3, 0.1, mul(x.c, 0.8))), w.g(bx(0.18, 2.6, 0.2, 0.89, 1.3, 0.1, mul(x.c, 0.8))));
    L.add('trim', ...archFill(0.8, 2.6, 1.0, 0.03, [0.03, 0.03, 0.04]).map(w.g));
    for (let j = 0; j < 5; j++) L.add('wood', w.g(bx(1.9, 0.2, 0.05, 0, 0.5 + j * 0.62, 0.14, mix([0.32, 0.24, 0.18], [0.22, 0.17, 0.13], (j % 3) / 2), 0, 0, ((j % 3) - 1) * 0.06)));
  });
  let k = 0;
  for (const l of laneWalls(x)) {
    const w = face(l.side, 2);
    for (let s = l.x0 + 0.5; s < l.x1 - 0.3; s += 0.85, k++) {
      L.add('trim', w.g(bx(0.05, 0.05, 0.16, s, 1.85, 0.08, IRON)));
      if (k % 2 === 0) L.add('cloth', w.g(bx(0.42, 1.05, 0.08, s, 1.32, 0.16, mix([0.12, 0.1, 0.1], [0.24, 0.12, 0.1], (k % 5) / 4), 0, 0.08, 0)), w.g(bx(0.3, 0.14, 0.12, s, 1.86, 0.16, mix([0.12, 0.1, 0.1], [0.24, 0.12, 0.1], (k % 5) / 4))));
      if (k % 3 === 1) L.add('trim', w.g(bx(0.46, 0.66, 0.02, s + 0.42, 2.7 + (k % 2) * 0.2, 0.035, mix(PAPER, [0.7, 0.5, 0.36], (k % 4) / 3), 0, 0, ((k % 5) - 2) * 0.05)), w.g(bx(0.36, 0.1, 0.02, s + 0.42, 2.86 + (k % 2) * 0.2, 0.045, CRIMSON)));
    }
  }
};

export const RED_HOOK: Readonly<Record<string, RoomOwnFn>> = {
  'red_hook_vaults/shrine': shrine,
  'red_hook_vaults/dance_hall': danceHall,
  'red_hook_vaults/crypt': crypt,
  'red_hook_vaults/canal': canal,
  'red_hook_vaults/sewer': sewer,
  'red_hook_vaults/canal_head': sewer,
  'red_hook_vaults/landing_stage': landing,
  'red_hook_vaults/bar': bar_,
  'red_hook_vaults/quay': quay,
  'red_hook_vaults/lower_steps': lowerSteps,
  'red_hook_vaults/trapdoor': trapdoor,
  'red_hook_vaults/back_stair': backStair,
};
