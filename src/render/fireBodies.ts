/**
 * What the fires of the dungeons burn in (2026-12-22): a torch on a wall is a brand, a stave with its head wrapped in pitched rag and burnt black, stood leaning out
 * in the ring of a forged bracket whose prongs hold it; a brazier an iron bowl with a rolled and riveted rim on three legs that sweep in to a collar and out
 * again. The fire itself is flames.ts's and the coals emberBed.ts's: neither is built here. (A torch was three boxes, and the brazier's coals six
 * dark lumps that no fire ever warmed.) Pure but for the geometry it makes.
 */

import * as THREE from 'three';
import { flameColour } from './flameRamp';
import { bowlFire, tongues, type Fire } from './fireSpot';
import { IRON, lathe } from './furnitureKit';
import { mergeFlat } from './mergeFlat';
import { insideOut, tint } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';

const DARK_IRON: Rgb = scaleRgb(IRON, 0.8);
const STAVE: Rgb = [0.4, 0.29, 0.2];
const RAG: Rgb = [0.33, 0.26, 0.19];
const CHAR: Rgb = [0.075, 0.06, 0.055];

/** All as one, each with an index (a site's pieces are merged with others that have one). */
function whole(parts: readonly THREE.BufferGeometry[]): THREE.BufferGeometry {
  const geo = mergeFlat(parts);
  geo.setIndex([...Array(geo.getAttribute('position').count).keys()]);
  return geo;
}

/** A bar of round iron bent through `points`, `r` thick. */
const bent = (points: readonly THREE.Vector3[], r: number, c: Rgb, steps = 14, sides = 7): THREE.BufferGeometry =>
  tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...points]), steps, r, sides), c);
const rivet = (r: number): THREE.BufferGeometry => tint(new THREE.SphereGeometry(r, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), IRON); // (a dome, its foot on the xz plane)
const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** The brand's own line: its foot, and the top of its stave under the wrapped head (metres from the flame's foot, z out from the wall's face). */
const FOOT = v(0, -0.53, 0.2);
const NECK = v(0, -0.13, 0.302);
/** How far out from the wall's face a torch's flame stands. */
export const TORCH_OUT = 0.33;

/** The torches there are: a dungeon hangs a score of them and more, and each is some fifteen hundred points of forged iron, so eight are made and every wall's is a copy of one. */
const TORCHES = 8;
const made = new Map<number, { iron: THREE.BufferGeometry; brand: THREE.BufferGeometry }>();

/**
 * A torch on its bracket: `iron` and the brand, in the frame of its flame's foot: x along the wall, y up, z out from the wall's face (0). `seed`: 0..1, no two that
 * hang together are cut and burnt alike.
 */
export function torchBody(seed: number, yaw = 0, x = 0, y = 0, z = 0): { iron: THREE.BufferGeometry; brand: THREE.BufferGeometry } {
  const k = Math.floor((((seed % 1) + 1) % 1) * TORCHES);
  let t = made.get(k);
  if (!t) made.set(k, (t = forge((k + 0.5) / TORCHES)));
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const stood = (from: THREE.BufferGeometry): THREE.BufferGeometry => { // a copy, turned about its height and set down: in one pass, for there are hundreds to a dungeon
    const g = from.clone();
    const [p, n] = [g.getAttribute('position').array, g.getAttribute('normal').array];
    for (let i = 0; i < p.length; i += 3) {
      const [px, pz, nx, nz] = [p[i]!, p[i + 2]!, n[i]!, n[i + 2]!];
      p[i] = px * c + pz * s + x;
      p[i + 1] = p[i + 1]! + y;
      p[i + 2] = pz * c - px * s + z;
      n[i] = nx * c + nz * s;
      n[i + 2] = nz * c - nx * s;
    }
    return g;
  };
  return { iron: stood(t.iron), brand: stood(t.brand) };
}

