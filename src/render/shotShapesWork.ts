/**
 * The shots of made things and of the night (round 69; made anew 2026-12-25; data/shotForms.ts): iron, brass and gold a hand once held, dressed
 * stone, and a moon, a note, a voice's ripple, a sign. Each is in its own frame, flying toward +z, about two units long; what they are built of:
 * render/shotKit.ts. Render only: geometry.
 */

import type * as THREE from 'three';
import { around, ball, block, body, both, broken, cut, egg, FLAP, hoop, lathe, less, limbOf, mass, own, PAINT, part, placed, rope, rough, sheet, SNAKE, solid, turned, wire, type Field, type Paint, type V3 } from './shotKit';
import { TorusGeometry } from 'three';

const { cos, sin, PI } = Math;

/** Hutchinson's chain: three forged links, each turned on the last, hammer-marked and rusted, the frost of what it held grown on the iron. */
export const chainlink = (): THREE.BufferGeometry => {
  const link = (z: number, turn: number): Field => placed((x, y, w) => { // two half-rounds and two straights
    const k = Math.max(0, Math.abs(w) - 0.2);
    return Math.hypot(Math.hypot(x, k) - 0.27, y) - 0.105;
  }, [0, 0, z], [0, 0, turn]);
  return body([
    mass(rough(link(-0.78, 0.15), 0.02, 6, 1), PAINT.rust, 0),
    mass(rough(link(0, PI / 2 - 0.2), 0.02, 6, 4), PAINT.iron, 0),
    mass(rough(link(0.78, 0.35), 0.02, 6, 7), PAINT.iron, 0),
    ...Array.from({ length: 9 }, (_, i) => {
      const z = -1.1 + i * 0.27, a = i * 2.2;
      return mass(placed(broken([0, 0, 0.12], [0.055, 0.055, 0.2 + 0.1 * own(i)], 11, i, 0.72), [cos(a) * 0.26, sin(a) * 0.16, z], undefined, [cos(a), sin(a) + 0.2, -0.4]), PAINT.rime, 0.02);
    }),
    ...[-0.95, 0.12, 0.95].map((z, i) => mass(rough(egg([0.22 * (i % 2 ? -0.3 : 1), 0.12, z], [0.17, 0.1, 0.2]), 0.07, 7, i), PAINT.rime, 0.03)),
  ], { cell: 0.046 });
};

/** The Terrible Old Man's Spanish gold: a cob, struck by hand and never round, the cross and its castles on one face, the pillars and the waves on the other. */
export const coin = (): THREE.BufferGeometry => {
  const flan: Field = (x, y, z) => {
    const a = Math.atan2(y, x), r = 0.94 + 0.045 * sin(a * 3 + 1) + 0.035 * sin(a * 5 + 2.4) - 0.09 * Math.max(0, cos(a - 0.8)) ** 12;
    return Math.max(Math.hypot(x, y) - r, Math.abs(z - 0.05 * x * y) - 0.085) - 0.015;
  };
  const up = (d: Field): ReturnType<typeof mass> => mass(d, PAINT.gold, 0.025);
  return body([
    mass(flan, PAINT.gold, 0),
    up(hoop([0.03, -0.02, 0.1], 0.72, 0.045)), up(hoop([-0.02, 0.03, -0.1], 0.7, 0.045)),
    up(block([0.03, -0.02, 0.1], [0.055, 0.56, 0.05], 0.02)), up(block([0.03, -0.02, 0.1], [0.56, 0.055, 0.05], 0.02)),
    ...around(4, (a) => up(block([0.03 + cos(a) * 0.53, -0.02 + sin(a) * 0.53, 0.1], [0.05 + 0.1 * Math.abs(sin(a)), 0.05 + 0.1 * Math.abs(cos(a)), 0.05], 0.02))),
    ...around(4, (a, i) => up(i % 2 ? block([0.03 + cos(a + PI / 4) * 0.4, -0.02 + sin(a + PI / 4) * 0.4, 0.1], [0.085, 0.1, 0.055], 0.02) : egg([0.03 + cos(a + PI / 4) * 0.4, -0.02 + sin(a + PI / 4) * 0.4, 0.1], [0.1, 0.085, 0.06]))),
    ...around(22, (a, i) => up(egg([cos(a) * 0.835, sin(a) * 0.835, i % 3 ? 0.095 : 0.08], [0.04, 0.04, 0.04]))),
    ...[-0.3, 0.3].map((x) => up(limbOf([x, -0.35, -0.1], [x, 0.42, -0.1], 0.06, 0.05))),
    ...[-0.42, -0.3].map((y) => up(rope([[-0.5, y, -0.1], [-0.25, y + 0.08, -0.1], [0, y, -0.1], [0.25, y + 0.08, -0.1], [0.5, y, -0.1]], [0.035, 0.035]))),
  ], { cell: 0.042 });
};

