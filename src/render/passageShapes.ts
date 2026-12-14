/**
 * The shapes of the secret passages (round 61, asked: "enhance the visual design of secret passages"; render/hiddenViews.ts moves them).
 * A hidden doorway was three plain blocks banded with the same glowing stripe every half metre, and a slab of plain wall; a hidden
 * bridge a single plank of the same. Now a doorway is a framed door of cut stone: a plinth and a capital to each jamb, a lintel with a
 * cornice and a keystone, runes carved down the jambs in sunken channels, a band of them across the lintel and an eye with its rays on
 * the keystone (2026-12-14: enriched, and waking as the investigator nears), on both faces of the wall; the wall that fills it is
 * a slab that carries, once the mind is ready for it, a faint outline of the door and the same eye; and a bridge is a row of
 * slabs, each edged with light and set with a rune, that rise across the gap one after another. All in a frame of their own: u along
 * the wall (or the bridge), v through it, y up from the floor. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { HiddenPieceDef } from '../data/arena';
import { box, tileUv } from './meshKit';
import { ANOMALY, BASE, scaleRgb, type Rgb } from './palette';

export const STONE: Rgb = scaleRgb(BASE.seaGrey, 1.8); // cold stone, unlike the arena's
export const WALL: Rgb = scaleRgb(BASE.bone, 0.9); // the plain wall a hidden door hides behind (as the dungeon's walls are)
const PROUD = 0.1; // metres a carved line is thick, standing 7 cm out of its face (round 19: at 1.5 cm the PS1's snapping sank them into the stone)

const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => (parts.length ? mergeGeometries(parts) : new THREE.BufferGeometry());

/** One carved line on a face at v = `face`: centred at (u, y), `w` across and `h` high. */
export const line = (u: number, y: number, w: number, h: number, face: number, c: Rgb): THREE.BufferGeometry => box(w, h, PROUD, u, y, face + Math.sign(face) * (PROUD / 2 - 0.03), c);

/** A rune of one of twelve kinds, about `s` metres high, centred at (u, y) on the face at v = `face` (the first four are round 61's). */
export function rune(kind: number, u: number, y: number, s: number, face: number, c: Rgb): THREE.BufferGeometry[] {
  const t = 0.045;
  const L = (du: number, dy: number, w: number, h: number): THREE.BufferGeometry => line(u + du * s, y + dy * s, w, h, face, c);
  switch (kind % 12) {
    case 0: // a stem with a branch up one side and down the other: the Elder Sign's own idea
      return [line(u, y, t, s, face, c), L(-0.28, 0.2, s * 0.5, t), L(0.28, -0.2, s * 0.5, t)];
    case 1: // a square about a point
      return [L(0, 0.4, s * 0.8, t), L(0, -0.4, s * 0.8, t), L(-0.4, 0, t, s * 0.8), L(0.4, 0, t, s * 0.8), line(u, y, t * 1.6, t * 1.6, face, c)];
    case 2: // two bars over a stem, a hanged man's gate
      return [line(u, y, t, s, face, c), L(0, 0.3, s * 0.7, t), L(0, -0.05, s * 0.45, t)];
    case 3: // a slit and a pupil: the eye
      return [L(0, 0.16, s * 0.8, t), L(0, -0.16, s * 0.8, t), line(u, y, t * 1.8, s * 0.3, face, c)];
    case 4: // a hook: a stem bent back on itself at its head, a point beneath
      return [L(-0.15, 0.05, t, s * 0.8), L(0.05, 0.45, s * 0.4, t), L(0.25, 0.3, t, s * 0.3), L(0.15, -0.42, t * 1.6, t * 1.6)];
    case 5: // three points over a bar: the triad
      return [L(0, -0.3, s * 0.8, t), L(-0.3, 0.1, t * 1.7, t * 1.7), L(0, 0.35, t * 1.7, t * 1.7), L(0.3, 0.1, t * 1.7, t * 1.7)];
    case 6: // a gate: two posts under a lintel, a sill dropped from one
      return [L(-0.3, 0, t, s * 0.9), L(0.3, 0, t, s * 0.9), L(0, 0.43, s * 0.75, t), L(-0.1, -0.15, s * 0.42, t)];
    case 7: // a fork: a stem split into three at its head
      return [L(0, -0.2, t, s * 0.6), L(-0.22, 0.25, t, s * 0.35), L(0.22, 0.25, t, s * 0.35), L(0, 0.32, t, s * 0.3), L(0, 0.08, s * 0.5, t)];
    case 8: // a crescent: three strokes bowed about a point
      return [L(-0.3, 0, t, s * 0.55), L(-0.08, 0.36, s * 0.45, t), L(-0.08, -0.36, s * 0.45, t), L(0.2, 0, t * 1.6, t * 1.6)];
    case 9: // a ladder: two rails, three rungs
      return [L(-0.22, 0, t, s * 0.95), L(0.22, 0, t, s * 0.95), L(0, 0.3, s * 0.44, t), L(0, 0, s * 0.44, t), L(0, -0.3, s * 0.44, t)];
    case 10: // a key: a ring of four strokes on a stem with two wards
      return [L(0, 0.32, s * 0.36, t), L(0, 0.06, s * 0.36, t), L(-0.18, 0.19, t, s * 0.3), L(0.18, 0.19, t, s * 0.3), L(0, -0.25, t, s * 0.55), L(0.12, -0.33, s * 0.22, t), L(0.12, -0.46, s * 0.22, t)];
    default: // a lozenge on its point, a stroke through it
      return [L(-0.17, 0.17, s * 0.42, t), L(0.17, -0.17, s * 0.42, t), L(0.17, 0.17, t, s * 0.42), L(-0.17, -0.17, t, s * 0.42), L(0, 0, s * 0.85, t)];
  }
}

