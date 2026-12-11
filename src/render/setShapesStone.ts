/**
 * The built pieces of cut stone (round 61; render/setShapes.ts): the pylon of a gate with a fire on its top, the sphinx, the trilithon
 * of a stone circle, the stepped mound, the leaning cyclopean slab of R'lyeh, the hexagonal pedestal. In the piece's own frame, feet
 * at the origin, facing +z. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../core/rng';
import type { Prop } from '../world/props';
import { fireSpot } from './fireSpot';
import { box, tileUv, tint } from './meshKit';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { capTint, roughen, topCoat } from './propKit';
import type { Piece } from './propShapes';

const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.some((g) => !g.index) ? parts.map((g) => (g.index ? g.toNonIndexed() : g)) : parts); // (a lump's icosahedron has no index)
const stone = (p: Prop): Rgb => p.set?.tint ? mixRgb(scaleRgb(BASE.seaGrey, 1.7), p.set.tint, 0.6) : scaleRgb(BASE.seaGrey, 1.7);

/** A tapered four-sided battered frustum standing from `y0` to `y0 + h`, bottom half-extents `(w0, d0)`, top `(w1, d1)`. */
function frustum4(w0: number, d0: number, w1: number, d1: number, h: number, y0: number, c: Rgb): THREE.BufferGeometry {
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

/** A tapered monumental pylon on a stepped plinth with battered courses, corner ribs, carved stone recesses, cavetto cornice, and a carved brazier hearth between curved horns. */
export function pylon(p: Prop): Piece[] {
  const rng = createRng(p.seed * 7919 + 13);
  const c = stone(p);
  const [w, d, h] = [p.w, p.d, p.h];
  const parts: THREE.BufferGeometry[] = [];
  // Stepped double plinth sunk slightly so slopes never show air under a corner
  parts.push(tileUv(box(w * 2.16, h * 0.08, d * 2.16, 0, h * 0.04 - 0.08, 0, scaleRgb(c, 0.72), 1.5), w * 2.2, h * 0.1));
  parts.push(frustum4(w * 1.04, d * 1.04, w * 0.96, d * 0.96, h * 0.08, h * 0.07, scaleRgb(c, 0.8)));
  // Three battered shaft stages separated by projecting string courses
  const bodyH = h * 0.72;
  const stages = 3;
  for (let i = 0; i < stages; i++) {
    const t0 = i / stages;
    const t1 = (i + 1) / stages;
    const y0 = h * 0.14 + t0 * bodyH;
    const sh = bodyH / stages;
    const k0 = 0.94 - t0 * 0.34;
    const k1 = 0.94 - t1 * 0.34;
    parts.push(frustum4(w * k0, d * k0, w * k1, d * k1, sh, y0, scaleRgb(c, 0.82 + 0.07 * i)));
    if (i < stages - 1) parts.push(frustum4(w * (k1 + 0.06), d * (k1 + 0.06), w * (k1 + 0.035), d * (k1 + 0.035), h * 0.032, y0 + sh - h * 0.016, scaleRgb(c, 1.06)));
  }
  // Battered corner torus-roll ribs and vertical carved stone pilasters along the faces (all pure stone, no wood trim)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const rib = frustum4(w * 0.12, d * 0.12, w * 0.08, d * 0.08, bodyH, 0, scaleRgb(c, 0.98));
    const leanX = Math.atan2(sx * w * 0.32, bodyH);
    const leanZ = Math.atan2(sz * d * 0.32, bodyH);
    parts.push(rib.rotateZ(leanX * 0.35).rotateX(-leanZ * 0.35).translate(sx * w * 0.9, h * 0.14, sz * d * 0.9));
  }
  const midY = h * 0.14 + bodyH * 0.48;
  const midK = 0.94 - 0.48 * 0.34;
  const tiltX = Math.atan2(d * 0.34, bodyH);
  const tiltZ = Math.atan2(w * 0.34, bodyH);
  for (const s of [-1, 1]) {
    // Flanking carved stone pilaster strips framing a central stone channel on each face
    for (const u of [-0.46, 0.46]) {
      parts.push(tileUv(box(w * midK * 0.24, bodyH * 0.62, 0.14, 0, 0, 0, scaleRgb(c, 0.96)).rotateX(-s * tiltX).translate(u * w * midK, midY, s * (d * midK + 0.04)), 0.4, bodyH));
      parts.push(tileUv(box(0.14, bodyH * 0.62, d * midK * 0.24, 0, 0, 0, scaleRgb(c, 0.96)).rotateZ(s * tiltZ).translate(s * (w * midK + 0.04), midY, u * d * midK), 0.4, bodyH));
    }
  }
  // Flared cavetto cornice and cap slab
  const top = h * 0.89;
  parts.push(frustum4(w * 0.6, d * 0.6, w * 0.74, d * 0.74, h * 0.06, h * 0.84, scaleRgb(c, 1.06)));
  parts.push(tileUv(box(w * 1.48, h * 0.04, d * 1.48, 0, top + h * 0.01, 0, scaleRgb(c, 1.12), 1), w * 1.5, 0.4));
  // Sculpted stone brazier basin & charred ember bed on top
  parts.push(frustum4(w * 0.54, d * 0.54, w * 0.62, d * 0.62, h * 0.045, top + h * 0.025, scaleRgb(c, 0.74)));
  parts.push(tileUv(box(w * 0.84, h * 0.025, d * 0.84, 0, top + h * 0.065, 0, scaleRgb(BASE.charcoal, 0.55)), w, d));
  // Four tapered horned corner finials leaning subtly outward
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const chipped = rng() < 0.2 ? 0.72 : 1;
    const hornH = h * 0.085 * chipped;
    const horn = frustum4(w * 0.14, d * 0.14, w * 0.05, d * 0.05, hornH, 0, scaleRgb(c, 0.98));
    parts.push(horn.rotateZ(-sx * 0.14).rotateX(sz * 0.14).translate(sx * w * 0.56, top + h * 0.025, sz * d * 0.56));
  }
  // Occasional weathered stone fragments around base
  for (let k = 0; k < 2 + (p.seed % 3); k++) {
    const a = rng() * Math.PI * 2;
    const r = Math.max(w, d) * (1.06 + rng() * 0.12);
    const s = 0.14 + rng() * 0.14;
    parts.push(tint(new THREE.IcosahedronGeometry(s, 0).scale(1.3, 0.6, 1).rotateY(rng() * 3).translate(Math.sin(a) * r, s * 0.28, Math.cos(a) * r), scaleRgb(c, 0.65 + 0.18 * rng())));
  }
  const body = stainBelow(merged(parts), h * 0.22, h * 0.2, scaleRgb(c, 0.55));
  return [
    { mat: 'stone', geo: body },
    { mat: 'glow', ...fireSpot(p.set?.lit ?? 'fire', [0, top + h * 0.05, 0], Math.min(2, Math.max(0.6, w / 1.2)), top + h * 0.1 + w * 0.5) },
  ];
}