/** A stroke of a sign as light: it swells and thins as a pen's does, a finer line running beside it. */
const stroke = (pts: V3[], r: number, paint: Paint = PAINT.light): THREE.BufferGeometry[] => [
  wire(pts, r, r * 0.45, paint, 0, false, 7),
  wire(pts.map(([x, y, z], i): V3 => [x + 0.1 + 0.03 * sin(i * 2), y - 0.07, z - 0.09]), r * 0.28, r * 0.12, PAINT.spark, 0, false, 4),
];
const flat = (pts: [number, number][]): V3[] => pts.map(([x, y], i) => [x, y, 0.07 * sin(i * 1.7)]);

/** Of the signs cut in the Silver Key: a stem that curls over at its head into a hook, crossed twice, a spark in the hook. */
export const cipherhook = (): THREE.BufferGeometry =>
  solid([
    ...stroke(flat([[-0.12, -1.15], [-0.22, -0.5], [-0.2, 0.1], [-0.05, 0.7], [0.32, 1.02], [0.7, 0.76], [0.62, 0.32], [0.36, 0.3]]), 0.115),
    ...stroke(flat([[-0.68, -0.46], [-0.2, -0.24], [0.4, -0.22]]), 0.085),
    ...stroke(flat([[0.46, -0.66], [0, -0.86], [-0.55, -0.8]]), 0.075),
    ball(0.13, PAINT.spark, [0.33, 0.62, 0]),
    ...[[-0.72, 0.36], [-0.62, 0.62], [0.66, -0.3]].map(([x, y]) => ball(0.06, PAINT.light, [x!, y!, 0])),
  ]);

/** Of the signs cut in the Silver Key: three tines on a bow, a ring hung under it, off its middle. */
export const cipherfork = (): THREE.BufferGeometry =>
  solid([
    ...stroke(flat([[-0.78, 1.02], [-0.7, 0.4], [-0.35, 0.06], [0.06, 0], [0.46, 0.1], [0.72, 0.46], [0.62, 1.08]]), 0.11),
    ...stroke(flat([[0.05, 1.2], [-0.04, 0.6], [0.03, 0], [0.12, -0.44]]), 0.095),
    wire(around(13, (a): V3 => [0.2 + cos(a * 1.08 + 1.5) * 0.33, -0.78 + sin(a * 1.08 + 1.5) * 0.37, 0.05 * sin(a * 2)]), 0.09, 0.05, PAINT.light),
    ball(0.1, PAINT.spark, [0.2, -0.78, 0]),
    ...[[-0.45, -0.4], [-0.36, -0.66], [-0.2, -0.9]].map(([x, y]) => ball(0.055, PAINT.light, [x!, y!, 0])),
  ]);

/** Of the signs cut in the Silver Key: a lidless eye on its side, struck through, a tail running from its corner. */
export const ciphereye = (): THREE.BufferGeometry =>
  solid([
    ...stroke(flat([[-1, 0.1], [-0.55, 0.46], [0, 0.6], [0.55, 0.42], [0.95, 0]]), 0.105),
    ...stroke(flat([[0.95, 0], [0.45, -0.34], [-0.1, -0.42], [-0.6, -0.24], [-1, 0.1]]), 0.09),
    ...stroke(flat([[0.95, 0], [0.86, -0.5], [0.45, -0.92], [-0.05, -1], [-0.32, -0.78]]), 0.08),
    ...stroke(flat([[-0.36, 1], [-0.12, 0.2], [0.12, -0.7]]), 0.065),
    wire(around(9, (a): V3 => [-0.06 + cos(a * 1.1) * 0.22, 0.08 + sin(a * 1.1) * 0.22, 0]), 0.06, 0.035, PAINT.light),
    ball(0.1, PAINT.spark, [-0.06, 0.08, 0.02]),
  ]);

