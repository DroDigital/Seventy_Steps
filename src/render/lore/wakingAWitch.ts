/**
 * The Witch House (2026-12-13; "The Dreams in the Witch House"): what is built into its rooms and the pieces of its garret's set. The
 * garret is Gilman's room as the tale has it: "the north wall slanting perceptibly inward from the outer to the inner end, while the low
 * ceiling slanted gently downward in the same direction", the space shut behind the slant and the loft sealed above it, Brown Jenkin's
 * rat-hole at the slant's foot, the violet light leaking at the crushed angle where they meet, the bones the loft let fall, Keziah's
 * figures chalked on the boards, and over it all, adrift and turning, what Gilman saw in his dreams: "prisms, labyrinths, clusters of
 * cubes and planes" and "a small cluster of iridescent, prolately spheroidal bubbles". Below: the lodgers' house of 1931 Arkham (Joe
 * Mazurewicz's crucifix, Dombrowski's holy pictures), the kitchen, the rotting cellar and the rat-holes. Render only.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import type { Rgb } from '../palette';
import { candleFire } from '../fireSpot';
import type { Piece } from '../propShapes';
import type { RoomCtx, RoomOwnFn } from '../roomOwn';
import type { ShapeFn } from './types';
import { BONE, CHALK, IRON, OAK, PAPER, SOOT, TIMBER, ball, bar, bx, chain, cy, fuse, hash, lay, moved, rod, rough, turn, turned, type G, type P3 } from './wakingAKit';
import { alongWalls, onSide, stops, wallsOf } from './wakingARoom';
import { tint } from '../meshKit';
import { soft } from '../roomLedger';
import { wash } from '../wallWash';
import { tornPaper } from './tornPaper';


const VIOLET: Rgb = [0.6, 0.34, 0.92]; // the light from the angle: it IS the anomaly (render/palette.ts ANOMALY.purple)
const VIOLET_DIM: Rgb = [0.34, 0.18, 0.52];
const PLASTER: Rgb = [0.56, 0.52, 0.46];
const LATH: Rgb = [0.2, 0.15, 0.11];
const BLACK: Rgb = [0.025, 0.02, 0.025];
const WALLPAPER: Rgb = [0.46, 0.4, 0.3];

// ---------------------------------------------------------------- the garret's slant

/** The slanted north wall: its foot on the floor at `foot` (v), leaning in to `top` (v) at the height `high` where the low ceiling meets it. */
const SLANT = { foot: 23.42, top: 19.6, high: 4.4, ceilFrom: 4, ceilAt: 5.88 };
const slantLen = Math.hypot(SLANT.high, SLANT.foot - SLANT.top);
const slantAng = Math.atan2(-(SLANT.foot - SLANT.top), SLANT.high); // about x: (0,1,0) turns up the slant
const ceilLen = Math.hypot(SLANT.top - SLANT.ceilFrom, SLANT.ceilAt - SLANT.high);
const ceilAng = Math.atan2(SLANT.top - SLANT.ceilFrom, SLANT.ceilAt - SLANT.high); // about x: (0,1,0) turns along the ceiling's fall

/** A geometry built in the slant's own frame (x along it, y up it from its foot, z out of its face into the room) stood on it. */
function onSlant(g: G): G {
  g.rotateX(slantAng);
  // the face's normal (0,0,1) now points (0, -sin a... ) : flip so +z of the frame looks into the room (down and toward the way in)
  return g.translate(0, 0, SLANT.foot);
}
/** ...and the low ceiling's: x along it, y from where it leaves the flat ceiling down toward the slant, z out of its face (down). */
function onCeiling(g: G): G {
  g.rotateX(Math.PI / 2 + Math.atan2(SLANT.ceilAt - SLANT.high, SLANT.top - SLANT.ceilFrom));
  return g.translate(0, SLANT.ceilAt, SLANT.ceilFrom);
}
void ceilAng;