export interface DoorKit {
  stone: THREE.BufferGeometry; // the frame
  glow: THREE.BufferGeometry; // its runes, the lintel's band and the keystone's eye, on both faces
  slab: THREE.BufferGeometry; // the plug of wall that fills the opening, from a little below the floor to the lintel
  slabGlow: THREE.BufferGeometry; // an outline of the door and its eye, on the slab's faces: the passage awake but shut
  width: number; // the opening
  height: number;
}

/** A hidden doorway. `sealed` (Kadath's door, shut on the seals): the slab is cut stone, not wall. */
export function doorKit(p: HiddenPieceDef): DoorKit {
  const { width: D, height: H, thick: T } = p.door!;
  const glow = ANOMALY[p.glow]; // the keystone's light: its brightness, not a grey hue, keeps it quiet (passageViews)
  const [W2, TF] = [D / 2, T + 0.14];
  const edge = W2 + 0.17; // a jamb's middle
  const stone: THREE.BufferGeometry[] = [];
  const part = (w: number, h: number, d: number, u: number, y: number): void => void stone.push(tileUv(box(w, h, d, u, y, 0, STONE, 0.5), Math.max(w, d), h));
  for (const s of [-1, 1]) {
    part(0.34, H + 0.1, TF, s * edge, (H + 0.1) / 2); // the jamb,
    part(0.5, 0.28, TF + 0.08, s * edge, 0.14); // its plinth,
    part(0.5, 0.2, TF + 0.08, s * edge, H - 0.05); // and its capital
  }
  part(D + 0.96, 0.34, TF, 0, H + 0.17); // the lintel,
  part(0.46, 0.58, TF + 0.1, 0, H + 0.1); // the keystone set into it,
  part(D + 1.1, 0.1, TF + 0.12, 0, H + 0.39); // and a cornice over all
  // 2026-12-14, asked: the carvings enhanced, not taken away. Down each jamb a sunken channel between two fillets, a column of
  // glyphs in it, each door's own sequence; across the lintel a band of lesser glyphs either side of the keystone; the eye on the
  // keystone with rays about it; a glyph on each plinth. They wake and pulse as the investigator comes near (passageViews: `wake`).
  const seed = Math.abs(Math.round(p.x * 13.1 + p.z * 7.7));
  const pick = (i: number): number => (seed * 7 + i * 5 + ((seed >> 3) % 5) * i * i) % 12;
  const carved: THREE.BufferGeometry[] = [];
  const n = Math.max(4, Math.round((H - 0.9) / 0.42));
  for (const side of [-1, 1]) {
    const face = side * (TF / 2 + 0.01); // both faces of the wall
    for (const s of [-1, 1]) {
      const u = s * edge;
      for (const f of [-1, 1]) stone.push(tileUv(box(0.03, H - 0.62, 0.05, u + f * 0.125, 0.26 + (H - 0.62) / 2 + 0.05, face + side * 0.02, scaleRgb(STONE, 1.12)), 0.05, H)); // the channel's fillets
      stone.push(box(0.22, H - 0.62, 0.02, u, 0.26 + (H - 0.62) / 2 + 0.05, face - side * 0.005, scaleRgb(STONE, 0.55))); // its floor, dark
      for (let i = 0; i < n; i++) carved.push(...rune(pick(i + (s > 0 ? 17 : 0)), u, 0.62 + (i * (H - 1.05)) / (n - 1), 0.2, face, glow));
      carved.push(...rune(pick(40 + s), u, 0.14, 0.16, face + side * 0.04, glow)); // on the plinth
    }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { // the lintel's band
      const u = s * (0.5 + i * ((W2 + 0.2) / 3));
      carved.push(...rune(pick(60 + i * 2 + (s > 0 ? 1 : 0)), u, H + 0.17, 0.16, face, glow));
    }
    carved.push(...rune(3, 0, H + 0.12, 0.34, face + side * 0.05, glow)); // the eye on the keystone,
    for (let r = 0; r < 8; r++) { // and its rays
      const a = (r / 8) * Math.PI * 2;
      if (Math.sin(a) < -0.3) continue; // none down into the opening
      carved.push(box(0.035, 0.1, PROUD, 0, 0, 0, glow).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 0.3, H + 0.12 + Math.sin(a) * 0.25, face + side * (PROUD / 2 + 0.02)));
    }
  }
  const slabStone = p.seal?.look === 'sealed' ? STONE : WALL;
  const slabParts: THREE.BufferGeometry[] = [
    tileUv(box(D, H + 0.3, Math.max(0.1, T - 0.1), 0, (H + 0.3) / 2 - 0.3, 0, slabStone, 1), D, H + 0.3),
  ];
  // Recessed stone relief pilasters & transom bar stay within exact slab thickness T so bounds stay flush with the wall.
  for (const s of [-1, 1]) slabParts.push(tileUv(box(0.24, H - 0.25, T, s * (W2 - 0.26), H / 2, 0, scaleRgb(slabStone, 0.82), 0.7), 0.3, H));
  slabParts.push(tileUv(box(D - 0.3, 0.22, T, 0, H * 0.62, 0, scaleRgb(slabStone, 0.84), 0.7), D, 0.3));
  const slab = merged(slabParts);
  const outline: THREE.BufferGeometry[] = [];
  const softGlow = scaleRgb(glow, 0.78);
  for (const side of [-1, 1]) {
    const face = side * (T / 2 + 0.01);
    const [iu, top, foot, arm] = [W2 - 0.28, H - 0.28, 0.3, Math.min(0.65, D * 0.16)];
    // Corner brackets and central carved seal instead of a thin neon wireframe box.
    for (const sx of [-1, 1]) {
      outline.push(line(sx * (iu - arm / 2), top, arm, 0.05, face, softGlow), line(sx * iu, top - arm / 2, 0.05, arm, face, softGlow));
      outline.push(line(sx * (iu - arm / 2), foot, arm, 0.05, face, softGlow), line(sx * iu, foot + arm / 2, 0.05, arm, face, softGlow));
    }
    outline.push(...rune(3, 0, H * 0.62, 0.56, face + side * 0.04, softGlow), ...rune(0, 0, H * 0.34, 0.42, face, softGlow));
  }
  return { stone: merged(stone), glow: merged(carved), slab, slabGlow: merged(outline), width: D, height: H };
}

