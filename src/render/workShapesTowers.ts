/**
 * The monuments' towers and what crowns them (world/monumentKit.ts stands them; render/setShapes.ts holds them with the built pieces): a
 * column in four orders, a belfry (capped, steepled, or embattled under a beacon), a lighthouse with its lamp room, a drum, a dome
 * (plain, slit for a telescope, onion, or open at its eye), a cap of any sides, a stack of blocks each turned on the last, and a
 * five-pointed shaft. In the piece's own frame, feet at the origin, `p.w` its half breadth, `p.h` its height. Render only: geometry.
 * Dressed from render/workMasonry.ts (2026-12-25): fluted shafts under leaves, tiled roofs, framed openings, a bell that is a bell.
 */

import * as THREE from 'three';
import type { Prop } from '../world/props';
import { fireBasket } from './fireBodies';
import { bowlFire } from './fireSpot';
import { lampPieces } from './hangLamp';
import { lensLamp } from './lampForms';
import { insideOut, tint } from './meshKit';
import { scaleRgb, type Rgb } from './palette';
import type { Piece } from './propShapes';
import { bx, k, lathe, placed, ring, shaken, sheet, sp, tube, type G } from './scenes/kit';
import { block, body, DARK, drum, glowOf, IRON, lightAt, prism, rnd, stone, stuffOf, TIMBER, WARM } from './workKit';
import { archOutline, crisp, dentils, finial, finished, fluted, framed, leaves, madeOf, pierced, planOf, straps, tiers, wound, type Groups } from './workMasonry';

const TAU = Math.PI * 2;
const BRONZE: Rgb = [0.42, 0.36, 0.26];
const FACES = [0, 1, 2, 3].map((i) => (i * Math.PI) / 2);
/** Copies about the upright, `n` of them from `turn`; each is made on the front (+z). */
const about = (n: number, make: (i: number) => G[], turn = 0): G[] => Array.from({ length: n }, (_, i) => make(i).map((g) => g.rotateY(turn + (i / n) * TAU))).flat();

/** A square post of beams, sheets or panelled stone. */
function squarePier(p: Prop): Piece[] {
  const [r, H, kind] = [p.w, p.h, madeOf(p)];
  const g: Groups = { stone: [], metal: [] };
  const main = (g[stuffOf(p)] ??= []);
  const [foot, head, w] = [H * 0.06, H * 0.08, r * 1.8];
  const [y0, y1] = [foot, H - head];
  if (kind === 'wood') {
    g.stone!.push(block(r * 2.2, foot, r * 2.2, 0, foot / 2, 0, stone(p, 0.8)), bx(r * 2, foot * 0.3, r * 2, 0, foot * 1.06, 0, stone(p, 0.95)));
    main.push(block(w, y1 - y0, w * 0.86, 0, (y0 + y1) / 2, 0, body(p, 0.95)), block(w * 0.86, y1 - y0 - 0.02, w, 0, (y0 + y1) / 2, 0, body(p, 0.88))); // its arrises taken off
    main.push(block(r * 2.3, head * 0.55, r * 2.3, 0, H - head * 0.28, 0, body(p, 1.1)), block(r * 2, head * 0.5, r * 2, 0, H - head * 0.78, 0, body(p, 0.9)));
    for (const a of FACES) main.push(placed(bx(w * 0.4, r * 1.5, w * 0.34, 0, 0, 0, body(p, 1.02)), Math.sin(a) * r * 0.9, H - head - r * 0.6, Math.cos(a) * r * 0.9, a, -0.32)); // the braces under its head
    g.metal!.push(...straps(w, w, [y0 + (y1 - y0) * 0.12, y0 + (y1 - y0) * 0.62]));
    for (let i = 0; i < 4; i++) main.push(placed(bx(0.022, (y1 - y0) * (0.2 + 0.3 * rnd(p.seed, i)), 0.02, 0, 0, 0, body(p, 0.3)), (rnd(p.seed, i + 4) - 0.5) * w * 0.6, y0 + (y1 - y0) * (0.35 + 0.3 * rnd(p.seed, i + 8)), (i % 2 ? 1 : -1) * w * 0.5, 0, 0, 0.02)); // the shakes in it
    return finished(p, g);
  }
  if (kind === 'metal') {
    const leg = w * 0.24;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) main.push(bx(leg, H, leg, sx * (w - leg) * 0.5, H / 2, sz * (w - leg) * 0.5, body(p, 0.95, 'metal')));
    const bays = Math.max(2, Math.round(H / (w * 1.1)));
    for (const a of FACES) for (let i = 0; i < bays; i++) { // laced with flats, crosswise
      const [lo, hi] = [(i * H) / bays, ((i + 1) * H) / bays];
      for (const s of [-1, 1]) main.push(tube([s * (w * 0.5 - leg * 0.5), lo + 0.04, w * 0.46], [-s * (w * 0.5 - leg * 0.5), hi - 0.04, w * 0.46], w * 0.045, body(p, 0.75, 'metal'), 4).rotateY(a));
    }
    main.push(block(r * 2.3, foot, r * 2.3, 0, foot / 2, 0, body(p, 0.8, 'metal')), block(r * 2.3, head * 0.6, r * 2.3, 0, H - head * 0.3, 0, body(p, 1.1, 'metal')));
    return finished(p, g);
  }
  g.stone!.push(block(r * 2.34, foot * 0.62, r * 2.34, 0, foot * 0.31, 0, stone(p, 0.76)), block(r * 2.12, foot * 0.5, r * 2.12, 0, foot * 0.8, 0, stone(p, 0.9)));
  main.push(block(w, y1 - y0, w, 0, (y0 + y1) / 2, 0, body(p)));
  const panels = Math.max(1, Math.round((y1 - y0) / (w * 2.6)));
  for (const a of FACES) for (let i = 0; i < panels; i++) { // each face in sunk panels: the stiles and rails stand out about them
    const [lo, hi] = [y0 + ((i + 0.06) * (y1 - y0)) / panels, y0 + ((i + 0.94) * (y1 - y0)) / panels];
    for (const s of [-1, 1]) g.stone!.push(bx(w * 0.16, hi - lo, 0.09, s * w * 0.42, (lo + hi) / 2, w / 2 + 0.01, stone(p, 1.08)).rotateY(a));
    for (const y of [lo, hi]) g.stone!.push(bx(w * 1.02, w * 0.14, 0.1, 0, y, w / 2 + 0.012, stone(p, 1.14)).rotateY(a));
  }
  g.stone!.push(block(r * 1.96, head * 0.3, r * 1.96, 0, H - head * 0.85, 0, stone(p, 0.94)), block(r * 2.14, head * 0.34, r * 2.14, 0, H - head * 0.55, 0, stone(p, 1.05)), block(r * 2.36, head * 0.42, r * 2.36, 0, H - head * 0.21, 0, stone(p, 1.18)));
  return finished(p, g);
}