function garretSlant(x: RoomCtx): void {
  const W = x.half - 0.45;
  const span = 2 * W + 0.2;
  // its face: grimed plaster on lath (the frame's -z side looks into the room once turned: build with the face toward -z)
  lay(x, 'wall', onSlant(tint(new THREE.BoxGeometry(span, slantLen, 0.12).translate(0, slantLen / 2, 0.06), PLASTER)));
  lay(x, 'wall', onCeiling(tint(new THREE.BoxGeometry(span, ceilLen + 0.1, 0.12).translate(0, (ceilLen + 0.1) / 2, -0.06), PLASTER)));
  // the studs up the slant and the rafters down the low ceiling, every 1.6 m, proud of the plaster
  const kept = [5.5, -9, 14, -17.5, 0.5, -13, -2.5, 9, 17];
  for (let u = -W + 0.4; u <= W - 0.3; u += 1.6) {
    if (kept.some((k) => Math.abs(k - u) < 0.75)) continue; // no stud across a hole or where the boards are pried off
    const bow = (hash(u, 3) - 0.5) * 0.05;
    lay(x, 'beam', onSlant(tint(new THREE.BoxGeometry(0.16, slantLen - 0.05, 0.14).translate(u, slantLen / 2, -0.07 + bow), TIMBER)));
    lay(x, 'beam', onCeiling(tint(new THREE.BoxGeometry(0.18, ceilLen, 0.16).translate(u, ceilLen / 2, 0.08), [0.24, 0.19, 0.15])));
  }
  // the plate where they meet, and the sill on the floor
  lay(x, 'beam', bar([-W, SLANT.high - 0.05, SLANT.top + 0.12], [W, SLANT.high - 0.05, SLANT.top + 0.12], 0.26, [0.2, 0.16, 0.12]));
  lay(x, 'beam', bx(span, 0.18, 0.3, 0, 0, SLANT.foot - 0.2, [0.18, 0.14, 0.11]));
  // plaster fallen away in patches, the black lath bare behind
  for (let k = 0; k < 9; k++) {
    const [cx, ct, w, h] = [-W + 3 + hash(k, 7) * (2 * W - 6), 0.9 + hash(k, 8) * 3, 0.9 + hash(k, 9) * 1.4, 0.5 + hash(k, 10) * 0.8];
    const laths: G[] = [];
    for (let j = 0; j < Math.floor(h / 0.09); j++) laths.push(tint(new THREE.BoxGeometry(w * (0.8 + hash(k, j) * 0.3), 0.035, 0.02).translate(cx + (hash(j, k) - 0.5) * 0.15, ct + j * 0.09, -0.02), LATH));
    laths.push(tint(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.01).translate(cx, ct + h / 2 - 0.05, -0.003 - 0.006 * (k % 2)), BLACK)); // (on the plaster itself, behind the studs)
    lay(x, 'beam', onSlant(fuse(laths)));
  }
  // the crack at the crushed angle, the violet light leaking from the shut space behind, brightest where the boards are pried apart
  // (one unbroken hairline, wandering a little, thicker where it has opened, over a dim wash of the same light along the angle)
  const [seam, wash]: G[][] = [[], []];
  const crackY = (u: number): number => slantLen - 0.46 - Math.sin(u * 0.7) * 0.05 - hash(Math.round(u * 3), 22) * 0.06; // (just under the plate, which would hide it)
  for (let u = -W + 0.8; u < W - 0.8; u += 0.35) {
    const open = 0.012 + Math.max(0, Math.sin(u * 0.31 + 1.2)) * 0.022;
    seam.push(bar([u, crackY(u), -0.018], [u + 0.35, crackY(u + 0.35), -0.018], open, VIOLET));
  }
  for (let u = -W + 1; u < W - 1; u += 2.5) wash.push(tint(new THREE.BoxGeometry(2.5, 0.34, 0.01).translate(u + 1.25, slantLen - 0.5, -0.01), VIOLET_DIM)); // (both on the plaster, the studs before them)
  lay(x, 'shine', onSlant(fuse(seam)));
  lay(x, 'glow', onSlant(fuse(wash)));
  for (const [u, w] of [[-13, 1.4], [-2.5, 2.2], [9, 1.1], [17, 0.8]] as const) {
    const t = slantLen - 0.9;
    lay(x, 'glow', onSlant(tint(new THREE.BoxGeometry(w, 0.5, 0.02).translate(u, t, -0.012), VIOLET_DIM)));
    lay(x, 'beam', onSlant(fuse([ // the two boards pried off it, hanging by a nail
      turn(tint(new THREE.BoxGeometry(w * 0.6, 0.12, 0.03).translate(u - w * 0.2, t + 0.1, -0.045), TIMBER), [u - w * 0.5, t + 0.1, -0.045], 0, 0, -0.5),
      turn(tint(new THREE.BoxGeometry(w * 0.5, 0.11, 0.03).translate(u + w * 0.25, t - 0.12, -0.08), TIMBER), [u + w * 0.5, t - 0.12, -0.08], 0, 0, 0.7),
    ])));
  } // (their light is the hall set's wa_kez_seep, data/hallSetsEarth.ts: a dressing's light must be a fire)
  // Brown Jenkin's rat-hole at the slant's foot, gnawed ragged, violet in its depth; the tin over the ones stopped up
  for (const [u, big] of [[5.5, 1], [-9, 0], [14, 0], [-17.5, 0], [0.5, 0]] as const) {
    if (big) {
      const ring: G[] = [];
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI;
        ring.push(tint(new THREE.BoxGeometry(0.09, 0.07 + hash(k, 31) * 0.06, 0.05).translate(Math.cos(a) * 0.36, Math.sin(a) * 0.3 + 0.05, -0.02), [0.16, 0.12, 0.09]));
      }
      lay(x, 'beam', onSlant(fuse(ring.map((g) => g.translate(u, 0, 0)))));
      lay(x, 'trim', onSlant(tint(new THREE.CircleGeometry(0.34, 12, 0, Math.PI).scale(1, 0.95, 1).rotateY(Math.PI).translate(u, 0.05, -0.008), BLACK)));
      lay(x, 'faint', onSlant(tint(new THREE.CircleGeometry(0.16, 10, 0, Math.PI).rotateY(Math.PI).translate(u, 0.05, -0.016), VIOLET_DIM)));
    } else {
      const tin = tint(new THREE.BoxGeometry(0.34, 0.26, 0.015).translate(u, 0.22, -0.012), [0.4, 0.4, 0.42]);
      const nails: G[] = [tin];
      for (const [a, b] of [[-0.14, 0.1], [0.14, 0.1], [-0.14, 0.34], [0.14, 0.34]] as const) nails.push(tint(new THREE.BoxGeometry(0.025, 0.025, 0.02).translate(u + a, b, -0.024), IRON));
      lay(x, 'trim', onSlant(fuse(nails)));
    }
  }
  // Keziah's figures chalked on the boards: angles within angles, arcs that do not close, the lines Gilman could not unsee
  const chalk: G[] = [];
  const line = (a: readonly [number, number], b: readonly [number, number]): void => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    chalk.push(tint(new THREE.BoxGeometry(len, 0.03, 0.01).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -0.17), CHALK));
  };
  for (const [cx, cy0, s] of [[-6, 2.6, 1.3], [2, 1.6, 1], [12, 2.9, 1.5], [-19, 1.9, 0.9]] as const) {
    for (let k = 0; k < 4; k++) { // nested angles
      const r = s * (1 - k * 0.22);
      line([cx - r, cy0 - r * 0.6], [cx + r * 0.2, cy0 + r * 0.7]);
      line([cx + r * 0.2, cy0 + r * 0.7], [cx + r, cy0 - r * 0.5]);
    }
    for (let k = 0; k < 9; k++) { // an arc that does not close
      const [a0, a1] = [(k / 10) * Math.PI * 1.7, ((k + 1) / 10) * Math.PI * 1.7];
      line([cx + Math.cos(a0) * s * 1.2, cy0 + Math.sin(a0) * s * 0.9], [cx + Math.cos(a1) * s * 1.2, cy0 + Math.sin(a1) * s * 0.9]);
    }
  }
  lay(x, 'shine', onSlant(fuse(chalk)));
}

