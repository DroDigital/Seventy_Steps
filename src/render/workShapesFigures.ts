/**
 * The monuments' figures and engines (world/monumentKit.ts stands them; render/setShapes.ts holds them with the built pieces): a colossus
 * (an enthroned king, a robed watcher, the squatting tentacled one, a horned effigy of logs), a standing ring that is a gate, a lattice of
 * beams, a great horn in its cradle, a gnomon, a windmill's sails, a gallows, a bell, a rank of organ pipes and a mill's wheel. In the
 * piece's own frame, feet at the origin, its breadth along x, its front toward +z. Render only: geometry.
 */

import * as THREE from 'three';
import type { Prop } from '../world/props';
import { box, tint } from './meshKit';
import { scaleRgb, type Rgb } from './palette';
import type { Piece, PropMat } from './propShapes';
import { stem } from './propKit';
import { block, body, cone, DARK, drum, gather, glowOf, IRON, lightAt, prism, rnd, stone, stuffOf, TIMBER } from './workKit';

type Groups = Partial<Record<PropMat, THREE.BufferGeometry[]>>;
const BRONZE: Rgb = [0.42, 0.36, 0.26];
const ball = (r: number, x: number, y: number, z: number, c: Rgb, sx = 1, sy = 1, sz = 1): THREE.BufferGeometry => tint(new THREE.IcosahedronGeometry(r, 1).scale(sx, sy, sz).translate(x, y, z), c);

