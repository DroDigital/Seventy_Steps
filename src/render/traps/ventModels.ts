/**
 * What the traps' clouds come out of (2026-12-31): one grille did for all of them. The hill's is a crack among ring stones that opens and closes as a chest does; Curwen's,
 * one of his jars of Saltes fallen and broken among the rest, its powder spilled; Yuggoth's, earth-stars and puff-balls that swell; the bog's, a black pool with
 * bubbles in it; the shunned cellar's, nitre and mould on the earth in the shape of someone doubled up. Each says by what it does itself that it is about to
 * breathe. Render only.
 */

import * as THREE from 'three';
import { VENT_LOOK } from '../../data/trapLooksBreath';
import { tint } from '../meshKit';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { egg, limbOf, noise3 } from '../sculpt';
import { asWater, createSheetMaterial } from '../waterSheet';
import { boulderOf, carved, heaped, lump } from './melted';
import { bent, CLOTH, flat, join, laid, LEAD, lightOf, mesh, METAL, own, plate, rod, shade, stuff, tube, turned, type Geo, type P3 } from './kit';
import type { TrapStage } from './made';

/** How a vent is now: `warn` 0..1 through its warning, `spent` seconds since it breathed out (or NaN), `out` whether it is breathing out. */
export interface VentNow { time: number; dt: number; warn: number; out: boolean; spent: number }
export interface Vent {
  root: THREE.Group;
  set(v: VentNow): void;
  /** Where it comes out, from its middle. */
  mouths: readonly P3[];
  drop?(): void;
}

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const EARTH = (): THREE.ShaderMaterial => stuff('vent_earth', { texture: 'mud', vary: 0.2 });
const ROCK = (): THREE.ShaderMaterial => stuff('vent_rock', { texture: 'rock', vary: 0.3 });
const BONE = (): THREE.ShaderMaterial => stuff('vent_bone', { texture: 'bone', seed: 11 });

// ---- the hill ------------------------------------------------------------------------------------------------------------------------------