/** The bones the loft let fall into the crushed angle when its floor gave: small ones, and the knife beside them. */
function garretBones(x: RoomCtx): void {
  const parts: G[] = [];
  for (const [u0, n] of [[-3.5, 26], [10.5, 14]] as const) {
    for (let k = 0; k < n; k++) {
      const [u, v] = [u0 + (hash(k, u0) - 0.5) * 2.4, 22.25 - hash(k, u0 + 1) * 1.1];
      const a = hash(k, u0 + 2) * Math.PI;
      const len = 0.14 + hash(k, u0 + 3) * 0.22;
      parts.push(rod([u - Math.cos(a) * len, 0.022, v - Math.sin(a) * len], [u + Math.cos(a) * len, 0.022 + hash(k, 6) * 0.12, v + Math.sin(a) * len], 0.022, 0.018, 5, BONE)); // one end on the boards, the other propped on the heap
    }
    parts.push(ball(0.085, u0 + 0.4, 0.09, 21.7, BONE, 1.1), ball(0.07, u0 - 0.8, 0.07, 22.4, [0.72, 0.68, 0.58], 1.05));
  }
  lay(x, 'trim', fuse(parts));
  lay(x, 'beam', fuse([bx(0.03, 0.02, 0.24, -1.6, 0.02, 21.4, [0.5, 0.5, 0.52]), bx(0.05, 0.03, 0.12, -1.6, 0.02, 21.22, TIMBER)])); // the knife
}

/** What Gilman saw in his dreams, adrift high in the violet light before the slant, turning slowly; none over the fight's middle low. */
function garretDream(x: RoomCtx): void {
  const glow = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
  const hues: readonly Rgb[] = [[0.62, 0.36, 0.86], [0.78, 0.6, 0.3], [0.3, 0.52, 0.6], [0.7, 0.42, 0.56]];
  let i = 0;
  const put = (g: G, at: P3, m: { spin?: number; axis?: P3; bob?: number; swing?: number }): void => {
    i++;
    lay(x, i % 3 === 0 ? 'glow' : 'shine', moved(g.translate(at[0], at[1], at[2]), { pivot: at, axis: m.axis ?? [0.3, 1, 0.2], spin: m.spin ?? 0.12, swing: m.swing, rate: 0.3, bob: m.bob ?? 0.18, bobRate: 0.35, phase: i * 1.37 }));
  };
  // prisms: long three-sided bars at their own angles
  for (const [u, y, v, len] of [[-9, 4.6, 15.5, 2.2], [7.5, 4.9, 16.5, 1.6], [-1, 5.1, 17.8, 2.8], [15, 4.3, 13.5, 1.3]] as const) {
    put(turn(tint(new THREE.CylinderGeometry(0.22, 0.22, len, 3), glow(hues[i % 4]!, 0.7)), [0, 0, 0], 0.4 * i, 0.3, 1.1 + i * 0.3), [u, y, v], { spin: 0.08 + 0.03 * (i % 3), axis: [hash(i, 1) - 0.5, 1, hash(i, 2) - 0.5] });
  }
  // a cluster of cubes, turning as one
  const cubes: G[] = [];
  for (let k = 0; k < 7; k++) {
    const s = 0.16 + hash(k, 41) * 0.22;
    cubes.push(turn(tint(new THREE.BoxGeometry(s, s, s), glow(hues[k % 4]!, 0.55 + hash(k, 42) * 0.3)).translate((hash(k, 43) - 0.5) * 1.1, (hash(k, 44) - 0.5) * 0.9, (hash(k, 45) - 0.5) * 1.1), [0, 0, 0], hash(k, 46), hash(k, 47), 0));
  }
  put(fuse(cubes), [-4.5, 4.4, 14.5], { spin: 0.1, axis: [0.5, 1, -0.3] });
  put(fuse(cubes.map((g) => g.clone().scale(0.8, 0.8, 0.8))), [11, 4.8, 18], { spin: -0.09, axis: [-0.4, 1, 0.5] });
  // planes: thin plates tilted against all reason
  for (const [u, y, v] of [[3, 4.2, 14], [-13, 4.8, 17.5], [17.5, 5.0, 17], [-17, 4.2, 13]] as const) {
    put(turn(tint(new THREE.BoxGeometry(1.3, 0.025, 0.9), glow(hues[(i + 1) % 4]!, 0.45)), [0, 0, 0], 0.7, 0.4 * i, 0.5), [u, y, v], { spin: 0.06, axis: [1, 0.4, 0.2], swing: 0.3 });
  }
  // a labyrinth: a plate walled as a maze, tipping slowly
  const maze: G[] = [tint(new THREE.BoxGeometry(1.4, 0.04, 1.4), glow(hues[1]!, 0.35))];
  for (let k = 0; k < 9; k++) {
    const [mx, mz, along] = [(Math.floor(hash(k, 51) * 5) - 2) * 0.28, (Math.floor(hash(k, 52) * 5) - 2) * 0.28, hash(k, 53) > 0.5];
    maze.push(tint(new THREE.BoxGeometry(along ? 0.56 : 0.04, 0.12, along ? 0.04 : 0.56).translate(mx, 0.08, mz), glow(hues[1]!, 0.6)));
  }
  put(fuse(maze), [1.5, 5.15, 15.6], { spin: 0.05, axis: [0.2, 1, 0.6], swing: 0.25 });
  // the small polyhedron of shifting angles that followed him, and the bubbles
  put(tint(new THREE.IcosahedronGeometry(0.28, 0), glow(hues[0]!, 0.85)), [-7, 3.9, 12.5], { spin: 0.5, axis: [0.6, 1, 0.3], bob: 0.3 });
  const bubbles: G[] = [];
  for (let k = 0; k < 6; k++) bubbles.push(tint(new THREE.SphereGeometry(0.16 + hash(k, 61) * 0.08, 10, 8).scale(1, 1.6, 1).translate(Math.cos(k) * 0.35, (hash(k, 62) - 0.5) * 0.5, Math.sin(k * 1.7) * 0.35), glow(hues[(k + 2) % 4]!, 0.6)));
  put(fuse(bubbles), [-7.8, 4.1, 12.9], { spin: 0.14, bob: 0.25 });
}