/** A torch: a knotted stick, its head of rag bound on with cord and thick with pitch, charred to a crust with the fire in its cracks (its flames: render/shotFire.ts). */
export const brand = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(rough(rope([[0.04, 0, -1.65], [-0.03, 0.02, -0.9], [0.02, -0.02, -0.2], [0, 0, 0.5]], [0.1, 0.12, 0.11, 0.12]), 0.03, 5, 2), PAINT.darkWood, 0),
      ...[[-1.15, 0.8], [-0.45, 3.4]].map(([z, a]) => mass(egg([cos(a!) * 0.1, sin(a!) * 0.1, z!], [0.075, 0.075, 0.09]), PAINT.darkWood, 0.05)),
      mass(rough(egg([0, 0, 0.82], [0.36, 0.35, 0.46]), 0.11, 4.4, 5), PAINT.char, 0.05),
      ...[0.36, 0.5, 0.64].map((z, i) => mass(hoop([0, 0, z], 0.2 + i * 0.065, 0.04, [0.16 * (i % 2 ? 1 : -1), 0.12, 0]), PAINT.cord, 0.01)),
      ...Array.from({ length: 7 }, (_, i) => cut(rope([[cos(i * 0.9) * 0.36, sin(i * 0.9) * 0.36, 0.6 + 0.08 * (i % 3)], [cos(i * 0.9 + 0.35) * 0.4, sin(i * 0.9 + 0.35) * 0.4, 0.84], [cos(i * 0.9 + 0.1) * 0.3, sin(i * 0.9 + 0.1) * 0.3, 1.12]], [0.025, 0.05, 0.03]), PAINT.light, 0)),
    ], { cell: 0.05 }),
    ...[0, 1, 2].map((i) => wire([[0.2 * cos(i * 2), 0.2 * sin(i * 2), 0.4], [0.34 * cos(i * 2), 0.34 * sin(i * 2), 0.12], [0.26 * cos(i * 2 + 0.6), 0.28 * sin(i * 2 + 0.6), -0.14]], 0.03, 0.012, PAINT.cord, SNAKE, false, 4)),
  ]);

/** A javelin (2026-12-21, Phase 16a: the Men of Leng's, and the moon-beasts' from their slaves): a hewn shaft, a leaf of black iron on a socket, ridged, its edge ground bright, cord bound behind it and at the grip. */
export const javelin = (): THREE.BufferGeometry => {
  const leaf = (z: number): number => 0.15 * Math.max(0, sin(PI * Math.min(1, Math.max(0, (z - 0.88) / 0.72) ** 0.62)));
  return solid([
    lathe([[-1.6, 0.012], [-1.56, 0.036], [-1.1, 0.045], [0, 0.052], [0.72, 0.048]], PAINT.wood, {}, 9),
    lathe([[0.52, 0.056], [0.56, 0.072], [0.8, 0.064], [0.95, 0.04]], PAINT.iron, {}, 10),
    ...[1, -1].map((s) => sheet((u, v): V3 => { const z = 0.86 + 0.74 * u, w = leaf(z); return [(v * 2 - 1) * w, s * 0.042 * (1 - Math.abs(v * 2 - 1)) * Math.min(1, w * 14), z]; }, 16, 4, PAINT.iron)),
    ...[-0.34, -0.29, -0.24, -0.19, -0.14, -0.09, -0.04, 0.44, 0.48].map((z) => part(new TorusGeometry(0.052, 0.014, 5, 10), PAINT.cord, { at: [0, 0, z], rot: [0.09, 0.05, 0] })),
    ...[0, 1, 2].map((i) => sheet((u, v): V3 => [cos(i * 2.1) * (0.05 + (0.09 * v) * (1 - 0.6 * u)), sin(i * 2.1) * (0.05 + (0.09 * v) * (1 - 0.6 * u)), -1.02 - 0.42 * u - 0.1 * v], 5, 2, PAINT.feather)),
  ]);
};

