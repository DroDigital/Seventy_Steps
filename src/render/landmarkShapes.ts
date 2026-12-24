/**
 * The realms' landmarks (playtest round 12: R'lyeh, Yuggoth and the rest were flat plains of the
 * shared props, with nothing to know them by): R'lyeh's leaning cyclopean spires, Yuggoth's black
 * windowless towers, the Elder Things' star-footed cones, K'n-yan's stepped pyramids, Pnakotus's
 * half-buried basalt blocks and the Beyond's floating globes. Low-poly pieces in the prop's frame
 * (feet at the origin), merged with the chunk's other props (propMeshes.ts). Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Rng } from '../core/rng';
import { blockSlab, CONE_FIN, coneFoot, conePhase } from '../world/landmarkSolids';
import type { Prop } from '../world/props';
import { box, tileUv, tint, worldUv } from './meshKit';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { roughen, topCoat } from './propKit';
import type { Piece } from './propShapes';

const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.some((g) => !g.index) ? parts.map((g) => (g.index ? g.toNonIndexed() : g)) : parts);

/** How broad R'lyeh's spire is drawn against the size its prop gives it, so that its square courses stand within its round collider. */
const FIT_SPIRE = 0.76;

/** A tapered four-sided battered frustum from `y0` to `y0 + h`, bottom half-extents `(w0, d0)`, top `(w1, d1)`. */
function frustum4(w0: number, d0: number, w1: number, d1: number, h: number, y0: number, c: Rgb): THREE.BufferGeometry {
  // 2026-12-12: each face its own (its corners were shared, so a cut block was lit as a round one), and its stone drawn by where the
  // face is (its top and bottom took a cylinder cap's round mapping: the pattern smeared over a pyramid's ledges).
  const g = new THREE.CylinderGeometry(Math.SQRT2, Math.SQRT2, h, 4, Math.max(1, Math.ceil(h / 2))).rotateY(Math.PI / 4).toNonIndexed();
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + h / 2) / Math.max(h, 1e-4);
    pos.setXYZ(i, pos.getX(i) * (w0 + (w1 - w0) * t), pos.getY(i) + y0 + h / 2, pos.getZ(i) * (d0 + (d1 - d0) * t));
  }
  g.computeVertexNormals();
  return tint(worldUv(g, { x: 0, z: 0 }), c);
}

/** R'lyeh: cyclopean battered slabs rising on wrong angles over a heavy footing, each capped with a projecting cornice ledge and topped by a sheared pinnacle. */
function spire(p: Prop, rng: Rng, c: Rgb): Piece[] {
  const tone = scaleRgb(mixRgb(c, BASE.seaGrey, 0.4), 0.72);
  const ooze = mixRgb(tone, [0.12, 0.28, 0.22], 0.5);
  const footH = Math.max(0.55, p.h * 0.1);
  const parts: THREE.BufferGeometry[] = [
    // Heavy basal cyclopean footing slab at y = 0 (cleanly settles on slopes)
    frustum4(p.w * 1.26, p.w * 1.12, p.w * 1.1, p.w * 0.98, footH, 0, ooze), // (2026-12-12: a little broader against its courses, now that the whole is drawn narrower: FIT_SPIRE)
  ];
  const n = 4 + Math.floor(rng() * 2);
  let [y, w, lean, turn] = [footH, p.w * 0.98, 0, rng() * 0.4];
  for (let k = 0; k < n; k++) {
    const h = ((p.h * 0.84) / n) * (1.12 - k * 0.07);
    [lean, turn] = [lean + (rng() - 0.38) * 0.12, turn + (rng() - 0.5) * 0.72];
    const aspect = 0.68 + rng() * 0.24;
    const col = scaleRgb(k === 0 ? ooze : tone, 0.85 + 0.24 * rng());
    const xOff = Math.sin(lean) * y * -0.32;
    const hasLedge = k < n - 1;
    const bodyH = hasLedge ? h * 0.84 : h;
    // Battered monolithic course stacked cleanly below its overhanging cornice ledge (no overlapping faces)
    parts.push(frustum4(w, w * aspect, w * 0.84, w * aspect * 0.84, bodyH, 0, col).rotateY(turn).rotateZ(lean).translate(xOff, y, 0));
    if (hasLedge) {
      parts.push(frustum4(w * 0.84, w * aspect * 0.84, w * 0.96, w * aspect * 0.96, h - bodyH, bodyH, scaleRgb(col, 1.12)).rotateY(turn).rotateZ(lean).translate(xOff, y, 0));
    }
    [y, w] = [y + h, w * (0.76 + rng() * 0.08)];
  }
  // Sheared pinnacle crest stacked cleanly on top
  const capH = p.h * 0.14;
  parts.push(frustum4(w * 0.84, w * 0.66, w * 0.16, w * 0.14, capH, 0, scaleRgb(tone, 1.08)).rotateY(turn).rotateZ(lean * 1.1).translate(Math.sin(lean) * y * -0.32, y, 0));
  // 2026-12-12, the picture within what is solid: its footing's corners stood up to 0.6 of its breadth outside its collider (a cylinder of
  // radius p.w), so its foot was walked through. Drawn 0.76 as broad, the footing's and the first course's corners lie on the collider.
  return [{ mat: 'stone', geo: topCoat(merged(parts).scale(FIT_SPIRE, 1, FIT_SPIRE), mixRgb(tone, [0.18, 0.34, 0.26], 0.4), 0.25) }];
}

