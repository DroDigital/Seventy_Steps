/**
 * What comes down a room from its far end (2026-12-31): it was a row of rings on the floor and nothing that made them. In the cells under Y'ha-nthlei the water draws
 * back along the floor and heaps itself up against the far wall, and comes on as a bore, its lip curling over; in the warren under the old city the wind off the peaks
 * brings the snow with it, a wall from side to side; and in the Rue d'Auseil it is the music, five strings from house to house that shriek as they come, the setts
 * leaping under them and the leaves of a manuscript whirled along behind. Its front is where the simulation strikes (systems/dungeonTraps.ts), row for row.
 * Render only.
 */

import * as THREE from 'three';
import { TIDE_LOOK } from '../../data/trapLooksBreath';
import { TRAP } from '../../data/tuning';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { noise3 } from '../sculpt';
import { CLOTH, flat, hewn, lightOf, mesh, own, STONE, type Geo } from './kit';
import type { MakeTrap, TrapMoment, TrapStage } from './made';
import { toWall } from './sway';
import { bits, drops, dust, often } from './trapFx';

const T = TIDE_LOOK;
/** The lane it comes down, in its own metres: z along it from the first row, x across; its sides at each row. */
interface Lane { frame: THREE.Group; rows: { z: number; x0: number; x1: number }[]; way: { x: number; z: number }; at(x: number, y: number, z: number): { x: number; y: number; z: number } }
/** How it stands: `front`, metres down the lane; `there`, 0..1 how much of it there is; `coming`, whether it moves. */
interface Now { m: TrapMoment; front: number; there: number; coming: boolean; x0: number; x1: number }
interface Front { step(n: Now): void; row?(k: number): void; drop?(): void }

const smooth = (t: number): number => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const any = (a: number, b: number): number => a + (b - a) * Math.random();