/** A man-lizard's dart (2026-12-22, Phase 18a: "poison darts", blown from its tube): a sliver of dark wood, its barbed head wet with the poison and hung with it, a tuft of down behind to stop the tube. */
export const blowdart = (): THREE.BufferGeometry =>
  solid([
    lathe([[-1.15, 0.06], [-0.6, 0.075], [0.5, 0.085], [0.86, 0.075], [1.52, 0.006]], PAINT.darkWood, {}, 9),
    body([
      mass(rope([[0, 0, 0.7], [0, -0.01, 1.0], [0, 0, 1.42]], [0.1, 0.105, 0.02]), PAINT.venom, 0),
      mass(egg([0, -0.09, 0.92], [0.075, 0.1, 0.1]), PAINT.venom, 0.05),
    ], { cell: 0.04 }),
    ...[0, 1, 2].map((i) => lathe([[0.42 + i * 0.05, 0.08], [0.445 + i * 0.05, 0.105], [0.47 + i * 0.05, 0.08]], PAINT.cord, {}, 8)),
    ...around(16, (a, i) => sheet((u, v): V3 => { const r = 0.06 + (0.2 + 0.08 * own(i)) * u ** 0.7, b = a + (v - 0.5) * 0.5 * u; return [cos(b) * r, sin(b) * r, -0.85 - 0.62 * u - 0.1 * own(i, 2)]; }, 5, 2, PAINT.silk, FLAP)),
  ]);

/** Lilith's Black Moon: a crescent of night, its horns drawn out fine, the old seas on its face, and the light it covers standing all along its edge. */
export const crescent = (): THREE.BufferGeometry => {
  const moon = (big: number, off: number, small: number): Field => less(egg([0, 0, 0], [big, big, 0.24]), placed((x, y) => Math.hypot(x, y) - small, [off, 0, 0]));
  const horns = Array.from({ length: 25 }, (_, i): V3 => { const a = 0.62 + (i / 24) * (2 * PI - 1.24); return [cos(a) * 1.05, sin(a) * 1.05, 0]; });
  return solid([
    body([
      mass(rough(moon(1.05, 0.42, 0.86), 0.035, 4, 2), PAINT.dread, 0),
      ...[[-0.72, 0.36, 0.13], [-0.8, -0.1, 0.1], [-0.62, -0.5, 0.15], [-0.34, 0.82, 0.08]].flatMap(([x, y, r]) => [1, -1].map((s) => cut(egg([x!, y!, s * 0.24], [r!, r!, 0.1]), PAINT.black, 0.03))),
    ], { cell: 0.045 }),
    wire(horns.slice(0, 13).reverse(), 0.045, 0.012, PAINT.light, 0, false, 5),
    wire(horns.slice(12), 0.045, 0.012, PAINT.light, 0, false, 5),
    ...[1, -1].map((s) => ball(0.07, PAINT.spark, [cos(0.62) * 1.04, s * sin(0.62) * 1.04, 0])),
  ]);
};

/** A bar of what Zann played, torn off and flying: the five strings of its stave thrumming, the notes on them black and wet as if newly written. */
export const note = (): THREE.BufferGeometry => {
  const string = (k: number, t: number): V3 => [1.05 - 2.1 * t, (k - 2) * 0.2 + 0.24 * sin(t * 5 + 0.4) * (0.4 + 0.6 * t), 0.24 * cos(t * 4 + k * 0.12)];
  const head = (k: number, t: number, stem: number): THREE.BufferGeometry[] => {
    const [x, y, z] = string(k, t);
    return [
      ball(0.19, PAINT.black, [x, y, z], [1.35, 0.88, 0.9]),
      ball(0.215, PAINT.light, [x, y, z - 0.03], [1.35, 0.88, 0.5]),
      wire([[x + 0.2, y, z], [x + 0.21, y + stem * 0.6, z], [x + 0.2, y + stem, z]], 0.045, 0.04, PAINT.black, 0, true, 6),
    ];
  };
  const [a, b] = [string(1, 0.34), string(2, 0.68)];
  return solid([
    ...[0, 1, 2, 3, 4].map((k) => wire(Array.from({ length: 12 }, (_, i) => string(k, i / 11)), 0.028, 0.012, PAINT.light, SNAKE, false, 5)),
    ...head(1, 0.34, 0.86), ...head(2, 0.68, 0.72), ...head(3.4, 0.08, -0.7),
    wire([[a[0] + 0.2, a[1] + 0.84, a[2]], [b[0] + 0.2, b[1] + 0.7, b[2]]], 0.085, 0.085, PAINT.black, 0, true, 6),
  ]);
};