/** A colossus: `v` 0 an enthroned king, 1 a robed watcher standing, 2 the tentacled one squatting, 3 a horned effigy of logs. Eyes of light where its place glows. */
export function workColossus(p: Prop): Piece[] {
  const [W, D, H, v] = [p.w * 2, p.d * 2, p.h, p.set?.v ?? 0];
  const mat = stuffOf(p, v === 3 ? 'wood' : 'stone');
  const c = (k = 1): Rgb => body(p, k, v === 3 ? 'wood' : 'stone');
  const parts: THREE.BufferGeometry[] = [];
  let eyes: [number, number, number] = [W * 0.09, H * 0.86, D * 0.3];
  if (v === 0) {
    parts.push(block(W, H * 0.3, D * 0.7, 0, H * 0.15, -D * 0.15, c(0.8)), block(W * 1.06, H * 0.5, D * 0.16, 0, H * 0.55, -D * 0.42, c(0.74))); // the throne and its back
    for (const s of [-1, 1]) parts.push(block(W * 0.24, H * 0.3, W * 0.26, s * W * 0.2, H * 0.15, D * 0.34, c(0.96)), block(W * 0.26, H * 0.1, D * 0.6, s * W * 0.2, H * 0.35, D * 0.08, c()), block(W * 0.14, H * 0.07, D * 0.5, s * W * 0.4, H * 0.42, D * 0.04, c(0.94)), block(W * 0.14, H * 0.26, W * 0.16, s * W * 0.4, H * 0.56, -D * 0.2, c(0.94)));
    parts.push(block(W * 0.66, H * 0.4, D * 0.34, 0, H * 0.58, -D * 0.2, c()), block(W * 0.3, H * 0.15, W * 0.3, 0, H * 0.85, -D * 0.16, c(1.06)), block(W * 0.44, H * 0.18, W * 0.08, 0, H * 0.84, -D * 0.3, c(0.86)));
    parts.push(drum(W * 0.14, W * 0.2, H * 0.08, 6, H * 0.92, c(1.1)).translate(0, 0, -D * 0.16), block(W * 0.07, H * 0.14, W * 0.07, 0, H * 0.74, -D * 0.02, c(0.9))); // the tall crown, the beard
    eyes = [W * 0.07, H * 0.87, -D * 0.16 + W * 0.155];
  } else if (v === 1) {
    parts.push(drum(W * 0.5, W * 0.3, H * 0.76, 8, 0, c(0.9)), block(W * 0.84, H * 0.1, D * 0.46, 0, H * 0.74, 0, c()), block(W * 0.7, H * 0.08, D * 0.3, 0, H * 0.56, D * 0.24, c(0.96))); // the robe, the shoulders, the folded arms
    parts.push(ball(W * 0.2, 0, H * 0.87, 0, c(0.8), 1, 1.25, 1.1), ball(W * 0.13, 0, H * 0.85, W * 0.1, DARK)); // the hood, and the dark within it
    eyes = [W * 0.05, H * 0.86, W * 0.215];
  } else if (v === 2) {
    parts.push(block(W * 1.02, H * 0.12, D * 1.02, 0, H * 0.06, 0, c(0.74)), ball(W * 0.36, 0, H * 0.42, -D * 0.08, c(0.92), 1, 1.15, 0.95), ball(W * 0.22, 0, H * 0.78, D * 0.02, c(1.02), 1.05, 1, 1));
    for (const s of [-1, 1]) {
      parts.push(ball(W * 0.17, s * W * 0.3, H * 0.3, D * 0.2, c(0.96), 0.9, 1.3, 1.1), block(W * 0.14, H * 0.06, D * 0.3, s * W * 0.3, H * 0.15, D * 0.34, c())); // the knees drawn up, the clawed feet
      parts.push(prism([[0, 0], [s * W * 0.52, -D * 0.1], [s * W * 0.1, -D * 0.04]], H * 0.34, H * 0.98, 0.5, c(0.8), true).translate(s * W * 0.1, 0, -D * 0.3)); // the narrow wings behind
    }
    for (let i = 0; i < 7; i++) parts.push(stem([(i - 3) * W * 0.045, H * 0.74, D * 0.02 + W * 0.2], [(i - 3) * W * 0.07, H * (0.5 + 0.06 * rnd(p.seed, i)), D * 0.1 + W * 0.26], W * 0.035, W * 0.014, 5, c(0.9))); // the face's feelers
    eyes = [W * 0.1, H * 0.82, D * 0.02 + W * 0.21];
  } else {
    for (const s of [-1, 1]) parts.push(stem([s * W * 0.14, 0, 0], [s * W * 0.1, H * 0.4, 0], W * 0.07, W * 0.06, 6, TIMBER), stem([s * W * 0.14, H * 0.66, 0], [s * W * 0.5, H * 0.8, 0], W * 0.045, W * 0.03, 5, TIMBER)); // the legs, the arms held out
    for (let i = 0; i < 5; i++) parts.push(stem([(i - 2) * W * 0.06, H * 0.38, (i % 2) * 0.2 - 0.1], [(i - 2) * W * 0.07, H * 0.74, (i % 2) * 0.2 - 0.1], W * 0.045, W * 0.04, 5, scaleRgb(TIMBER, 0.9 + 0.2 * rnd(p.seed, i)))); // the body, of logs bound together
    parts.push(block(W * 0.46, 0.2, 0.5, 0, H * 0.5, 0, scaleRgb(TIMBER, 0.7)), block(W * 0.5, 0.2, 0.5, 0, H * 0.68, 0, scaleRgb(TIMBER, 0.7)));
    const skull = scaleRgb([0.86, 0.82, 0.72], 0.9);
    parts.push(tint(new THREE.BoxGeometry(W * 0.16, H * 0.1, W * 0.22).translate(0, H * 0.82, W * 0.03), skull), tint(new THREE.BoxGeometry(W * 0.1, H * 0.06, W * 0.14).translate(0, H * 0.79, W * 0.18), skull));
    for (const s of [-1, 1]) parts.push(stem([s * W * 0.07, H * 0.86, 0], [s * W * 0.26, H * 0.96, -W * 0.05], W * 0.035, W * 0.025, 5, skull), stem([s * W * 0.26, H * 0.96, -W * 0.05], [s * W * 0.2, H, W * 0.06], W * 0.025, W * 0.008, 5, skull)); // the horns
    eyes = [W * 0.045, H * 0.83, W * 0.145];
  }
  const g: Groups = { [mat]: parts };
  if (p.set?.glow) g.glow = [-1, 1].map((s) => box(W * 0.035, W * 0.025, 0.06, s * eyes[0], eyes[1], eyes[2], glowOf(p)));
  return gather(g, p.set?.glow ? [lightAt('sigil', 0, eyes[1], eyes[2] + 0.8)] : []);
}

