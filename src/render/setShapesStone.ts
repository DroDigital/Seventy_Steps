/**
 * The built pieces of carved stone (round 61; render/setShapes.ts): the trilithon of a stone circle, the leaning cyclopean
 * slab of R'lyeh, the hexagonal pedestal, and shared cut-stone helpers used by setShapesMonument.ts. In the piece's own
 * frame, feet at the origin, facing +z. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../core/rng';
import type { Prop } from '../world/props';
import { box, tileUv, tint } from './meshKit';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { capTint, roughen, topCoat } from './propKit';
import type { Piece } from './propShapes';

/** Merges stone geometries, converting to non-indexed when mixed with icosahedra. */
export const mergedStone = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry =>
  mergeGeometries(parts.some((g) => !g.index) ? parts.map((g) => (g.index ? g.toNonIndexed() : g)) : parts);

/** Base stone colour for a stone set piece, tinted by its prop override when present. */
export const stoneTone = (p: Prop): Rgb => (p.set?.tint ? mixRgb(scaleRgb(BASE.seaGrey, 1.7), p.set.tint, 0.6) : scaleRgb(BASE.seaGrey, 1.7));

/** A tapered four-sided battered frustum standing from `y0` to `y0 + h`, bottom half-extents `(w0, d0)`, top `(w1, d1)`. */
export function frustum4(w0: number, d0: number, w1: number, d1: number, h: number, y0: number, c: Rgb): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(Math.SQRT2, Math.SQRT2, h, 4, Math.max(1, Math.ceil(h / 2))).rotateY(Math.PI / 4);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + h / 2) / Math.max(h, 1e-4);
    pos.setXYZ(i, pos.getX(i) * (w0 + (w1 - w0) * t), pos.getY(i) + y0 + h / 2, pos.getZ(i) * (d0 + (d1 - d0) * t));
  }
  g.computeVertexNormals();
  return tint(tileUv(g, (w0 + d0) * 2, h), c);
}

/** A tapered hexagonal drum from `y0` to `y0 + h`, bottom radius `r0`, top `r1`, optionally rotated by `turn`. */
function hexDrum(r0: number, r1: number, h: number, y0: number, c: Rgb, turn = 0): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r1, r0, h, 6, Math.max(1, Math.ceil(h / 1.4))).rotateY(turn).translate(0, y0 + h / 2, 0);
  return tint(tileUv(g, (r0 + r1) * 3, h), c);
}

/**
 * A trilithon: two uprights and a lintel across them, standing in a circle of them; a ring is `w` wide between its posts. Round 117: the
 * stones are rough-hewn, narrowing a little as they rise, the lintel seated on its posts' tenons with lichen on its back; and in one of
 * four the lintel has fallen and lies broken at the posts' feet (its collider stands as it was: the posts still bar the way between).
 */
export function trilith(p: Prop): Piece[] {
  const c = stoneTone(p);
  const hewn = (g: THREE.BufferGeometry, salt: number): THREE.BufferGeometry => roughen(g.index ? g.toNonIndexed() : g, 0.06, salt, [0, 0, 0], true); // (each face its own points: flat, as cut stone is)
  const post = (x: number, k: number): THREE.BufferGeometry => {
    const g = new THREE.CylinderGeometry(Math.SQRT1_2 * 0.88, Math.SQRT1_2, 1, 4, 3).rotateY(Math.PI / 4).scale(p.w * 0.5, p.h, p.d * 1.6).translate(0, p.h / 2, 0);
    return tint(tileUv(hewn(g, p.seed * 0.1 + k), p.w, p.h), scaleRgb(c, 0.85)).translate(x, 0, 0);
  };
  const fallen = p.seed % 4 === 0;
  const lintel = tint(tileUv(hewn(new THREE.BoxGeometry(p.w * 2, p.h * 0.16, p.d * 1.8, 4, 1, 1), p.seed * 0.1 + 2), p.w * 2, 1), scaleRgb(c, 0.95));
  const parts = [post(-p.w * 0.75, 0), post(p.w * 0.75, 1)];
  if (fallen) { // broken in two, its halves lying across one another between the posts
    for (const k of [0, 1]) parts.push(lintel.clone().scale(0.4, 1, 0.8).rotateY(k ? -0.45 : 0.4).rotateZ(k ? 0.06 : -0.05).translate(k ? p.w * 0.12 : -p.w * 0.14, p.h * 0.08 * (k ? 1.6 : 1), 0));
  } else parts.push(topCoat(lintel.translate(0, p.h * 1.0, 0), mixRgb(c, [0.5, 0.56, 0.4], 0.5), 0.3)); // lichen on its back
  return [{ mat: 'stone', geo: mergedStone(parts) }];
}