/** A front of sound: a ring of breath, warped, its edge beaten into ripples. */
const front = (at: V3, r: number, thick: number, n: number, deep: number, rot: V3, paint: Paint, move = 0): THREE.BufferGeometry => {
  const g = new TorusGeometry(r, thick, 6, 44);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + deep * sin(a * n);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) + deep * 1.4 * cos(a * n));
  }
  g.computeVertexNormals();
  return part(g, paint, { at, rot, move });
};

/** The Whisperer's voice (2026-12-14, Phase 12): "a horrible buzzing": fronts of it packed close as an insect's wing beats, the foremost widest, each beaten into fine teeth, and the knot it is spoken from. */
export const ripple = (): THREE.BufferGeometry =>
  solid([
    ...[0, 1, 2, 3, 4, 5].map((i) => front([0, 0, 0.75 - i * 0.3], 0.95 - i * 0.13, 0.05 - 0.004 * i, 22 - 2 * i, 0.035, [0.06 * (i % 2 ? 1 : -1), 0.05, 0], i % 2 ? PAINT.chill : PAINT.light)),
    ball(0.13, PAINT.spark, [0, 0, -0.95], [1, 1, 1.8]),
  ]);

/** The High Priest's flute (2026-12-22, Phase 16c): a loathsome note, a sour thread that writhes as it flies, warped rings of it strung unevenly along it, none round and none square to it, and a bright wet head. */
export const skirl = (): THREE.BufferGeometry => {
  const along = (t: number): V3 => [0.3 * sin(t * 7 + 0.4) * (0.4 + 0.6 * t), 0.26 * cos(t * 5.2), 1.25 - 2.7 * t];
  return solid([
    ball(0.15, PAINT.spark, along(0), [0.9, 0.75, 1.7], SNAKE),
    wire(Array.from({ length: 12 }, (_, i) => along(i / 11)), 0.115, 0.015, PAINT.light, SNAKE),
    wire(Array.from({ length: 12 }, (_, i): V3 => { const [x, y, z] = along(i / 11); return [x + 0.14 * cos(i * 1.6), y + 0.14 * sin(i * 1.6), z]; }), 0.04, 0.01, PAINT.chill, SNAKE),
    front(along(0.1), 0.78, 0.06, 5, 0.09, [0.4, -0.25, 0.3], PAINT.light, SNAKE),
    front(along(0.3), 0.42, 0.05, 3, 0.16, [-0.55, 0.3, 0], PAINT.chill, SNAKE),
    front(along(0.48), 0.6, 0.045, 4, 0.13, [0.3, 0.6, 0.8], PAINT.light, SNAKE),
    front(along(0.68), 0.34, 0.035, 3, 0.18, [0.2, -0.6, 0.4], PAINT.chill, SNAKE),
    front(along(0.84), 0.22, 0.03, 4, 0.14, [-0.3, -0.5, 0.4], PAINT.light, SNAKE),
  ]);
};

/** The Daemon Pipers' note (2026-12-24, Phase 20c): "the thin, monotonous whine of accursed flutes", seen as breath is seen in the cold: one pale ring of it, rolled over on itself as smoke is, a lesser askew in its wake, and
 * the thread of breath they are blown on. */
export const tone = (): THREE.BufferGeometry =>
  solid([
    front([0, 0, 0.5], 0.76, 0.14, 3, 0.05, [0.14, 0.1, 0], PAINT.chill),
    front([0, 0, 0.5], 0.76, 0.045, 3, 0.05, [0.14, 0.1, 0], PAINT.light),
    front([0.07, -0.05, -0.2], 0.42, 0.09, 3, 0.09, [-0.42, 0.3, 0], PAINT.chill),
    front([-0.05, 0.04, -0.72], 0.22, 0.06, 2, 0.12, [0.35, -0.45, 0], PAINT.chill),
    wire([[0, 0, 0.55], [0.07, -0.04, 0.05], [-0.06, 0.05, -0.5], [0.05, 0, -1.3]], 0.05, 0.012, PAINT.light, SNAKE),
  ]);