/**
 * A standing ring: a gate that stands open on nothing. `p.w` its outer radius, its plane across x, `p.h` its crown: its foot is sunk in the
 * ground, so the way through it is on the level; a film of light within it, and a rim that glows.
 */
export function workRing(p: Prop): Piece[] {
  const [R, tube] = [p.w * 0.86, p.w * 0.14];
  const y = p.h - R - tube;
  const ring = tint(new THREE.TorusGeometry(R, tube, 6, 28).translate(0, y, 0), stone(p, 0.9));
  const bosses: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 16; i++) bosses.push(box(tube * 0.9, tube * 0.9, tube * 2.3, 0, 0, 0, stone(p, 1.08)).rotateZ((i / 16) * 6.283).translate(Math.cos((i / 16) * 6.283) * R, y + Math.sin((i / 16) * 6.283) * R, 0)); // the bosses about it
  const rim = tint(new THREE.TorusGeometry(R - tube * 0.9, 0.07, 4, 28).translate(0, y, 0), glowOf(p));
  const film = [0, Math.PI].map((turn) => tint(new THREE.CircleGeometry(R - tube * 0.9, 24).rotateY(turn).translate(0, y, 0), glowOf(p)));
  return [...gather({ stone: [ring, ...bosses], glow: [rim], glass: film }), lightAt('sigil', 0, Math.max(2, y), 1.2), lightAt('sigil', 0, Math.max(2, y), -1.2)];
}

/** A lattice: a cage of beams about a second cage turned within it, lifted on four legs over the heads of those who walk under it; light at its joints. */
export function workFrame(p: Prop): Piece[] {
  const [a, t, lift] = [p.w, Math.max(0.2, p.w * 0.07), 3.6];
  const cage = (half: number, turn: number, y: number, c: Rgb): THREE.BufferGeometry[] => {
    const out: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1]) for (const u of [-1, 1]) out.push(box(t, half * 2, t, s * half, y, u * half, c), box(half * 2, t, t, 0, y + s * half, u * half, c), box(t, t, half * 2, s * half, y + u * half, 0, c));
    return out.map((x) => x.rotateY(turn));
  };
  const y = a + lift;
  const beams = [...cage(a, 0, y, stone(p, 1.05)), ...cage(a * 0.6, Math.PI / 4, y, stone(p, 0.8))];
  for (const s of [-1, 1]) for (const u of [-1, 1]) beams.push(box(t * 1.2, lift, t * 1.2, s * a, lift / 2, u * a, stone(p, 0.8)));
  const nodes: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) for (const u of [-1, 1]) for (const w of [-1, 1]) nodes.push(box(t * 1.5, t * 1.5, t * 1.5, s * a, y + w * a, u * a, glowOf(p)));
  nodes.push(tint(new THREE.OctahedronGeometry(a * 0.2, 0).translate(0, y, 0), glowOf(p)));
  return [...gather({ stone: beams, glow: nodes }), lightAt('sigil', 0, y, 0)];
}