/** A column: `v` 0 classical (its base in rolls, a fluted shaft, a capital of leaves), 1 a square pier, 2 a swelling shaft under a bell, 3 broken off. */
export function workColumn(p: Prop): Piece[] {
  const [r, H, v] = [p.w, p.h, p.set?.v ?? 0];
  if (v === 1) return squarePier(p);
  const c = stone(p);
  const foot = Math.min(H * 0.08, r * 0.9);
  const out = Math.min(r, 1.6); // (how far its base stands out goes by its breadth, but no farther than its collider can answer for: a giant's is eight-sided, not square)
  const parts: G[] = [r > 1.6 ? crisp(drum(r + out * 0.26, r + out * 0.26, foot * 0.42, 8, 0, stone(p, 0.78), Math.PI / 8)) : block(r * 2.5, foot * 0.42, r * 2.5, 0, foot * 0.21, 0, stone(p, 0.78))];
  parts.push(lathe([[r + out * 0.2, foot * 0.4], [r + out * 0.24, foot * 0.5], [r + out * 0.18, foot * 0.62], [r + out * 0.05, foot * 0.68], [r + out * 0.02, foot * 0.8], [r + out * 0.12, foot * 0.88], [r + out * 0.12, foot * 0.98], [r, foot * 1.06], [r * 0.5, foot * 1.07]], 0, 0, 0, stone(p, 0.94), 24)); // two rolls and the hollow between, closed about the shaft
  if (v === 3) {
    const h = H * (0.5 + 0.4 * rnd(p.seed, 1));
    parts.push(fluted(r, r * 0.9, foot, h, 14, c, { broken: 0.16 }));
    parts.push(placed(shaken(bx(r * 1.3, r * 0.6, r * 1.2, 0, 0, 0, stone(p, 0.86)), r * 0.14, p.seed), 0, foot + h * 0.86, 0, rnd(p.seed, 2) * 3, 0.12, 0.1)); // its broken heart
    for (let i = 0; i < 3; i++) parts.push(placed(shaken(bx(r * 0.6, r * 0.4, r * 0.5, 0, 0, 0, stone(p, 0.9)), r * 0.08, i), Math.sin(i * 2.3 + p.seed) * r * 1.3, r * 0.16, Math.cos(i * 2.3 + p.seed) * r * 1.3, i, 0.3, 0.2));
    return finished(p, { stone: parts });
  }
  const cap = Math.min(H * 0.16, r * 2.4);
  const top = H - cap;
  if (v === 2) {
    const shaft: [number, number][] = [[0, 0.86], [0.12, 0.93], [0.34, 1], [0.6, 0.97], [0.85, 0.84], [1, 0.74]].map(([t, w]) => [r * w!, foot + (top - foot) * t!]);
    parts.push(wound(lathe(shaft, 0, 0, 0, c, 24), r));
    for (const t of [0.16, 0.2, 0.7, 0.74, 0.96]) parts.push(ring(r * (t < 0.3 ? 0.95 : t < 0.8 ? 0.93 : 0.78), r * 0.05, 0, foot + (top - foot) * t, 0, stone(p, 1.14), 'y', 24)); // bound with cords
    parts.push(...about(8, () => [placed(bx(r * 0.24, (top - foot) * 0.12, 0.06, 0, 0, 0, stone(p, 1.08)), 0, foot + (top - foot) * 0.09, r * 0.9)])); // the sheath about its foot
    parts.push(lathe([[r * 0.5, top - 0.02], [r * 0.76, top], [r * 0.8, top + cap * 0.2], [r * 1.02, top + cap * 0.5], [r * 1.25, top + cap * 0.74], [r * 1.2, top + cap * 0.8]], 0, 0, 0, stone(p, 1.02), 24));
    parts.push(...leaves(10, r * 0.78, top, cap * 0.74, stone(p, 1.12), { out: 0.5 }), ...leaves(10, r * 0.74, top, cap * 0.46, stone(p, 1.22), { out: 0.3, turn: Math.PI / 10 }));
    parts.push(block(r * 1.6, cap * 0.14, r * 1.6, 0, H - cap * 0.17, 0, stone(p, 1)), block(r * 2.4, cap * 0.12, r * 2.4, 0, H - cap * 0.06, 0, stone(p, 1.16)));
    return finished(p, { stone: parts });
  }
  const neck = r * 0.84;
  parts.push(fluted(r, neck, foot * 1.02, top - foot, 14, c), ring(neck * 1.04, r * 0.07, 0, top, 0, stone(p, 1.16), 'y', 24));
  parts.push(lathe([[neck * 0.96, top], [neck, top + cap * 0.4], [neck * 1.12, top + cap * 0.62], [r * 1.16, top + cap * 0.78]], 0, 0, 0, stone(p, 0.9), 20)); // the bell its leaves stand against
  parts.push(...leaves(8, neck, top + cap * 0.03, cap * 0.46, stone(p, 1.12), { out: 0.42 }), ...leaves(8, neck * 1.02, top + cap * 0.06, cap * 0.7, stone(p, 1.02), { out: 0.36, turn: Math.PI / 8 }));
  for (const a of FACES) for (const s of [-1, 1]) parts.push(ring(r * 0.17, r * 0.07, s * r * 0.84, top + cap * 0.72, r * 0.98, stone(p, 1.2), 'z', 12).rotateY(a)); // the volutes at its corners
  parts.push(block(r * 2.3, cap * 0.1, r * 2.3, 0, H - cap * 0.16, 0, stone(p, 1.06)), block(r * 2.5, cap * 0.11, r * 2.5, 0, H - cap * 0.055, 0, stone(p, 1.18)));
  return finished(p, { stone: parts });
}

/** A bell of bronze hung at (0, y, 0) from its yoke: its shoulder, its waist, the bow of its lip with a line about it, and its clapper. */
const hungBell = (r: number, h: number, y: number, span: number): Groups => ({
  metal: [
    lathe([[r * 0.94, 0], [r, 0.02], [r * 0.97, h * 0.07], [r * 0.8, h * 0.24], [r * 0.64, h * 0.5], [r * 0.56, h * 0.76], [r * 0.46, h * 0.88], [r * 0.2, h * 0.96], [0.02, h * 0.98]], 0, y - h, 0, BRONZE, 24),
    insideOut(lathe([[r * 0.92, 0.01], [r * 0.6, h * 0.5], [r * 0.4, h * 0.88], [0.02, h * 0.92]], 0, y - h, 0, k(BRONZE, 0.3), 24)),
    ring(r * 0.93, r * 0.03, 0, y - h * 0.87, 0, k(BRONZE, 1.4), 'y', 24), ring(r * 0.6, r * 0.025, 0, y - h * 0.3, 0, k(BRONZE, 1.4), 'y', 24),
    tube([0, y - h * 0.2, 0], [0, y - h * 1.02, 0], r * 0.04, IRON, 5), sp(r * 0.13, 0, y - h * 1.02, 0, IRON),
    bx(r * 0.5, h * 0.1, r * 0.14, 0, y + h * 0.02, 0, IRON),
  ],
  wood: [bx(span, h * 0.16, r * 0.34, 0, y + h * 0.13, 0, TIMBER), bx(span * 0.6, h * 0.1, r * 0.26, 0, y + h * 0.25, 0, k(TIMBER, 0.85))],
});

/** A slit in a tower's face, in its frame, on the front (+z) at `z`: dark, or lit from within. */
function slit(p: Prop, y: number, w: number, h: number, z: number, glass: Rgb | null): { stone: G[]; glow: G[] } {
  const hole = archOutline(0, y - h / 2, y + h / 2 - w, w, 1.5, 4);
  const pane = pierced(hole, [], 0.04, glass ?? DARK).translate(0, 0, z - 0.005);
  const about = [...framed(hole, 0.1, w * 0.5, stone(p, 1.14)).map((g) => g.translate(0, 0, z + 0.05)), bx(w * 3.4, w * 0.4, 0.26, 0, y - h / 2 - w * 0.24, z + 0.06, stone(p, 1.2))];
  return { stone: glass ? about : [...about, pane], glow: glass ? [pane] : [] };
}