/** The Black Pharaoh's crux ansata: heavy old gold, its arms flared, bands of lapis set across them, a light held in the loop. */
export const ankh = (): THREE.BufferGeometry => {
  const flare = (from: V3, to: V3, a: number, b: number): Field => { const f = limbOf([from[0], from[1], 0], [to[0], to[1], 0], a, b); return (x, y, z) => Math.max(f(x, y, z * 0.4), Math.abs(z) - 0.115); };
  const loop: Field = (x, y, z) => { const u = x / (0.33 + 0.12 * Math.min(1, Math.max(0, (y - 0.3) / 0.8))), v = (y - 0.72) / 0.5; return Math.max(Math.abs(Math.hypot(u, v) - 1) * 0.36 - 0.1, Math.abs(z) - 0.11); };
  return solid([
    body([
      mass(loop, PAINT.gold, 0),
      mass(flare([0, 0.16, 0], [0, -1.18, 0], 0.115, 0.2), PAINT.gold, 0.05),
      ...[-1, 1].map((s) => mass(flare([0, 0.12, 0], [s * 0.66, 0.12, 0], 0.11, 0.19), PAINT.gold, 0.05)),
      ...[-0.42, -0.74, -1.06].map((y) => mass(block([0, y, 0], [0.2, 0.05, 0.135], 0.02), PAINT.lapis, 0)),
      ...[-1, 1].map((s) => mass(block([s * 0.5, 0.12, 0], [0.045, 0.19, 0.135], 0.02), PAINT.lapis, 0)),
      mass(egg([0, 0.12, 0], [0.12, 0.12, 0.17]), PAINT.lapis, 0),
    ], { cell: 0.045 }),
    ball(0.17, PAINT.light, [0, 0.76, 0], [0.85, 1.25, 0.7]),
  ]);
};

/** Hypnos' poppy: four broad crumpled petals, dark at the claw, a ring of black stamens dusted with pollen, the ribbed head of seeds; a petal or two shed behind it. */
export const poppy = (): THREE.BufferGeometry => {
  const petal = (a: number, big: number, back: number) => (u: number, v: number): V3 => {
    const w = (v - 0.5) * 2.05, r = 0.08 + big * u ** 0.8 * (1 - 0.13 * w * w), b = a + w * 0.72 * u ** 0.35, crimp = 0.055 * sin(w * 9 + a * 3) * u * u;
    return [cos(b) * r, sin(b) * r, back + 0.42 * u * u + 0.09 * w * w + crimp];
  };
  const seed: V3 = [0, 0, 0.02];
  return solid([
    ...[0, PI].map((a) => sheet(petal(a + 0.2, 1.06, -0.3), 9, 14, PAINT.petal, FLAP)),
    ...[PI / 2, -PI / 2].map((a) => sheet(petal(a + 0.1, 0.94, -0.2), 9, 14, PAINT.petal, FLAP)),
    body([mass(turned([[-0.26, 0.09], [-0.1, 0.2], [0.1, 0.23], [0.2, 0.19]], seed), PAINT.weed, 0.04), mass(egg([0, 0, 0.24], [0.25, 0.25, 0.05]), PAINT.weed, 0.02), ...around(8, (a) => cut(limbOf([0, 0, 0.3], [cos(a) * 0.25, sin(a) * 0.25, 0.28], 0.022, 0.022), PAINT.black, 0))], { cell: 0.035 }),
    ...around(22, (a, i) => { const r = 0.34 + 0.1 * own(i), z = 0.16 + 0.1 * own(i, 2); return solid([wire([[cos(a) * 0.12, sin(a) * 0.12, -0.16], [cos(a) * r * 0.8, sin(a) * r * 0.8, z - 0.1], [cos(a) * r, sin(a) * r, z]], 0.012, 0.008, PAINT.black, 0, false, 3), ball(0.035, i % 3 ? PAINT.black : PAINT.spark, [cos(a) * r, sin(a) * r, z])]); }),
    wire([[0, 0, -0.26], [0.03, -0.02, -0.7], [-0.05, 0.06, -1.25]], 0.05, 0.035, PAINT.weed, SNAKE),
    sheet((u, v): V3 => [0.5 + 0.3 * (u - 0.5), 0.35 + 0.34 * (v - 0.5), -0.95 + 0.14 * sin(u * 4) + 0.1 * v], 5, 5, PAINT.petal, FLAP),
  ]);
};

