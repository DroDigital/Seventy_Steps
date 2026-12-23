/**
 * The monuments' towers and what crowns them (world/monumentKit.ts stands them; render/setShapes.ts holds them with the built pieces): a
 * column in four orders, a belfry (capped, steepled, or embattled under a beacon), a lighthouse with its lamp room, a drum, a dome
 * (plain, slit for a telescope, onion, or open at its eye), a cap of any sides, a stack of blocks each turned on the last, and a
 * five-pointed shaft. In the piece's own frame, feet at the origin, `p.w` its half breadth, `p.h` its height. Render only: geometry.
 */

import * as THREE from 'three';
import type { Prop } from '../world/props';
import { fireBasket } from './fireBodies';
import { bowlFire } from './fireSpot';
import { lampPieces } from './hangLamp';
import { lensLamp } from './lampForms';
import { box, tint } from './meshKit';
import { scaleRgb } from './palette';
import type { Piece, PropMat } from './propShapes';
import { block, body, cone, DARK, drum, gather, glowOf, IRON, lightAt, prism, rnd, stone, stuffOf, WARM } from './workKit';

type Groups = Partial<Record<PropMat, THREE.BufferGeometry[]>>;

/** A column: `v` 0 classical (a base, a tapering shaft, a capital), 1 a square pier, 2 a swelling shaft under a bell, 3 broken off. */
export function workColumn(p: Prop): Piece[] {
  const [r, H, v] = [p.w, p.h, p.set?.v ?? 0];
  const c = stone(p);
  if (v === 1) return gather({ [stuffOf(p)]: [block(r * 2.3, H * 0.06, r * 2.3, 0, H * 0.03, 0, stone(p, 0.78)), block(r * 1.8, H * 0.86, r * 1.8, 0, H * 0.49, 0, body(p)), block(r * 2.3, H * 0.08, r * 2.3, 0, H * 0.96, 0, stone(p, 1.1))] });
  const parts = [block(r * 2.5, H * 0.04, r * 2.5, 0, H * 0.02, 0, stone(p, 0.78)), drum(r * 1.15, r * 1.05, H * 0.04, 20, H * 0.04, stone(p, 0.9))];
  if (v === 3) {
    const h = H * (0.5 + 0.4 * rnd(p.seed, 1));
    parts.push(drum(r, r * 0.9, h, 20, H * 0.08, c), drum(r * 0.9, r * 0.5, 0.4, 5, H * 0.08 + h, stone(p, 0.85), rnd(p.seed, 2) * 3)); // its break
    return gather({ stone: parts });
  }
  if (v === 2) parts.push(drum(r * 0.86, r, H * 0.3, 20, H * 0.08, c), drum(r, r * 0.74, H * 0.46, 20, H * 0.38, c), drum(r * 0.74, r * 1.25, H * 0.1, 20, H * 0.84, stone(p, 1.06)), block(r * 2.4, H * 0.06, r * 2.4, 0, H * 0.97, 0, stone(p, 1.12)));
  else parts.push(drum(r, r * 0.82, H * 0.8, 20, H * 0.08, c), drum(r * 0.82, r * 1.12, H * 0.06, 20, H * 0.88, stone(p, 1.06)), block(r * 2.5, H * 0.06, r * 2.5, 0, H * 0.97, 0, stone(p, 1.12)));
  return gather({ stone: parts });
}

/**
 * A belfry: a square shaft in courses with slits, an open stage of four piers where the bell hangs, and its crown: `v` 0 a pyramid,
 * 1 a steeple's needle over a lantern stage, 2 a parapet and a beacon fire (when lit). A glow in the bell stage where its place has one.
 */