/**
 * A belfry: a square shaft in courses with slits, an open stage of arches where the bell hangs, and its crown: `v` 0 a pyramid between
 * pinnacles, 1 a steeple's needle over a lantern stage, 2 a parapet and a beacon fire (when lit). A glow in the bell stage where its place has one.
 */
export function workBelfry(p: Prop): Piece[] {
  const [W, H, v] = [p.w * 2, p.h, p.set?.v ?? 0];
  const [shaft, stage] = v === 1 ? [H * 0.42, H * 0.12] : v === 2 ? [H * 0.74, H * 0.16] : [H * 0.6, H * 0.16];
  const g: Groups = { stone: [], metal: [], wood: [], glow: [] };
  const main = (g[stuffOf(p)] ??= []);
  const st = g.stone!;
  const extra: Piece[] = [];
  const base = Math.min(1.4, H * 0.06);
  st.push(block(W * 1.14, base * 0.6, W * 1.14, 0, base * 0.3, 0, stone(p, 0.74)), block(W * 1.09, base * 0.44, W * 1.09, 0, base * 0.8, 0, stone(p, 0.86)));
  main.push(block(W, shaft - 0.27, W, 0, 0.03 + (shaft - 0.27) / 2, 0, body(p))); // (2026-12-22: from within its plinth to within its topmost string course)
  for (const t of [0.34, 0.68, 1]) st.push(block(W * 1.06, 0.16, W * 1.06, 0, shaft * t - 0.08, 0, stone(p, 1.16)), block(W * 1.035, 0.14, W * 1.035, 0, shaft * t - 0.22, 0, stone(p, 0.98)));
  const rows = Math.max(4, Math.round((shaft - base) / 0.62));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < rows; i++) { // its corners in dressed stone, long and short
    const [lx, lz] = i % 2 ? [0.3, 0.19] : [0.19, 0.3];
    const y = base + ((i + 0.5) * (shaft - base)) / rows;
    if ([0.34, 0.68, 1].some((t) => Math.abs(y - shaft * t + 0.14) < 0.34)) continue;
    st.push(bx(W * lx, (shaft - base) / rows - 0.04, W * lz, sx * W * (0.515 - lx / 2), y, sz * W * (0.515 - lz / 2), stone(p, 1.02 + 0.18 * rnd(p.seed, i + 60 + sx))));
  }
  const lit = rnd(p.seed, 77) < 0.7 ? 0 : -1;
  FACES.forEach((a, f) => {
    for (const [i, t] of [0.2, 0.52, 0.85].entries()) {
      const glass = f === lit && i === 2 && !p.set?.glow;
      const s = slit(p, shaft * t, 0.2, Math.min(2.1, shaft * 0.14), W / 2, glass ? WARM : null);
      st.push(...s.stone.map((x) => x.rotateY(a)));
      g.glow!.push(...s.glow.map((x) => x.rotateY(a)));
      if (glass) extra.push({ mat: 'glow', light: 'window', at: [Math.sin(a) * (W / 2 + 0.6), shaft * t, Math.cos(a) * (W / 2 + 0.6)], glass: [Math.sin(a) * (W / 2 + 0.03), shaft * t, Math.cos(a) * (W / 2 + 0.03)] });
    }
  });
  const [thick, half] = [W * 0.13, W * 0.3];
  const spring = Math.max(shaft + stage * 0.3, shaft + stage * 0.84 - half * 1.2);
  const rise = Math.min(1.3, (shaft + stage * 0.86 - spring) / half);
  for (const a of FACES) { // the bell's stage: an arch in each face, louvred at its foot
    const hole = archOutline(0, shaft + stage * 0.1, spring, half, Math.max(0.5, rise), 5);
    main.push(pierced([[-W / 2 + thick * 0.02, shaft], [W / 2 - thick * 0.02, shaft], [W / 2 - thick * 0.02, shaft + stage], [-W / 2 + thick * 0.02, shaft + stage]], [hole], thick, body(p, 0.95)).translate(0, 0, W / 2 - thick / 2).rotateY(a));
    st.push(...framed(hole, thick * 0.9, 0.2, stone(p, 1.15)).map((x) => x.translate(0, 0, W / 2 - thick / 2 + 0.03).rotateY(a)));
    for (let i = 0; i < 3; i++) g.wood!.push(placed(bx(half * 1.9, 0.05, 0.26, 0, 0, 0, k(TIMBER, 0.9)), 0, shaft + stage * (0.16 + i * 0.09), W / 2 - thick / 2, 0, 0.6).rotateY(a));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) st.push(bx(W * 0.13, stage - 0.02, W * 0.13, sx * W * 0.455, shaft + stage / 2, sz * W * 0.455, stone(p, 1.04)));
  st.push(block(W * 0.9, 0.12, W * 0.9, 0, shaft + 0.02, 0, stone(p, 0.5))); // its floor
  const cor = shaft + stage;
  for (const a of FACES.slice(0, 2)) st.push(...dentils(W * 1.02, cor + 0.02, W * 1.0, stone(p, 0.96), { every: Math.max(0.3, W * 0.09), h: 0.18, d: 0.09 }).map((x) => x.rotateY(a)));
  st.push(block(W * 1.08, 0.16, W * 1.08, 0, cor + 0.16, 0, stone(p, 1.06)), block(W * 1.14, 0.12, W * 1.14, 0, cor + 0.27, 0, stone(p, 1.2)));
  if (p.set?.glow) {
    const [y, r] = [shaft + stage * 0.52, W * 0.13];
    g.glow!.push(tint(new THREE.IcosahedronGeometry(r, 1).scale(1, 1.5, 1).translate(0, y, 0), glowOf(p)), ring(r * 1.7, 0.03, 0, y, 0, glowOf(p), 'y', 28), ring(r * 1.9, 0.025, 0, y, 0, scaleRgb(glowOf(p), 0.7), 'x', 28)); // (2026-12-22: it hung between its floor and its cap: held now in a stem of iron)
    g.metal!.push(tube([0, shaft, 0], [0, y - r * 1.4, 0], 0.05, IRON, 6), tube([0, y + r * 1.4, 0], [0, cor + 0.1, 0], 0.05, IRON, 6), ...[-1, 1].map((s) => tube([s * r * 1.7, y, 0], [0, cor + 0.1, 0], 0.03, IRON, 5)));
    extra.push(lightAt('sigil', 0, y, 0));
  } else {
    const b = hungBell(W * 0.23, Math.min(stage * 0.62, W * 0.5), shaft + stage * 0.84, W * 0.8);
    g.metal!.push(...b.metal!);
    g.wood!.push(...b.wood!);
  }
  const top = shaft + stage + 0.32;
  if (v === 2) crownBeacon(p, st, g, extra, W, H, top);
  else if (v === 1) crownSteeple(p, main, st, g, W, H, top);
  else {
    const roof = (g.shingle ??= []);
    roof.push(...tiers(p, planOf(4, W * 0.76, Math.PI / 4), H - top, { y: top, flare: 0.09 }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const [x, z] = [sx * W * 0.47, sz * W * 0.47];
      st.push(bx(W * 0.13, W * 0.24, W * 0.13, x, top + W * 0.12, z, stone(p, 1.05)), tint(crisp(new THREE.ConeGeometry(W * 0.105, W * 0.34, 4)).rotateY(Math.PI / 4).translate(x, top + W * 0.4, z), stone(p, 0.94)), sp(W * 0.03, x, top + W * 0.58, z, stone(p, 1.16))); // the pinnacles
    }
    g.metal!.push(...finial(0, H - 0.1, 0, Math.min(1.3, W * 0.34)));
  }
  return finished(p, g, extra);
}