/** Pushes the colours of a geometry's points below `y` toward `c`, by how far below it they are, over `fade` metres. */
export function stainBelow(g: THREE.BufferGeometry, y: number, fade: number, c: Rgb): THREE.BufferGeometry {
  const [pos, col] = [g.getAttribute('position'), g.getAttribute('color')];
  for (let i = 0; i < pos.count; i++) {
    const k = Math.min(1, Math.max(0, (y - pos.getY(i)) / fade));
    if (k > 0) col.setXYZ(i, ...mixRgb([col.getX(i), col.getY(i), col.getZ(i)], c, k));
  }
  return g;
}

/** A burning carving on a slab's face (`front`, its z), its middle at (0, y): a line, an eye, or a spiral, by `kind`; `s` its size. */
function carving(kind: number, front: number, y: number, s: number, c: Rgb): THREE.BufferGeometry[] {
  const cut = (x0: number, y0: number, x1: number, y1: number, w = 0.07): THREE.BufferGeometry =>
    box(Math.hypot(x1 - x0, y1 - y0) + w, w, 0.07, 0, 0, 0, c).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, y + (y0 + y1) / 2, front);
  if (kind === 0) return [cut(-s * 0.7, 0, s * 0.7, 0)];
  if (kind === 1) { // an eye: its lids, and the pupil between them
    const out: THREE.BufferGeometry[] = [];
    for (const lid of [-1, 1]) for (let k = 0; k < 4; k++) {
      const [t0, t1] = [-1 + k / 2, -1 + (k + 1) / 2];
      out.push(cut(t0 * s * 0.6, lid * s * 0.22 * (1 - t0 * t0), t1 * s * 0.6, lid * s * 0.22 * (1 - t1 * t1)));
    }
    return [...out, box(s * 0.16, s * 0.16, 0.07, 0, y, front, c)];
  }
  const out: THREE.BufferGeometry[] = []; // a spiral winding out from its middle
  let [px, py] = [0, 0];
  for (let k = 1; k <= 14; k++) {
    const [a, r] = [k * 0.7, (k / 14) * s * 0.55];
    const [nx, ny] = [Math.cos(a) * r, Math.sin(a) * r];
    out.push(cut(px, py, nx, ny, 0.06));
    [px, py] = [nx, ny];
  }
  return out;
}

/**
 * A cyclopean slab leaning from its foot, a slime of the sea's green on it, a carving that burns on its face: R'lyeh's masonry, whose
 * angles are wrong. Round 117: its foot goes on down into the ground as far as it leans (one corner of it stood in the air), the slime
 * is laid on its own foot (a box over it lay a centimetre or two before its faces and fought them for the depth), a corner of its crown
 * is broken away, barnacled lumps cling about its foot, and what is carved on it is a line, an eye or a spiral, by its seed.
 */