/** Water: a bore from wall to wall, its lip over its face. */
function undertow(lane: Lane, s: TrapStage): Front {
  const L = T.undertow;
  // its section, from the tail of its back over the crest and down its face to the foot: z, y (shares of its height), its colour
  const cut: readonly (readonly [number, number, Rgb])[] = [
    [-T.back, 0.0, L.deep], [-1.9, 0.13, L.deep], [-1.25, 0.34, mixRgb(L.deep, L.face, 0.4)], [-0.7, 0.62, L.face], [-0.3, 0.86, mixRgb(L.face, L.crest, 0.25)], [0, 1, mixRgb(L.face, L.crest, 0.8)], [0.24, 0.98, L.crest], [0.4, 0.84, L.crest], [0.42, 0.7, mixRgb(L.face, L.crest, 0.75)],
    [0.27, 0.62, scaleRgb(L.face, 0.7)], [0.13, 0.45, L.deep], [0.13, 0.27, scaleRgb(L.face, 0.85)], [0.32, 0.12, mixRgb(L.face, L.crest, 0.45)], [0.55, 0.07, L.crest], [T.foot, 0, mixRgb(L.face, L.crest, 0.6)],
  ];
  const [nx, nz] = [T.across, T.cuts];
  // the same, drawn as one line through those points; and how much of each place is foam
  const line = new THREE.CatmullRomCurve3(cut.map(([z, y]) => new THREE.Vector3(0, y, z)), false, 'centripetal');
  const drawn = Array.from({ length: nz }, (_, j) => {
    const t = (j / (nz - 1)) ** 0.8; // (closer together toward its lip and its face)
    const at = line.getPoint(t);
    const k = Math.min(cut.length - 2, Math.floor(t * (cut.length - 1)));
    const rgb = mixRgb(cut[k]![2], cut[k + 1]![2], t * (cut.length - 1) - k);
    const foam = Math.min(1, Math.max(0, (rgb[0] - L.face[0]) / (L.crest[0] - L.face[0])));
    return { z: at.z, y: Math.max(0, at.y), rgb: foam > 0 ? L.face : rgb, foam };
  });
  const geo = new THREE.BufferGeometry();
  const [p, c] = [new THREE.BufferAttribute(new Float32Array(nx * nz * 3), 3), new THREE.BufferAttribute(new Float32Array(nx * nz * 3), 3)];
  p.setUsage(THREE.DynamicDrawUsage);
  c.setUsage(THREE.DynamicDrawUsage);
  const index: number[] = [];
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) index.push(i * nz + j, i * nz + j + 1, (i + 1) * nz + j, (i + 1) * nz + j, i * nz + j + 1, (i + 1) * nz + j + 1);
  geo.setIndex(index);
  geo.setAttribute('position', p);
  geo.setAttribute('color', c);
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nx * nz * 2), 2));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nx * nz * 3), 3));
  const wet = lightOf(0.1, { gloss: [1, 42, 0.75] });
  wet.side = THREE.DoubleSide;
  const body = mesh(geo, wet);
  body.frustumCulled = false;
  lane.frame.add(body);
  const lay = ({ m, front, there, x0, x1 }: Now): void => {
    for (let i = 0; i < nx; i++) {
      const u = i / (nx - 1);
      const x = x0 + (x1 - x0) * u;
      const swell = 0.8 + 0.13 * Math.sin(x * 1.7 + m.time * 5.1) + 0.09 * Math.sin(x * 4.3 - m.time * 7.7);
      const lag = 0.34 * Math.sin(x * 0.9 + 1.3) + 0.12 * Math.sin(x * 3.1 + m.time * 6);
      for (let j = 0; j < nz; j++) {
        const { z, y, rgb, foam } = drawn[j]!;
        const rough0 = noise3(x * 5.5 + 9, j * 0.42 - m.time * 5, m.time * 3.1);
        const boil = foam * (rough0 - 0.42) * 0.42; // its lip is no edge, but a heap of water falling to pieces
        const chop = 0.03 * Math.sin(x * 5.5 + j * 0.7 + m.time * 11) * (j && j < nz - 1 ? 1 : 0);
        p.setXYZ(i * nz + j, x, Math.max(0.012, (T.high * y * swell + boil) * there + chop * there), front + z * (0.45 + 0.55 * there) + lag + chop + boil * 0.8);
        const white = foam > 0 && noise3(x * 11, j * 0.9 - m.time * 7, m.time * 2.3 + 4) < 0.18 + 0.6 * foam ? 0.75 + 0.5 * rough0 : 0;
        const streak = 0.8 + 0.42 * noise3(x * 3.3 + 40, j * 0.12 - m.time * 2.2, 3); // its face is streaked by what it draws up
        for (let q = 0; q < 3; q++) c.setComponent(i * nz + j, q, white ? L.crest[q]! * white : rgb[q]! * streak);
      }
    }
    p.needsUpdate = c.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return {
    step(n) {
      const { m, front, there, coming, x0, x1 } = n;
      body.visible = there > 0.01;
      if (body.visible) lay(n);
      if (!m.near) return;
      const [way, last] = [lane.way, lane.rows.at(-1)!.z];
      if (m.warn > 0) { // what lies on the floor runs back toward it, faster and faster
        for (let k = often(26 + 60 * m.warn, m.dt); k > 0; k--) {
          const at = lane.at(any(x0, x1), 0.03, any(1.5, last));
          const v = 1.5 + 6 * m.warn * Math.random();
          s.particles.spawn({ ...at, vx: -way.x * v, vy: 0.05, vz: -way.z * v, life: 0.7, size: 0.05, color: scaleRgb(L.crest, 0.75), alpha: 0.75, shape: 'streak', stretch: 0.13, drag: 0.1, gravity: 0 });
        }
      }
      if (there < 0.15) return;
      const rate = coming ? 1 : 0.35 * there;
      for (let k = often(260 * rate, m.dt); k > 0; k--) drops(s.particles, lane.at(any(x0, x1), T.high * there * any(0.7, 1), front + any(-0.1, 0.4)), { n: 1, r: 0.1, out: 0.8, up: 1.9, size: 0.055, color: L.crest, way: { x: way.x * (coming ? 5 : 0.4), y: 0, z: way.z * (coming ? 5 : 0.4) } });
      for (let k = often(150 * rate, m.dt); k > 0; k--) dust(s.particles, lane.at(any(x0, x1), T.high * there * any(0.7, 1.05), front + any(-0.3, 0.5)), { n: 1, r: 0.12, out: 0.4, up: 0.6, size: 0.3, alpha: 0.34, life: 0.8, color: [0.56, 0.68, 0.66], way: { x: way.x * 2, y: 0, z: way.z * 2 } });
    },
    row(k) { // its foam lies there a moment, and it is thrown up the walls
      const r = lane.rows[k]!;
      for (let x = r.x0 + 0.3; x < r.x1; x += 0.5) dust(s.particles, lane.at(x, 0.03, r.z - 0.4 + any(-0.7, 0.7)), { n: 1, r: 0.3, out: 0.1, up: 0, size: 0.3, grow: 1.4, alpha: 0.3, life: 1.8, sink: 0, color: [0.5, 0.64, 0.62] });
      for (const [x, k2] of [[r.x0 + 0.1, 1], [r.x1 - 0.1, -1]] as const) drops(s.particles, lane.at(x, 0.7, r.z), { n: 12, r: 0.25, out: 0.8, up: 4, size: 0.05, color: scaleRgb(L.crest, 0.85), way: { x: lane.way.z * k2, y: 0, z: -lane.way.x * k2 } });
    },
    drop: () => wet.dispose(),
  };
}