/** A parapet on corbels, its merlons capped, and a beacon in an iron basket behind it where it is lit. */
function crownBeacon(p: Prop, st: G[], g: Groups, extra: Piece[], W: number, H: number, top: number): void {
  st.push(block(W * 1.1, (H - top) * 0.36, W * 1.1, 0, top + (H - top) * 0.18, 0, stone(p, 0.92)));
  for (const a of FACES) {
    for (const x of [-0.42, -0.14, 0.14, 0.42]) st.push(bx(W * 0.09, W * 0.12, W * 0.08, x * W, top - W * 0.09, W * 0.54, stone(p, 1.05)).rotateY(a));
    for (const x of [-0.46, 0, 0.46]) if (x < 0.4) st.push(block(W * 0.24, (H - top) * 0.62, W * 0.16, x * W, top + (H - top) * 0.66, W * 0.47, stone(p, 1.02)).rotateY(a), bx(W * 0.27, 0.1, W * 0.2, x * W, H, W * 0.47, stone(p, 1.18)).rotateY(a));
  }
  if (!p.set?.lit) return;
  const reach = Math.min(0.8, Math.max(0.32, W * 0.14));
  g.metal!.push(fireBasket(reach, reach * 1.8).translate(0, top + reach * 1.7, 0));
  extra.push({ mat: 'glow', ...bowlFire(p.set.lit, [0, top + reach * 1.7, 0], reach, undefined, H + 0.9) });
}

/** An eight-sided lantern stage with an arch in each side, and a needle of slates over it, ribbed at its edges, small gables low about it. */
function crownSteeple(p: Prop, main: G[], st: G[], g: Groups, W: number, H: number, top: number): void {
  const [r, tall] = [W * 0.43, H * 0.1];
  const flat = r * Math.cos(Math.PI / 8);
  main.push(drum(r, r, tall, 8, top - 0.02, body(p, 0.96), Math.PI / 8));
  st.push(drum(r * 1.1, r * 1.05, 0.2, 8, top, stone(p, 1.05), Math.PI / 8), drum(r * 1.05, r * 1.16, 0.24, 8, top + tall - 0.16, stone(p, 1.16), Math.PI / 8));
  st.push(...about(8, () => slit(p, top + tall * 0.5, r * 0.16, tall * 0.56, flat, null).stone));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) st.push(tint(crisp(new THREE.ConeGeometry(W * 0.1, tall * 1.1, 4)).rotateY(Math.PI / 4).translate(sx * W * 0.46, top + tall * 0.55, sz * W * 0.46), stone(p, 0.98)), bx(W * 0.13, 0.2, W * 0.13, sx * W * 0.46, top + 0.08, sz * W * 0.46, stone(p, 1.1)));
  const [y, rise] = [top + tall, H - top - tall];
  const plan = planOf(8, r * 1.14, Math.PI / 8);
  (g.shingle ??= []).push(...tiers(p, plan, rise, { y, flare: 0.12, rows: Math.round(rise / 0.6) }));
  for (const [x, z] of plan) st.push(tube([x * 1.02, y + 0.1, z * 1.02], [0, H - 0.05, 0], 0.075, stone(p, 0.86), 5, 0.03));
  for (const a of FACES) { // the little gables low on it
    const at = r * 0.86;
    st.push(pierced([[-r * 0.22, 0], [r * 0.22, 0], [r * 0.22, r * 0.4], [0, r * 0.8], [-r * 0.22, r * 0.4]], [archOutline(0, r * 0.1, r * 0.34, r * 0.1, 1.4, 3)], 0.14, stone(p, 1.05)).translate(0, y + rise * 0.05, at + 0.1).rotateY(a), pierced([[-r * 0.2, 0], [r * 0.2, 0], [r * 0.2, r * 0.38], [0, r * 0.74], [-r * 0.2, r * 0.38]], [], r * 0.34, k(DARK, 0.8)).translate(0, y + rise * 0.05, at - r * 0.14).rotateY(a));
  }
  g.metal!.push(...finial(0, H - 0.1, 0, 1.1), bx(0.62, 0.09, 0.09, 0, H + 0.62, 0, IRON));
}