export function workBelfry(p: Prop): Piece[] {
  const [W, H, v] = [p.w * 2, p.h, p.set?.v ?? 0];
  const [shaft, stage] = v === 1 ? [H * 0.42, H * 0.12] : v === 2 ? [H * 0.74, H * 0.16] : [H * 0.6, H * 0.16];
  const g: Groups = { stone: [] };
  const main = (g[stuffOf(p)] ??= []);
  const extra: Piece[] = [];
  g.stone!.push(block(W * 1.14, Math.min(1.4, H * 0.06), W * 1.14, 0, Math.min(0.7, H * 0.03), 0, stone(p, 0.74)));
  main.push(block(W, shaft - 0.27, W, 0, 0.03 + (shaft - 0.27) / 2, 0, body(p))); // (2026-12-22: from within its plinth to within its topmost string course)
  for (const t of [0.34, 0.68, 1]) g.stone!.push(block(W * 1.06, 0.26, W * 1.06, 0, shaft * t - 0.13, 0, stone(p, 1.1)));
  for (const t of [0.22, 0.52, 0.84]) for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) g.stone!.push(box(sx ? 0.1 : 0.42, Math.min(2.2, shaft * 0.14), sz ? 0.1 : 0.42, sx * (W / 2 + 0.01), shaft * t, sz * (W / 2 + 0.01), DARK));
  const pier = W * 0.2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) main.push(block(pier, stage, pier, sx * (W / 2 - pier / 2), shaft + stage / 2, sz * (W / 2 - pier / 2), body(p, 0.95)));
  g.stone!.push(block(W * 1.08, 0.3, W * 1.08, 0, shaft + stage + 0.15, 0, stone(p, 1.1)));
  if (p.set?.glow) {
    g.glow = [box(W * 0.3, stage, W * 0.3, 0, shaft + stage * 0.5, 0, glowOf(p))]; // (2026-12-22: from its floor to its cap: it hung between them)
    extra.push(lightAt('sigil', 0, shaft + stage * 0.5, 0));
  } else (g.metal ??= []).push(tint(new THREE.CylinderGeometry(W * 0.1, W * 0.24, stage * 0.6, 16).translate(0, shaft + stage * 0.55, 0), [0.42, 0.36, 0.26]), box(W * 0.09, stage * 0.18, W * 0.09, 0, shaft + stage * 0.92, 0, IRON), box(W * 0.3, stage * 0.05, W * 0.12, 0, shaft + stage * 0.87, 0, IRON)); // the bell, and the iron it hangs by
  const top = shaft + stage + 0.3;
  const roof = (g[v === 2 ? 'stone' : 'shingle'] ??= []);
  if (v === 2) {
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 0, 1]) if (sx || sz) roof.push(block(W * 0.24, H - top, W * 0.24, sx * W * 0.42, top + (H - top) / 2, sz * W * 0.42, stone(p, 1.02)));
    if (p.set?.lit) { // a beacon in an iron basket behind its parapet
      const reach = Math.min(0.8, Math.max(0.32, W * 0.14));
      (g.metal ??= []).push(fireBasket(reach, reach * 1.8).translate(0, top + reach * 1.7, 0));
      extra.push({ mat: 'glow', ...bowlFire(p.set.lit, [0, top + reach * 1.7, 0], reach, undefined, H + 0.9) });
    }
  } else if (v === 1) {
    main.push(block(W * 0.74, H * 0.1, W * 0.74, 0, top + H * 0.05, 0, body(p, 0.96))); // the lantern stage
    for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) g.stone!.push(box(sx ? 0.1 : W * 0.24, H * 0.06, sz ? 0.1 : W * 0.24, sx * (W * 0.37 + 0.01), top + H * 0.05, sz * (W * 0.37 + 0.01), DARK));
    roof.push(cone(W * 0.5, H - top - H * 0.1 - 0.5, 8, top + H * 0.1, scaleRgb(WARM, 0.5)));
    g.stone!.push(box(0.12, 1.2, 0.12, 0, H - 0.2, 0, IRON), box(0.7, 0.12, 0.12, 0, H - 0.1, 0, IRON));
  } else roof.push(cone(W * 0.78, H - top, 4, top, scaleRgb(WARM, 0.46), Math.PI / 4));
  return gather(g, extra);
}