/** Yuggoth: a windowless hexagonal basalt tower rising in battered terraced stages, ribbed by six corner buttresses and crowned with a jagged multi-spired pinnacle. */
function tower(p: Prop, rng: Rng, c: Rgb): Piece[] {
  const tone = scaleRgb(mixRgb(c, BASE.charcoal, 0.75), 0.64);
  const parts: THREE.BufferGeometry[] = [
    // Broad battered basal plinth at y = 0
    tint(tileUv(new THREE.CylinderGeometry(p.w * 1.05, p.w * 1.085, Math.max(0.5, p.h * 0.08), 6).translate(0, Math.max(0.25, p.h * 0.04), 0), p.w * 6, 1), scaleRgb(tone, 0.78)),
  ];
  const tiers = 3 + Math.floor(rng() * 2);
  let [y, r] = [Math.max(0.45, p.h * 0.07), p.w];
  for (let k = 0; k < tiers; k++) {
    const h = ((p.h * 0.82) / tiers) * (k === 0 ? 1.24 : 0.92);
    const tierCol = scaleRgb(tone, 0.88 + 0.18 * rng());
    parts.push(tint(tileUv(new THREE.CylinderGeometry(r * 0.84, r, h, 6, Math.max(1, Math.ceil(h / 4))).translate(0, y + h / 2, 0), r * 6, h), tierCol));
    // Six corner buttress ribs climbing each stage
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const ribR = r * 0.92;
      parts.push(tileUv(box(r * 0.16, h * 0.94, r * 0.18, 0, 0, 0, scaleRgb(tierCol, 1.12)).rotateY(a).translate(Math.sin(a) * ribR, y + h * 0.47, Math.cos(a) * ribR), 0.5, h));
    }
    // Overhanging corbelled terrace cornice & parapet crown
    const lipH = Math.min(0.65, h * 0.14);
    parts.push(tint(tileUv(new THREE.CylinderGeometry(r * 1.02, r * 0.86, lipH, 6).translate(0, y + h - lipH * 0.2, 0), r * 6, 0.6), scaleRgb(tone, 1.18)));
    // Corner parapet teeth on lower terraces
    if (k < tiers - 1) {
      for (let s = 0; s < 6; s++) {
        const a = (s / 6) * Math.PI * 2;
        parts.push(tileUv(box(r * 0.18, lipH * 0.9, r * 0.18, 0, 0, 0, scaleRgb(tone, 1.06)).rotateY(a).translate(Math.sin(a) * r * 0.92, y + h + lipH * 0.45, Math.cos(a) * r * 0.92), 0.4, 0.5));
      }
    }
    [y, r] = [y + h, r * 0.72];
  }
  // Central basalt needle crown ringed by three outer prongs
  parts.push(tint(new THREE.ConeGeometry(r * 0.66, p.h * 0.2, 6).translate(0, y + p.h * 0.1, 0), scaleRgb(tone, 1.12)));
  for (let s = 0; s < 3; s++) {
    const a = (s / 3) * Math.PI * 2 + (p.seed % 2 ? Math.PI / 6 : 0);
    parts.push(tint(new THREE.ConeGeometry(r * 0.24, p.h * 0.13, 5).rotateZ(-0.14).rotateY(-a).translate(Math.cos(a) * r * 0.72, y + p.h * 0.06, Math.sin(a) * r * 0.72), scaleRgb(tone, 0.96)));
  }
  return [{ mat: 'stone', geo: merged(parts) }];
}