/** A lighthouse: a tapering tower banded dark, its door and stair windows, a gallery on brackets, a lamp room and its cap; `v` 1 broken off below the gallery, a light in its cracks. */
export function workLighthouse(p: Prop): Piece[] {
  const [r, H, v] = [p.w, p.h, p.set?.v ?? 0];
  const g: Groups = { stone: [], metal: [], glow: [] };
  const main = (g[stuffOf(p)] ??= []);
  const st = g.stone!;
  const extra: Piece[] = [];
  const top = v === 1 ? H : H * 0.76;
  const at = (t: number): number => r * (0.62 + 0.38 * (1 - t) ** 1.5); // its radius at a share of the shaft: it sweeps in from a broad foot
  const foot = Math.min(1.6, H * 0.06);
  st.push(drum(r * 1.16, r * 1.13, foot * 0.7, 32, 0, stone(p, 0.74)), drum(r * 1.11, r * 1.05, foot * 0.4, 32, foot * 0.66, stone(p, 0.88)));
  const rows = Math.max(8, Math.round(top / 0.8));
  const jag = (u: number): number => (v === 1 ? 1 - 0.13 * (0.5 + 0.5 * Math.sin(u * TAU + p.seed)) - 0.06 * Math.abs(Math.sin(u * TAU * 3.5 + p.seed)) - 0.03 * rnd(p.seed, Math.round(u * 32) % 32) : 1);
  main.push(wound(sheet(32, rows, (u, q) => body(p, (Math.floor(q * 3.999) % 2 ? 0.6 : 1.04) * (0.9 + 0.16 * rnd(p.seed, Math.round(q * rows) * 5 + (Math.round(u * 32) % 32) * 11))), (u, q) => [Math.sin(u * TAU) * at(q), 0.03 + q * top * jag(u), Math.cos(u * TAU) * at(q)]), r * 0.8));
  for (const t of [0.25, 0.5, 0.75]) st.push(ring(at(t) + 0.02, 0.09, 0, top * t, 0, stone(p, 1.12), 'y', 32));
  const door = archOutline(0, foot, foot + 1.7, 0.55, 1, 5);
  st.push(...framed(door, 0.3, 0.24, stone(p, 1.16)).map((x) => x.translate(0, 0, at(0.06) + 0.04)), pierced(door, [], 0.1, k(TIMBER, 0.62)).translate(0, 0, at(0.05)), bx(1.6, foot, 1, 0, foot / 2, r * 1.2, stone(p, 0.92)), bx(1.9, foot * 0.5, 1.4, 0, foot * 0.25, r * 1.2, stone(p, 0.84)));
  for (const [i, t] of [0.3, 0.46, 0.64].entries()) { // the stair's windows, winding up it
    const glass = i === 1 && !p.set?.glow && v !== 1;
    const s = slit(p, top * t, 0.24, 1.3, at(t) + 0.03, glass ? WARM : null);
    const a = i * 1.1;
    st.push(...s.stone.map((x) => x.rotateY(a)));
    g.glow!.push(...s.glow.map((x) => x.rotateY(a)));
    if (glass) extra.push({ mat: 'glow', light: 'window', at: [Math.sin(a) * (at(t) + 0.7), top * t, Math.cos(a) * (at(t) + 0.7)], glass: [Math.sin(a) * (at(t) + 0.06), top * t, Math.cos(a) * (at(t) + 0.06)] });
  }
  if (v === 1) {
    main.push(tint(new THREE.CircleGeometry(at(0.8), 24).rotateX(-Math.PI / 2).translate(0, top * 0.77, 0), k(DARK, 0.7)));
    for (let i = 0; i < 7; i++) st.push(placed(shaken(bx(r * 0.4, r * 0.24, r * 0.28, 0, 0, 0, stone(p, 0.95)), r * 0.03, i), Math.sin(i * 0.9 + p.seed) * at(1) * 0.92, top * jag((i * 0.9 + p.seed) / TAU) - 0.02, Math.cos(i * 0.9 + p.seed) * at(1) * 0.92, i * 0.9 + p.seed, 0.15, 0.1));
    if (p.set?.glow) {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { // the light in its cracks: each runs up crooked
        const [t0, a] = [0.34 + 0.1 * i + j * 0.055, i * 2.1 + 0.4 + 0.12 * Math.sin(j * 2.2 + i)];
        const b = i * 2.1 + 0.4 + 0.12 * Math.sin((j + 1) * 2.2 + i);
        const q = (t: number, w: number): [number, number, number] => [Math.sin(w) * at(t) * 1.004, top * t, Math.cos(w) * at(t) * 1.004];
        g.glow!.push(tube(q(t0, a), q(t0 + 0.055, b), 0.05 * (1 - j * 0.13), glowOf(p), 5));
      }
      extra.push(lightAt('sigil', 0, top * 0.6, at(0.5) + 0.6));
    }
    return finished(p, g, extra);
  }
  const [gal, lamp, deck] = [at(1) * 1.5, at(1) * 0.74, top + H * 0.03];
  st.push(...about(12, () => [placed(bx(0.2, H * 0.032, (gal - at(1)) * 0.9, 0, 0, 0, stone(p, 1.02)), 0, top + H * 0.012, at(1) + (gal - at(1)) * 0.42), placed(bx(0.17, H * 0.03, (gal - at(1)) * 0.5, 0, 0, 0, stone(p, 0.9)), 0, top - H * 0.012, at(1) + (gal - at(1)) * 0.2)])); // the brackets
  st.push(drum(gal, gal, 0.2, 32, deck, stone(p, 1.08)), ring(gal, 0.09, 0, deck + 0.1, 0, stone(p, 1.2), 'y', 32), drum(at(1), at(1), H * 0.03 + 0.02, 32, top - 0.02, stone(p, 0.94)));
  const rail = g.metal!;
  rail.push(...about(20, () => [bx(0.045, 1, 0.045, 0, deck + 0.7, gal * 0.95, IRON)]), ...[0.45, 0.85, 1.2].map((y) => ring(gal * 0.95, 0.035, 0, deck + y, 0, IRON, 'y', 40)));
  const [y0, lh] = [deck + 0.2, H * 0.11];
  if (p.set?.glow) g.glow!.push(tint(new THREE.CylinderGeometry(lamp, lamp, lh, 16).translate(0, y0 + lh / 2, 0), glowOf(p))); // (a light of no lamp's)
  else g.glassware = [tint(new THREE.CylinderGeometry(lamp, lamp, lh, 16, 1, true).translate(0, y0 + lh / 2, 0), [0.88, 0.86, 0.78])]; // (2026-12-23: panes, and its lamp seen in them; it was one drum of light)
  const chord = 2 * lamp * 1.02 * Math.sin(Math.PI / 8);
  rail.push(...about(8, () => [bx(0.08, lh, 0.08, 0, y0 + lh / 2, lamp * 1.03, IRON)]), ...about(8, () => [1, -1].map((s) => placed(bx(0.035, Math.hypot(lh, chord), 0.035, 0, 0, 0, IRON), 0, y0 + lh / 2, lamp * 0.99, 0, 0, s * Math.atan2(chord, lh))), Math.PI / 8)); // the astragals
  rail.push(ring(lamp * 1.04, 0.07, 0, y0 + 0.05, 0, IRON, 'y', 24), ring(lamp * 1.08, 0.09, 0, y0 + lh, 0, k(IRON, 1.2), 'y', 24));
  if (p.set?.glow) extra.push(lightAt('sigil', 0, y0 + lh / 2, 0));
  else extra.push(...lampPieces(lensLamp(lh / 1.95), [0, y0, 0], undefined, { halo: 3.4, haloGain: 0.9 }));
  const cap = H - y0 - lh - 0.4;
  rail.push(lathe([[lamp * 1.28, 0], [lamp * 1.2, cap * 0.1], [lamp * 0.92, cap * 0.42], [lamp * 0.5, cap * 0.72], [lamp * 0.24, cap * 0.86], [lamp * 0.2, cap]], 0, y0 + lh, 0, k(IRON, 1.25), 24), sp(lamp * 0.27, 0, y0 + lh + cap + lamp * 0.1, 0, k(IRON, 1.5)));
  rail.push(...about(8, () => [tube([0, y0 + lh + cap * 0.1, lamp * 1.21], [0, y0 + lh + cap * 0.72, lamp * 0.52], 0.045, k(IRON, 0.8), 4)]), ...finial(0, y0 + lh + cap + lamp * 0.3, 0, 0.9), bx(0.9, 0.05, 0.05, 0, y0 + lh + cap + lamp * 0.3 + 0.62, 0, IRON));
  return finished(p, g, extra);
}