/** A great horn in a cradle: its mouth `p.w` in radius, its length `2 p.d`, lifted toward the sky before it (+z). */
export function workHorn(p: Prop): Piece[] {
  const [R, L] = [p.w, p.d * 2];
  const pts = [[R * 0.05, 0], [R * 0.08, L * 0.3], [R * 0.16, L * 0.55], [R * 0.34, L * 0.76], [R * 0.66, L * 0.92], [R, L]].map(([x, y]) => new THREE.Vector2(x, y));
  const lift = 0.42;
  const place = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateX(Math.PI / 2 - lift).translate(0, R * 0.5 + 1.2, -L * 0.46);
  const horn = place(tint(new THREE.LatheGeometry(pts, 14), BRONZE));
  const dark = place(tint(new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(q.x * 0.96, q.y * 0.995)), 14), DARK).scale(-1, 1, 1)); // its inside, seen down the mouth
  const frame: THREE.BufferGeometry[] = [];
  for (const z of [-L * 0.3, L * 0.12]) for (const s of [-1, 1]) frame.push(stem([s * R * 0.7, 0, z], [0, R * 0.5 + 1.2 + (z + L * 0.46) * Math.sin(lift) - 0.2, z], 0.24, 0.2, 5, TIMBER));
  const g: Groups = { metal: [horn, dark], wood: frame };
  if (p.set?.glow) g.glow = [place(tint(new THREE.TorusGeometry(R * 0.98, 0.08, 4, 18).rotateX(Math.PI / 2).translate(0, L, 0), glowOf(p)))];
  return gather(g);
}

/** A gnomon: a fin of stone leaning to its point, `2 p.d` long and `p.h` high, on a slab. */
export function workGnomon(p: Prop): Piece[] {
  const fin = prism([[-p.d, 0], [p.d, 0], [p.d, -p.h]], -p.w, p.w, 1, stone(p, 0.95), true).rotateX(Math.PI / 2).rotateY(Math.PI / 2);
  const g: Groups = { stone: [fin, block(p.w * 5, 0.4, p.d * 2.3, 0, 0.2, 0, stone(p, 0.76))] };
  if (p.set?.glow) g.glow = [box(0.08, 0.08, p.d * 2, p.w + 0.05, 0.5, 0, glowOf(p)), box(0.08, 0.08, p.d * 2, -p.w - 0.05, 0.5, 0, glowOf(p))];
  return gather(g);
}

/** A windmill's sails: four lattice arms on a hub, `p.w` long, turned a little from the upright, their cloth half furled. */
export function workSails(p: Prop): Piece[] {
  const R = p.w;
  const wood: THREE.BufferGeometry[] = [tint(new THREE.CylinderGeometry(0.34, 0.34, 1.1, 8).rotateX(Math.PI / 2), TIMBER)];
  const cloth: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const turn = i * (Math.PI / 2) + 0.3;
    const arm = [box(0.16, R, 0.14, 0, R / 2, 0.5, TIMBER), box(0.1, R * 0.8, 0.08, R * 0.16, R * 0.56, 0.5, TIMBER)];
    for (let k = 0; k < 6; k++) arm.push(box(R * 0.17, 0.07, 0.07, R * 0.08, R * (0.2 + 0.13 * k), 0.5, TIMBER));
    for (const x of arm) wood.push(x.rotateZ(turn));
    if (i % 2 === 0) cloth.push(box(R * 0.15, R * 0.5, 0.04, R * 0.08, R * 0.6, 0.47, [0.72, 0.68, 0.6]).rotateZ(turn));
  }
  return gather({ wood, cloth });
}

/** A gallows: two posts, a beam, braces and three ropes, `2 p.w` across and `p.h` high, on a scaffold. */
export function workGallows(p: Prop): Piece[] {
  const [W, H] = [p.w, p.h];
  const wood = [block(W * 2.2, 0.3, p.d * 2, 0, 1.25, 0, scaleRgb(TIMBER, 0.9)), box(W * 2.2, 0.26, 0.26, 0, H, 0, TIMBER)];
  for (const s of [-1, 1]) {
    wood.push(box(0.3, H, 0.3, s * W, H / 2, 0, TIMBER), stem([s * W, H * 0.72, 0], [s * W * 0.6, H, 0], 0.1, 0.1, 4, TIMBER));
    for (const u of [-1, 1]) wood.push(box(0.2, 1.2, 0.2, s * W, 0.6, u * (p.d - 0.15), scaleRgb(TIMBER, 0.8)));
  }
  const rope = [-0.5, 0, 0.5].map((k) => box(0.05, H * 0.24, 0.05, k * W, H - H * 0.12, 0, [0.6, 0.55, 0.42]));
  return gather({ wood, cloth: rope });
}