/** The Elder Things' city: a five-ribbed tapered monolith rising from buttressed star-point plinths, banded by stacked five-sided collars and crowned by a star finial. */
function cone(p: Prop, rng: Rng, c: Rgb): Piece[] {
  const tone = scaleRgb(mixRgb(c, BASE.bone, 0.3), 0.94);
  const foot = coneFoot(p);
  void rng(); // (its phase was drawn here; it is the prop's own now, so the world's solid fins stand where the drawn ones do)
  const phase = conePhase(p);
  const parts: THREE.BufferGeometry[] = [
    // Five-sided basal drum at y = 0
    tint(tileUv(new THREE.CylinderGeometry(p.w * 1.0, p.w * 1.05, foot, 5).rotateY(phase).translate(0, foot / 2, 0), p.w * 6, foot), scaleRgb(tone, 0.8)), // (2026-12-12: within its collider, p.w + 5 cm; at 1.24 of it, most of a metre of its foot was walked through)
  ];
  // Three stacked tapered pentagonal shaft stages separated cleanly by projecting five-sided collars (zero overlapping faces)
  const shaftTotal = p.h * 0.8;
  const collarH = Math.max(0.26, p.h * 0.038);
  const segH = (shaftTotal - collarH * 2) / 3;
  const radii: [number, number][] = [
    [p.w * 0.98, p.w * 0.74],
    [p.w * 0.74, p.w * 0.48],
    [p.w * 0.48, p.w * 0.22],
  ];
  let curY = foot;
  for (let s = 0; s < 3; s++) {
    const [r0, r1] = radii[s]!;
    parts.push(tint(tileUv(new THREE.CylinderGeometry(r1, r0, segH, 20, Math.max(1, Math.ceil(segH / 3))).rotateY(phase).translate(0, curY + segH / 2, 0), p.w * 5, segH), scaleRgb(tone, 0.94 + 0.05 * s)));
    curY += segH;
    if (s < 2) {
      parts.push(tint(tileUv(new THREE.CylinderGeometry(r1 * 1.18, r1 * 1.26, collarH, 5).rotateY(phase).translate(0, curY + collarH / 2, 0), p.w * 5, collarH), scaleRgb(tone, 1.12)));
      curY += collarH;
    }
  }
  // Five buttressed star-point foot fins anchored cleanly at y = 0, extending outward beyond the drum
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + phase;
    const fin = frustum4(p.w * CONE_FIN.wide, p.w * CONE_FIN.deep, p.w * 0.2, p.w * 0.42, foot - 0.04, 0, scaleRgb(tone, 0.86)).translate(0, 0, p.w * CONE_FIN.out).rotateY(a);
    parts.push(fin);
    // (the fin's head a little under the drum's: 2026-12-22, they lay in one plane) Lower buttress spur sitting cleanly on the foot fin, stepping inward cleanly clear of the shaft
    const spurH = segH * 0.78;
    const spur = frustum4(p.w * 0.22, p.w * 0.36, p.w * 0.12, p.w * 0.16, spurH + 0.06, foot - 0.06, scaleRgb(tone, 0.92)).translate(0, 0, p.w * 1.02).rotateY(a);
    parts.push(spur);
  }
  // Five-pointed carved star finial crowning the apex
  parts.push(tint(new THREE.ConeGeometry(p.w * 0.34, p.h * 0.16, 5).rotateY(phase).translate(0, curY + p.h * 0.08, 0), scaleRgb(tone, 1.16)));
  return [{ mat: 'stone', geo: merged(parts) }];
}