/** The Yellow Sign, turning: three arms hooked out of one heart, none quite the length of another, fraying to threads at their ends. */
export const sign = (): THREE.BufferGeometry => {
  const arm = (a: number, long: number, twist: number, off = 0): V3[] => Array.from({ length: 8 }, (_, i) => { const t = i / 7, r = 0.08 + long * t; return [cos(a + twist * t * t + off * t) * r, sin(a + twist * t * t + off * t) * r, 0.1 * sin(t * 4)]; });
  return solid([
    ...around(3, (a, i) => solid([
      wire(arm(a + 0.12 * i, 1.12 - 0.1 * i, 1.9 + 0.2 * i), 0.17, 0.02, PAINT.light, 0, false, 7),
      wire(arm(a + 0.12 * i, 0.9 - 0.1 * i, 1.2, 0.3), 0.07, 0.01, PAINT.light, 0, false, 5),
      wire(arm(a + 0.12 * i, 0.62, 2.9), 0.06, 0.012, PAINT.spark, 0, false, 5),
      ball(0.075, PAINT.spark, arm(a + 0.12 * i, 1.12 - 0.1 * i, 1.9 + 0.2 * i)[7]!),
    ])),
    ball(0.21, PAINT.spark, [0, 0, 0.03], [1, 1, 0.7]),
    wire(around(14, (a): V3 => [cos(a * 1.05) * 0.4, sin(a * 1.05) * 0.4, -0.05]), 0.03, 0.02, PAINT.light, 0, false, 5),
  ]);
};

/** The Ancient Ones' seal: a slab of their masonry, bevelled, a border of their characters round it, the seal cut deep and burning. */
export const tablet = (): THREE.BufferGeometry =>
  body([
    mass(rough(block([0, 0, 0], [0.72, 0.98, 0.19], 0.07), 0.04, 3, 2), PAINT.basalt, 0),
    cut(both(block([0, 0, 0.26], [0.58, 0.84, 0.12], 0.03), (x, y, z) => -block([0, 0, 0.26], [0.5, 0.76, 0.4], 0.03)(x, y, z)), PAINT.ink, 0),
    cut(hoop([0, 0.12, 0.2], 0.33, 0.05), PAINT.light, 0),
    ...around(3, (a) => cut(rope([[0, 0.12, 0.2], [cos(a + PI / 2) * 0.17, 0.12 + sin(a + PI / 2) * 0.17, 0.2], [cos(a + PI / 2 + 0.5) * 0.33, 0.12 + sin(a + PI / 2 + 0.5) * 0.33, 0.2]], [0.05, 0.045]), PAINT.light, 0)),
    ...[-0.32, -0.16, 0, 0.16, 0.32].map((x, i) => cut(rope([[x, -0.42, 0.2], [x + 0.05 * (i % 2 ? 1 : -1), -0.53, 0.2], [x, -0.64, 0.2]], [0.028, 0.028]), PAINT.light, 0)),
    cut(broken([0.68, 0.94, 0.1], [0.32, 0.34, 0.4], 13, 5), PAINT.broken, 0),
    cut(rope([[-0.74, -0.3, 0.2], [-0.42, -0.24, 0.2], [-0.3, -0.42, 0.2]], [0.04, 0.025, 0.01]), PAINT.ink, 0),
    mass(broken([0.86, 1.02, 0.1], [0.16, 0.14, 0.13], 11, 9), PAINT.basalt, 0),
    mass(broken([0.62, 1.2, -0.1], [0.1, 0.09, 0.1], 11, 13), PAINT.basalt, 0),
  ], { cell: 0.05 });

/** A block of the Gnorri's "singular labyrinths" (2026-12-21, Phase 16b; the throw invented, fitting): sea-worn stone, the labyrinth cut small on two of its faces, limpets and weed on it. */
export const meander = (): THREE.BufferGeometry => {
  const way: [number, number][] = [[-0.5, -0.52], [0.5, -0.52], [0.5, 0.5], [-0.46, 0.5], [-0.46, -0.24], [0.22, -0.24], [0.22, 0.22], [-0.16, 0.22], [-0.16, 0]];
  return solid([
    body([
      mass(rough(block([0, 0, 0], [0.66, 0.52, 0.72], 0.09), 0.07, 3, 3), PAINT.basalt, 0),
      cut(rope(way.map(([x, z]): V3 => [x, 0.53, z]), [0.065, 0.065]), PAINT.ink, 0.01),
      cut(rope(way.map(([x, z]): V3 => [0.67, x * 0.78, z]), [0.055, 0.055]), PAINT.ink, 0.01),
      cut(broken([-0.7, 0.44, 0.7], [0.32, 0.32, 0.36], 13, 73), PAINT.broken, 0),
      ...[[-0.3, 0.3, 0.76, 0.12], [0.02, 0.1, 0.78, 0.09], [-0.12, -0.18, 0.77, 0.13], [0.3, -0.3, 0.77, 0.08]].map(([x, y, z, r]) => mass(turned([[0, r!], [r! * 1.1, r! * 0.22]], [x!, y!, z! - 0.03]), PAINT.oldBone, 0.02)),
    ], { cell: 0.052 }),
    ...Array.from({ length: 6 }, (_, i) => sheet((u, v): V3 => [-0.6 + 0.16 * i + (v - 0.5) * 0.13 * sin(PI * Math.min(1, u + 0.2)), -0.46 - 0.12 * sin(u * 5 + i), -0.6 - (0.75 + 0.35 * own(i)) * u], 9, 1, PAINT.weed, SNAKE)),
  ]);
};