/** A lighthouse: a tapering tower banded dark, a gallery, a lamp room and its cap; `v` 1 broken off below the gallery, a light in its cracks. */
export function workLighthouse(p: Prop): Piece[] {
  const [r, H, v] = [p.w, p.h, p.set?.v ?? 0];
  const g: Groups = { stone: [] };
  const main = (g[stuffOf(p)] ??= []);
  const extra: Piece[] = [];
  const top = v === 1 ? H : H * 0.76;
  const at = (t: number): number => r * (1 - 0.4 * t); // its radius at a share of the shaft
  g.stone!.push(drum(r * 1.16, r * 1.08, Math.min(1.6, H * 0.06), 24, 0, stone(p, 0.74)));
  for (let k = 0; k < 4; k++) main.push(drum(at(k / 4), at((k + 1) / 4), top / 4 - (k ? 0 : 0.03), 24, k ? (k * top) / 4 : 0.03, body(p, k % 2 ? 0.62 : 1.02)));
  for (const t of [0.3, 0.62]) g.stone!.push(box(0.5, 1.5, 0.12, 0, top * t, at(t) + 0.02, DARK));
  if (v === 1) {
    for (let i = 0; i < 6; i++) main.push(block(r * 0.5, H * (0.05 + 0.1 * rnd(p.seed, i)), r * 0.3, Math.sin(i * 1.05) * at(1) * 0.8, top + H * 0.03, Math.cos(i * 1.05) * at(1) * 0.8, body(p, 0.8)).rotateY(0));
    if (p.set?.glow) {
      g.glow = [0, 1, 2].map((i) => box(0.08, top * (0.2 + 0.2 * rnd(p.seed, i + 9)), 0.08, Math.sin(i * 2.1 + 0.4) * at(0.5), top * 0.55, Math.cos(i * 2.1 + 0.4) * at(0.5), glowOf(p)));
      extra.push(lightAt('sigil', 0, top * 0.6, at(0.5) + 0.6));
    }
    return gather(g, extra);
  }
  const [gal, lamp] = [at(1) * 1.5, at(1) * 0.74];
  g.stone!.push(drum(at(1), gal, H * 0.03, 24, top, stone(p, 0.9)), drum(gal, gal, 0.2, 24, top + H * 0.03, stone(p, 1.08)));
  const rail = (g.metal ??= []);
  for (let i = 0; i < 12; i++) rail.push(box(0.07, 1, 0.07, Math.sin((i / 12) * 6.283) * gal * 0.95, top + H * 0.03 + 0.7, Math.cos((i / 12) * 6.283) * gal * 0.95, IRON));
  rail.push(tint(new THREE.TorusGeometry(gal * 0.95, 0.05, 8, 24).rotateX(Math.PI / 2).translate(0, top + H * 0.03 + 1.2, 0), IRON));
  const [y0, lh] = [top + H * 0.03 + 0.2, H * 0.11];
  if (p.set?.glow) g.glow = [tint(new THREE.CylinderGeometry(lamp, lamp, lh, 16).translate(0, y0 + lh / 2, 0), glowOf(p))]; // (a light of no lamp's)
  else g.glassware = [tint(new THREE.CylinderGeometry(lamp, lamp, lh, 16, 1, true).translate(0, y0 + lh / 2, 0), [0.88, 0.86, 0.78])]; // (2026-12-23: panes, and its lamp seen in them; it was one drum of light)
  for (let i = 0; i < 8; i++) rail.push(box(0.09, lh, 0.09, Math.sin(((i + 0.5) / 8) * 6.283) * lamp * 1.02, y0 + lh / 2, Math.cos(((i + 0.5) / 8) * 6.283) * lamp * 1.02, IRON));
  if (p.set?.glow) extra.push(lightAt('sigil', 0, y0 + lh / 2, 0));
  else extra.push(...lampPieces(lensLamp(lh / 1.95), [0, y0, 0], undefined, { halo: 3.4, haloGain: 0.9 }));
  rail.push(cone(lamp * 1.25, H - y0 - lh - 0.4, 16, y0 + lh, scaleRgb(IRON, 1.2)), box(0.1, 0.8, 0.1, 0, H - 0.3, 0, IRON));
  return gather(g, extra);
}

/** A drum: `v` its sides (32 unless told), a plinth at its foot and a cornice at its head, slits of light about it where its place glows. */
export function workDrum(p: Prop): Piece[] {
  const [r, H, n] = [p.w, p.h, p.set?.v || 32];
  const turn = n === 4 ? Math.PI / 4 : 0;
  const g: Groups = { stone: [drum(r * 1.07, r * 1.04, Math.min(1, H * 0.1), n, 0, stone(p, 0.74), turn), drum(r * 1.05, r * 1.05, 0.3, n, H - 0.3, stone(p, 1.1), turn)] };
  (g[stuffOf(p)] ??= []).push(drum(r, r, H - 0.3, n, 0.03, body(p), turn)); // (2026-12-22: from within its plinth to within its cornice: its top lay in the cornice's, and its foot in the plinth's)
  if (p.set?.glow) g.glow = Array.from({ length: Math.min(8, n) }, (_, i) => box(0.12, H * 0.3, r * 0.08 + 0.1, 0, H * 0.6, r * 0.97, glowOf(p)).rotateY(((i + 0.5) / Math.min(8, n)) * 6.283)); // (2026-12-22: cut into its face, turned with it: a drum of few sides had them stand off it) // slits of light about it where its place glows (2026-12-14: kept)
  return gather(g);
}