/** A drum: `v` its sides (32 unless told), its foot moulded and a cornice at its head, pilasters or dressed corners up it, slits of light about it where its place glows. */
export function workDrum(p: Prop): Piece[] {
  const [r, H, n, kind] = [p.w, p.h, p.set?.v || 32, madeOf(p)];
  const turn = n === 4 ? Math.PI / 4 : 0;
  const cut = (...of: Parameters<typeof drum>): G => (n > 14 ? drum(...of) : crisp(drum(...of))); // (sides that are flat are shaded flat)
  const foot = Math.min(1, H * 0.1);
  const head = Math.min(0.42, H * 0.12);
  const g: Groups = { stone: [], metal: [], wood: [] };
  const st = g.stone!;
  const main = (g[stuffOf(p)] ??= []);
  st.push(cut(r * 1.07, r * 1.06, foot * 0.62, n, 0, stone(p, 0.74), turn), cut(r * 1.045, r * 1.02, foot * 0.42, n, foot * 0.6, stone(p, 0.88), turn));
  st.push(cut(r * 1.02, r * 1.045, head * 0.4, n, H - head, stone(p, 0.96), turn), cut(r * 1.06, r * 1.06, head * 0.6 + 0.001, n, H - head * 0.6, stone(p, 1.14), turn));
  const shaft = cut(r, r, H - 0.03 - Math.min(0.27, head * 0.7), n, 0.03, body(p), turn);
  main.push(n > 14 ? wound(shaft, r) : shaft); // (2026-12-22: from within its plinth to within its cornice)
  const flat = n > 14 ? r : r * Math.cos(Math.PI / n);
  const [y0, y1] = [foot * 1.02, H - head];
  const mid = turn + Math.PI / n; // the middle of its first side
  if (H > 1.6) {
    if (kind === 'wood') {
      const m = Math.max(n, Math.round((TAU * r) / 0.3));
      if (n > 14) main.push(...about(m, (i) => [bx((TAU * r) / m - 0.02, y1 - y0, 0.05, 0, (y0 + y1) / 2, r + 0.012, body(p, 0.74 + 0.42 * rnd(p.seed, i), 'wood'))]));
      else for (let f = 0; f < n; f++) {
        const wide = 2 * r * Math.sin(Math.PI / n);
        const q = Math.max(2, Math.round(wide / 0.28));
        for (let i = 0; i < q; i++) main.push(bx(wide / q - 0.02, y1 - y0, 0.05, ((i + 0.5) / q - 0.5) * wide, (y0 + y1) / 2, flat + 0.012, body(p, 0.72 + 0.44 * rnd(p.seed, f * 9 + i), 'wood')).rotateY(mid + (f / n) * TAU));
      }
      for (const t of [0.2, 0.8]) g.metal!.push(tint(new THREE.CylinderGeometry(r + 0.06, r + 0.06, 0.12, n, 1, true).rotateY(turn).translate(0, y0 + (y1 - y0) * t, 0), IRON));
    } else if (kind === 'metal') {
      for (const t of [0.02, 0.34, 0.66, 0.98]) main.push(cut(r * 1.012 + 0.02, r * 1.012 + 0.02, 0.14, n, y0 + (y1 - y0) * t - 0.07, body(p, 0.8, 'metal'), turn));
      main.push(...about(n > 14 ? 16 : n, () => [bx(0.1, y1 - y0, 0.08, 0, (y0 + y1) / 2, r, body(p, 0.78, 'metal'))], turn));
    } else {
      const courses = Math.max(1, Math.round((y1 - y0) / 0.62));
      const wide = n > 14 ? 0.62 : Math.min(0.62, r * 0.4);
      for (let i = 0; i < courses; i++) { // its corners (or eight pilasters about a round one), stone on stone, long and short
        const [y, w] = [y0 + ((i + 0.5) * (y1 - y0)) / courses, wide * (i % 2 ? 1 : 0.72)];
        st.push(...about(n > 14 ? 8 : n, (j) => [bx(w, (y1 - y0) / courses - 0.03, n > 14 ? 0.2 : w * 0.8, 0, y, n > 14 ? r : r - w * 0.36, stone(p, 1.0 + 0.2 * rnd(p.seed, i * 7 + j)))], n > 14 ? 0 : turn));
      }
      const blocks = Math.max(n > 14 ? 28 : n * 3, Math.round((TAU * r) / 0.55));
      if (n > 14) st.push(...about(blocks, () => [bx(((TAU * r) / blocks) * 0.5, 0.18, 0.24, 0, y1 - 0.06, r + 0.02, stone(p, 0.98))]));
      else for (let f = 0; f < n; f++) st.push(...dentils(2 * r * Math.sin(Math.PI / n) * 0.94, y1 - 0.06, 0.02, stone(p, 0.98), { every: 0.5, h: 0.18, d: 0.12 }).map((x) => x.translate(0, 0, flat).rotateY(mid + (f / n) * TAU)));
      if (H > 5) st.push(cut(r * 1.025 + 0.1, r * 1.025 + 0.1, 0.18, n, y0 + (y1 - y0) * 0.6, stone(p, 1.12), turn));
      const stones = Math.round(r * H * 0.5); // stones of its courses standing proud, by chance
      for (let i = 0; i < stones; i++) {
        const f = Math.floor(rnd(p.seed, i * 3 + 400) * n);
        const reach = n > 14 ? 0 : (rnd(p.seed, i * 3 + 402) - 0.5) * 2 * r * Math.sin(Math.PI / n) * 0.5;
        st.push(bx(0.5 + 0.3 * rnd(p.seed, i), 0.34, 0.1, reach, y0 + 0.3 + rnd(p.seed, i * 3 + 401) * Math.max(0, y1 - y0 - 0.8), flat + (i % 11) * 0.0061, stone(p, 0.84 + 0.3 * rnd(p.seed, i + 9))).rotateY(n > 14 ? rnd(p.seed, i * 3 + 400) * TAU : mid + (f / n) * TAU));
      }
    }
  }
  if (p.set?.glow) { // slits of light about it where its place glows (2026-12-14: kept), each proud of its frame, so that it shows from the side
    const m = Math.min(8, n);
    const w = Math.max(0.1, Math.min(0.16, r * 0.05));
    const from = n > 14 ? Math.PI / 8 : n > 8 ? turn + TAU / n / 2 : mid;
    const out = n > 14 ? r * Math.cos(Math.PI / 32) : flat;
    g.glow = about(m, () => [bx(w, H * 0.3, 0.16, 0, H * 0.6, out + 0.09, glowOf(p))], from);
    st.push(...about(m, () => [-1, 1].map((s) => bx(0.12, H * 0.3 + 0.24, 0.16, s * (w / 2 + 0.07), H * 0.6, out + 0.01, stone(p, 1.16))), from), ...about(m, () => [-1, 1].map((s) => bx(w + 0.42, 0.14, 0.24, 0, H * 0.6 + s * (H * 0.15 + 0.1), out + 0.02, stone(p, 1.22))), from));
  }
  return finished(p, g);
}

/** The meridians of a dome of radius `r` and rise `h` from `y`: `n` ribs, from its foot to `end` of the way over. */
const ribs = (n: number, r: number, h: number, y: number, w: number, c: Rgb, end = 1, turn = 0): G[] => about(n, () => Array.from({ length: 7 }, (_, i) => {
  const [a, b] = [(i / 7) * end * (Math.PI / 2), ((i + 1) / 7) * end * (Math.PI / 2)];
  return tube([0, y + Math.sin(a) * h, Math.cos(a) * r], [0, y + Math.sin(b) * h, Math.cos(b) * r], w, c, 5);
}), turn);