/** The garret's roof: the collar beams and purlins of the old gambrel over the flat of it (its ridge is the dressing's own, render/dungeonRoofs.ts), and the loft's trap nailed shut. */
function garretRoof(x: RoomCtx): void {
  const H = x.top - x.floor;
  const W = x.half - 0.5;
  for (let v = -x.half + 2.5; v < SLANT.ceilFrom - 0.5; v += 3.2) {
    const sag = 0.06 + hash(v, 71) * 0.08;
    lay(x, 'beam', fuse([bar([-W, H - 0.35, v], [0, H - 0.35 - sag, v], 0.26, TIMBER, 0.3), bar([0, H - 0.35 - sag, v], [W, H - 0.35, v], 0.26, TIMBER, 0.3)]));
  }
  for (const s of [-1, 1]) lay(x, 'beam', bar([s * 8, H - 0.12, -x.half + 0.5], [s * 8, H - 0.12, SLANT.ceilFrom], 0.22, [0.24, 0.19, 0.15], 0.2));
  // the loft's trap, boarded over with planks nailed across: the loft "sealed" as the tale says
  const trap: G[] = [bx(2, 0.04, 1.6, -11, H - 0.1, -6, [0.14, 0.11, 0.09])];
  for (let k = 0; k < 4; k++) trap.push(turn(bx(2.6, 0.06, 0.2, -11, H - 0.18, -6.6 + k * 0.42, OAK), [-11, H - 0.15, -6.6 + k * 0.42], 0, (hash(k, 81) - 0.5) * 0.3, 0));
  lay(x, 'beam', fuse(trap));
  // cobwebs heavy in the angles of the roof
  cobwebs(x, H, W, [[-W, -x.half + 0.5], [W, -x.half + 0.5], [-W, SLANT.ceilFrom], [W, SLANT.ceilFrom]]);
}

/** Webs in the upper corners: grey sheets slung between two walls or beams. */
function cobwebs(x: RoomCtx, H: number, W: number, corners: readonly (readonly [number, number])[]): void {
  void W;
  const webs: G[] = [];
  for (const [u, v] of corners) {
    const [su, sv] = [-Math.sign(u) || 1, -Math.sign(v) || 1];
    const s = 0.9 + hash(u, v) * 0.7;
    const g = new THREE.BufferGeometry();
    const p = [u + su * 0.04, H - 0.04, v + sv * 0.04, u + su * s, H - 0.06, v + sv * 0.04, u + su * 0.04, H - s * 0.8, v + sv * 0.04 + sv * 0.02, u + su * 0.04, H - 0.06, v + sv * s];
    g.setAttribute('position', new THREE.Float32BufferAttribute([...p.slice(0, 3), ...p.slice(3, 6), ...p.slice(6, 9), ...p.slice(0, 3), ...p.slice(9, 12), ...p.slice(3, 6), ...p.slice(0, 3), ...p.slice(6, 9), ...p.slice(9, 12)], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(18).fill(0), 2));
    g.computeVertexNormals();
    const back = g.clone();
    const idx = back.getAttribute('position');
    for (let k = 0; k < idx.count; k += 3) { // the other face, so it is seen from below as from above
      const [ax, ay, az] = [idx.getX(k + 1), idx.getY(k + 1), idx.getZ(k + 1)];
      idx.setXYZ(k + 1, idx.getX(k + 2), idx.getY(k + 2), idx.getZ(k + 2));
      idx.setXYZ(k + 2, ax, ay, az);
    }
    back.computeVertexNormals();
    webs.push(tint(g, [0.5, 0.5, 0.48]), tint(back, [0.5, 0.5, 0.48]));
  }
  if (webs.length) lay(x, 'cloth', fuse(webs));
}

const garret: RoomOwnFn = (x) => {
  garretSlant(x);
  garretBones(x);
  garretDream(x);
  garretRoof(x);
};

// ---------------------------------------------------------------- the house below

/** The joists of an old house's ceiling, sagging, and its webs. */
function joists(x: RoomCtx, tone: Rgb = TIMBER): void {
  const H = x.top - x.floor;
  const W = x.r.def.kind === 'corridor' ? 2 : x.half - 0.5;
  const L = x.r.def.kind === 'corridor' ? x.half - 0.1 : x.half - 0.5;
  const beams: G[] = [];
  for (let v = -L + 0.6; v < L - 0.3; v += 1.25) {
    const sag = 0.04 + hash(v, x.r.x) * 0.1;
    beams.push(bar([-W, H - 0.14, v], [0, H - 0.14 - sag, v], 0.16, tone, 0.24), bar([0, H - 0.14 - sag, v], [W, H - 0.14, v], 0.16, tone, 0.24));
  }
  lay(x, 'beam', fuse(beams));
  if (x.r.def.kind !== 'corridor') cobwebs(x, H - 0.28, W, [[-W, -L], [W, L], [W, -L]]);
}

/** What is left of its wallpaper coming off the plaster (render/lore/tornPaper.ts), and damp worked into the wall high up. */
function mouldering(x: RoomCtx, paper: Rgb = WALLPAPER): void {
  const tone = paper.map((v) => v / Math.max(...paper)) as unknown as Rgb;
  const backs: G[] = [];
  alongWalls(x, 2.6, (s, w, k) => {
    if (hash(s, k, x.r.z) < 0.45) return null;
    const torn = tornPaper(s, 0.7 + hash(k, s) * 0.9, 2.9 + hash(s, k) * 0.8, 1 + Math.floor(hash(k, 5, x.r.x) * 2.4), hash(s, k, 7) * 100, tone);
    backs.push(onSide(torn.back, w.side, w.inner));
    return torn.sheet;
  }, 'paper', { edge: 1.3, yields: true });
  if (backs.length) lay(x, 'cloth', soft(fuse(backs)));
  for (const w of wallsOf(x)) for (const [k, s] of stops(x, w, 3.1, 1.2).entries()) { // (2026-12-22: the damp worked into the wall: it was a dark disc three centimetres before it, behind every beam and band)
    if (hash(k, s, 3) < 0.5) continue;
    const r = 0.4 + hash(s, k) * 0.6;
    lay(x, 'trim', onSide(wash(r * 1.1, r * 1.5, s, 4.2 + hash(k, 2) * 0.7, 0.015, [0.12, 0.1, 0.08], Math.round(s * 10) + k + Math.round(x.r.z), { strength: 0.62 }), w.side, w.inner));
  }
}