/** K'n-yan: a battered stepped pyramid with overhanging cornice rims, an ascending ceremonial stairway, and a pillared summit shrine. */
function pyramid(p: Prop, rng: Rng, c: Rgb): Piece[] {
  const tone = scaleRgb(mixRgb(c, [0.55, 0.6, 0.72], 0.35), 0.86);
  const steps = 5;
  const sh = p.h / (steps + 1);
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < steps; k++) {
    const s0 = 1 - k / (steps + 1.2);
    const s1 = s0 - 0.05;
    const y0 = k * sh;
    const bodyH = sh * 0.84;
    // Battered tier body stacked cleanly beneath its overhanging coping cornice (zero overlapping faces)
    parts.push(frustum4(p.w * s0, p.d * s0, p.w * s1, p.d * s1, bodyH, y0, scaleRgb(tone, 0.8 + 0.05 * k)));
    parts.push(frustum4(p.w * s1, p.d * s1, p.w * (s1 + 0.03), p.d * (s1 + 0.03), sh - bodyH, y0 + bodyH, scaleRgb(tone, 0.95 + 0.04 * k)));
  }
  // Ceremonial ascending staircase projecting cleanly forward from the +z face, flanked by stepped cheeks
  const stairW = p.w * 0.36;
  const cheekW = p.w * 0.11;
  for (let k = 0; k < steps - 1; k++) {
    const s0 = 1 - k / (steps + 1.2);
    const y0 = k * sh;
    const frontZ = p.d * s0 + Math.max(0.28, p.d * 0.08);
    const depth = Math.max(0.32, (p.d / (steps + 1.2)) * 0.95);
    parts.push(tileUv(box(stairW, sh * 0.92, depth, 0, y0 + sh * 0.46, frontZ + depth * 0.35, scaleRgb(tone, 0.94 + 0.05 * (k % 2))), stairW, sh));
    for (const s of [-1, 1]) {
      parts.push(tileUv(box(cheekW, sh * 1.12, depth * 1.06, s * (stairW / 2 + cheekW / 2), y0 + sh * 0.56, frontZ + depth * 0.35, scaleRgb(tone, 1.04)), cheekW, sh));
    }
  }
  // Pillared summit shrine stacked cleanly on top: four corner piers, overhanging cornice roof, and stepped crown
  const top = sh * steps;
  const sw = p.w * 0.28;
  const sd = p.d * 0.28;
  const pierH = sh * 0.78;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push(tileUv(box(sw * 0.36, pierH, sd * 0.36, sx * sw * 0.82, top + pierH / 2, sz * sd * 0.82, scaleRgb(tone, 1.08 + 0.06 * rng())), 0.5, pierH));
  }
  parts.push(
    tileUv(box(sw * 0.85, pierH, sd * 0.85, 0, top + pierH / 2, 0, scaleRgb(BASE.charcoal, 0.52)), sw, pierH), // recessed dark sanctum core (> 16 cm clear of piers)
    tileUv(box(sw * 2.25, sh * 0.22, sd * 2.25, 0, top + pierH + sh * 0.11, 0, scaleRgb(tone, 1.16)), sw * 2, 0.4),
    frustum4(sw * 0.9, sd * 0.9, sw * 0.58, sd * 0.58, sh * 0.22, top + pierH + sh * 0.22, scaleRgb(tone, 1.04)),
  );
  return [{ mat: 'stone', geo: merged(parts) }];
}

/** Pnakotus: a cyclopean Great-Race basalt monolith block on a stepped plinth with an overhanging frieze cornice, sheared upper course, and tumbled stone rubble beside it. */
function block(p: Prop, rng: Rng, c: Rgb): Piece[] {
  const tone = scaleRgb(mixRgb(c, BASE.charcoal, 0.55), 0.82);
  const tiltZ = (rng() - 0.5) * 0.1;
  const tiltX = (rng() - 0.5) * 0.06;
  const plinthH = Math.max(0.45, p.h * 0.16);
  const parts: THREE.BufferGeometry[] = [
    // Level half-buried basal plinth at y = 0 so propSettle drops it cleanly on slopes
    frustum4(p.w * 1.06, p.d * 1.06, p.w * 1.03, p.d * 1.03, plinthH, 0, scaleRgb(tone, 0.72)), // (2026-12-12: a step past its collider and no more; it stood 16% of its breadth outside it)
  ];
  // Main battered monolith stacked cleanly end-to-end above the plinth: shaft -> projecting frieze cornice -> sheared top block
  const shaftH = p.h * 0.58;
  const friezeH = p.h * 0.11;
  const topH = p.h * 0.2;
  const mainParts: THREE.BufferGeometry[] = [
    frustum4(p.w * 0.96, p.d * 0.96, p.w * 0.86, p.d * 0.86, shaftH, 0, tone),
    frustum4(p.w * 0.86, p.d * 0.86, p.w * 0.98, p.d * 0.98, friezeH, shaftH, scaleRgb(tone, 1.12)),
    frustum4(p.w * 0.64, p.d * 0.66, p.w * 0.46, p.d * 0.48, topH, shaftH + friezeH, scaleRgb(tone, 1.02)).rotateY(0.16 * (p.seed % 2 ? 1 : -1)),
  ];
  const blockStack = merged(mainParts).rotateZ(tiltZ).rotateX(tiltX).translate(0, plinthH, 0);
  parts.push(blockStack);
  // Fallen companion cyclopean slab and scattered rubble blocks standing clear on the ground
  const slab = blockSlab(p);
  const smallH = slab.h;
  parts.push(
    frustum4(slab.hx, slab.hz, p.w * 0.44, p.d * 0.42, smallH, 0, scaleRgb(tone, 0.9)).rotateY(slab.turn).translate(slab.x, 0, slab.z),
  );
  void rng(); // (the slab's turn was drawn here; it is the prop's own now: world/landmarkSolids.ts)
  for (let k = 0; k < 2; k++) {
    const a = (k + 0.7) * 2.5 + rng() * 0.4;
    const sz = Math.min(p.w, p.d) * (0.28 + 0.12 * rng());
    const rubble = roughen(new THREE.IcosahedronGeometry(sz, 0).scale(1.3, 0.55, 0.95), 0.15, p.seed + k * 11);
    parts.push(tint(rubble.rotateY(a).translate(Math.cos(a) * p.w * 1.65, sz * 0.34, Math.sin(a) * p.d * 1.65), scaleRgb(tone, 0.78 + 0.15 * k)));
  }
  return [{ mat: 'stone', geo: topCoat(merged(parts), mixRgb(tone, BASE.bone, 0.28), 0.25) }];
}

