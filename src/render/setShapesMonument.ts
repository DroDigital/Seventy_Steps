/**
 * The built stepped stone monuments (render/setShapes.ts): the gate pylon with its brazier, the weathered limestone sphinx,
 * and the terraced temple ziggurat. In the piece's own frame, feet at the origin, facing +z. Render only: geometry.
 */

import * as THREE from 'three';
import { createRng } from '../core/rng';
import type { Prop } from '../world/props';
import { bowlFire } from './fireSpot';
import { box, tileUv, tint } from './meshKit';
import { BASE, mixRgb, scaleRgb } from './palette';
import { topCoat } from './propKit';
import type { Piece } from './propShapes';
import { frustum4, mergedStone, stainBelow, stoneTone } from './setShapesStone';

/** A tapered monumental pylon on a stepped plinth with battered courses, corner ribs, carved stone recesses, cavetto cornice, and a carved brazier hearth between curved horns. */
export function pylon(p: Prop): Piece[] {
  const rng = createRng(p.seed * 7919 + 13);
  const c = stoneTone(p);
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
  const body = stainBelow(mergedStone(parts), h * 0.22, h * 0.2, scaleRgb(c, 0.55));
  return [
    { mat: 'stone', geo: body },
    { mat: 'glow', ...bowlFire(p.set?.lit ?? 'fire', [0, top + h * 0.0775 + 0.03, 0], Math.min(w, d) * 0.36, Math.min(2, Math.max(0.6, w / 1.2)), top + h * 0.1 + w * 0.5) }, // (2026-12-22: on its charred bed: its foot was under it)
  ];
}

/** A weathered limestone sphinx on a carved plinth, facing +z: sculpted leonine torso, haunches, curled tail, clawed forepaws, nemes headdress with pleated lappets, and seed-varied facial weathering. */
export function sphinx(p: Prop): Piece[] {
  const rng = createRng(p.seed * 48271 + 7);
  const c = stoneTone(p);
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
  if (rng() > 0.45) {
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
    parts.push(
      frustum4(w * 0.25, w * 0.22, w * 0.16, w * 0.26, H * 0.4, 0, scaleRgb(c, 0.96)).rotateZ(-s * 0.3).translate(s * w * 0.5, headY - H * 0.18, headZ - w * 0.06),
      tileUv(box(w * 0.22, H * 0.32, w * 0.16, 0, 0, 0, scaleRgb(c, 1.02)).rotateX(-0.18).translate(s * w * 0.36, y0 + H * 0.44, headZ + w * 0.18), 0.3, 0.4),
    );
  }
  const stoneGeo = topCoat(stainBelow(mergedStone(parts), plinthH + H * 0.12, H * 0.2, scaleRgb(c, 0.62)), mixRgb(c, BASE.bone, 0.35), 0.35);
  return [{ mat: 'stone', geo: stoneGeo }];
}

/** A terraced temple ziggurat: battered stone tiers with corner buttresses, parapet lips, a central ceremonial stairway with flanking balustrades, and a framed portal shrine at its mouth. */
export function ziggurat(p: Prop): Piece[] {
  const c = stoneTone(p);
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
  return [{ mat: 'stone', geo: stainBelow(mergedStone(parts), sh * 0.7, sh * 0.6, scaleRgb(c, 0.55)) }, { mat: 'trim', geo: mouth }];
}