/** The reanimated dead's stone (2026-12-02): a block of "the centuried wall", its corners gone round, old mortar crusted on two faces, one corner broken and pale within. */
export const masonry = (): THREE.BufferGeometry =>
  body([
    mass(rough(block([0, 0, 0], [0.54, 0.42, 0.84], 0.07), 0.065, 3, 1), PAINT.granite, 0),
    mass(rough(block([0, 0.42, 0], [0.5, 0.06, 0.78], 0.04), 0.11, 4.6, 4), PAINT.mortar, 0.02),
    mass(rough(block([-0.54, -0.03, 0.05], [0.055, 0.34, 0.7], 0.04), 0.11, 4.6, 9), PAINT.mortar, 0.02),
    cut(broken([0.56, -0.36, 0.84], [0.46, 0.42, 0.5], 14, 5), PAINT.broken, 0),
    ...Array.from({ length: 6 }, (_, i) => mass(broken([0.9 * cos(i * 2.4), 0.72 * sin(i * 2.4), 0.6 - 0.34 * i], [0.1 + 0.05 * own(i), 0.09, 0.11], 11, i), i % 2 ? PAINT.mortar : PAINT.granite, 0)),
  ], { cell: 0.055 });

/** The Innsmouth hybrid's lantern (2026-12-07): "lanterns bobbing in the darkness": a ship's lantern, its cage of rusted iron and its vented cap, thick glass, the wick burning in it, the bail it hung by. */
export const lantern = (): THREE.BufferGeometry =>
  solid([
    lathe([[-0.52, 0.4], [-0.3, 0.45], [0, 0.47], [0.3, 0.45], [0.5, 0.4]], PAINT.glass, {}, 18),
    lathe([[-0.45, 0.05], [-0.36, 0.17], [-0.12, 0.2], [0.14, 0.11], [0.36, 0.01]], PAINT.ember, {}, 10),
    ball(0.11, PAINT.spark, [0, 0, -0.18], [1, 1, 1.7]),
    lathe([[-0.92, 0.01], [-0.9, 0.42], [-0.82, 0.52], [-0.72, 0.52], [-0.68, 0.45], [-0.54, 0.47], [-0.5, 0.42]], PAINT.rust, {}, 18),
    lathe([[0.48, 0.42], [0.52, 0.5], [0.58, 0.5], [0.72, 0.34], [0.76, 0.24], [0.92, 0.24], [0.95, 0.31], [1.02, 0.29], [1.12, 0.1], [1.13, 0.01]], PAINT.rust, {}, 18),
    ...around(6, (a) => wire([[cos(a) * 0.46, sin(a) * 0.46, -0.56], [cos(a) * 0.55, sin(a) * 0.55, -0.1], [cos(a) * 0.55, sin(a) * 0.55, 0.14], [cos(a) * 0.46, sin(a) * 0.46, 0.55]], 0.034, 0.034, PAINT.iron, 0, false, 5)),
    ...[-0.18, 0.18].map((z) => part(new TorusGeometry(0.54, 0.026, 6, 22), PAINT.iron, { at: [0, 0, z] })),
    wire([[0.5, 0, 0.56], [0.52, 0.1, 1.0], [0.28, 0.2, 1.42], [-0.28, 0.2, 1.42], [-0.52, 0.1, 1.0], [-0.5, 0, 0.56]], 0.03, 0.03, PAINT.iron, 0, false, 5),
  ]);