/** A crucifix on a nail, and a holy picture in its dark frame: the lodgers were Catholic, and Joe Mazurewicz gave Gilman his. */
const crucifix = (s: number, y: number): G => fuse([bx(0.05, 0.42, 0.03, s, y, 0.03, [0.28, 0.2, 0.14]), bx(0.24, 0.05, 0.03, s, y + 0.27, 0.03, [0.28, 0.2, 0.14]), bx(0.03, 0.14, 0.02, s, y + 0.18, 0.055, [0.72, 0.66, 0.5]), bx(0.02, 0.02, 0.06, s, y + 0.47, 0.01, IRON)]);
const icon = (s: number, y: number, c: Rgb): G => fuse([bx(0.5, 0.64, 0.04, s, y, 0.03, [0.3, 0.22, 0.12]), bx(0.4, 0.54, 0.02, s, y + 0.05, 0.05, c), bx(0.14, 0.2, 0.012, s, y + 0.27, 0.066, [0.62, 0.5, 0.26]), bx(0.02, 0.2, 0.01, s - 0.09, y + 0.64, 0.02, [0.4, 0.38, 0.3]), bx(0.02, 0.2, 0.01, s + 0.09, y + 0.64, 0.02, [0.4, 0.38, 0.3])]);
/** A door of a lodger's room, shut, its frame and panels and a number plate. */
const lodgerDoor = (s: number, k: number): G => fuse([
  bx(1.2, 2.3, 0.06, s, 0, 0.04, [0.26, 0.2, 0.15]), bx(1.4, 0.12, 0.1, s, 2.3, 0.05, [0.2, 0.16, 0.12]), bx(0.1, 2.3, 0.1, s - 0.65, 0, 0.05, [0.2, 0.16, 0.12]), bx(0.1, 2.3, 0.1, s + 0.65, 0, 0.05, [0.2, 0.16, 0.12]),
  bx(0.4, 0.8, 0.02, s - 0.25, 1.25, 0.08, [0.3, 0.24, 0.18]), bx(0.4, 0.8, 0.02, s + 0.25, 1.25, 0.08, [0.3, 0.24, 0.18]), bx(0.4, 0.7, 0.02, s - 0.25, 0.2, 0.08, [0.3, 0.24, 0.18]), bx(0.4, 0.7, 0.02, s + 0.25, 0.2, 0.08, [0.3, 0.24, 0.18]),
  bx(0.16, 0.1, 0.012, s, 1.75, 0.095, [0.66, 0.52, 0.24]), ball(0.04, s + 0.45, 1.05, 0.1, [0.6, 0.48, 0.24], 1, 0), bx(0.02, 0.02 + (k % 3) * 0.01, 0.01, s, 1.75, 0.105, SOOT),
]);
/** An oil lamp on an iron bracket. */
const bracketLamp = (s: number, y: number): G => fuse([bx(0.08, 0.16, 0.03, s, y - 0.1, 0.02, IRON), bar([s, y, 0.03], [s, y + 0.05, 0.3], 0.025, IRON), cy(0.07, 0.05, 0.08, 8, s, y + 0.04, 0.32, [0.5, 0.42, 0.26]), cy(0.05, 0.035, 0.2, 8, s, y + 0.12, 0.32, [0.6, 0.6, 0.55])]);

/** Lamps on brackets along a corridor's walls, gone out, every `step` metres. */
function lamps(x: RoomCtx, step: number, y = 2.1, most = 3): void {
  let n = 0;
  alongWalls(x, step, (s, w) => {
    if (n >= most || hash(s, w.inner, x.r.x) < 0.35) return null;
    n++;
    return bracketLamp(s, y); // out: the lit lamps of the house's halls are data/roomSets.ts's wa_kez_lamp
  }, 'trim', { edge: 1.2 });
}

const house = (extra?: (x: RoomCtx) => void, o: { paper?: Rgb; lit?: number } = {}): RoomOwnFn => (x) => {
  joists(x);
  mouldering(x, o.paper);
  if (o.lit) lamps(x, 4, 2.1, o.lit);
  extra?.(x);
};

/** The lodgers' doors, shut on empty rooms, along the corridor. */
function lodgerDoors(x: RoomCtx): void {
  alongWalls(x, 3.4, (s, _w, k) => lodgerDoor(s, k), 'beam', { edge: 1.4, door: 2.6 });
  alongWalls(x, 5, (s) => crucifix(s, 1.7), 'beam', { edge: 2.2, door: 3 });
}

/** Dombrowski's own room: his holy pictures, the crucifix, a rosary on its nail, a shelf with a votive burning. */
function dombrowski(x: RoomCtx): void {
  alongWalls(x, 2.4, (s, w, k) => (w.side === 'u+' || w.side === 'u-' ? (k % 2 ? icon(s, 1.6, [0.34, 0.24, 0.18]) : crucifix(s, 1.7)) : null), 'beam', { edge: 1.5 });
  const W = x.half - 0.5;
  lay(x, 'trim', onSide(chain(1.2, 1.9, 0.05, 0.5, [0.5, 0.4, 0.3], 0.05), 'v+', W)); // his rosary on its nail, beside the shelf with the votive (data/roomSets.ts: wa_kez_votive)
}