/** A dome: `v` 0 plain on its ring, 1 slit for a telescope, 2 an onion, 3 open at its eye (a light in it). `p.h` its height over its foot. */
export function workDome(p: Prop): Piece[] {
  const [r, H, v] = [p.w, p.h, p.set?.v ?? 0];
  const mat = stuffOf(p, 'metal');
  const c = body(p, 1.2, 'metal');
  const g: Groups = { stone: [], metal: [] };
  const st = g.stone!;
  const extra: Piece[] = [];
  const shell = (g[mat] ??= []);
  st.push(drum(r * 1.02, r * 1.04, 0.16, 32, 0, stone(p, 1), 0), drum(r * 1.06, r * 1.06, 0.14, 32, 0.16, stone(p, 1.16)));
  const m = Math.max(16, Math.round((TAU * r) / 0.6));
  st.push(...about(m, () => [bx(((TAU * r) / m) * 0.5, 0.16, 0.16, 0, 0.06, r * 1.03, stone(p, 0.92))]));
  const tone = (u: number, q: number): Rgb => scaleRgb(c, (0.84 + 0.26 * rnd(p.seed, Math.floor(u * 23.99) * 7 + Math.floor(q * 9.99) * 31)) * (0.86 + 0.2 * q));
  if (v === 2) { // the onion: gores that swell between their seams
    const line = new THREE.CatmullRomCurve3([[0.8, 0], [0.97, 0.1], [1.06, 0.24], [0.96, 0.44], [0.6, 0.64], [0.28, 0.79], [0.11, 0.9], [0.02, 1]].map(([x, y]) => new THREE.Vector3(x! * r, y! * H, 0)));
    const gores = 16;
    shell.push(wound(sheet(gores * 4, 26, (u, q) => scaleRgb(c, (Math.round(u * gores * 4) % 4 ? 1.05 : 0.6) * (0.92 + 0.14 * rnd(p.seed, Math.round(q * 26)))), (u, q) => {
      const at = line.getPoint(q);
      const w = at.x * (0.955 + 0.075 * Math.sin(Math.PI * ((u * gores) % 1)));
      return [Math.sin(u * TAU) * w, at.y, Math.cos(u * TAU) * w];
    }), r * 0.8));
    g.metal!.push(ring(r * 0.16, r * 0.03, 0, H * 0.88, 0, k(BRONZE, 1.5), 'y', 16), ...finial(0, H - 0.05, 0, Math.max(0.9, H * 0.24), k(BRONZE, 1.6)));
    return finished(p, g, extra, { foot: 1 });
  }
  const rise = v === 3 ? H * 0.9 : H;
  const gap = v === 1 ? 0.17 : 0;
  const end = v === 3 ? 0.86 : 1;
  const over = (u: number, q: number, s: number): [number, number, number] => {
    const [a, b] = [gap + u * (TAU - gap * 2), q * end * (Math.PI / 2)];
    return [Math.sin(a) * Math.cos(b) * r * s, 0.2 + Math.sin(b) * rise * s, Math.cos(a) * Math.cos(b) * r * s];
  };
  shell.push(wound(sheet(48, 14, tone, (u, q) => over(u, Math.min(q, 0.998), 1)), r * 0.8));
  for (const t of [0.18, 0.36, 0.54, 0.72]) { // the laps of its plates
    const [y, w] = [0.2 + Math.sin((t * Math.PI) / 2) * rise, Math.cos((t * Math.PI) / 2) * r];
    shell.push(ring(w + 0.01, 0.045, 0, y, 0, scaleRgb(c, 0.72), 'y', 40, TAU - gap * 2).rotateY(v === 1 ? gap - Math.PI / 2 + Math.PI : 0));
  }
  shell.push(...ribs(12, r + 0.02, rise + 0.02, 0.2, 0.07, scaleRgb(c, 0.74), v === 3 ? 0.84 : 0.97, Math.PI / 12));
  if (v === 1) {
    const inner = sheet(32, 10, k(DARK, 0.6), (u, q) => over(u, Math.min(q, 0.998), 0.975));
    st.push(insideOut(inner), drum(r * 0.97, r * 0.97, 0.1, 24, 0.18, k(DARK, 0.9)));
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { // the rails its shutter runs on
      const [a, b] = [(i / 8) * (Math.PI / 2) * 0.98, ((i + 1) / 8) * (Math.PI / 2) * 0.98];
      const q = (t: number): [number, number, number] => [s * Math.sin(gap) * r * Math.max(0.35, Math.cos(t) ** 0.4) * 1.02, 0.2 + Math.sin(t) * rise * 1.02, Math.cos(gap) * Math.cos(t) * r * 1.03];
      g.metal!.push(tube(q(a), q(b), 0.09, k(IRON, 1.3), 5));
    }
    const eye: [number, number, number] = [0, 0.2 + rise * 0.6, r * 0.78];
    g.metal!.push(tube([0, rise * 0.16, -r * 0.1], eye, r * 0.085, k(BRONZE, 1.3), 14, r * 0.11), tube([0, 0.2, -r * 0.02], [0, rise * 0.28, r * 0.06], r * 0.07, IRON, 10), ring(r * 0.115, r * 0.02, ...eye, k(BRONZE, 1.7), 'z', 18)); // the great glass, turned on its hour
    if (p.set?.glow) {
      g.glow = [sp(r * 0.075, eye[0], eye[1] + 0.02, eye[2] + r * 0.02, glowOf(p), 1, 1, 1, 12)];
      extra.push(lightAt('sigil', 0, eye[1] + r * 0.2, eye[2] + r * 0.4));
    }
  } else if (v === 3) {
    const [y, w] = [0.2 + Math.sin((end * Math.PI) / 2) * rise, Math.cos((end * Math.PI) / 2) * r];
    st.push(ring(w * 1.06, w * 0.17, 0, y, 0, stone(p, 1.16), 'y', 28), ...about(12, () => [bx(w * 0.18, w * 0.2, w * 0.4, 0, y + w * 0.06, w * 1.1, stone(p, 1.02))]));
    g.glow = [tint(new THREE.CircleGeometry(w * 0.96, 24).rotateX(-Math.PI / 2).translate(0, y - 0.02, 0), p.set?.glow ? glowOf(p) : WARM)];
    extra.push(lightAt('sigil', 0, H * 0.9 + 1, 0));
  } else {
    const [w, tall, y] = [Math.max(0.24, r * 0.13), Math.max(0.5, H * 0.16), 0.2 + rise * 0.985];
    st.push(drum(w * 1.3, w * 1.2, tall * 0.2, 12, y - 0.04, stone(p, 1.1)), ...about(6, () => [bx(w * 0.24, tall * 0.7, w * 0.24, 0, y + tall * 0.5, w * 0.86, stone(p, 1.05))]), drum(w * 1.2, w * 1.25, tall * 0.14, 12, y + tall * 0.82, stone(p, 1.16)), drum(w * 0.55, w * 0.55, tall * 0.7, 10, y + tall * 0.14, k(DARK, 0.8))); // its lantern
    g.metal!.push(lathe([[w * 1.1, 0], [w * 0.95, w * 0.5], [w * 0.4, w * 0.95], [0.02, w * 1.1]], 0, y + tall * 0.95, 0, scaleRgb(c, 0.95), 14), ...finial(0, y + tall * 0.95 + w, 0, Math.max(0.5, tall * 0.7)));
  }
  return finished(p, g, extra, { foot: 1 });
}

/** A cap: a roof of `v` sides (4 unless told) over its eaves, tiled in rows, its edges capped. */
export function workCap(p: Prop): Piece[] {
  const n = p.set?.v || 4;
  const mat = stuffOf(p, 'shingle');
  const plan = planOf(n, p.w * 1.08, n === 4 ? Math.PI / 4 : 0);
  const slope = Math.hypot(p.w, p.h);
  const g: Groups = { [mat]: tiers(p, plan, p.h, { rows: Math.max(4, Math.round(slope / (mat === 'slab' || mat === 'stone' ? 1 : 0.5))), flare: 0.08 }), metal: [], wood: [] };
  g.wood!.push(drum(p.w * 1.02, p.w * 1.06, 0.14, n, -0.1, k(TIMBER, 0.62), n === 4 ? Math.PI / 4 : 0));
  if (n <= 12) for (const [x, z] of plan) for (let i = 0; i < 6; i++) { // the hips, tile on tile
    const [t, u] = [i / 6.1, (i + 1.12) / 6.1];
    const at = (q: number): [number, number, number] => [x * (1 - q) * (1 + 0.08 * (1 - q) ** 4), p.h * q + 0.045, z * (1 - q) * (1 + 0.08 * (1 - q) ** 4)];
    g[mat]!.push(tube(at(t), at(Math.min(0.99, u)), 0.085, body(p, 0.82 + 0.12 * rnd(p.seed, i), 'shingle'), 5, 0.06));
  }
  g.metal!.push(...finial(0, p.h, 0, Math.min(1.4, p.h * 0.22)));
  return finished(p, g, [], { foot: 1 });
}