/** A weathered limestone sphinx on a carved plinth, facing +z: sculpted leonine torso, haunches, curled tail, clawed forepaws, nemes headdress with pleated lappets, and seed-varied facial weathering. */
export function sphinx(p: Prop): Piece[] {
  const rng = createRng(p.seed * 48271 + 7);
  const c = stone(p);
  const [w, L, h] = [p.w, p.d, p.h * (0.96 + 0.08 * rng())];
  const part = (bw: number, bh: number, bd: number, x: number, y: number, z: number, k = 1): THREE.BufferGeometry =>
    tileUv(box(bw, bh, bd, x, y, z, scaleRgb(c, k), 1), Math.max(bw, bd), bh);
  const plinthH = h * 0.12;
  const parts: THREE.BufferGeometry[] = [
    // Stepped carved plinth with bevelled upper slab (sunk slightly below y = 0)
    part(w * 2.02, plinthH * 0.72, L * 2.06, 0, plinthH * 0.36 - 0.06, L * 0.04, 0.74),
    part(w * 1.9, plinthH * 0.42, L * 1.94, 0, plinthH * 0.85, L * 0.04, 0.86),
  ];
  // Scattered weathered stone chips / sand-drift rubble around the plinth footing
  for (let k = 0; k < 2 + (p.seed % 3); k++) {
    const a = rng() * Math.PI * 2;
    const s = 0.1 + rng() * 0.1;
    parts.push(tint(new THREE.IcosahedronGeometry(s, 0).scale(1.4, 0.55, 1).rotateY(rng() * 3).translate(Math.sin(a) * w * 1.12, s * 0.25, Math.cos(a) * L * 1.06), scaleRgb(c, 0.72 + 0.16 * rng())));
  }
  const y0 = plinthH;
  const H = h - plinthH;
  // Sculpted leonine body: chest, tapered waist, arched spine, and muscular haunches
  parts.push(
    frustum4(w * 0.74, L * 0.58, w * 0.56, L * 0.5, H * 0.38, y0, scaleRgb(c, 0.92)).translate(0, 0, -L * 0.12), // main ribcage/torso
    frustum4(w * 0.68, L * 0.28, w * 0.54, L * 0.22, H * 0.34, y0, scaleRgb(c, 0.88)).translate(0, 0, -L * 0.58), // rounded hindquarters
    part(w * 1.02, H * 0.14, L * 0.92, 0, y0 + H * 0.38, -L * 0.28, 0.96), // dorsal ridge along back
    frustum4(w * 0.66, L * 0.24, w * 0.52, L * 0.18, H * 0.44, y0 + H * 0.04, scaleRgb(c, 0.98)).translate(0, 0, L * 0.26), // upright royal chest
  );
  // Tucked hind thighs and rear paws resting beside the haunches
  for (const s of [-1, 1]) {
    parts.push(
      frustum4(w * 0.22, L * 0.32, w * 0.15, L * 0.24, H * 0.3, y0, scaleRgb(c, 0.86)).translate(s * w * 0.68, 0, -L * 0.48),
      part(w * 0.3, H * 0.11, L * 0.32, s * w * 0.7, y0 + H * 0.055, -L * 0.18, 0.9),
    );
  }
  // Sweeping stone tail curling around one haunch (side chosen by seed; rotate at origin before translating)
  const tailSide = p.seed % 2 ? 1 : -1;
  parts.push(
    tileUv(box(w * 0.2, H * 0.11, L * 0.46, 0, 0, 0, scaleRgb(c, 0.82)).rotateY(tailSide * 0.12).translate(tailSide * w * 0.82, y0 + H * 0.09, -L * 0.54), 0.5, 0.2),
    part(w * 0.34, H * 0.11, L * 0.16, tailSide * w * 0.62, y0 + H * 0.1, -L * 0.78, 0.84),
  );
  // Extended forelegs with sculpted shoulders, forearms, and three-toed paws
  for (const s of [-1, 1]) {
    parts.push(
      frustum4(w * 0.24, L * 0.2, w * 0.19, L * 0.16, H * 0.28, y0 + H * 0.08, scaleRgb(c, 0.94)).translate(s * w * 0.46, 0, L * 0.34), // shoulder
      frustum4(w * 0.22, L * 0.34, w * 0.17, L * 0.32, H * 0.16, y0, scaleRgb(c, 0.96)).translate(s * w * 0.48, 0, L * 0.62), // forearm
      frustum4(w * 0.26, L * 0.16, w * 0.21, L * 0.12, H * 0.12, y0, scaleRgb(c, 1.04)).translate(s * w * 0.48, 0, L * 0.84), // paw
    );
    // Carved stone toe ridges on each paw
    for (const toe of [-0.08, 0, 0.08]) {
      parts.push(tileUv(box(w * 0.06, H * 0.09, L * 0.12, s * w * 0.48 + toe * w, y0 + H * 0.055, L * 0.92, scaleRgb(c, 0.92)), 0.1, 0.2));
    }
  }
  // Neck & sculpted head
  const [headY, headZ] = [y0 + H * 0.68, L * 0.3];
  parts.push(
    frustum4(w * 0.36, w * 0.34, w * 0.3, w * 0.3, H * 0.22, y0 + H * 0.42, scaleRgb(c, 0.96)).translate(0, 0, headZ - w * 0.06), // neck
    frustum4(w * 0.34, w * 0.38, w * 0.38, w * 0.36, H * 0.32, headY - H * 0.12, scaleRgb(c, 1.06)).translate(0, 0, headZ), // cranium & face
    part(w * 0.68, H * 0.065, w * 0.18, 0, headY + H * 0.12, headZ + w * 0.33, 1.14), // brow ridge
    part(w * 0.5, H * 0.09, w * 0.18, 0, headY - H * 0.08, headZ + w * 0.29, 1.04), // jaw/chin
  );
  // Seed-varied weathered nose (built at origin, rotated, THEN translated cleanly onto face!) and ceremonial beard
  const intactNose = rng() > 0.45;
  if (intactNose) {
    parts.push(
      frustum4(w * 0.1, w * 0.12, w * 0.05, w * 0.06, H * 0.11, 0, scaleRgb(c, 1.14))
        .rotateX(0.32)
        .translate(0, headY - H * 0.01, headZ + w * 0.34),
    );
  } else {
    parts.push(part(w * 0.13, H * 0.075, w * 0.08, 0, headY + H * 0.02, headZ + w * 0.36, 0.66)); // worn scar where nose broke off
  }
  if (rng() > 0.4) parts.push(frustum4(w * 0.08, w * 0.09, w * 0.1, w * 0.08, H * 0.16, headY - H * 0.26, scaleRgb(c, 0.94)).translate(0, 0, headZ + w * 0.24)); // royal beard
  // Shadowed recessed stone eye hollows (pure dark stone)
  for (const s of [-1, 1]) parts.push(part(w * 0.15, H * 0.05, w * 0.08, s * w * 0.17, headY + H * 0.06, headZ + w * 0.35, 0.44));
  // Nemes royal headdress: crowned brow, flared trapezoidal wings, hanging front lappets, back queue (rotated at origin!), and uraeus crest
  parts.push(
    frustum4(w * 0.48, w * 0.44, w * 0.38, w * 0.36, H * 0.14, headY + H * 0.17, scaleRgb(c, 1.02)).translate(0, 0, headZ - w * 0.05), // nemes crown
    part(w * 0.12, H * 0.12, w * 0.1, 0, headY + H * 0.22, headZ + w * 0.36, 1.18), // uraeus cobra
    frustum4(w * 0.2, w * 0.18, w * 0.15, w * 0.15, H * 0.34, 0, scaleRgb(c, 0.88)).rotateX(-0.24).translate(0, y0 + H * 0.38, headZ - w * 0.38), // nape queue anchored to back of head
  );
  for (const s of [-1, 1]) {
    // Flared nemes side wing
    parts.push(
      frustum4(w * 0.25, w * 0.22, w * 0.16, w * 0.26, H * 0.4, 0, scaleRgb(c, 0.96))
        .rotateZ(-s * 0.3)
        .translate(s * w * 0.5, headY - H * 0.18, headZ - w * 0.06),
    );
    // Front pleated lappet falling onto the chest (rotated at origin before translating!)
    parts.push(
      tileUv(box(w * 0.22, H * 0.32, w * 0.16, 0, 0, 0, scaleRgb(c, 1.02)).rotateX(-0.18).translate(s * w * 0.36, y0 + H * 0.44, headZ + w * 0.18), 0.3, 0.4),
    );
  }
  const stoneGeo = topCoat(stainBelow(merged(parts), plinthH + H * 0.12, H * 0.2, scaleRgb(c, 0.62)), mixRgb(c, BASE.bone, 0.35), 0.35);
  return [{ mat: 'stone', geo: stoneGeo }];
}