/** The kitchen: a rack of pans over the range, shelves of crocks, the pump at the sink. */
function kitchen(x: RoomCtx): void {
  alongWalls(x, 2.2, (s, _w, k) => fuse([bx(1.6, 0.05, 0.32, s, 1.6, 0.16, OAK), bx(1.6, 0.05, 0.32, s, 2.2, 0.16, OAK), ...[0, 1, 2].map((j) => cy(0.09, 0.07, 0.2 + hash(j, k) * 0.1, 8, s - 0.5 + j * 0.5, 1.65, 0.16, [0.5 + hash(j, k) * 0.2, 0.44, 0.34])), ...[0, 1].map((j) => cy(0.07, 0.06, 0.16, 8, s - 0.3 + j * 0.6, 2.25, 0.16, [0.36, 0.3, 0.26]))]), 'beam', { edge: 1.6 });
  const H = x.top - x.floor;
  for (let k = 0; k < 5; k++) {
    const u = -1 + k * 0.5;
    lay(x, 'trim', moved(fuse([bar([u, H - 0.6, 0], [u, H - 0.8, 0], 0.02, IRON), bar([u, H - 0.78, 0], [u, H - 1.1, 0], 0.03, IRON), tint(new THREE.CylinderGeometry(0.16, 0.13, 0.07, 12).rotateX(Math.PI / 2).translate(u, H - 1.24, 0), [0.22, 0.2, 0.2])]), // hung by its handle (2026-12-22: it hung a hand under its hook)
      { pivot: [u, H - 0.6, 0], axis: [1, 0, 0], swing: 0.03, rate: 0.6, phase: k }));
  }
  lay(x, 'beam', bar([-1.4, x.top - x.floor - 0.6, 0], [1.4, x.top - x.floor - 0.6, 0], 0.06, IRON));
  for (const s of [-1.3, 1.3]) lay(x, 'beam', chain(s, H - 0.05, 0, 0.55, IRON, 0.1));
}

/** The closet off the landing where Keziah's formulae were hid: her figures chalked on every wall, nails driven in their angles. */
function closet(x: RoomCtx): void {
  alongWalls(x, 1.6, (s, _w, k) => {
    const g: G[] = [];
    for (let j = 0; j < 5; j++) {
      const [a, len, y, at] = [hash(j, k) * Math.PI, 0.4 + hash(k, j) * 0.7, 1 + hash(j * 3, k) * 2.4, s + (hash(k, j * 2) - 0.5) * 1.2];
      g.push(tint(new THREE.BoxGeometry(len, 0.025, 0.05).rotateZ(a).translate(at, y, 0.03), CHALK)); // (over the paper that peels there, and over a wainscot: as deep as the wall behind it, 2026-12-22, for it stood out from the plaster on nothing)
      g.push(bx(0.02, 0.02, 0.075, at + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5, 0.03, IRON));
    }
    return fuse(g);
  }, 'shine', { edge: 0.6 });
}

/** The cellar's walls running wet, the rat-holes gnawed at their foot, their eyes. */
function ratholes(x: RoomCtx, many: number): void {
  alongWalls(x, 1.3, (s, _w, k) => {
    if (hash(s, k, many) > 0.35 + many * 0.15) return null;
    const r = 0.1 + hash(k, s) * 0.12;
    return fuse([tint(new THREE.CircleGeometry(r, 9).scale(1.2, 1, 1).translate(s, r * 0.9, 0.03), BLACK), ...[0, 1, 2, 3].map((j) => tint(rough(new THREE.IcosahedronGeometry(0.06, 0), 0.02, j + k).translate(s + (j - 1.5) * r * 0.7, 0.02, 0.1 + hash(j, k) * 0.1), [0.22, 0.18, 0.14]))]);
  }, 'trim', { edge: 0.4, door: 1.9 });
}

/** The burrow at the rat-holes' end: Brown Jenkin's nest of shredded cloth and paper, small bones, and the violet in it. */
function burrow(x: RoomCtx): void {
  const parts: G[] = [];
  const W = x.half - 1.2;
  for (const [u, v] of [[-W + 0.6, W - 0.6], [W - 0.8, -W + 1], [W - 0.5, W - 0.4]] as const) {
    for (let k = 0; k < 18; k++) parts.push(turn(tint(new THREE.BoxGeometry(0.2 + hash(k, u) * 0.3, 0.01, 0.06 + hash(u, k) * 0.1), hash(k, v) > 0.5 ? PAPER : [0.36, 0.3, 0.26]).translate(u + (hash(k, 1) - 0.5) * (1.4 - k * 0.07), 0.03 + k * 0.012, v + (hash(k, 2) - 0.5) * (1.4 - k * 0.07)), [u, 0.05, v], 0, hash(k, 3) * 3, 0.1));
    for (let k = 0; k < 8; k++) parts.push(rod([u + (hash(k, 4) - 0.5), 0.05, v + (hash(k, 5) - 0.5)], [u + (hash(k, 6) - 0.5), 0.07, v + (hash(k, 7) - 0.5)], 0.015, 0.012, 4, BONE));
  }
  lay(x, 'cloth', fuse(parts));
  lay(x, 'faint', fuse([[-W + 0.6, W - 0.6], [W - 0.5, W - 0.4]].map(([u, v]) => tint(new THREE.CircleGeometry(0.5, 10).rotateX(-Math.PI / 2).translate(u!, 0.035, v!), VIOLET_DIM))));
}

export const WITCH_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'witch_house/garret': garret,
  'witch_house/hallway': house(undefined, { lit: 2 }),
  'witch_house/parlour': house((x) => alongWalls(x, 4, (s, w) => (w.side === 'v+' ? icon(s, 1.7, [0.26, 0.22, 0.2]) : null), 'beam', { edge: 2 }), { paper: [0.42, 0.34, 0.3], lit: 2 }),
  'witch_house/kitchen': house(kitchen, { paper: [0.5, 0.46, 0.38] }),
  'witch_house/pantry': house((x) => alongWalls(x, 2, (s, _w, k) => fuse([bx(1.4, 0.04, 0.3, s, 1.2, 0.15, OAK), bx(1.4, 0.04, 0.3, s, 1.8, 0.15, OAK), ...[0, 1, 2].map((j) => cy(0.07, 0.06, 0.22, 8, s - 0.45 + j * 0.45, 1.24, 0.15, hash(j, k) > 0.5 ? [0.4, 0.46, 0.4] : [0.5, 0.42, 0.3]))]), 'beam', { edge: 1.2 })),
  'witch_house/lodgers': house(lodgerDoors, { lit: 2 }),
  'witch_house/dombrowski': house(dombrowski, { paper: [0.44, 0.38, 0.34] }),
  'witch_house/landing': house((x) => alongWalls(x, 6, (s, w) => (w.side === 'u+' ? crucifix(s, 1.8) : null), 'beam', { edge: 2 }), { lit: 1 }),
  'witch_house/closet': house(closet, { paper: [0.36, 0.3, 0.26] }),
  'witch_house/vault': (x) => { joists(x, [0.2, 0.17, 0.14]); ratholes(x, 1); },
  'witch_house/cistern': (x) => ratholes(x, 0),
  'witch_house/sump': (x) => { joists(x, [0.18, 0.16, 0.13]); ratholes(x, 1); },
  'witch_house/ratholes': (x) => ratholes(x, 2),
  'witch_house/burrow': (x) => { ratholes(x, 2); burrow(x); },
};