/** Snow, and the wind that has it. */
function snowwind(lane: Lane, s: TrapStage): Front {
  const L = T.snow;
  return {
    step({ m, front, there, coming, x0, x1 }) {
      if (!m.near) return;
      const [way, last] = [lane.way, lane.rows.at(-1)!.z];
      const fly = (z0: number, z1: number, v: number, high: number, size: number): void => {
        const at = lane.at(any(x0, x1), any(0.05, high), any(z0, z1));
        s.particles.spawn({ ...at, vx: way.x * v, vy: any(-0.7, 0.5), vz: way.z * v, life: any(0.35, 0.8), size, color: L.near, alpha: 0.95, shape: 'streak', stretch: 0.05, drag: 0.2, gravity: 0.6 });
      };
      if (m.warn > 0) for (let k = often(L.warned * (0.3 + 2.2 * m.warn), m.dt); k > 0; k--) fly(-0.5, last, 2 + 9 * m.warn, 2, 0.026); // it is felt before it is seen: grains of it all down the room
      if (there <= 0.02) return;
      const rate = coming ? 1 : there * (m.warn > 0 ? 0.32 : 0.2);
      for (let k = often(L.puffs * rate, m.dt); k > 0; k--) {
        const h = Math.random() ** 1.3;
        const back = Math.random() ** 2;
        const at = lane.at(any(x0, x1), 0.06 + 1.75 * h * there, front + 0.35 - 0.45 * h - 2.2 * back);
        const v = (coming ? 9 : 0.8) * any(0.6, 1.1);
        s.particles.spawn({
          ...at, vx: way.x * v, vy: any(-0.2, 1.3), vz: way.z * v, life: any(0.28, 0.62), size: any(0.45, 0.95), grow: 1.7, color: mixRgb(L.near, L.far, 0.7 * back + 0.3 * Math.random()), alpha: any(0.26, 0.5) * (1 - 0.5 * back),
          shape: 'puff', thick: Math.random() * 0.99, rot: Math.random() * 6.28, spin: any(-2, 2), drag: 2.6, gravity: 0.2,
        });
      }
      for (let k = often(L.flakes * rate, m.dt); k > 0; k--) fly(front - 1.5, front + 1.4, coming ? any(10, 17) : 2, 2.1, any(0.025, 0.05));
    },
    row(k) { // a little of it lies there a while
      const r = lane.rows[k]!;
      for (let x = r.x0 + 0.5; x < r.x1; x += 0.8) dust(s.particles, lane.at(x, 0.02, r.z + any(-0.6, 0.6)), { n: 2, r: 0.5, out: 0.15, up: 0.05, size: 0.45, grow: 1.3, alpha: 0.4, life: 2.4, sink: 0, color: L.near });
    },
  };
}