/** The Beyond: an eldritch obsidian-and-bronze armillary sphere hanging in the air, enclosing a muted faceted luminous core well clear of its tilted rings. */
function globe(p: Prop, rng: Rng): Piece[] {
  const r = p.w;
  const y = p.h;
  const hue = rng() < 0.7 ? ANOMALY.purple : ANOMALY.magenta;
  const coreCol = scaleRgb(mixRgb(hue, BASE.charcoal, 0.34), 0.84);
  const shardCol = scaleRgb(mixRgb(hue, BASE.bone, 0.14), 0.88);
  const darkMetal = scaleRgb(mixRgb(BASE.charcoal, BASE.seaGrey, 0.48), 1.95);
  const bronze = scaleRgb([0.74, 0.62, 0.44], 1.12);
  const t1 = 0.35 + rng() * 0.6;
  const t2 = 0.5 + rng() * 0.7;
  const yaw = rng() * Math.PI;

  // Two interlocking tilted armillary stone/metal rings framing the orb (gap > 0.34 * r from core -> zero depth fights)
  const ring1 = tint(new THREE.TorusGeometry(r * 1.06, Math.max(0.08, r * 0.085), 8, 32).rotateX(t1).rotateY(yaw).translate(0, y, 0), darkMetal);
  const ring2 = tint(new THREE.TorusGeometry(r * 0.84, Math.max(0.07, r * 0.07), 8, 28).rotateZ(t2).rotateX(-t1 * 0.8).rotateY(yaw + 1.1).translate(0, y, 0), bronze);
  const cageParts: THREE.BufferGeometry[] = [ring1, ring2];
  // Cardinal carved stone bosses on the outer ring
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const boss = tint(new THREE.OctahedronGeometry(Math.max(0.11, r * 0.13), 0), bronze)
      .translate(Math.cos(a) * r * 1.06, Math.sin(a) * r * 1.06, 0)
      .rotateX(t1)
      .rotateY(yaw)
      .translate(0, y, 0);
    cageParts.push(boss);
  }
  // Polar obsidian spire finials anchored to the outer ring's vertical axis
  for (const s of [-1, 1]) {
    cageParts.push(tint(new THREE.ConeGeometry(Math.max(0.09, r * 0.13), r * 0.42, 5).rotateX(s < 0 ? Math.PI : 0).translate(0, y + s * r * 1.24, 0), darkMetal));
  }
  // Recessed luminous faceted core + tiny orbiting crystalline satellites (much less flat neon mass than a full-radius glowing ball)
  const core = tint(new THREE.IcosahedronGeometry(r * 0.42, 1).translate(0, y, 0), coreCol);
  const glowParts: THREE.BufferGeometry[] = [core];
  for (let k = 0; k < 2; k++) {
    const a = yaw + k * Math.PI + 0.7;
    glowParts.push(tint(new THREE.OctahedronGeometry(Math.max(0.07, r * 0.1), 0).translate(Math.cos(a) * r * 1.38, y + (k ? 0.25 : -0.25) * r, Math.sin(a) * r * 1.38), shardCol));
  }
  return [
    { mat: 'stone', geo: merged(cageParts) },
    { mat: 'glow', geo: merged(glowParts) },
  ];
}

export function landmarkPieces(p: Prop, rng: Rng, c: Rgb): Piece[] {
  switch (p.kind) {
    case 'spire':
      return spire(p, rng, c);
    case 'tower':
      return tower(p, rng, c);
    case 'cone':
      return cone(p, rng, c);
    case 'pyramid':
      return pyramid(p, rng, c);
    case 'block':
      return block(p, rng, c);
    case 'globe':
      return globe(p, rng);
    default:
      return [];
  }
}