export function slab(p: Prop): Piece[] {
  const c = mixRgb(scaleRgb(BASE.seaGrey, 1.2), [0.3, 0.5, 0.4], 0.5);
  const tilt = (0.08 + (p.seed % 7) * 0.025) * (p.seed % 2 ? 1 : -1);
  const sink = p.w * Math.tan(Math.abs(tilt)) + 0.25;
  const body = tileUv(box(p.w * 2, p.h + sink, p.d * 2, 0, (p.h - sink) / 2, 0, c, 1), p.w * 2, p.h);
  const pos = body.getAttribute('position');
  const [broke, cut] = [p.seed % 3 === 0 ? -1 : 1, p.h * (0.08 + 0.04 * ((p.seed >> 3) % 3))];
  for (let i = 0; i < pos.count; i++) { // a corner of its crown broken away
    const x = pos.getX(i) * broke;
    if (pos.getY(i) > p.h - 1e-3 && x > p.w * 0.3) pos.setY(i, p.h - cut * ((x - p.w * 0.3) / (p.w * 0.7)));
  }
  stainBelow(body, p.h * 0.2, p.h * 0.16, mixRgb(c, [0.1, 0.25, 0.2], 0.6));
  const lumps: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 7; k++) { // barnacled lumps about its foot
    const [x, side] = [(((p.seed >> k) % 9) / 8 - 0.5) * p.w * 1.7, k % 2 ? 1 : -1];
    lumps.push(tint(new THREE.IcosahedronGeometry(0.16 + 0.05 * (k % 3), 0).scale(1.2, 0.8, 0.7).translate(x, 0.1 + 0.12 * (k % 4), side * (p.d + 0.04)), scaleRgb(c, 0.62)));
  }
  const glyph = carving((p.seed >> 2) % 3, p.d + 0.035, p.h * 0.62, Math.min(p.w, p.h * 0.3), ANOMALY[p.set?.glow ?? 'green']);
  return [{ mat: 'stone', geo: mergedStone([body, ...lumps]).rotateZ(tilt) }, { mat: 'glow', geo: mergedStone(glyph).rotateZ(tilt) }];
}

/** A recessed glowing geometric sigil carved inside a pedestal's sunken basin, at height `y`, radius `r`, varied by `variant`. */
function hexSigil(variant: number, r: number, y: number, glow: Rgb, seed: number): THREE.BufferGeometry[] {
  // Normalize high-luma hues (like void green) slightly so every colour reads as recessed luminous stone, not flat neon
  const gain = glow[1] > 0.75 ? 0.74 : 0.92;
  const dim = scaleRgb(mixRgb(glow, BASE.charcoal, 0.36), 0.72 * gain);
  const bright = scaleRgb(mixRgb(glow, BASE.bone, 0.1), 0.9 * gain);
  const thick = Math.max(0.032, r * 0.075);
  const bar = (x0: number, z0: number, x1: number, z1: number, c: Rgb, w = thick, h = 0.042): THREE.BufferGeometry => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    return box(len + w * 0.35, h, w, 0, 0, 0, c)
      .rotateY(-Math.atan2(z1 - z0, x1 - x0))
      .translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  };
  const pt = (a: number, rad: number): [number, number] => [Math.sin(a) * rad, Math.cos(a) * rad];
  const out: THREE.BufferGeometry[] = [];
  if (variant === 0) { // carved hex ring + three alternating spokes + central faceted eye-stone
    for (let k = 0; k < 6; k++) {
      const [x0, z0] = pt((k / 6) * Math.PI * 2, r * 0.86);
      const [x1, z1] = pt(((k + 1) / 6) * Math.PI * 2, r * 0.86);
      out.push(bar(x0, z0, x1, z1, dim));
      if (k % 2 === (seed & 1)) {
        const [ix, iz] = pt((k / 6) * Math.PI * 2, r * 0.24);
        out.push(bar(ix, iz, x0, z0, dim, thick * 0.85));
      }
    }
    out.push(tint(new THREE.OctahedronGeometry(r * 0.15, 0).scale(1, 0.42, 1).translate(0, y + 0.018, 0), bright));
  } else if (variant === 1) { // interlaced elder hexagram: two opposed triangles carved into the basin
    for (let tri = 0; tri < 2; tri++) {
      for (let k = 0; k < 3; k++) {
        const a0 = ((k * 2 + tri) / 6) * Math.PI * 2;
        const a1 = (((k * 2 + 2 + tri) % 6) / 6) * Math.PI * 2;
        const [x0, z0] = pt(a0, r * 0.88);
        const [x1, z1] = pt(a1, r * 0.88);
        out.push(bar(x0, z0, x1, z1, tri ? dim : bright, thick * 0.78));
      }
    }
    out.push(tint(new THREE.CylinderGeometry(r * 0.14, r * 0.18, 0.045, 6).translate(0, y + 0.01, 0), bright));
  } else if (variant === 2) { // watcher seal: outer broken arcs + carved almond eye + vertical slit
    for (let k = 0; k < 6; k++) {
      const a0 = (k / 6) * Math.PI * 2 + 0.14;
      const a1 = ((k + 1) / 6) * Math.PI * 2 - 0.14;
      const [x0, z0] = pt(a0, r * 0.88);
      const [x1, z1] = pt(a1, r * 0.88);
      out.push(bar(x0, z0, x1, z1, dim, thick * 0.88));
    }
    for (const lid of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const [t0, t1] = [-1 + k / 2, -1 + (k + 1) / 2];
        out.push(bar(t0 * r * 0.62, lid * r * 0.28 * (1 - t0 * t0), t1 * r * 0.62, lid * r * 0.28 * (1 - t1 * t1), bright, thick * 0.82));
      }
    }
    out.push(box(thick * 1.05, 0.045, r * 0.4, 0, y + 0.01, 0, bright));
  } else { // carved triskelion spiral & fractured outer glyph ring
    for (let k = 0; k < 6; k++) {
      if (k % 2 === (seed & 1)) continue;
      const [x0, z0] = pt((k / 6) * Math.PI * 2 + 0.08, r * 0.88);
      const [x1, z1] = pt(((k + 1) / 6) * Math.PI * 2 - 0.08, r * 0.88);
      out.push(bar(x0, z0, x1, z1, dim, thick * 0.85));
    }
    for (let arm = 0; arm < 3; arm++) {
      const baseA = (arm / 3) * Math.PI * 2 + (seed % 5) * 0.2;
      let [px, pz] = pt(baseA, r * 0.14);
      for (let step = 1; step <= 4; step++) {
        const [nx, nz] = pt(baseA + step * 0.36, r * (0.14 + step * 0.16));
        out.push(bar(px, pz, nx, nz, step <= 2 ? bright : dim, thick * (0.95 - step * 0.1)));
        [px, pz] = [nx, nz];
      }
    }
    out.push(tint(new THREE.OctahedronGeometry(r * 0.12, 0).scale(1, 0.6, 1).translate(0, y + 0.02, 0), bright));
  }
  return out;
}