/** Blocks stacked, each turned on the one below and smaller: a spire of wrong angles, each with its own mouldings and openings into the dark, light in the joints where its place glows. */
export function workTwist(p: Prop): Piece[] {
  const [W, H] = [p.w * 2, p.h];
  const n = Math.max(4, Math.round(H / 2.4));
  const tall = H / n;
  const g: Groups = { stone: [], glow: [] };
  for (let i = 0; i < n; i++) {
    const s = 1 - 0.68 * (i / (n - 1));
    const lean = (rnd(p.seed, i) - 0.5) * 0.08;
    const [w, d] = [W * s, W * s * (0.8 + 0.2 * rnd(p.seed, i + 5))];
    const c = (q: number): Rgb => stone(p, (0.82 + 0.26 * rnd(p.seed, i + 11)) * q);
    const own: G[] = [block(w * 0.96, tall, d * 0.96, 0, 0, 0, c(0.92)), block(w, tall * 0.12, d, 0, -tall * 0.4, 0, c(1.12)), block(w * 0.985, tall * 0.07, d * 0.985, 0, tall * 0.34, 0, c(1.02)), block(w * 1.02, tall * 0.1, d * 1.02, 0, tall * 0.43, 0, c(1.2))];
    const lights: G[] = [];
    for (const [f, a] of FACES.entries()) { // an opening or two in each face, none upright
      const [wide, deep] = f % 2 ? [d, w] : [w, d];
      const count = Math.max(1, Math.round(wide / 2.6));
      for (let j = 0; j < count; j++) {
        const [x, hw, hh, tilt] = [((j + 0.5) / count - 0.5) * wide * 0.8, Math.min(0.42, wide * 0.1), tall * 0.22, (rnd(p.seed, i * 9 + f * 3 + j) - 0.5) * 0.36];
        const face = (g0: G): G => placed(g0, x, -tall * 0.04, deep * 0.48, 0, 0, tilt).rotateY(a);
        const door: [number, number][] = [[-hw, -hh], [hw, -hh], [hw * 0.62, hh], [-hw * 0.62, hh]];
        const bright = Boolean(p.set?.glow) && rnd(p.seed, i * 5 + f + j * 11) < 0.34;
        (bright ? lights : own).push(face(pierced(door, [], 0.05, bright ? scaleRgb(glowOf(p), 0.8) : k(DARK, 0.7))));
        own.push(...framed(door, 0.14, 0.17, c(1.2), 0).map((x0) => face(x0.translate(0, 0, 0.04))));
      }
    }
    const pose = (x: G): G => x.rotateZ(lean).rotateY(i * 0.26 + rnd(p.seed, i + 3) * 0.2).translate(Math.sin(i * 0.9) * W * 0.04, (i + 0.5) * tall, Math.cos(i * 0.7) * W * 0.04);
    g.stone!.push(...own.map(pose));
    g.glow!.push(...lights.map(pose));
    if (p.set?.glow && i % 2 === 1) g.glow!.push(bx(w * 0.86, 0.08, d * 0.8, 0, 0, 0, glowOf(p)).rotateY(i * 0.26 + 0.13).translate(0, i * tall, 0)); // light in its joints where its place glows (2026-12-14: kept)
  }
  return finished(p, g);
}

/** A five-pointed shaft, narrowing as it rises, banded in courses, a rib up each point and their dotted script in the hollows; a star of light on its head where its place glows. */
export function workStar(p: Prop): Piece[] {
  const [r, H] = [p.w, p.h];
  const pts = (s: number): [number, number][] => Array.from({ length: 10 }, (_, i) => [Math.cos((i / 10) * TAU) * r * s * (i % 2 ? 0.5 : 1), Math.sin((i / 10) * TAU) * r * s * (i % 2 ? 0.5 : 1)]);
  const g: Groups = { stone: [], glow: [] };
  const st = g.stone!;
  const steps = 4;
  for (let t = 0; t < steps; t++) {
    const [y0, y1, s] = [(t * H) / steps, ((t + 1) * H) / steps, 1 - 0.16 * t];
    st.push(prism(pts(s * 0.96), y0, y1, 0.86, stone(p, 0.84 + 0.1 * (t % 2))));
    st.push(prism(pts(s * 1.02), y0, y0 + Math.min(0.5, H * 0.03), 0.98, stone(p, 1.12)), prism(pts(s * 0.99), y0 + (y1 - y0) * 0.52, y0 + (y1 - y0) * 0.52 + Math.min(0.24, H * 0.016), 1, stone(p, 1.08), true), prism(pts(s * 0.9), y1 - Math.min(0.4, H * 0.026), y1 + 0.01, 1.03, stone(p, 1.18), true));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      const tip = (y: number, q: number): [number, number, number] => [Math.cos(a) * r * s * 0.965 * q, y, Math.sin(a) * r * s * 0.965 * q];
      st.push(tube(tip(y0, 1), tip(y1, 0.86), Math.min(0.13, r * 0.055), stone(p, 1.16), 6));
      const b = a + TAU / 10;
      const rows = Math.max(2, Math.round((y1 - y0) / 0.9));
      for (let j = 0; j < rows; j++) for (let q = 0; q < 2 + ((i + j + t) % 4); q++) { // the dots, in fives and fewer, as they wrote
        const y = y0 + (y1 - y0) * (0.12 + (0.76 * (j + 0.5)) / rows);
        const lean = 0.96 * (1 - (0.14 * (y - y0)) / (y1 - y0));
        const side = q % 2 ? 1 : -1;
        const along = 0.12 + 0.13 * Math.floor(q / 2);
        const [hx, hz] = [Math.cos(b) * r * s * 0.5 * lean, Math.sin(b) * r * s * 0.5 * lean];
        const [tx, tz] = [Math.cos(b + (side * TAU) / 10) * r * s * lean, Math.sin(b + (side * TAU) / 10) * r * s * lean];
        const dot = sp(Math.min(0.1, r * 0.04), hx + (tx - hx) * along, y + (q > 3 ? 0.2 : 0), hz + (tz - hz) * along, p.set?.glow && (i + j) % 3 === 0 ? glowOf(p) : stone(p, 1.25), 1, 1, 1, 6);
        (p.set?.glow && (i + j) % 3 === 0 ? g.glow! : st).push(dot);
      }
    }
  }
  st.push(prism(pts(1.12), 0, Math.min(0.8, H * 0.035), 1, stone(p, 0.72)), prism(pts(1.06), Math.min(0.8, H * 0.035) - 0.01, Math.min(1.2, H * 0.05), 0.98, stone(p, 0.92)));
  if (p.set?.glow) g.glow!.push(prism(pts(0.3), H, H + 0.3, 1, glowOf(p)));
  return finished(p, g, p.set?.glow ? [lightAt('sigil', 0, H + 1, 0)] : []);
}