// ---------------------------------------------------------------- the garret's set pieces

const g2p = (g: G, mat: Piece['mat']): Piece => ({ mat, geo: g });

/** Gilman's table: heavy, scarred, his papers on it and the "strange spiky image" he woke with, the Old Ones' figure in miniature. */
function table(p: Prop): Piece[] {
  const [w, d, h] = [p.w, p.d, p.h];
  const legs: G[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) legs.push(bx(0.09, h - 0.06, 0.09, sx * (w - 0.12), 0, sz * (d - 0.1), [0.26, 0.2, 0.15]));
  const top = bx(w * 2, 0.06, d * 2, 0, h - 0.06, 0, [0.32, 0.24, 0.17]);
  const rail = fuse([bx(w * 2 - 0.2, 0.1, 0.04, 0, h - 0.16, d - 0.1, [0.24, 0.18, 0.13]), bx(w * 2 - 0.2, 0.1, 0.04, 0, h - 0.16, -d + 0.1, [0.24, 0.18, 0.13])]);
  const papers: G[] = [];
  for (let k = 0; k < 7; k++) { // in three heaps, each sheet on the one under it
    const [heap, on] = [k % 3, Math.floor(k / 3)];
    const [hx, hz] = [-w * 0.62 + heap * w * 0.36 + hash(heap, p.seed) * 0.08, (heap === 1 ? -0.42 : 0.3) * d];
    papers.push(turn(bx(0.21, 0.006, 0.28, hx, h + on * 0.006, hz, [PAPER[0] * (0.85 + hash(k, 2) * 0.15), PAPER[1] * 0.9, PAPER[2] * 0.85]), [hx, h, hz], 0, hash(k, 3) * 1.4, 0));
  }
  papers.push(fuse([bx(0.34, 0.03, 0.24, w * 0.15, h, d * 0.25, [0.3, 0.12, 0.1]), bx(0.32, 0.036, 0.22, w * 0.15, h, d * 0.25, PAPER)])); // a book open
  // the spiky image: a ridged barrel on end, five arms about its middle, a star at its crown and at its foot
  const ix = w * 0.55;
  const img: G[] = [turned([[0, 0], [0.04, 0.005], [0.055, 0.04], [0.06, 0.1], [0.055, 0.16], [0.04, 0.2], [0, 0.205]], 10, ix, h + 0.03, 0, [0.5, 0.44, 0.34])];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    img.push(rod([ix + Math.cos(a) * 0.05, h + 0.13, Math.sin(a) * 0.05], [ix + Math.cos(a) * 0.15, h + 0.12, Math.sin(a) * 0.15], 0.009, 0.004, 4, [0.52, 0.46, 0.36]));
    img.push(rod([ix, h + 0.235, 0], [ix + Math.cos(a + 0.6) * 0.07, h + 0.25, Math.sin(a + 0.6) * 0.07], 0.007, 0.003, 4, [0.52, 0.46, 0.36]));
    img.push(rod([ix, h + 0.04, 0], [ix + Math.cos(a + 0.6) * 0.08, h + 0.012, Math.sin(a + 0.6) * 0.08], 0.01, 0.005, 4, [0.48, 0.42, 0.32]));
  }
  img.push(ball(0.025, ix, h + 0.225, 0, [0.5, 0.44, 0.34]), cy(0.06, 0.06, 0.03, 10, ix, h, 0, [0.3, 0.27, 0.24]));
  const candle = fuse([cy(0.05, 0.05, 0.015, 10, -w * 0.7, h, d * 0.5, [0.3, 0.3, 0.32]), cy(0.02, 0.018, 0.08, 8, -w * 0.7, h + 0.015, d * 0.5, [0.8, 0.76, 0.64])]);
  return [g2p(fuse([...legs, top, rail]), 'wood'), g2p(fuse(papers), 'cloth'), g2p(fuse(img), 'metal'), g2p(candle, 'wax')];
}

/** Gilman's cot: a narrow iron bedstead, a thin ticking mattress, the blanket thrown back as he woke and found his feet muddy. */
function cot(p: Prop): Piece[] {
  const [w, d] = [p.w, p.d];
  const iron: G[] = [];
  for (const sx of [-1, 1]) {
    iron.push(rod([sx * w, 0, -d], [sx * w, 0.75, -d], 0.022, 0.022, 6, IRON), rod([sx * w, 0, d], [sx * w, 0.55, d], 0.022, 0.022, 6, IRON));
    iron.push(rod([sx * w, 0.32, -d], [sx * w, 0.32, d], 0.018, 0.018, 6, IRON));
  }
  for (const z of [-d, d]) {
    const top = z < 0 ? 0.72 : 0.52;
    iron.push(rod([-w, top, z], [w, top, z], 0.02, 0.02, 6, IRON));
    for (let k = 1; k < 6; k++) iron.push(rod([-w + (2 * w * k) / 6, 0.34, z], [-w + (2 * w * k) / 6, top, z], 0.01, 0.01, 4, IRON));
  }
  const bed = rough(tint(new THREE.BoxGeometry(w * 2 - 0.06, 0.14, d * 2 - 0.06, 4, 1, 6).translate(0, 0.42, 0), [0.56, 0.52, 0.44]), 0.015, p.seed);
  const blanket = rough(tint(new THREE.BoxGeometry(w * 2 + 0.04, 0.06, d * 1.1, 5, 1, 4).translate(0.02, 0.52, d * 0.4), [0.3, 0.26, 0.24]), 0.03, p.seed + 1);
  return [g2p(fuse(iron), 'metal'), g2p(fuse([bed, blanket]), 'cloth')];
}