/** The music: strings from house to house, the setts that leap to them, a manuscript's leaves. */
function music(lane: Lane, s: TrapStage): Front {
  const L = T.music;
  const joints = 44;
  const gut = lightOf(0.5);
  gut.side = THREE.DoubleSide;
  const strings = Array.from({ length: L.strings }, () => {
    const g = new THREE.BufferGeometry();
    const p = new THREE.BufferAttribute(new Float32Array(joints * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const index: number[] = [];
    for (let i = 0; i < joints - 1; i++) for (const q of [0, 2]) index.push(i * 4 + q, i * 4 + q + 1, i * 4 + q + 4, i * 4 + q + 4, i * 4 + q + 1, i * 4 + q + 5);
    g.setIndex(index);
    g.setAttribute('position', p);
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(joints * 12).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(joints * 8), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(joints * 12).map((_, i) => L.gut[i % 3]!), 3));
    const body = mesh(g, gut);
    body.frustumCulled = false;
    body.castShadow = false;
    lane.frame.add(body);
    return { body, p };
  });
  // the setts it wakes: a few to every row, seen only while they are off the ground
  const stones = s.rug ? [] : lane.rows.flatMap((r, k) => Array.from({ length: Math.max(3, Math.round((r.x1 - r.x0) * 2.2)) }, (_, i) => {
    const of = k * 41 + i;
    const q = mesh(hewn(0.15 + 0.07 * own(of, 1), 0.11, 0.13 + 0.06 * own(of, 2), 0, 0, 0, scaleRgb(s.dust, 1 + 0.5 * own(of, 3)), { seed: of, cell: 0.05, round: 0.03, wear: 0.012 }), STONE());
    q.position.set(r.x0 + (r.x1 - r.x0) * own(of, 4), 0, r.z + (own(of, 5) - 0.5) * 1.9);
    q.visible = false;
    lane.frame.add(q);
    return { q, own: own(of, 6), turn: own(of, 7) * 6.28 };
  }));
  const leaf = (k: number): Geo => { // a leaf of manuscript, its staves on it
    const g = flat(new THREE.PlaneGeometry(0.2, 0.28, 4, 14));
    const [at, col] = [g.getAttribute('position'), new Float32Array(g.getAttribute('position').count * 3)];
    for (let i = 0; i < at.count; i++) {
      const [x, y] = [at.getX(i), at.getY(i)];
      at.setZ(i, 0.1 * x * x * 6 + 0.03 * Math.sin(y * 14 + k));
      const row = Math.floor(Math.floor(i / 3) / 8);
      const ink = row % 3 === 1 ? 0.42 : 1;
      col.set([0.86 * ink, 0.8 * ink, 0.64 * ink], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  };
  const leaves = Array.from({ length: L.sheets }, (_, i) => {
    const q = mesh(leaf(i), CLOTH());
    (q.material as THREE.ShaderMaterial).side = THREE.DoubleSide;
    q.visible = false;
    lane.frame.add(q);
    return { q, at: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 };
  });
  let next = 0;
  return {
    step({ m, front, there, coming, x0, x1 }) {
      const loud = coming ? 1 : m.warn > 0 ? 0.25 + 0.75 * m.warn : there;
      strings.forEach(({ body, p }, k) => {
        body.visible = there > 0.02;
        if (!body.visible) return;
        const y0 = L.low + k * L.gap;
        const waves = 3 + k * 1.5;
        for (let i = 0; i < joints; i++) {
          const u = i / (joints - 1);
          const x = x0 + (x1 - x0) * u;
          const held = Math.sin(Math.PI * u) ** 0.35;
          const w = L.bow * loud * held * (Math.sin(u * Math.PI * waves + 0.6 * Math.sin(m.time * 3 + k)) * Math.sin(m.time * (43 + 9 * k)) + 0.35 * Math.sin(u * Math.PI * 17 + m.time * 71 + k));
          const y = y0 + 0.7 * w;
          const z = front + 0.8 * w - 0.45 * (1 - Math.sin(Math.PI * u)) + 0.05 * k; // bellied out before it
          const r = L.thick * (1.35 - 0.12 * k) * Math.min(1, there * 2);
          p.setXYZ(i * 4, x, y - r, z);
          p.setXYZ(i * 4 + 1, x, y + r, z);
          p.setXYZ(i * 4 + 2, x, y, z - r);
          p.setXYZ(i * 4 + 3, x, y, z + r);
        }
        p.needsUpdate = true;
      });
      gut.uniforms.uEmissive!.value = 0.25 + 0.75 * loud * (0.8 + 0.2 * Math.sin(m.time * 47));
      for (const { q, own: k, turn } of stones) { // up as it goes under them, and down again
        const d = front - q.position.z;
        const far = coming ? Math.sin(Math.PI * Math.min(1, Math.max(0, (d + 0.5) / 3.6))) : 0;
        q.visible = far > 0.02;
        q.position.y = -0.07 + L.hop * (0.7 + 1.1 * k) * far + 0.02;
        q.rotation.set(0.5 * far * (k - 0.5), turn, 0.7 * far * (0.5 - k));
      }
      for (const f of leaves) {
        if (f.life <= 0) continue;
        f.life -= m.dt;
        f.v.multiplyScalar(Math.exp(-1.5 * m.dt));
        f.v.y -= 1.1 * m.dt;
        f.at.addScaledVector(f.v, m.dt);
        f.at.x += Math.sin(m.time * 5 + f.life * 9) * 0.5 * m.dt;
        if (f.at.y < 0.03) { f.at.y = 0.03; f.v.set(0, 0, 0); }
        f.q.visible = f.life > 0;
        f.q.position.copy(f.at);
        if (f.at.y > 0.04) f.q.rotation.set(Math.sin(m.time * 4 + f.life * 3) * 1.4, m.time * 2.2 + f.life, Math.cos(m.time * 3.3 + f.life) * 1.1);
        else f.q.rotation.set(-Math.PI / 2, 0, f.q.rotation.y);
        f.q.scale.setScalar(Math.min(1, f.life * 2));
      }
      if (coming && m.near && Math.random() < m.dt * 9) {
        const f = leaves[next++ % leaves.length]!;
        f.life = any(2, 3.4);
        f.at.set(any(x0 + 0.4, x1 - 0.4), any(0.6, 1.5), front - 0.4);
        f.v.set(any(-1, 1), any(0.8, 2), any(4, 8));
      }
    },
    row(k) {
      const r = lane.rows[k]!;
      const at = lane.at((r.x0 + r.x1) / 2, 0.03, r.z);
      const wide = (r.x1 - r.x0) / 2;
      dust(s.particles, at, { n: 7, r: wide, out: 0.3, up: 0.6, size: 0.32, alpha: 0.24, color: s.dust, way: { x: lane.way.x * 1.2, y: 0, z: lane.way.z * 1.2 } });
      bits(s.particles, at, { n: 10, r: wide, out: 0.5, up: 1.9, size: 0.03, color: s.dust, other: scaleRgb(s.dust, 0.6) });
    },
    drop: () => gut.dispose(),
  };
}

const MAKE = { undertow, snowwind, music } as const;

export const makeTide: MakeTrap = (l, s) => {
  const { p } = l;
  const root = new THREE.Group();
  const rows = p.rows!;
  const mid = (r: (typeof rows)[number]): { x: number; z: number } => ({ x: r.reduce((n, q) => n + q.x, 0) / r.length, z: r.reduce((n, q) => n + q.z, 0) / r.length });
  // the way it comes: across the rows as they are laid (world/trapPlan.ts), not from middle to middle, which a pillar shifts
  const wide = rows.find((r) => r.length > 1);
  const [a, b] = [mid(rows[0]!), mid(rows.at(-1)!)];
  let way = { x: b.x - a.x, z: b.z - a.z };
  if (wide) {
    const [e, f] = [wide[0]!, wide.at(-1)!];
    const [ex, ez] = [f.x - e.x, f.z - e.z];
    const k = (way.x * ex + way.z * ez) / (ex * ex + ez * ez);
    way = { x: way.x - ex * k, z: way.z - ez * k };
  }
  const long = Math.hypot(way.x, way.z) || 1;
  way = { x: way.x / long, z: way.z / long };
  const frame = new THREE.Group();
  const from = rows[0]![0]!;
  const across = (q: { x: number; z: number }): number => (q.x - from.x) * way.z - (q.z - from.z) * way.x;
  const along = (q: { x: number; z: number }): number => (q.x - from.x) * way.x + (q.z - from.z) * way.z;
  frame.position.set(from.x - p.at.x, rows[0]![0]!.y - p.at.y, from.z - p.at.z);
  frame.rotation.y = Math.atan2(way.x, way.z);
  root.add(frame);
  const reach = TRAP.tide.across / 2 + 0.1;
  const spot = (x: number, z: number, y = 0): { x: number; y: number; z: number } => ({ x: from.x + way.z * x + way.x * z, y: from.y + y, z: from.z - way.x * x + way.z * z });
  const lane: Lane = {
    frame, way,
    rows: rows.map((r) => { // from wall to wall, where the wall is near: nothing of the kind stops short of it
      const [a0, b0] = [Math.min(...r.map(across)), Math.max(...r.map(across))];
      const side = (x: number, k: 1 | -1): number => { const w = toWall(l, s, spot(x, along(r[0]!)), { x: way.z * k, z: -way.x * k }, 0.9, reach + 1.3); return w < reach + 1.3 ? w : reach; };
      return { z: along(r[0]!), x0: a0 - side(a0, -1), x1: b0 + side(b0, 1) };
    }),
    at: (x, y, z) => spot(x, z, y),
  };
  const front = MAKE[p.form as keyof typeof MAKE](lane, s);
  let [gone, place, struck] = [9, 0, -1];
  return {
    root,
    step(m) {
      const coming = l.state === 'on';
      if (coming) {
        gone = 0;
        const k = Math.min(rows.length - 1, Math.max(0, (l.t - 1) / TRAP.tide.step));
        const i = Math.min(rows.length - 2, Math.floor(k));
        place = rows.length > 1 ? lane.rows[i]!.z + (lane.rows[i + 1]!.z - lane.rows[i]!.z) * (k - i) : 0;
        for (let r = struck + 1; r <= Math.floor(k); r++) {
          struck = r;
          if (!m.near) continue;
          front.row?.(r);
          s.felt(rows[r]![Math.floor(rows[r]!.length / 2)]!, T.felt.by, T.felt.reach);
        }
      } else {
        struck = -1;
        gone += m.dt;
        if (l.state === 'warn') place = -T.begins * (1 - 0.6 * m.warn);
        else if (gone < T.sinks) place += m.dt * 5 * (1 - gone / T.sinks);
      }
      const there = coming ? 1 : l.state === 'warn' ? 0.92 * smooth(m.warn * 1.1) : 1 - smooth(gone / T.sinks);
      // as wide as the rows are where it is
      const near = lane.rows.reduce((n, r) => (Math.abs(r.z - place) < Math.abs(n.z - place) ? r : n));
      frame.visible = there > 0.005 || m.time < 0 || p.form === 'music';
      front.step({ m, front: place, there, coming, x0: near.x0, x1: near.x1 });
    },
    drop: () => front.drop?.(),
  };
};
