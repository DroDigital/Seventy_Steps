/**
 * The shapes of the secret passages (round 61, asked: "enhance the visual design of secret passages"; render/hiddenViews.ts moves them).
 * A hidden doorway was three plain blocks banded with the same glowing stripe every half metre, and a slab of plain wall; a hidden
 * bridge a single plank of the same. Now a doorway is a framed door of cut stone: a plinth and a capital to each jamb, a lintel with a
 * cornice and a keystone, an inscription cut down the jambs and across the lintel in its realm's script and the door's sign in the
 * keystone (2026-12-14: cut by hand into the stone, render/inscribe.ts, and waking as the investigator nears), on both faces of the
 * wall; the wall that fills it is a slab that carries, once the mind is ready for it, its corners scored, the same sign and a line of words; and a bridge is a row of
 * slabs, each edged with light and set with a rune, that rise across the gap one after another. All in a frame of their own: u along
 * the wall (or the bridge), v through it, y up from the floor. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { HiddenPieceDef } from '../data/arena';
import { DUNGEON } from '../data/tuning';
import { box, tileUv, worldUv } from './meshKit';
import { regionAt } from '../world/worldMap';
import { at, engrave, faceZ, glyph, run, scriptOf, type Stroke } from './inscribe';
import { kitOfRoom } from '../world/dungeonKit';
import { dungeonRoomAt } from '../world/terrain';
import { siteOrigin } from './siteMaterials';
import type { KitTexture } from '../data/kits';
import { trueUv } from './trueUv';
import { ANOMALY, BASE, scaleRgb, type Rgb } from './palette';

export const STONE: Rgb = scaleRgb(BASE.seaGrey, 1.8); // cold stone, unlike the arena's
export const WALL: Rgb = scaleRgb(BASE.bone, 0.9); // the plain wall a hidden door hides behind (as the dungeon's walls are)

/** What the walls about a hidden door are built of (2026-12-23: each dungeon's are its own, and a false wall of other stone gives the door away). */
export function wallAbout(p: { x: number; y?: number; z: number }): { texture: KitTexture; at: { x: number; z: number } } {
  for (const [dx, dz] of [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) {
    const d = dungeonRoomAt(p.x + dx, p.z + dz, p.y);
    if (d) return { texture: kitOfRoom(d.layout, d.room).wall, at: siteOrigin(d.layout.origin) };
  }
  return { texture: 'stone', at: { x: 0, z: 0 } };
}

const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => (parts.length ? mergeGeometries(parts) : new THREE.BufferGeometry());

export interface DoorKit {
  stone: THREE.BufferGeometry; // the frame
  glow: THREE.BufferGeometry; // its inscription, down the jambs and across the lintel, and the keystone's sign, on both faces
  slab: THREE.BufferGeometry; // the plug of wall that fills the opening, from a little below the floor to the lintel
  slabGlow: THREE.BufferGeometry; // its corners, sign and words scored on the slab's faces: the passage awake but shut
  width: number; // the opening
  height: number;
}

/**
 * How a frame stands about its opening (2026-12-22, reported: the frame of a secret door flickered). The jambs stood with their inner faces
 * at the very edge of the opening and the lintel with its underside at its head, in the planes the wall is cut to for the door, so the wall's
 * panelling was bitten into the stone in streaks as the view moved. They reach `lap` into the opening now, over the wall's cut ends, and
 * stand `proud` of its face, further than any course, rail or cornice of the wall does (DUNGEON.relief), so none runs across them.
 */
const FRAME = { lap: 0.06, proud: DUNGEON.relief, jamb: 0.34, lintel: 0.34 } as const;

/** A hidden doorway. `sealed` (Kadath's door, shut on the seals): the slab is cut stone, not wall. */
export function doorKit(p: HiddenPieceDef): DoorKit {
  const { width: D, height: H, thick: T } = p.door!;
  const glow = ANOMALY[p.glow]; // the keystone's light: its brightness, not a grey hue, keeps it quiet (passageViews)
  const [W2, TF, head] = [D / 2, T + 2 * FRAME.proud, H - FRAME.lap]; // (`head`: the lintel's underside)
  const edge = W2 + (FRAME.jamb - FRAME.lap) / 2; // a jamb's middle
  const stone: THREE.BufferGeometry[] = [];
  const part = (w: number, h: number, d: number, u: number, y: number): void => void stone.push(tileUv(box(w, h, d, u, y, 0, STONE, 0.5), Math.max(w, d), h));
  for (const s of [-1, 1]) {
    part(FRAME.jamb + FRAME.lap, head, TF, s * edge, head / 2); // the jamb,
    part(0.5, 0.28, TF + 0.08, s * edge, 0.14); // its plinth,
    part(0.5, 0.2, TF + 0.08, s * edge, head - 0.1); // and its capital, under the lintel
  }
  part(D + 0.96, FRAME.lintel + FRAME.lap, TF, 0, head + (FRAME.lintel + FRAME.lap) / 2); // the lintel,
  part(0.46, 0.58, TF + 0.1, 0, H + 0.1); // the keystone set into it,
  part(D + 1.1, 0.1, TF + 0.12, 0, H + 0.39); // and a cornice over all
  // 2026-12-14, asked: the carvings enhanced, not taken away, and cut into the stone by hand, not boxed and ranked. Down each jamb an
  // inscription in its realm's script (render/inscribe.ts), each door's own words; across the lintel a line of it either side of the
  // keystone; the door's sign cut large in the keystone; a glyph on each plinth. They wake and pulse as the investigator comes near
  // (passageViews: `wake`).
  const seed = Math.abs(Math.round(p.x * 13.1 + p.z * 7.7));
  const script = scriptOf(regionAt(p.x, p.z)?.id);
  const carved: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const jambs: Stroke[] = [];
    for (const s of [-1, 1]) jambs.push(...run(script, seed + (s > 0 ? 17 : 0) + (side > 0 ? 300 : 0), s * edge, head - 0.3, s * edge + s * 0.02, 0.42, 0.2));
    jambs.push(...run(script, seed + 60 + (side > 0 ? 7 : 0), -(W2 + 0.42), H + 0.15, -0.32, H + 0.14, 0.17), ...run(script, seed + 61 + (side > 0 ? 7 : 0), 0.32, H + 0.14, W2 + 0.42, H + 0.16, 0.17));
    carved.push(engrave(jambs, faceZ(side * (TF / 2), side), glow));
    const plinths: Stroke[] = [];
    for (const s of [-1, 1]) plinths.push(...at(glyph(script, seed + 40 + s + (side > 0 ? 5 : 0)), s * edge, 0.15, 0.17));
    carved.push(engrave(plinths, faceZ(side * (TF / 2 + 0.04), side), glow));
    carved.push(engrave(at(glyph(script, seed), 0, H + 0.1, 0.44), faceZ(side * (TF / 2 + 0.05), side), glow)); // the door's sign, in the keystone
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
    const face = side * (T / 2);
    const [iu, top, foot, arm] = [W2 - 0.28, H - 0.28, 0.3, Math.min(0.65, D * 0.16)];
    const marks: Stroke[] = [];
    for (const sx of [-1, 1]) for (const [y, dy] of [[top, -1], [foot, 1]] as const) { // the door's corners, scored into the wall
      const w = (k: number): number => 0.045 * (0.85 + 0.3 * (((seed >> k) & 7) / 7));
      marks.push({ pts: [[sx * (iu - arm), y + 0.01 * sx], [sx * iu, y], [sx * iu - 0.01, y + dy * arm]], w0: w(sx + 2), w1: w(dy + 4) });
    }
    marks.push(...at(glyph(script, seed), 0, H * 0.62, 0.62)); // its sign, as on the keystone
    marks.push(...run(script, seed + 900 + (side > 0 ? 1 : 0), 0.02, H * 0.46, -0.03, foot + 0.32, 0.2)); // and a line of its words under it
    outline.push(engrave(marks, faceZ(face, side), softGlow));
  }
  if (p.seal?.look !== 'sealed') { // a false wall: its courses run on from the wall's either side of it (2026-12-23; they began afresh at its corner, which gave the door away)
    const turn = p.door!.alongX ? 0 : Math.PI / 2;
    const set = worldUv(slab.clone().rotateY(turn).translate(p.x, p.door!.y, p.z), wallAbout(p).at);
    slab.setAttribute('uv', set.getAttribute('uv'));
  }
  return { stone: trueUv(merged(stone)), glow: merged(carved), slab, slabGlow: merged(outline), width: D, height: H };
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
    const stone = trueUv(box(len - 0.05, 0.4, width, u, -0.2, 0, STONE, 0.5));
    const lit: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1]) lit.push(box(len - 0.14, 0.05, 0.07, u, 0.0, s * (width / 2 - 0.09), glow)); // an edge of light along each side, standing 5 cm proud of the deck
    if (i % 2 === 1) lit.push(box(0.05, 0.05, width * 0.5, u, 0.0, 0, glow), box(len * 0.45, 0.05, 0.05, u, 0.0, 0.0, glow)); // a rune on the top: a stem across and a bar
    return { stone, glow: merged(lit), u };
  });
}