/** An oil lamp on an iron bracket, its back to the wall (-z), lit: one of the few the house's lodgers keep burning. */
function lamp(p: Prop): Piece[] {
  const k = p.h / 0.5;
  const back = -p.d;
  const iron = fuse([bx(0.08 * k, 0.18 * k, 0.03 * k, 0, 0, back + 0.015 * k, IRON), bar([0, 0.09 * k, back + 0.02 * k], [0, 0.13 * k, back + 0.3 * k], 0.022 * k, IRON), bar([0, 0.02 * k, back + 0.02 * k], [0, 0.11 * k, back + 0.2 * k], 0.016 * k, IRON), cy(0.07 * k, 0.07 * k, 0.012 * k, 10, 0, 0.13 * k, back + 0.31 * k, IRON)]);
  const font = turned([[0, 0], [0.06 * k, 0.005 * k], [0.075 * k, 0.04 * k], [0.05 * k, 0.08 * k], [0.02 * k, 0.09 * k], [0, 0.09 * k]], 10, 0, 0.14 * k, back + 0.31 * k, [0.52, 0.42, 0.24]);
  const chimney = turned([[0.03 * k, 0], [0.055 * k, 0.06 * k], [0.05 * k, 0.12 * k], [0.028 * k, 0.2 * k], [0.026 * k, 0.26 * k]], 12, 0, 0.235 * k, back + 0.31 * k, [0.88, 0.86, 0.78]); // clear glass, open at its head: one sees the flame on its wick (2026-12-23: it was a solid light)
  const burner = turned([[0.034 * k, 0], [0.036 * k, 0.012 * k], [0.012 * k, 0.018 * k], [0.01 * k, 0.03 * k], [0, 0.03 * k]], 10, 0, 0.225 * k, back + 0.31 * k, [0.62, 0.48, 0.26]);
  return [g2p(iron, 'metal'), g2p(fuse([font, burner]), 'metal'), g2p(chimney, 'glassware'), { mat: 'glow', ...candleFire('lamp', [[0, 0.257 * k, back + 0.31 * k]], 0.7, { halo: 0.5, haloGain: 0.45 }) }];
}

/** Dombrowski's shelf on the wall, its back to it (-z): the icon over it, the red votive glass burning before it. */
function votive(p: Prop): Piece[] {
  const k = p.w / 0.7;
  const back = -p.d;
  const wood = fuse([bx(1.2 * k, 0.05 * k, 0.28 * k, 0, 0.3 * k, back + 0.14 * k, OAK), bx(0.05 * k, 0.2 * k, 0.2 * k, -0.5 * k, 0.1 * k, back + 0.1 * k, OAK), bx(0.05 * k, 0.2 * k, 0.2 * k, 0.5 * k, 0.1 * k, back + 0.1 * k, OAK)]);
  const ikon = fuse([bx(0.34 * k, 0.44 * k, 0.03 * k, 0, 0.62 * k, back + 0.03 * k, [0.62, 0.48, 0.2]), bx(0.28 * k, 0.38 * k, 0.012 * k, 0, 0.62 * k, back + 0.05 * k, [0.24, 0.2, 0.3]), ball(0.06 * k, 0, 0.7 * k, back + 0.06 * k, [0.66, 0.52, 0.26], 1.2), bx(0.1 * k, 0.16 * k, 0.01 * k, 0, 0.55 * k, back + 0.06 * k, [0.3, 0.12, 0.1])]);
  const cup = turned([[0.034 * k, 0], [0.044 * k, 0.02 * k], [0.05 * k, 0.1 * k], [0.048 * k, 0.14 * k]], 12, 0.18 * k, 0.325 * k, back + 0.15 * k, [0.95, 0.2, 0.14]); // red glass, its flame seen in it over the wax it has reddened
  const wax = turned([[0, 0], [0.032 * k, 0], [0.041 * k, 0.02 * k], [0.043 * k, 0.042 * k], [0, 0.044 * k]], 12, 0.18 * k, 0.327 * k, back + 0.15 * k, [0.7, 0.13, 0.09]);
  const beads = fuse([0, 1, 2, 3].map((j) => ball(0.012 * k, -0.25 * k + j * 0.03 * k, 0.34 * k, back + 0.12 * k, [0.34, 0.26, 0.2], 1, 0)));
  return [g2p(wood, 'wood'), g2p(fuse([ikon, beads]), 'trim'), g2p(cup, 'glassware'), g2p(wax, 'glow'), { mat: 'glow', ...candleFire('lamp', [[0.18 * k, 0.373 * k, back + 0.15 * k]], 0.45, { halo: 0.35, haloGain: 0.5 }) }];
}

/** The violet light where the slant meets the wall, through a board pried from the seam (the seam itself is the garret's own, built in its
 * room): the lath's end sprung loose and the sliver of violet behind it. */
function seep(): Piece[] {
  const lean = (g: G): G => g.translate(0, -0.1, 0).rotateX(Math.atan2(SLANT.foot - SLANT.top, SLANT.high)).translate(0, 0.1, 0); // (2026-12-22: laid on the slant as it leans; they stood upright a metre before it)
  const lath = lean(fuse([tint(new THREE.BoxGeometry(0.6, 0.035, 0.02).rotateZ(0.22).translate(0.05, 0.16, 0.035), SOOT), bx(0.04, 0.04, 0.025, -0.24, 0.05, 0.02, IRON)]));
  const sliver = lean(bx(0.5, 0.018, 0.01, 0, 0.1, 0.008, [0.44, 0.26, 0.66]));
  return [g2p(lath, 'wood'), g2p(sliver, 'glow'), { mat: 'glow', light: 'sigil', at: [0, 0.1, 0], halo: 1.6, haloGain: 0.35 }];
}

export const WITCH_SHAPES: Readonly<Record<string, ShapeFn>> = {
  wa_kez_table: table,
  wa_kez_cot: cot,
  wa_kez_lamp: lamp,
  wa_kez_votive: votive,
  wa_kez_seep: seep,
};