/** A crack in the turf between ring stones: two lips of broken ground over the dark, that part and close. */
export function fissure(s: TrapStage): Vent {
  const L = VENT_LOOK.fissure;
  const root = new THREE.Group();
  const n = 34;
  const half = L.long / 2;
  const mid = (u: number): number => 0.16 * Math.sin(u * 7 + s.seed) + 0.1 * (own(Math.round(u * n), 31) - 0.5) + 0.07 * Math.sin(u * 19);
  const wide = (u: number, side: number): number => L.wide * Math.max(0, 1 - Math.abs(u * 2 - 1) ** 2.4) * (0.62 + 0.7 * own(Math.round(u * n), 40 + side));
  // the dark under it, and what glimmers there
  const deep = lightOf(0.02);
  const dark: number[] = [], darkCol: number[] = [];
  for (let i = 0; i < n; i++) {
    const [u, v] = [i / n, (i + 1) / n];
    const at = (k: number, side: number): P3 => [(k - 0.5) * L.long, 0.006, mid(k) + side * (wide(k, side) + 0.09)];
    const [a, b, c, d, m0, m1]: P3[] = [at(u, -1), at(v, -1), at(v, 1), at(u, 1), [(u - 0.5) * L.long, 0.006, mid(u)], [(v - 0.5) * L.long, 0.006, mid(v)]];
    for (const q of [[a, m0, m1], [a, m1, b], [m0, d!, c!], [m0, c!, m1]]) {
      for (const p of q) {
        dark.push(...p!);
        darkCol.push(...(p === m0 || p === m1 ? [0.36, 0.22, 0.52] : [0.012, 0.01, 0.016]));
      }
    }
  }
  const pit = new THREE.BufferGeometry();
  pit.setAttribute('position', new THREE.Float32BufferAttribute(dark, 3));
  pit.setAttribute('normal', new THREE.Float32BufferAttribute(dark.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  pit.setAttribute('color', new THREE.Float32BufferAttribute(darkCol, 3));
  const hole = mesh(flat(pit), deep);
  hole.castShadow = false;
  root.add(hole);
  // its lips: from the dark up over a torn edge and down again to the floor, burnt black where the breath has gone over them
  const lips = [-1, 1].map((side) => {
    const rows = 9;
    const [pos, col]: [number[], number[]] = [[], []];
    const at = (i: number, j: number): P3 => {
      const u = i / n;
      const w = wide(u, side);
      const tall = L.lip * (0.45 + 0.9 * own(i, 50 + side)) * Math.min(1, w / (L.wide * 0.4));
      const run = L.run * (0.75 + 0.5 * own(i >> 1, 60 + side));
      if (j === 0) return [(u - 0.5) * L.long, -0.02, mid(u) + side * w * 1.1];
      const k = (j - 1) / (rows - 2);
      const y = tall * (1 - k) ** 1.5 * (1 + 0.35 * (own(i * 13 + j, 70 + side) - 0.5)) - 0.012 * k;
      return [(u - 0.5) * L.long * (1 + 0.1 * k) + 0.03 * (own(i * 7 + j, 80) - 0.5), y, mid(u) + side * (w * (j === 1 ? 0.86 : 1) + k * run)];
    };
    const paint = (i: number, j: number): Rgb => {
      const k = Math.max(0, j - 1) / (rows - 2);
      const burnt = smooth(0.62, 0.02, k + 0.25 * (own(i * 5 + j, 90 + side) - 0.5));
      return j === 0 ? [0.03, 0.026, 0.03] : mixRgb(scaleRgb(L.earth as unknown as Rgb, 0.85 + 0.3 * own(i * 3 + j, 95)), [0.075, 0.065, 0.075], burnt);
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < rows - 1; j++) {
      const q: [number, number][] = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
      for (const k of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
        pos.push(...at(...q[k]!));
        col.push(...paint(...q[k]!));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const lip = new THREE.Group();
    lip.add(mesh(laid(flat(g)), EARTH()));
    const clods: Geo[] = [];
    for (let k = 0; k < 9; k++) {
      const u = 0.12 + 0.76 * own(k, 100 + side);
      const r = 0.035 + 0.06 * own(k, 101 + side);
      clods.push(boulderOf(r * 2.4, r * 1.6, r * 2, k * 7 + side, scaleRgb([0.3, 0.27, 0.25], 0.6 + 0.6 * own(k, 102))).rotateY(k).translate((u - 0.5) * L.long, L.lip * 0.55, mid(u) + side * (wide(u, side) + 0.05 + 0.16 * own(k, 103 + side))));
    }
    lip.add(mesh(join(clods), ROCK()));
    root.add(lip);
    return { lip, side };
  });
  // the ring: small stones set on edge, leaning, older than anyone
  const stones: Geo[] = [];
  for (let k = 0; k < L.stones; k++) {
    const a = ((k + 0.32 * (own(k, 110) - 0.5)) / L.stones) * Math.PI * 2 + 0.3;
    const h = L.stone[0] + (L.stone[1] - L.stone[0]) * own(k, 111 + (s.seed % 7));
    const g = boulderOf(0.24 + 0.12 * own(k, 112), h * 1.35, 0.15 + 0.07 * own(k, 113), k * 17 + s.seed % 97, scaleRgb([0.6, 0.6, 0.57], 0.8 + 0.3 * own(k, 114)), 13);
    shade(g, (_x, y) => { const low = smooth(0.12, -0.3, y / h); return [1 - 0.45 * low, 1 - 0.38 * low, 1 - 0.5 * low]; }); // (moss and earth at the foot)
    stones.push(g.rotateX(0.22 * (own(k, 115) - 0.5)).rotateZ(0.4 * (own(k, 116) - 0.5)).rotateY(-a + Math.PI / 2 + 0.4 * (own(k, 117) - 0.5)).translate(Math.cos(a) * half * 1.02, h * 0.42, Math.sin(a) * half * 0.74));
  }
  root.add(mesh(join(stones), ROCK()));
  // what was left there
  const bone: Rgb = [0.72, 0.65, 0.5];
  const long = (x: number, z: number, a: number, l: number): Geo => tube([[-l / 2, 0.022, 0], [-l * 0.2, 0.03, 0.012], [l * 0.2, 0.03, 0.008], [l / 2, 0.024, 0]], (t) => 0.013 + 0.017 * Math.abs(t * 2 - 1) ** 5, (t) => scaleRgb(bone, 0.75 + 0.25 * Math.sin(t * 3.1)), 7, 14).rotateY(a).translate(x, 0, z);
  const rib = (x: number, z: number, a: number, r: number): Geo => tube(Array.from({ length: 7 }, (_, i): P3 => [Math.cos((i / 6) * 2.5) * r, Math.sin((i / 6) * 2.5) * r * 0.9 - 0.02, 0.02 * i]), (t) => 0.011 * (1.1 - 0.6 * t), scaleRgb(bone, 0.85), 6, 16).rotateY(a).translate(x, 0, z);
  root.add(mesh(join([long(0.34, 0.5, 0.7, 0.36), long(-0.52, -0.42, 2.2, 0.3), long(0.2, 0.58, 1.5, 0.25), rib(-0.42, 0.42, 0.4, 0.13), rib(-0.36, 0.47, 0.5, 0.14), rib(-0.3, 0.52, 0.62, 0.13)]), BONE()));
  const skull = mesh(carved('vent skull', () => [
    lump(egg([0, 0.12, -0.12], [0.62, 0.6, 0.78]), bone), lump(egg([0, -0.28, 0.42], [0.36, 0.34, 0.4]), bone, 0.3), lump(limbOf([-0.42, -0.16, 0.3], [0.42, -0.16, 0.3], 0.13, 0.13), bone, 0.12),
    lump(egg([-0.25, -0.02, 0.62], [0.19, 0.18, 0.3]), [0.07, 0.055, 0.045], 0.05, true), lump(egg([0.25, -0.02, 0.62], [0.19, 0.18, 0.3]), [0.07, 0.055, 0.045], 0.05, true), lump(egg([0, -0.24, 0.84], [0.08, 0.12, 0.14]), [0.07, 0.055, 0.045], 0.03, true),
    lump(limbOf([-0.2, -0.6, 0.66], [0.2, -0.6, 0.66], 0.06, 0.06), scaleRgb(bone, 0.6), 0.03, true),
  ], 0.13, 0.07), BONE());
  skull.position.set(0.62, 0.075, 0.44);
  skull.rotation.set(-0.3, 2.2, 0.34);
  root.add(skull);
  let open = 0;
  return {
    root,
    mouths: Array.from({ length: 7 }, (_, i): P3 => { const u = 0.14 + i * 0.12; return [(u - 0.5) * L.long, 0.06, mid(u)]; }),
    set({ time, dt, warn, out, spent }) {
      // it breathes: slowly at rest, held and drawn in as it makes ready, wide as it goes out
      const breath = 0.5 + 0.5 * Math.sin(time * L.pace);
      const want = out ? 1 + 0.16 * Math.sin(spent * 7.5) * Math.exp(-spent * 0.6) : warn > 0 ? (warn < 0.55 ? -0.4 * smooth(0, 0.5, warn) : lerp(-0.4, 0.7, smooth(0.55, 1, warn))) : 0.26 * breath;
      open += (want - open) * Math.min(1, dt * (out ? 16 : 7));
      const shake = warn * 0.004 * Math.sin(time * 71);
      for (const { lip, side } of lips) {
        lip.position.set(shake * side, Math.max(-0.02, open * L.rise), side * open * L.parts + shake);
        lip.rotation.x = -side * open * L.lean;
      }
      deep.uniforms.uEmissive!.value = 0.02 + 0.5 * Math.max(0, open) ** 1.6 + (out ? 0.25 * Math.exp(-spent * 2) : 0);
    },
    drop: () => deep.dispose(),
  };
}

// ---- Curwen's Saltes ------------------------------------------------------------------------------------------------------------------------

type Profile = readonly (readonly [number, number])[];
/** "Of heavy bottles", as a Grecian lekythos, and as a Phaleron jug: their halves turned, from the foot up. */
const LEKYTHOS: Profile = [[0, 0], [0.052, 0], [0.055, 0.012], [0.03, 0.022], [0.034, 0.034], [0.07, 0.07], [0.083, 0.14], [0.084, 0.235], [0.074, 0.27], [0.03, 0.292], [0.02, 0.32], [0.02, 0.365], [0.034, 0.385], [0.044, 0.41], [0.043, 0.42], [0.034, 0.42]];
const PHALERON: Profile = [[0, 0], [0.06, 0], [0.063, 0.014], [0.05, 0.022], [0.088, 0.06], [0.112, 0.115], [0.108, 0.165], [0.07, 0.21], [0.045, 0.232], [0.042, 0.262], [0.056, 0.286], [0.055, 0.294], [0.043, 0.294]];

function jarOf(k: number, tall: boolean): { clay: Geo[]; lead: Geo[]; tag: Geo[] } {
  const P = tall ? LEKYTHOS : PHALERON;
  const big = tall ? 1 : 1.12;
  const clay: Rgb = mixRgb(tall ? [0.62, 0.42, 0.27] : [0.55, 0.47, 0.36], [0.44, 0.42, 0.4], own(k, 120) * 0.6);
  const top = P[P.length - 1]![1];
  const body = turned(P, clay, 22);
  shade(body, (x, y, z) => { // fired unevenly, banded in black, dust on its shoulders
    const band = tall ? (Math.abs(y - 0.245) < 0.007 || Math.abs(y - 0.09) < 0.005 || y > 0.36 ? 0.36 : 1) : Math.abs(y - 0.075) < 0.006 || Math.abs(y - 0.155) < 0.005 ? 0.42 : 1;
    return band * (0.8 + 0.3 * noise3(x * 22 + k, y * 13, z * 22)) * (0.72 + 0.36 * Math.min(1, y / 0.06));
  });
  const handle = tall
    ? tube([[0.03, 0.395, 0], [0.066, 0.39, 0], [0.086, 0.34, 0], [0.066, 0.272, 0]], 0.0085, scaleRgb(clay, 0.5), 6)
    : tube([[0.048, 0.278, 0], [0.095, 0.286, 0], [0.125, 0.23, 0], [0.104, 0.165, 0]], 0.0105, scaleRgb(clay, 0.7), 6);
  const lead = [turned([[0, top - 0.02], [0.036, top - 0.02], [0.038, top + 0.004], [0.05, top + 0.008], [0.05, top + 0.022], [0.018, top + 0.032], [0.014, top + 0.044], [0.022, top + 0.054], [0.014, top + 0.066], [0, top + 0.068]], scaleRgb(LEAD, 0.9 + 0.2 * own(k, 121)), 14)];
  // its tag, hung at the neck: a few lines of a hand of 1690
  const [ty, r] = [tall ? 0.3 : 0.225, tall ? 0.032 : 0.056];
  const paper: Rgb = scaleRgb([0.8, 0.72, 0.54], 0.85 + 0.2 * own(k, 122));
  const slip = [plate([[-0.03, -0.075], [0.03, -0.075], [0.03, -0.012], [0.016, 0], [-0.016, 0], [-0.03, -0.012]], 0.0025, paper, [], 0)];
  for (let i = 0; i < 4; i++) slip.push(flat(laid(tint(new THREE.PlaneGeometry(0.044 - 0.016 * own(k * 5 + i, 123), 0.0045).translate(-0.002, -0.023 - i * 0.0125, 0.0022), [0.16, 0.1, 0.07]))));
  const tag = slip.map((g) => g.rotateX(-0.32).rotateZ(0.2 * (own(k, 124) - 0.5)).translate(0, ty - 0.012, r + 0.052));
  const string = tube([[-r, ty, 0.01], [0, ty - 0.004, r + 0.008], [r, ty, 0.01], [0, ty + 0.004, -r - 0.004], [-r, ty, 0.01]], 0.003, [0.5, 0.42, 0.3], 4, 20);
  const down = tube([[0, ty - 0.003, r + 0.008], [0, ty - 0.012, r + 0.05]], 0.0024, [0.5, 0.42, 0.3], 4, 4);
  const grow = (g: Geo): Geo => g.scale(big, big, big);
  return { clay: [body, handle].map(grow), lead: lead.map(grow), tag: [...tag, string, down].map(grow) };
}

/** One of them that has fallen and broken, among those that stand, and what was in it. */
export function jar(s: TrapStage): Vent {
  const L = VENT_LOOK.jar;
  const root = new THREE.Group();
  const CLAY = stuff('vent_clay', { texture: 'plaster', seed: 8, gloss: [0.22, 14, 0.1] });
  const standing = L.stand.map(([x, z, tall], i) => {
    const k = i + (s.seed % 13) * 7;
    const body = new THREE.Group();
    const j = jarOf(k, !!tall);
    body.add(mesh(join(j.clay), CLAY), mesh(join(j.lead), METAL()), mesh(join(j.tag), CLOTH()));
    body.position.set(x, 0, z);
    body.rotation.y = own(k, 130) * 1.6 - 0.8 + Math.atan2(x, z);
    body.scale.setScalar(1.12 + 0.3 * own(k, 131));
    root.add(body);
    return { body, turn: body.rotation.y, beat: 0.7 + 0.6 * own(k, 132), early: own(k, 133) * 0.4 };
  });
  // the broken one, on its side: its wall stove in, its neck off
  const fallen = new THREE.Group();
  const pale: Rgb = [0.6, 0.45, 0.31];
  const shell = (from: number, to: number, y0: number, y1: number, k: number): Geo => {
    const cut = ([r0, h0]: readonly [number, number], [r1, h1]: readonly [number, number], y: number): readonly [number, number] => [h1 > h0 ? lerp(r0, r1, (y - h0) / (h1 - h0)) : r1, y];
    const next = (y: number): number => Math.max(1, LEKYTHOS.findIndex(([, h]) => h >= y)); // the point of it at or over `y`
    const ends = [y0, y1].map((y) => cut(LEKYTHOS[next(y) - 1]!, LEKYTHOS[next(y)]!, y)); // (a sherd may lie wholly between two of its points)
    const prof = [ends[0]!, ...LEKYTHOS.filter(([, y]) => y > y0 && y < y1), ends[1]!].map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y));
    const outer = new THREE.LatheGeometry(prof, 20, from, to - from);
    const inner = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(Math.max(1e-4, p.x - 0.009), p.y)).reverse(), 20, from, to - from);
    const rag = (g: Geo): Geo => bent(g, (v) => { // its broken edge, ragged along the wall and at the shoulder
      const a = (Math.atan2(v.x, v.z) + Math.PI * 2) % (Math.PI * 2);
      const edge = Math.min(a - from, to - a);
      if (v.y > y1 - 0.004 && y1 < 0.4) v.y -= 0.06 * own(Math.floor(a * 3.2), k);
      if (edge < 0.1) v.multiplyScalar(1);
    });
    return join([flat(laid(tint(rag(outer), pale))), flat(laid(tint(rag(inner), scaleRgb(pale, 0.52))))]);
  };
  const body = shell(0.75, Math.PI * 2 - 0.55, 0, 0.275, 140);
  shade(body, (x, y, z) => (Math.abs(y - 0.245) < 0.009 || Math.abs(y - 0.09) < 0.006 ? 0.4 : 1) * (0.8 + 0.3 * noise3(x * 22, y * 13, z * 22)));
  fallen.add(mesh(body, CLAY));
  fallen.scale.setScalar(1.75);
  fallen.rotation.set(Math.PI / 2 - 0.05, 0, 0.42, 'YXZ'); // (its hole looks up and toward the room)
  fallen.rotation.y = 0.5;
  fallen.position.set(-0.16, 0.135, -0.3);
  root.add(fallen);
  const sherds: Geo[] = [];
  for (let i = 0; i < 11; i++) {
    const a = own(i, 150) * 5;
    const y0 = 0.05 + 0.13 * own(i, 151);
    const g = shell(a, a + 0.5 + 0.7 * own(i, 152), y0, y0 + 0.07 + 0.08 * own(i, 153), 154 + i);
    g.translate(0, -y0 - 0.04, 0).rotateY(-a - 0.5).translate(0, 0, -0.08).rotateX(1.35 + 0.5 * (own(i, 155) - 0.5)).scale(1.7, 1.7, 1.7).rotateY(own(i, 156) * 6);
    const [r, t] = [0.2 + 0.5 * own(i, 157), own(i, 158) * 4.4 - 0.9];
    sherds.push(g.translate(Math.sin(t) * r + 0.06, 0.02, Math.cos(t) * r));
  }
  root.add(mesh(join(sherds), CLAY));
  const stopper = mesh(join(jarOf(3, true).lead), METAL());
  stopper.position.set(0.5, -0.36, 0.66);
  stopper.position.y = 0.05;
  stopper.geometry.translate(0, -0.42, 0).rotateZ(1.45).scale(1.6, 1.6, 1.6);
  root.add(stopper);
  // the Saltes: "a fine powder of very light weight", spilled in a fan
  const [px, pz] = [Math.sin(0.55), Math.cos(0.55)];
  const lies = (x: number, z: number): number => {
    const [u, v] = [x * px + z * pz + 0.32, x * pz - z * px]; // along the fan and across it
    if (u < 0) return -1;
    const spread = 0.13 + u * 0.52;
    const k = 1 - Math.hypot((u - 0.42) / 0.78, v / (spread + 0.12)) - 0.28 * (noise3(x * 9 + 40, 2, z * 9) - 0.42) - 0.12 * (noise3(x * 27, 5, z * 27 + 9) - 0.5);
    return k <= 0 ? -1 : 0.075 * k ** 0.8 * (1 + 0.5 * Math.exp(-u * 4)) * (0.8 + 0.4 * noise3(x * 13, 7, z * 13)) + 0.003;
  };
  const SALT = stuff('vent_salt', { texture: 'sand', vary: 0.1, gloss: [0.5, 40, 0.5] });
  const salt = mesh(heaped(2.1, 2.1, 0.035, lies, (x, z, h) => scaleRgb([0.66, 0.76, 0.9], 0.62 + 5 * Math.min(0.07, h) + 0.24 * noise3(x * 34, 1, z * 34))), SALT);
  root.add(salt);
  return {
    root,
    mouths: [[-0.05, 0.12, -0.12], [0.12, 0.05, 0.1], [0.25, 0.04, 0.35], [0.05, 0.04, 0.3], [0.35, 0.03, 0.15]],
    set({ time, warn, out, spent }) {
      const stir = out ? 1.2 * Math.exp(-spent * 2.4) : warn;
      for (const j of standing) { // those that stand tremble at it, their stoppers chattering
        const k = Math.max(0, stir - j.early) * 0.05;
        j.body.rotation.set(k * Math.sin(time * 41 * j.beat), j.turn + k * Math.sin(time * 23 * j.beat), k * Math.sin(time * 53 * j.beat + 1));
      }
      fallen.rotation.z = 0.42 + stir * 0.05 * Math.sin(time * 37);
      const gone = out ? smooth(0, 0.35, spent) * 0.55 : Number.isNaN(spent) ? 0 : 0.55 * smooth(5.2, 3.6, spent); // the heap goes up into the air, and is there again when it has come down
      salt.scale.y = Math.max(0.2, 1 - gone + warn * 0.5 * (0.5 + 0.5 * Math.sin(time * 34)) * warn);
    },
  };
}