function forge(seed: number): { iron: THREE.BufferGeometry; brand: THREE.BufferGeometry } {
  const axis = NECK.clone().sub(FOOT).normalize();
  const lean = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), axis);
  const along = (t: number): THREE.Vector3 => FOOT.clone().lerp(NECK, t);
  const set = (g: THREE.BufferGeometry, at: THREE.Vector3): THREE.BufferGeometry => g.applyQuaternion(lean).translate(at.x, at.y, at.z); // stood on the brand's line
  // The bracket: a plate cut to a point at each end, two rivets, the arm, a brace under it and the ring with its prongs.
  const cut = new THREE.Shape();
  for (const [i, [x, y]] of ([[0, -0.6], [0.045, -0.54], [0.055, -0.47], [0.036, -0.41], [0.036, -0.3], [0.055, -0.24], [0.045, -0.17], [0, -0.1], [-0.045, -0.17], [-0.055, -0.24], [-0.036, -0.3], [-0.036, -0.41], [-0.055, -0.47], [-0.045, -0.54]] as const).entries()) {
    if (i) cut.lineTo(x, y);
    else cut.moveTo(x, y);
  }
  const plate = tint(new THREE.ExtrudeGeometry(cut, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.007, bevelOffset: -0.007, bevelSegments: 1 }).translate(0, 0, 0.007), DARK_IRON);
  const ring = along(0.68);
  const iron: THREE.BufferGeometry[] = [
    plate,
    ...[-0.2, -0.5].map((y) => rivet(0.016).rotateX(Math.PI / 2).translate(0, y, 0.03)),
    bent([v(0, ring.y - 0.004, 0.02), v(0, ring.y + 0.006, ring.z * 0.5), v(0, ring.y - 0.003, ring.z - 0.04)], 0.013, IRON, 6),
    bent([v(0, -0.5, 0.026), v(0, -0.505, 0.08), v(0, -0.44, 0.135), v(0, -0.33, 0.175), v(0, ring.y - 0.014, ring.z - 0.05)], 0.0095, IRON, 12),
    set(tint(new THREE.TorusGeometry(0.043, 0.0125, 7, 14).rotateX(Math.PI / 2), IRON), ring),
    set(tint(new THREE.TorusGeometry(0.032, 0.009, 6, 12).rotateX(Math.PI / 2), DARK_IRON), along(0.12)), // the ferrule at its foot
  ];
  for (let k = 0; k < 4; k++) { // the prongs that hold its head
    const a = (k + 0.5) * (Math.PI / 2);
    const [c, s] = [Math.sin(a), Math.cos(a)];
    iron.push(set(bent([v(c * 0.043, 0, s * 0.043), v(c * 0.056, 0.07, s * 0.056), v(c * 0.07, 0.15, s * 0.07), v(c * 0.078, 0.215, s * 0.078)], 0.0065, IRON, 6, 5), ring));
  }
  // The brand: a stave, and the rag wound about its head, burnt from the top down.
  const len = FOOT.distanceTo(NECK);
  const stave = new THREE.CylinderGeometry(0.026, 0.0205, len + 0.03, 8, 5).translate(0, (len + 0.03) / 2, 0);
  const wound: (readonly [number, number])[] = [];
  const turns = 4;
  for (let i = 0; i <= turns * 3; i++) { // each turn of the rag bulges over the one below
    const t = i / (turns * 3);
    const bulge = [0, 0.0075, 0.005][i % 3];
    wound.push([0.03 + 0.027 * Math.sin(Math.min(1, t * 1.25) * 1.75) + bulge, t * 0.145]);
  }
  const head = lathe([[0, -0.012], [0.027, -0.01], ...wound, [0.03, 0.158 + 0.008 * seed], [0, 0.163]], 9, RAG);
  const burnt = (g: THREE.BufferGeometry, base: Rgb, from: number, to: number): THREE.BufferGeometry => {
    const [p, c] = [g.getAttribute('position'), g.getAttribute('color')];
    for (let i = 0; i < p.count; i++) {
      const wave = 0.03 * Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * 2 + seed * 9);
      const k = Math.min(1, Math.max(0, (p.getY(i) + wave - from) / (to - from)));
      c.setXYZ(i, ...mixRgb(scaleRgb(base, 0.85 + 0.3 * ((seed * 7 + i * 0.37) % 1)), CHAR, k));
    }
    return g;
  };
  return { iron: whole(iron), brand: whole([set(burnt(tint(stave, STAVE), STAVE, len * 0.55, len), FOOT), set(burnt(head, RAG, 0.02 + 0.03 * seed, 0.1), NECK)]) };
}