export interface BridgeSegment {
  stone: THREE.BufferGeometry;
  glow: THREE.BufferGeometry;
  u: number; // its middle along the span
}

/** A hidden bridge as a row of slabs from brink to brink, each edged with light and, every other one, set with a rune. */
export function bridgeKit(p: HiddenPieceDef): BridgeSegment[] {
  const { half, width } = p.bridge!;
  const glow = ANOMALY[p.glow]; // the edges show where to step: kept in their own light
  const n = Math.max(6, Math.round((half * 2) / 0.9));
  const len = (half * 2) / n;
  return Array.from({ length: n }, (_, i): BridgeSegment => {
    const u = -half + len * (i + 0.5);
    const stone = tileUv(box(len - 0.05, 0.4, width, u, -0.2, 0, STONE, 0.5), len, width);
    const lit: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1]) lit.push(box(len - 0.14, 0.05, 0.07, u, 0.0, s * (width / 2 - 0.09), glow)); // an edge of light along each side, standing 5 cm proud of the deck
    if (i % 2 === 1) lit.push(box(0.05, 0.05, width * 0.5, u, 0.0, 0, glow), box(len * 0.45, 0.05, 0.05, u, 0.0, 0.0, glow)); // a rune on the top: a stem across and a bar
    return { stone, glow: merged(lit), u };
  });
}