// ---- Yuggoth's fungi -------------------------------------------------------------------------------------------------------------------------

/** Puff-balls and earth-stars: skins full of spores that swell till they burst at the pore, and hang slack after. */
export function fungi(s: TrapStage): Vent {
  const L = VENT_LOOK.fungi;
  const root = new THREE.Group();
  const SKIN = lightOf(0.04, { texture: 'fungus', neutralCloth: false, gloss: [0.35, 16, 0.2] });
  const flesh: Rgb = [0.72, 0.52, 0.55], hide: Rgb = [0.52, 0.4, 0.45];
  const balls = L.balls.map(([x, z, r, star], i) => {
    const k = i * 9 + (s.seed % 11);
    const g = new THREE.SphereGeometry(1, 34, 26);
    const p = g.getAttribute('position');
    const col = new Float32Array(p.count * 3);
    const v = new THREE.Vector3();
    for (let q = 0; q < p.count; q++) { // an onion's shape, warted, drawn to a beak at the crown that is its pore
      v.fromBufferAttribute(p, q);
      const a = Math.atan2(v.x, v.z);
      const up = v.y;
      const warts = Math.max(0, noise3(v.x * 6 + k, v.y * 6, v.z * 6) - 0.52) * 2;
      const ribs = 0.035 * Math.cos(a * 9 + 1.2 * noise3(v.x * 2, v.y * 3, k)) * (1 - up * up);
      const beak = smooth(0.86, 1, up);
      const swell = 1 + ribs + warts * 0.09 - 0.1 * smooth(0.3, -1, up);
      const pore = smooth(0.975, 1, up);
      p.setXYZ(q, v.x * swell * (1 - 0.1 * beak), up * (0.86 + 0.3 * beak - 0.42 * pore) + 0.72, v.z * swell * (1 - 0.1 * beak));
      const c = mixRgb(mixRgb(hide, flesh, smooth(-0.6, 0.6, up)), [0.86, 0.74, 0.62], Math.min(1, warts * 1.4));
      const vein = Math.abs(noise3(v.x * 4 + 9, v.y * 4 + k, v.z * 4) - 0.5) < 0.035 ? 0.55 : 1;
      col.set(scaleRgb(mixRgb(c, [0.16, 0.08, 0.1], Math.max(pore, 0.55 * smooth(0.9, 0.97, up))), vein * (0.55 + 0.45 * smooth(-1, 0.2, up))), q * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const sac = mesh(flat(laid(g)), SKIN);
    const body = new THREE.Group();
    body.position.set(x, 0, z);
    body.rotation.set((own(k, 160) - 0.5) * 0.3, own(k, 161) * 6, (own(k, 162) - 0.5) * 0.3);
    body.add(sac);
    if (star) { // its outer skin split into rays and folded back under it
      const rays: Geo[] = [];
      for (let j = 0; j < star; j++) {
        const long = 1.35 + 0.4 * own(k + j, 163);
        const ray = new THREE.BoxGeometry(1, 0.1, 1, 8, 1, 14).translate(0, 0, 0.5);
        const c = new Float32Array(ray.getAttribute('position').count * 3);
        const q = ray.getAttribute('position');
        for (let e = 0; e < q.count; e++) {
          const [w, t] = [q.getX(e), q.getZ(e)];
          const wide = 0.62 * (1 - t) ** 0.75 + 0.02;
          const curl = 0.16 + 0.42 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.92) - 0.2 * t * t;
          q.setXYZ(e, w * wide, curl + q.getY(e) * (1 - t * 0.7) + 0.2 * w * w * (1 - t), 0.35 + t * long);
          c.set(scaleRgb(mixRgb([0.6, 0.42, 0.4], [0.34, 0.24, 0.26], t), 0.75 + 0.4 * noise3(w * 5, t * 7 + j, k)), e * 3);
        }
        ray.setAttribute('color', new THREE.BufferAttribute(c, 3));
        ray.computeVertexNormals();
        rays.push(flat(laid(ray)).rotateY((j / star) * Math.PI * 2 + 0.2 * own(k + j, 164)));
      }
      const skirt = mesh(join(rays), stuff('vent_rays', { texture: 'fungus', gloss: [0.2, 12, 0.1] }));
      skirt.scale.setScalar(r);
      body.add(skirt);
    }
    root.add(body);
    return { body, sac, r, k, at: [x, r * 1.75, z] as P3, late: own(k, 165) * 0.3, size: 1, speed: 0 };
  });
  // threads of the mycelium that feed them
  const threads: Geo[] = [];
  for (let i = 0; i < 16; i++) {
    const [a, r] = [(i / 16) * 6.28 + own(i, 170) * 0.3, 0.8 + 0.55 * own(i, 171)];
    const w = own(i, 172) - 0.5;
    threads.push(tube([[Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12], [Math.cos(a + w * 0.5) * r * 0.5, 0.014, Math.sin(a + w * 0.5) * r * 0.5], [Math.cos(a + w) * r, -0.012, Math.sin(a + w) * r]], (t) => 0.03 * (1 - t * 0.8), [0.66, 0.54, 0.5], 6, 12));
  }
  root.add(mesh(join(threads), stuff('vent_rays', { texture: 'fungus', gloss: [0.2, 12, 0.1] })));
  return {
    root,
    mouths: balls.map((b) => b.at),
    set({ time, dt, warn, out, spent }) {
      for (const b of balls) {
        const w = Math.max(0, (warn - b.late) / (1 - b.late));
        const slack = out ? 0.72 : Number.isNaN(spent) ? 1 : lerp(0.72, 1, smooth(3.7, 7.5, spent));
        const want = warn > 0 ? 1 + L.swell * w ** 0.8 + 0.035 * w * Math.sin(time * (26 + 20 * w) + b.k) : slack + 0.02 * Math.sin(time * 1.3 + b.k);
        b.speed += ((want - b.size) * 260 - b.speed * 15) * Math.min(dt, 0.033); // (a skin springs)
        b.size += b.speed * Math.min(dt, 0.033);
        const flat2 = 1 / Math.sqrt(Math.max(0.4, b.size));
        b.sac.scale.set(b.r * (0.5 * b.size + 0.5 * flat2) * (b.size > 1 ? b.size ** 0.6 : 1), b.r * b.size, b.r * (0.5 * b.size + 0.5 * flat2) * (b.size > 1 ? b.size ** 0.6 : 1));
      }
      SKIN.uniforms.uEmissive!.value = 0.04 + (warn > 0 ? L.shine * warn ** 1.5 * (0.85 + 0.15 * Math.sin(time * 30)) : out ? L.shine * Math.exp(-spent * 5) : 0);
    },
    drop: () => SKIN.dispose(),
  };
}

// ---- the bog ---------------------------------------------------------------------------------------------------------------------------------

/** A pool of black water come up through the floor, reeds and roots about it, and what rises in it. */
export function bog(s: TrapStage): Vent {
  const L = VENT_LOOK.bog;
  const root = new THREE.Group();
  const rim = (a: number): number => L.pool * (0.8 + 0.16 * Math.sin(a * 2 + s.seed) + 0.1 * Math.sin(a * 3 + 1.7 * s.seed) + 0.06 * Math.sin(a * 7));
  const water = createSheetMaterial({ open: false, foam: [0.3, 0.31, 0.2] });
  const disc = new THREE.RingGeometry(0, 1, 40, 10).rotateX(-Math.PI / 2);
  const q = disc.getAttribute('position');
  for (let i = 0; i < q.count; i++) {
    const a = Math.atan2(q.getZ(i), q.getX(i));
    const k = rim(a) * 1.05;
    q.setXYZ(i, q.getX(i) * k, 0.026, q.getZ(i) * k);
  }
  const pool = new THREE.Mesh(asWater(disc, [0.075, 0.08, 0.045], (x, z) => { const e = rim(Math.atan2(z, x)) - Math.hypot(x, z); return [0, 0, Math.max(0.02, e), Math.min(0.9, 0.12 + Math.max(0, e) * 2.4)]; }), water);
  root.add(pool);
  // the wet bank it has soaked for itself
  const bank = heaped(3.3, 3.3, 0.05, (x, z) => {
    const e = Math.hypot(x, z) - rim(Math.atan2(z, x));
    if (e < -0.1) return -1;
    const n = noise3(x * 5, 3, z * 5);
    return e < 0 ? 0.012 + 0.03 * smooth(-0.1, 0.02, e) : (0.055 + 0.03 * n) * (1 - smooth(0.02, 0.36 + 0.3 * n, e)) - 0.004;
  }, (x, z) => { const e = Math.hypot(x, z) - rim(Math.atan2(z, x)); return scaleRgb(mixRgb([0.16, 0.15, 0.1], [0.42, 0.36, 0.26], smooth(0, 0.5, e)), 0.8 + 0.4 * noise3(x * 15, 8, z * 15)); });
  root.add(mesh(bank, stuff('vent_ooze', { texture: 'mud', gloss: [0.75, 30, 0.35] })));
  // roots across it, and reeds in clumps, some broken
  const wood: Geo[] = [], green: Geo[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + own(i, 180);
    const b = a + 1.2 + 1.1 * own(i, 181);
    const [r0, r1] = [L.pool * 1.35, L.pool * (0.9 + 0.35 * own(i, 182))];
    threadOver(wood, a, b, r0, r1, i);
  }
  for (let c = 0; c < 6; c++) {
    const a = c * 1.05 + own(c, 190) * 0.5 + (s.seed % 6);
    const r = rim(a) * (1.02 + 0.12 * own(c, 191));
    const [cx, cz] = [Math.cos(a) * r, Math.sin(a) * r];
    for (let i = 0; i < 9; i++) {
      const k = c * 20 + i;
      const [x, z] = [cx + 0.2 * (own(k, 192) - 0.5), cz + 0.2 * (own(k, 193) - 0.5)];
      const h = L.reed[0] + (L.reed[1] - L.reed[0]) * own(k, 194);
      const [lx, lz] = [Math.cos(a) * h * 0.24 * own(k, 195) + 0.14 * (own(k, 196) - 0.5), Math.sin(a) * h * 0.24 * own(k, 195) + 0.14 * (own(k, 197) - 0.5)];
      const tone = mixRgb([0.46, 0.44, 0.24], [0.6, 0.5, 0.32], own(k, 198));
      if (i % 4 === 0) { // a bulrush
        green.push(rod([x, 0, z], [x + lx * 0.6, h, z + lz * 0.6], 0.008, tone, 5, 0.005));
        green.push(tube([[x + lx * 0.6, h - 0.13, z + lz * 0.6], [x + lx * 0.62, h - 0.07, z + lz * 0.62], [x + lx * 0.64, h, z + lz * 0.64]], (t) => 0.019 * (1 - (2 * t - 1) ** 6) + 0.004, [0.3, 0.19, 0.12], 7, 8));
      } else green.push(blade(x, z, h, lx * 1.7, lz * 1.7, 0.016 + 0.012 * own(k, 199), tone, own(k, 200) > 0.72));
    }
  }
  root.add(mesh(join(wood), stuff('vent_root', { texture: 'bark', seed: 6, gloss: [0.4, 20, 0.2] })));
  const reeds = mesh(join(green), CLOTH());
  root.add(reeds);
  // its bubbles: domes of the scum itself that swell, stand and go
  const SCUM = stuff('vent_scum', { texture: 'cloth', neutralCloth: true, gloss: [1, 46, 0.7] });
  const dome = flat(laid(shade(tint(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), [0.27, 0.29, 0.15]), (_x, y) => 0.45 + 0.85 * y)));
  const bubbles = Array.from({ length: L.bubbles }, (_, i) => {
    const b = mesh(dome.clone(), SCUM);
    b.visible = false;
    root.add(b);
    return { b, k: i, age: -own(i, 210) * 1.4, life: 1, r: 0.05 };
  });
  dome.dispose();
  const popped: P3[] = [];
  const vent: Vent & { popped: P3[] } = {
    root, popped,
    mouths: [[0, 0.03, 0], [0.3, 0.03, 0.2], [-0.3, 0.03, 0.15], [0.1, 0.03, -0.35], [-0.2, 0.03, -0.3]],
    set({ time, dt, warn, out, spent }) {
      popped.length = 0;
      const busy = warn > 0 ? 1.4 + 3.4 * warn : out ? 3.4 * Math.exp(-spent * 0.8) + 0.8 : 0.4;
      for (const q of bubbles) {
        q.age += dt * busy;
        if (q.age > q.life) {
          if (q.b.visible) popped.push([q.b.position.x, 0.06, q.b.position.z]);
          q.k += L.bubbles;
          const [a, d] = [own(q.k, 211) * 6.28, Math.sqrt(own(q.k, 212)) * 0.78];
          q.b.position.set(Math.cos(a) * rim(a) * d, 0.024, Math.sin(a) * rim(a) * d);
          q.r = (0.03 + 0.075 * own(q.k, 213) ** 1.6) * (1 + 1.15 * warn);
          q.life = 0.9 + 0.7 * own(q.k, 214);
          q.age = -0.9 * own(q.k, 215) * (1 - 0.8 * warn);
        }
        const g = Math.max(0, q.age / q.life);
        q.b.visible = g > 0;
        const w = Math.sin(time * 17 + q.k) * 0.05 * g;
        const grown = q.r * g ** 0.55;
        q.b.scale.set(grown * (1 + w), grown * (0.55 + 0.4 * g) * (1 - w), grown * (1 + w));
      }
      const stir = warn * 0.02 + (out ? 0.05 * Math.exp(-spent * 1.5) : 0);
      reeds.rotation.set(stir * Math.sin(time * 9), 0, stir * Math.cos(time * 7.3));
    },
    drop: () => water.dispose(),
  };
  return vent;
}
/** A root that comes out of the bank, over the water and into it again. */
function threadOver(to: Geo[], a: number, b: number, r0: number, r1: number, i: number): void {
  const mid = (a + b) / 2;
  const m = 0.55 + 0.35 * own(i, 220);
  to.push(tube([[Math.cos(a) * r0, -0.02, Math.sin(a) * r0], [Math.cos(a + 0.12) * r0 * 0.84, 0.07 + 0.05 * own(i, 221), Math.sin(a + 0.12) * r0 * 0.84], [Math.cos(mid) * r0 * m, 0.045 + 0.07 * own(i, 222), Math.sin(mid) * r0 * m], [Math.cos(b) * r1, -0.05, Math.sin(b) * r1]], (t) => 0.036 * (1 - 0.62 * t) * (1 + 0.18 * Math.sin(t * 40 + i)), (t) => scaleRgb([0.3, 0.24, 0.17], 0.8 + 0.4 * own(Math.floor(t * 9), i)), 7, 26));
}
/** A leaf of sedge from (x, z), `h` tall, its tip leaning (lx, lz), broken over half way if `snapped`. */
function blade(x: number, z: number, h: number, lx: number, lz: number, w: number, c: Rgb, snapped: boolean): Geo {
  const n = 7;
  const a = Math.atan2(lx, lz);
  const [sx, sz] = [Math.cos(a), -Math.sin(a)];
  const at = (t: number): P3 => {
    const k = snapped && t > 0.6 ? t - 0.6 : 0;
    return [x + lx * t * t + Math.sin(a) * k * h * 0.7, h * (t - k * 1.7) * (1 - 0.18 * t * t), z + lz * t * t + Math.cos(a) * k * h * 0.7];
  };
  const [pos, col]: [number[], number[]] = [[], []];
  for (let i = 0; i < n; i++) {
    const [t, u] = [i / n, (i + 1) / n];
    const [p, q] = [at(t), at(u)];
    const [wp, wq] = [w * (1 - t ** 3), w * (1 - u ** 3)];
    const quad: P3[] = [[p[0] - sx * wp, p[1], p[2] - sz * wp], [p[0] + sx * wp, p[1], p[2] + sz * wp], [q[0] + sx * wq, q[1], q[2] + sz * wq], [q[0] - sx * wq, q[1], q[2] - sz * wq]];
    for (const k of [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]) {
      pos.push(...quad[k]!);
      col.push(...scaleRgb(c, 0.5 + 0.6 * (k < 2 ? t : u)));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return laid(flat(g));
}

// ---- the shunned cellar ------------------------------------------------------------------------------------------------------------------------

/** "A vague, shifting deposit of mould or nitre", in the shape of someone doubled up. */
export function nitre(s: TrapStage): Vent {
  const L = VENT_LOOK.nitre;
  const root = new THREE.Group();
  const [c, n] = [Math.cos(s.seed), Math.sin(s.seed)];
  const limb = (x: number, z: number, ax: number, az: number, bx: number, bz: number, ra: number, rb: number): number => {
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) - lerp(ra, rb, t);
  };
  /** Metres from the outline of whoever lies there, on their side, knees drawn up to the breast and arms about them: less than 0 within. */
  const who = (x0: number, z0: number): number => {
    const [x, z] = [(x0 * c - z0 * n) / L.big, (x0 * n + z0 * c) / L.big];
    const parts = [
      Math.hypot((x - 0.24) / 0.9, z + 0.6) - 0.125, limb(x, z, 0.16, -0.5, 0.02, -0.4, 0.06, 0.09), // the head sunk on the breast
      limb(x, z, -0.03, -0.38, -0.2, -0.05, 0.17, 0.16), limb(x, z, -0.2, -0.05, -0.12, 0.3, 0.16, 0.18), // the bent back, the hips
      limb(x, z, -0.1, 0.32, 0.36, 0.1, 0.13, 0.095), limb(x, z, 0.36, 0.1, 0.12, 0.56, 0.08, 0.055), limb(x, z, 0.12, 0.56, 0.28, 0.62, 0.05, 0.035), // a thigh, a shin, a foot
      limb(x, z, 0.02, -0.3, 0.22, -0.02, 0.075, 0.055), limb(x, z, 0.22, -0.02, 0.44, -0.16, 0.05, 0.04), // an arm about the knees
    ];
    let d = Infinity;
    for (const p of parts) { const h = Math.max(0.07 - Math.abs(d - p), 0) / 0.07; d = d === Infinity ? p : Math.min(d, p) - h * h * 0.0175; }
    return d * L.big;
  };
  const high = (x: number, z: number): number => {
    const rag = 0.05 * (noise3(x * 11, 1, z * 11) - 0.5) + 0.05 * (noise3(x * 29, 4, z * 29) - 0.5);
    const d = who(x, z) + rag;
    const body = d < 0 ? L.high * (1 - Math.exp(d * 14)) * (0.72 + 0.55 * noise3(x * 17, 9, z * 17)) + 0.006 : -1;
    const crust2 = noise3(x * 6 + 20, 2, z * 6) * 0.7 + noise3(x * 19, 6, z * 19) * 0.45 - 0.2 - Math.max(0, d) * 1.5; // and patches of it run out over the earth
    return Math.max(body, crust2 > 0.22 ? Math.min(0.016, (crust2 - 0.22) * 0.09 + 0.002) : -1);
  };
  const NITRE = lightOf(0.05, { texture: 'plaster', seed: 8, neutralCloth: false, gloss: [0.5, 24, 0.4] });
  const white: Rgb = [0.86, 0.85, 0.78], mould: Rgb = [0.6, 0.6, 0.36], grey: Rgb = [0.4, 0.42, 0.36];
  const deposit = mesh(heaped(3, 3, 0.028, high, (x, z, h) => {
    const d = who(x, z);
    const m = noise3(x * 9, 12, z * 9);
    const own2 = mixRgb(white, mould, smooth(0.48, 0.72, m));
    return scaleRgb(d < 0.02 ? own2 : mixRgb(own2, grey, smooth(0, 0.35, d)), 0.62 + 4.5 * Math.min(0.08, Math.max(0, h)) + 0.2 * noise3(x * 40, 3, z * 40));
  }), NITRE);
  root.add(deposit);
  // where it is thickest it stands up in needles, and small fungi with it
  const needles: Geo[] = [], caps: Geo[] = [];
  let k = 0;
  for (let i = 0; i < 900 && needles.length < 150; i++) {
    const [x, z] = [(own(i, 230) - 0.5) * 2, (own(i, 231) - 0.5) * 2];
    const d = who(x, z);
    if (d > -0.004 || d < -0.075) continue;
    k = i;
    const h = 0.02 + 0.055 * own(k, 232);
    needles.push(flat(laid(tint(new THREE.ConeGeometry(0.0065 + 0.006 * own(k, 233), h, 4), scaleRgb(white, 0.85 + 0.3 * own(k, 234))).rotateX(0.9 * (own(k, 235) - 0.5)).rotateZ(0.9 * (own(k, 236) - 0.5)).translate(x, Math.max(0, high(x, z)) + h * 0.4, z))));
  }
  for (let i = 0; i < 400 && caps.length < 44; i++) {
    const [x, z] = [(own(i, 240) - 0.5) * 2.6, (own(i, 241) - 0.5) * 2.6];
    const d = who(x, z);
    if (d < 0.01 || d > 0.16 || own(i, 242) > 0.7) continue;
    const [r, h] = [0.013 + 0.02 * own(i, 243), 0.03 + 0.05 * own(i, 244)];
    caps.push(rod([x, 0, z], [x + 0.01, h, z], r * 0.3, [0.62, 0.6, 0.5], 5), turned([[r, 0], [r * 0.96, r * 0.24], [r * 0.6, r * 0.62], [0, r * 0.75]], [0.7, 0.66, 0.44], 8).translate(x + 0.01, h - r * 0.1, z));
  }
  root.add(mesh(join(needles), NITRE), mesh(join(caps), NITRE));
  return {
    root,
    mouths: Array.from({ length: 6 }, (_, i): P3 => { const [x, z] = [[0.24, -0.6], [-0.05, -0.36], [-0.2, 0], [-0.1, 0.3], [0.34, 0.1], [0.14, 0.5]][i]! as [number, number]; return [(x * c + z * n) * L.big, 0.09, (-x * n + z * c) * L.big]; }),
    set({ time, warn, out, spent }) {
      const breath = 0.5 + 0.5 * Math.sin(time * 1.1);
      NITRE.uniforms.uEmissive!.value = L.shine[0] + 0.03 * breath + (warn > 0 ? L.shine[1] * warn * (0.75 + 0.25 * Math.sin(time * 11 + 2 * Math.sin(time * 5))) : out ? L.shine[1] * Math.exp(-spent * 1.1) : 0);
      deposit.scale.y = 1 + 0.16 * breath * 0.5 + (warn > 0 ? 0.5 * smooth(0.1, 1, warn) : out ? 0.5 * Math.exp(-spent * 2.4) : 0); // (whoever it is draws a breath)
    },
    drop: () => NITRE.dispose(),
  };
}

export const VENTS = { fissure, jar, fungi, bog, nitre } as const;