/**
 * A trilithon: two uprights and a lintel across them, standing in a circle of them; a ring is `w` wide between its posts. Round 117: the
 * stones are rough-hewn, narrowing a little as they rise, the lintel seated on its posts' tenons with lichen on its back; and in one of
 * four the lintel has fallen and lies broken at the posts' feet (its collider stands as it was: the posts still bar the way between).
 */
export function trilith(p: Prop): Piece[] {
  const c = stone(p);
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
  return [{ mat: 'stone', geo: merged(parts) }];
}

/** A terraced temple ziggurat: battered stone tiers with corner buttresses, parapet lips, a central ceremonial stairway with flanking balustrades, and a framed portal shrine at its mouth. */
export function ziggurat(p: Prop): Piece[] {
  const c = stone(p);
  const [w, d, h] = [p.w, p.d, p.h];
  const n = 4;
  const sh = h / n;
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const k0 = 1 - i * 0.2;
    const k1 = k0 - 0.055; // authentic battered inward slope on every terrace
    const y0 = i * sh;
    parts.push(frustum4(w * k0, d * k0, w * k1, d * k1, sh, y0, scaleRgb(c, 0.78 + 0.07 * i)));
    // Projecting parapet lip at the top edge of each tier
    parts.push(tileUv(box(w * 2 * (k1 + 0.025), sh * 0.14, d * 2 * (k1 + 0.025), 0, y0 + sh - sh * 0.05, 0, scaleRgb(c, 0.9 + 0.06 * i), 2), w * 2, 0.5));
    // Rhythmic stone buttress pilasters along each tier's flanks
    const ribs = 4 - Math.floor(i / 2);
    for (let r = 0; r < ribs; r++) {
      const u = ((r + 0.5) / ribs - 0.5) * 1.5;
      for (const s of [-1, 1]) {
        parts.push(tileUv(box(w * 0.09, sh * 0.92, d * 0.07, u * w * k1, y0 + sh * 0.46, s * d * k1, scaleRgb(c, 0.72 + 0.06 * i)), 0.6, sh));
        parts.push(tileUv(box(w * 0.07, sh * 0.92, d * 0.09, s * w * k1, y0 + sh * 0.46, u * d * k1, scaleRgb(c, 0.72 + 0.06 * i)), 0.6, sh));
      }
    }
  }
  // Summit sanctum parapet & altar plinth on the top terrace
  const topK = 1 - (n - 1) * 0.2 - 0.055;
  for (const s of [-1, 1]) parts.push(tileUv(box(w * topK * 0.32, sh * 0.34, d * topK * 1.2, s * w * topK * 0.68, h + sh * 0.17, 0, scaleRgb(c, 1.02)), 1, sh));
  parts.push(tileUv(box(w * topK * 1.1, sh * 0.22, d * topK * 0.7, 0, h + sh * 0.11, -d * topK * 0.15, scaleRgb(c, 0.96)), 1, sh));
  // Central ceremonial stairway climbing the +z face from ground to the 3rd tier
  const stairW = w * 0.34;
  const stairSteps = 8;
  const stairH = sh * 2.55;
  const zStart = d * 1.06;
  const zEnd = d * (1 - 2.55 * 0.2) + 0.1;
  for (let s = 0; s < stairSteps; s++) {
    const t = (s + 0.5) / stairSteps;
    const sy = t * stairH;
    const sz = zStart + (zEnd - zStart) * t;
    parts.push(tileUv(box(stairW, sy, (zStart - zEnd) / stairSteps + 0.14, 0, sy / 2, sz, scaleRgb(c, 0.86 + 0.06 * (s % 2))), stairW, sy));
  }
  // Stepped balustrade cheeks framing the stairway
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const t = (k + 0.5) / 3;
      const cy = t * stairH + sh * 0.28;
      parts.push(tileUv(box(w * 0.09, cy, (zStart - zEnd) / 3 + 0.12, side * (stairW / 2 + w * 0.045), cy / 2, zStart + (zEnd - zStart) * t, scaleRgb(c, 0.94)), 0.5, cy));
    }
  }
  // Framed portal doorway cut into the lower terrace on the -z entrance: jambs, lintel, cornice, and recessed dark sanctum
  const portH = sh * 1.25;
  const portW = w * 0.42;
  const portZ = -d * 0.98;
  for (const s of [-1, 1]) parts.push(tileUv(box(w * 0.12, portH, d * 0.18, s * (portW / 2 + w * 0.06), portH / 2, portZ, scaleRgb(c, 0.92)), 0.6, portH));
  parts.push(tileUv(box(portW + w * 0.32, sh * 0.24, d * 0.24, 0, portH + sh * 0.12, portZ - 0.02, scaleRgb(c, 1.02)), portW, 0.4));
  const mouth = box(portW, portH, 0.16, 0, portH / 2, portZ + 0.02, scaleRgb(BASE.charcoal, 0.32));
  return [{ mat: 'stone', geo: stainBelow(merged(parts), sh * 0.7, sh * 0.6, scaleRgb(c, 0.55)) }, { mat: 'trim', geo: mouth }];
}

/** Pushes the colours of a geometry's points below `y` toward `c`, by how far below it they are, over `fade` metres. */
function stainBelow(g: THREE.BufferGeometry, y: number, fade: number, c: Rgb): THREE.BufferGeometry {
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
  return [{ mat: 'stone', geo: merged([body, ...lumps]).rotateZ(tilt) }, { mat: 'glow', geo: merged(glyph).rotateZ(tilt) }];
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
  const c = stone(p);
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
  const weatheredStone = topCoat(stainBelow(merged(stoneParts), h * 0.28, h * 0.26, scaleRgb(c, 0.48)), scaleRgb(c, 1.12), 0.25);

  return [
    { mat: 'stone', geo: tilt(weatheredStone) },
    { mat: 'glow', geo: tilt(merged(sigil)), light: p.set?.lit, at: [0, p.h * 1.5, 0] },
  ];
}