let bowlOnLegs: THREE.BufferGeometry | undefined; // (every brazier is a copy of one: a room asks of many a place before it stands one)

/** A brazier standing at (x, y, z): its iron, and the height its fire's light stands at. Its bowl is a stride across, and waist high. */
export function brazier(x: number, z: number, y: number): { iron: THREE.BufferGeometry[]; at: { x: number; y: number; z: number } } {
  bowlOnLegs ??= forgeBrazier();
  return { iron: [bowlOnLegs.clone().translate(x, y, z)], at: { x, y: y + 1.7, z } };
}

function forgeBrazier(): THREE.BufferGeometry {
  const bowl = lathe([
    [0, 0.88], [0.11, 0.885], [0.2, 0.91], [0.3, 0.96], [0.38, 1.03], [0.43, 1.11], [0.452, 1.18], // the outside, up to
    [0.474, 1.186], [0.486, 1.2], [0.486, 1.214], [0.474, 1.228], [0.452, 1.229], // the rolled rim
    [0.432, 1.2], [0.41, 1.12], [0.34, 1.05], [0.2, 1.0], [0, 0.985]], 24, scaleRgb(IRON, 1.15));
  const parts: THREE.BufferGeometry[] = [bowl, lathe([[0.437, 1.115], [0.446, 1.112], [0.462, 1.168], [0.455, 1.174], [0.437, 1.115]], 24, IRON)]; // (a band riveted under the rim)
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + 0.13;
    parts.push(rivet(0.013).rotateX(Math.PI / 2 - 0.25).translate(0, 1.142, 0.4545).rotateY(a));
  }
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    parts.push(bent([v(0, 0.03, 0.43), v(0, 0.09, 0.385), v(0, 0.33, 0.215), v(0, 0.58, 0.125), v(0, 0.78, 0.165), v(0, 0.92, 0.225)], 0.021, IRON, 18, 7).rotateY(a)); // its leg, in to the collar and out again
    parts.push(tint(new THREE.SphereGeometry(0.046, 9, 6).scale(1, 0.62, 1.25).translate(0, 0.0285, 0.425), IRON).rotateY(a)); // on a foot
    parts.push(tint(new THREE.TorusGeometry(0.045, 0.008, 5, 12).translate(0, -0.045, 0), IRON).rotateX(0.12).translate(0, 1.135, 0.472).rotateY(a + Math.PI / 3)); // and a ring to carry it by, between
  }
  parts.push(tint(new THREE.TorusGeometry(0.13, 0.024, 8, 20).rotateX(Math.PI / 2).translate(0, 0.58, 0), scaleRgb(IRON, 1.1)));
  return whole(parts);
}

/** An iron basket for a beacon's fire, its rim's top at y 0: a ribbed bowl `reach` across its coals, open between its bars, on a stem `down` metres long. */
export function fireBasket(reach: number, down: number): THREE.BufferGeometry {
  const r = reach;
  const parts: THREE.BufferGeometry[] = [
    lathe([[0, -0.62 * r], [0.3 * r, -0.6 * r], [0.62 * r, -0.46 * r], [0.86 * r, -0.24 * r], [0.82 * r, -0.2 * r], [0.58 * r, -0.38 * r], [0.28 * r, -0.5 * r], [0, -0.52 * r]], 16, scaleRgb(IRON, 0.85)), // the pan the coals lie in
    lathe([[0.1 * r, -down], [0.12 * r, -0.95 * r], [0.2 * r, -0.72 * r], [0.1 * r, -0.6 * r]], 10, IRON), // the stem
  ];
  for (const [y, ring, t] of [[-0.03, 1.1, 0.045], [-0.2, 0.97, 0.03]] as const) parts.push(tint(new THREE.TorusGeometry(ring * r, t * r, 6, 22).rotateX(Math.PI / 2).translate(0, y * r, 0), IRON));
  for (let k = 0; k < 10; k++) parts.push(bent([v(0.55 * r, -0.5 * r, 0), v(0.9 * r, -0.24 * r, 0), v(1.08 * r, 0, 0), v(1.17 * r, 0.14 * r, 0)], 0.035 * r, IRON, 7, 5).rotateY((k / 10) * Math.PI * 2)); // its bars, their ends turned out over the rim
  return whole(parts);
}