/** A dome: `v` 0 plain on its ring, 1 slit for a telescope, 2 an onion, 3 open at its eye (a light in it). `p.h` its height over its foot. */
export function workDome(p: Prop): Piece[] {
  const [r, H, v] = [p.w, p.h, p.set?.v ?? 0];
  const mat = stuffOf(p, 'metal');
  const c = body(p, 1.2, 'metal');
  const g: Groups = { stone: [drum(r * 1.04, r * 1.04, 0.3, 32, 0, stone(p, 1.08))] };
  const extra: Piece[] = [];
  const shell = (g[mat] ??= []);
  if (v === 2) {
    const pts = [[r * 0.8, 0], [r * 1.05, H * 0.22], [r * 0.95, H * 0.45], [r * 0.5, H * 0.7], [r * 0.14, H * 0.88], [0.02, H]].map(([x, y]) => new THREE.Vector2(x, y));
    shell.push(tint(new THREE.LatheGeometry(pts, 24), c));
  } else shell.push(tint(new THREE.SphereGeometry(r, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, (v === 3 ? H * 0.9 : H) / r, 1).translate(0, 0.2, 0), c));
  for (let i = 0; i < 8; i++) shell.push(box(0.14, 0.14, r * 0.5, 0, 0, 0, scaleRgb(c, 0.7)).translate(0, 0.32, r * 0.78).rotateY((i / 8) * 6.283)); // the ribs' feet
  if (v === 1) {
    g.stone!.push(box(r * 0.22, H * 0.7, r * 1.04, 0, H * 0.5, r * 0.5, DARK)); // the slit, dark
    if (p.set?.glow) g.glow = [box(r * 0.1, H * 0.5, 0.1, 0, H * 0.5, r * 1.02, glowOf(p))];
  }
  if (v === 3) {
    g.glow = [tint(new THREE.CylinderGeometry(r * 0.24, r * 0.3, 0.3, 20).translate(0, H * 0.9 + 0.1, 0), p.set?.glow ? glowOf(p) : WARM)];
    extra.push(lightAt('sigil', 0, H * 0.9 + 1, 0));
  } else if (v !== 1) g.stone!.push(box(0.14, H * 0.16, 0.14, 0, H + H * 0.06, 0, IRON));
  return gather(g, extra);
}

/** A cap: a roof of `v` sides (4 unless told) over its eaves. */
export function workCap(p: Prop): Piece[] {
  const n = p.set?.v || 4;
  const mat = stuffOf(p, 'shingle');
  return gather({ [mat]: [cone(p.w * 1.08, p.h, n, 0, body(p, 0.7, 'shingle'), n === 4 ? Math.PI / 4 : 0)], stone: [box(0.12, p.h * 0.14, 0.12, 0, p.h * 1.04, 0, IRON)] });
}

/** Blocks stacked, each turned on the one below and smaller: a spire of wrong angles, light in the joints where its place glows. */
export function workTwist(p: Prop): Piece[] {
  const [W, H] = [p.w * 2, p.h];
  const n = Math.max(4, Math.round(H / 2.4));
  const parts: THREE.BufferGeometry[] = [];
  const glows: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const k = 1 - 0.68 * (i / (n - 1));
    const lean = (rnd(p.seed, i) - 0.5) * 0.08;
    parts.push(block(W * k, H / n, W * k * (0.8 + 0.2 * rnd(p.seed, i + 5)), 0, 0, 0, stone(p, 0.82 + 0.26 * rnd(p.seed, i + 11))).rotateZ(lean).rotateY(i * 0.26 + rnd(p.seed, i + 3) * 0.2).translate(Math.sin(i * 0.9) * W * 0.04, (i + 0.5) * (H / n), Math.cos(i * 0.7) * W * 0.04));
    if (p.set?.glow && i % 2 === 1) glows.push(box(W * k * 0.86, 0.1, W * k * 0.7, 0, 0, 0, glowOf(p)).rotateY(i * 0.26 + 0.13).translate(0, i * (H / n), 0)); // light in its joints where its place glows (2026-12-14: kept)
  }
  return gather({ stone: parts, ...(glows.length && { glow: glows }) });
}

/** A five-pointed shaft, narrowing as it rises, banded in courses; a star of light on its head where its place glows. */
export function workStar(p: Prop): Piece[] {
  const [r, H] = [p.w, p.h];
  const pts = (k: number): [number, number][] => Array.from({ length: 10 }, (_, i) => [Math.cos((i / 10) * 6.283) * r * k * (i % 2 ? 0.46 : 1), Math.sin((i / 10) * 6.283) * r * k * (i % 2 ? 0.46 : 1)]);
  const parts: THREE.BufferGeometry[] = [];
  const tiers = 4;
  for (let t = 0; t < tiers; t++) parts.push(prism(pts(1 - 0.16 * t), (t * H) / tiers, ((t + 1) * H) / tiers, 0.86, stone(p, 0.84 + 0.1 * (t % 2))));
  parts.push(prism(pts(1.12), 0, Math.min(1.2, H * 0.05), 1, stone(p, 0.72)));
  const g: Groups = { stone: parts };
  if (p.set?.glow) g.glow = [prism(pts(0.3), H, H + 0.3, 1, glowOf(p))];
  return gather(g, p.set?.glow ? [lightAt('sigil', 0, H + 1, 0)] : []);
}