/** A bell of bronze, hung by its crown: `p.w` its mouth's radius, `p.h` its height; a light in its mouth where its place glows. */
export function workBell(p: Prop): Piece[] {
  const [r, H] = [p.w, p.h];
  const pts = [[r, 0], [r * 0.9, H * 0.08], [r * 0.7, H * 0.3], [r * 0.56, H * 0.62], [r * 0.46, H * 0.82], [r * 0.2, H * 0.9], [0.02, H * 0.92]].map(([x, y]) => new THREE.Vector2(x, y));
  const g: Groups = { metal: [tint(new THREE.LatheGeometry(pts, 14), BRONZE), box(r * 0.3, H * 0.1, r * 0.3, 0, H * 0.95, 0, IRON), tint(new THREE.CircleGeometry(r * 0.96, 14).rotateX(Math.PI / 2).translate(0, H * 0.05, 0), DARK)] };
  if (p.set?.glow) g.glow = [tint(new THREE.SphereGeometry(r * 0.2, 6, 4).translate(0, -r * 0.1, 0), glowOf(p))];
  return gather(g, p.set?.glow ? [lightAt('sigil', 0, -0.3, 0)] : []);
}

/** A rank of organ pipes: `2 p.w` across, the tallest `p.h`, rising to the middle and to either end, on a chest; their mouths lit where its place glows. */
export function workPipes(p: Prop): Piece[] {
  const [W, H] = [p.w * 2, p.h];
  const n = Math.max(5, Math.round(W / 0.9));
  const r = (W / n) * 0.42;
  const metal: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const t = Math.abs((i + 0.5) / n - 0.5) * 2; // 0 in the middle, 1 at the ends
    const h = H * (0.42 + 0.58 * Math.max(Math.cos(t * Math.PI * 1.5) * 0.5 + 0.5, t * t * 0.86));
    const x = -W / 2 + ((i + 0.5) * W) / n;
    metal.push(drum(r, r, h - 1.1, 7, 1.1, scaleRgb([0.5, 0.5, 0.54], 0.8 + 0.3 * rnd(p.seed, i))).translate(x, 0, 0), cone(r, 0.5, 7, 0.62, [0.4, 0.4, 0.44]).rotateX(Math.PI).translate(x, 2.2, 0));
    (p.set?.glow ? glow : metal).push(box(r * 1.1, 0.16, 0.08, x, 1.5, r * 0.96, p.set?.glow ? glowOf(p) : DARK));
  }
  return gather({ metal, stone: [block(W + 0.6, 1.1, p.d * 2, 0, 0.55, 0, stone(p, 0.78))], ...(glow.length && { glow }) });
}

/** A mill's wheel: a rim, spokes and paddles about an axle along z, `p.w` in radius, half sunk in its race. */
export function workWheel(p: Prop): Piece[] {
  const [R, T] = [p.w, p.d * 2];
  const wood: THREE.BufferGeometry[] = [tint(new THREE.CylinderGeometry(0.3, 0.3, T + 1, 8).rotateX(Math.PI / 2).translate(0, R * 0.8, 0), TIMBER)];
  for (const z of [-T / 2, T / 2]) wood.push(tint(new THREE.TorusGeometry(R, 0.16, 4, 16).translate(0, R * 0.8, z), TIMBER));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283;
    for (const z of [-T / 2, T / 2]) wood.push(box(0.14, R, 0.14, 0, R / 2, 0, TIMBER).rotateZ(a).translate(0, R * 0.8, z));
    wood.push(box(0.5, 0.08, T, 0, R, 0, scaleRgb(TIMBER, 0.85)).rotateZ(a + 0.39).translate(0, R * 0.8, 0), box(0.5, 0.08, T, 0, R, 0, scaleRgb(TIMBER, 0.85)).rotateZ(a).translate(0, R * 0.8, 0));
  }
  return gather({ wood });
}