/** A hearth's two fire-dogs, that its logs lie on: bars from `z0` at its back to `z1` before it, `span` metres apart, `up` off the hearthstone, each with its upright and its ball at the front. */
export function fireDogs(span: number, z0: number, z1: number, up: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const x of [-span / 2, span / 2]) {
    parts.push(bent([v(x, 0, z0), v(x, up * 0.8, z0 + 0.012), v(x, up, z0 + 0.05), v(x, up, (z0 + z1) / 2), v(x, up, z1)], 0.014, IRON, 9, 5));
    parts.push(bent([v(x - 0.07, 0, z1 + 0.012), v(x - 0.045, up * 0.7, z1 + 0.004), v(x, up, z1), v(x + 0.045, up * 0.7, z1 + 0.004), v(x + 0.07, 0, z1 + 0.012)], 0.013, IRON, 9, 5)); // the arch it stands on in front
    parts.push(bent([v(x, up, z1), v(x, up + 0.2, z1)], 0.0135, IRON, 3, 6), rivet(0.03).translate(x, up + 0.22, z1));
  }
  return whole(parts);
}

/**
 * The inside of a furnace, seen through its mouth (2026-12-22: a flat panel of orange stood for it): a chamber `w` wide, `h` high and `deep`, its floor at y 0 and its mouth at z 0,
 * opening toward +z. Its brick shines of itself: bright about the coals, red over them, soot at the crown and at the mouth, always darker than the flames before it.
 */
export function fireMouth(w: number, h: number, deep: number): THREE.BufferGeometry {
  const g = insideOut(new THREE.BoxGeometry(w, h, deep, 6, 8, 4).translate(0, h / 2, -deep / 2).toNonIndexed());
  const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')];
  const keep: number[] = [];
  for (let i = 0; i < p.count; i += 3) if (Math.abs(n.getZ(i)) < 0.5 || p.getZ(i) < -deep / 2) keep.push(i, i + 1, i + 2); // (all but the face its mouth is)
  g.setIndex(keep);
  const out = g.toNonIndexed();
  tint(out, [1, 1, 1]);
  const [q, c] = [out.getAttribute('position'), out.getAttribute('color')];
  for (let i = 0; i < q.count; i++) {
    const [up, side, back] = [Math.min(1, q.getY(i) / h), Math.abs(q.getX(i)) / (w / 2), -q.getZ(i) / deep]; // (2026-12-23: a crown a rounding over its height was a colour that is not a number)
    const heat = 0.44 * (1 - up) ** 1.4 * (0.45 + 0.55 * back) * (1 - 0.3 * side * side) + 0.05;
    c.setXYZ(i, ...scaleRgb(flameColour('warm', heat), 0.9));
  }
  return whole([out]);
}

type P3 = readonly [number, number, number];

/**
 * A stack of timber alight (2026-12-22: its fires stood in the middle of the logs, where nothing was seen of them): coals `reach` metres about in its heart and a flame as tall as the
 * stack, seen between the logs; tongues licking up its outside, each out of a log of it (`logs`: their feet and heads); and, where its logs meet at a head, the crown of it there.
 */
export function pyreFire(h: number, reach: number, logs: readonly (readonly [P3, P3])[], seed: number, glow: { halo?: number; haloGain?: number } = {}, crown?: P3): Fire[] {
  const own = (i: number): number => (Math.abs(Math.sin(seed * 12.9898 + i * 78.233)) * 43758.5453) % 1;
  const feet = Array.from({ length: 11 }, (_, i): readonly [number, number, number, number] => {
    const [a, b] = logs[Math.floor(((i + own(i) * 0.6) / 11) * logs.length) % logs.length]!;
    const t = 0.1 + 0.62 * own(i + 20);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.03, a[2] + (b[2] - a[2]) * t, (1.25 - 0.6 * t) * (0.75 + 0.5 * own(i + 40))];
  });
  const size = h / 2.1;
  return [
    { ...bowlFire('fire', [0, 0.06 + 0.12 * reach, 0], reach, size, h * 0.5), ...glow },
    tongues('fire', feet, h * 0.42, [0.4, h * 0.45, -0.3]),
    ...(crown ? [{ ...bowlFire('fire', crown, 0, size * 0.8), bed: 0 }] : []),
  ];
}