/**
 * A carved hexagonal stone altar pedestal: stepped plinth, six corner buttress ribs framing carved stone relief shafts, corbelled cornice,
 * raised segmented stone coping rim around a sunken dark basalt basin, and a seed-varied carved glowing sigil set within the basin (never
 * a flat solid neon pancake). Subtle seed-driven weathering, chipped coping stones, basal rubble, and slight settling break road repetition.
 */
export function hexped(p: Prop): Piece[] {
  const rng = createRng(p.seed * 65537 + 19);
  const c = stoneTone(p);
  const [w, h] = [p.w, p.h * (0.94 + 0.12 * rng())]; // subtle per-instance height variation along a road
  const lean = (rng() - 0.5) * 0.045;
  const leanAxis = rng() * Math.PI * 2;
  const sink = Math.abs(lean) * w * 1.4 + 0.1;

  const stoneParts: THREE.BufferGeometry[] = [
    // Broad weathered base plinth (extended below y = 0 so slight lean never leaves air under an edge)
    hexDrum(w * 1.38, w * 1.3, h * 0.14 + sink, -sink, scaleRgb(c, 0.66)),
    // Chamfered intermediate socle stacked cleanly above the plinth
    hexDrum(w * 1.22, w * 1.12, h * 0.09, h * 0.14, scaleRgb(c, 0.76)),
    // Deeply shaded recessed hexagonal core shaft stacked cleanly between socle and necking collar
    hexDrum(w * 1.02, w * 0.92, h * 0.59, h * 0.23, scaleRgb(c, 0.62)),
    // Projecting necking collar stacked cleanly below the capital
    hexDrum(w * 1.04, w * 1.06, h * 0.06, h * 0.82, scaleRgb(c, 0.94)),
    // Flared corbelled capital whose top face (at h * 0.99) serves directly as the dark sunken basalt basin floor (zero overlapping drum)
    capTint(hexDrum(w * 0.98, w * 1.14, h * 0.11, h * 0.88, scaleRgb(c, 0.98)), scaleRgb(c, 0.28)),
  ];

  // Six vertical corner buttress ribs framing the recessed dark stone faces + six raised bevelled coping stones around the sunken basin (all pure carved stone!)
  const chippedEdge = rng() < 0.55 ? Math.floor(rng() * 6) : -1;
  const rimY = h * 0.99;
  const rimH = h * 0.135;
  for (let k = 0; k < 6; k++) {
    const cornerA = (k / 6) * Math.PI * 2;
    const faceA = cornerA + Math.PI / 6;
    // Corner buttress pilaster rib along each vertical arris (fitted strictly between socle and collar)
    const ribR = w * 1.02;
    stoneParts.push(
      tileUv(box(w * 0.22, h * 0.58, w * 0.22, 0, 0, 0, scaleRgb(c, 0.94)).rotateY(cornerA).translate(Math.sin(cornerA) * ribR, h * 0.525, Math.cos(cornerA) * ribR), 0.4, h),
    );
    // Raised stone coping block along this side of the hexagonal rim (forms a true sunken stone basin)
    const edgeMidR = w * 0.93 * Math.cos(Math.PI / 6);
    const edgeLen = w * 1.04;
    const isChipped = k === chippedEdge;
    const blockH = rimH * (isChipped ? 0.68 : 1);
    const coping = tileUv(box(edgeLen, blockH, w * 0.26, 0, 0, 0, scaleRgb(c, isChipped ? 0.88 : 1.04)), edgeLen, 0.3);
    stoneParts.push(coping.rotateZ(isChipped ? 0.08 * (k % 2 ? 1 : -1) : 0).rotateY(faceA).translate(Math.sin(faceA) * edgeMidR, rimY + blockH / 2, Math.cos(faceA) * edgeMidR));
    // Carved dark stone corner boss/finial at each of the six rim corners (replaces cheap glowing LED dots)
    const finR = w * 1.03;
    const finH = rimH * (isChipped ? 0.8 : 1.22);
    stoneParts.push(
      tint(new THREE.CylinderGeometry(w * 0.06, w * 0.13, finH, 4).rotateY(cornerA + Math.PI / 4).translate(Math.sin(cornerA) * finR, rimY + finH / 2, Math.cos(cornerA) * finR), scaleRgb(c, 0.84)),
    );
  }

  // Subtle fallen stone chips / rubble around the plinth on most seeds to break ground repetition
  const rubbleN = 1 + (p.seed % 3);
  for (let k = 0; k < rubbleN; k++) {
    const a = rng() * Math.PI * 2;
    const r = w * (1.36 + rng() * 0.16);
    const s = 0.09 + rng() * 0.09;
    stoneParts.push(tint(new THREE.IcosahedronGeometry(s, 0).scale(1.3, 0.55, 0.9).rotateY(rng() * 3).translate(Math.sin(a) * r, s * 0.25, Math.cos(a) * r), scaleRgb(c, 0.6 + 0.2 * rng())));
  }

  const glow = ANOMALY[p.set?.glow ?? 'purple'];
  const sigil = hexSigil(Math.abs(p.seed) % 4, w * 0.68, rimY + 0.075, glow, p.seed);
  const tilt = (g: THREE.BufferGeometry): THREE.BufferGeometry =>
    g.rotateY(-leanAxis).rotateZ(lean).rotateY(leanAxis);
  const weatheredStone = topCoat(stainBelow(mergedStone(stoneParts), h * 0.28, h * 0.26, scaleRgb(c, 0.48)), scaleRgb(c, 1.12), 0.25);

  return [
    { mat: 'stone', geo: tilt(weatheredStone) },
    { mat: 'glow', geo: tilt(mergedStone(sigil)), light: p.set?.lit, at: [0, p.h * 1.5, 0] },
  ];
}
