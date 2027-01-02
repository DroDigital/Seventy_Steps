/**
 * The forms the vessels of the lantern's oils are made of (2026-12-29; oilVessels.ts, docs/LANTERN.md), beyond the loot's own kit: a form of flat sides and
 * round corners drawn up through its rings (a physician's square bottle, a pressed tin), marks painted on such a side, a thing set on the skin of a turned form and what
 * grows there in patches, a strap, a bottle's foot, drips, wires, and a hand's writing. Metres, vertex colours, every face outward. Render only.
 */
import * as THREE from 'three';
import { lathe } from './lootKit';
import { box, tint } from './meshKit';
import { scaleRgb, type Rgb } from './palette';

export type At = readonly [x: number, y: number, z: number];
/** A turned form's outline, `[radius, height]` from the foot up. */
export type Profile = readonly (readonly [number, number])[];

/** A geometry of these points, colours and faces, its normals taken from its faces. */
function made(at: readonly number[], colours: readonly number[], faces: readonly number[]): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(at.flatMap((_, i) => (i % 3 === 0 ? [(at[i] + at[i + 2]) * 9, at[i + 1] * 9] : [])), 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geo.setIndex([...faces]);
  geo.computeVertexNormals();
  return geo;
}

/** The faces of one cell of a net: column `i`, row `j`, `up` rows to a column. */
const cell = (i: number, j: number, up: number): number[] => {
  const a = i * up + j, b = a + up;
  return [a, b, a + 1, b + 1, a + 1, b];
};

/** A form that goes once round, column by column of `rows` places (a lathe's, a loft's), its last column on its first: sewn there, so that no edge shows down it. */
export function sewn(geo: THREE.BufferGeometry, rows: number): THREE.BufferGeometry {
  const n = geo.getAttribute('normal');
  const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let j = 0, last = geo.getAttribute('position').count - rows; j < rows; j++) {
    a.fromBufferAttribute(n, j).add(b.fromBufferAttribute(n, last + j)).normalize();
    n.setXYZ(j, a.x, a.y, a.z);
    n.setXYZ(last + j, a.x, a.y, a.z);
  }
  return geo;
}

/** One ring of a loft: half its width (x), half its depth (z), the round of its corners, its height. The same ring twice makes a crease there. */
export type Ring = readonly [w: number, d: number, round: number, y: number];
/** A place on a loft: which way its side looks (nx, nz), and how far into a corner's round it is (0 on the flat, 1 in the middle of the round). */
export interface Spot { x: number; y: number; z: number; nx: number; nz: number; corner: number }

/** A form of flat sides and round corners drawn up through its rings; `press` pushes a place out of its side by so many metres (in, below nothing), `cut` says how finely its broad sides, its narrow ones and its corners are cut. */
export function loft(rings: readonly Ring[], paint: Rgb | ((p: Spot) => Rgb), press?: (p: Spot) => number, cut: readonly [wide: number, deep: number, corner: number] = [2, 2, 5]): THREE.BufferGeometry {
  const [wide, deep, corner] = cut;
  /** Once round, from the front's left corner by the front, the right side and the back: which corner a column belongs to, how far round it, and how far it has gone toward the next. */
  const round: { k: number; turn: number; on: number }[] = [];
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i <= corner; i++) round.push({ k, turn: i / corner, on: 0 });
    const flat = k % 2 ? deep : wide;
    for (let i = 1; i < flat; i++) round.push({ k, turn: 1, on: i / flat });
  }
  round.push({ k: 4, turn: 0, on: 0 });
  const [at, colours, faces]: number[][] = [[], [], []];
  round.forEach(({ k, turn, on }, i) => {
    const way = ((k + turn - 1) * Math.PI) / 2; // 0 looks along +z, a quarter turn further along +x
    for (const [w, d, r, y] of rings) {
      const c = Math.min(r, w, d);
      const mid = (q: number): [number, number] => [(q % 4 === 0 || q % 4 === 3 ? -1 : 1) * (w - c), (q % 4 < 2 ? 1 : -1) * (d - c)];
      const [[ax, az], [bx, bz]] = [mid(k), mid(k + 1)];
      const p: Spot = { x: ax + (bx - ax) * on + Math.sin(way) * c, y, z: az + (bz - az) * on + Math.cos(way) * c, nx: Math.sin(way), nz: Math.cos(way), corner: Math.sin(turn * Math.PI) };
      const out = press?.(p) ?? 0;
      p.x += p.nx * out;
      p.z += p.nz * out;
      at.push(p.x, p.y, p.z);
      colours.push(...(typeof paint === 'function' ? paint(p) : paint));
    }
    if (i < round.length - 1) for (let j = 0; j < rings.length - 1; j++) faces.push(...cell(i, j, rings.length));
  });
  return sewn(made(at, colours, faces), rings.length);
}

/** A mark painted on a side that looks along +z: from its foot (x0 at y0) to its head (x1 at y1), `w` wide, lying on the surface that `z` gives. */
export function stroke(x0: number, y0: number, x1: number, y1: number, w: readonly [foot: number, head: number], z: (x: number, y: number) => number, c: Rgb, cells = 7): THREE.BufferGeometry {
  const [at, colours, faces]: number[][] = [[], [], []];
  for (let i = 0; i <= cells; i++) {
    for (let j = 0; j <= cells; j++) {
      const t = j / cells;
      const x = x0 + (x1 - x0) * t + (i / cells - 0.5) * (w[0] + (w[1] - w[0]) * t), y = y0 + (y1 - y0) * t;
      at.push(x, y, z(x, y));
      colours.push(...c);
      if (i < cells && j < cells) faces.push(...cell(i, j, cells + 1));
    }
  }
  return made(at, colours, faces);
}

/** The skin of a turned form at the angle `a` and the height `y`: where it is, and which way it looks. */
export function skinAt(profile: Profile, a: number, y: number): { at: THREE.Vector3; out: THREE.Vector3 } {
  let k = 0;
  while (k < profile.length - 2 && profile[k + 1][1] < y) k++;
  const [[r0, y0], [r1, y1]] = [profile[k], profile[k + 1]];
  const r = r0 + (r1 - r0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1)));
  return { at: new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r), out: new THREE.Vector3(Math.sin(a) * (y1 - y0), r0 - r1, Math.cos(a) * (y1 - y0)).normalize() };
}

const UP = new THREE.Vector3(0, 1, 0);
/** A thing made standing on y 0, set on a turned form's skin there and sunk into it by `sunk`; what looked along -z in it looks up the form. */
export function seated(geo: THREE.BufferGeometry, profile: Profile, a: number, y: number, sunk = 0): THREE.BufferGeometry {
  const { at, out } = skinAt(profile, a, y);
  const turn = new THREE.Quaternion().setFromUnitVectors(UP, out).multiply(new THREE.Quaternion().setFromAxisAngle(UP, a));
  return geo.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(turn).setPosition(at.addScaledVector(out, -sunk)));
}

/** What has grown on a turned form: a skin over it wherever `grows` says how thick it is there (metres; nothing where it does not grow), run out to nothing at its edges. */
export function crust(profile: Profile, grows: (a: number, y: number) => number, paint: (a: number, y: number, thick: number) => Rgb, around = 96, up = 48): THREE.BufferGeometry {
  const long = [0];
  for (let k = 1; k < profile.length; k++) long.push(long[k - 1] + Math.hypot(profile[k][0] - profile[k - 1][0], profile[k][1] - profile[k - 1][1]));
  const heights = Array.from({ length: up + 1 }, (_, j) => {
    const s = (long[long.length - 1] * j) / up;
    let k = 0;
    while (k < profile.length - 2 && long[k + 1] < s) k++;
    return profile[k][1] + ((profile[k + 1][1] - profile[k][1]) * (s - long[k])) / (long[k + 1] - long[k] || 1);
  });
  const [at, colours, faces, thick]: number[][] = [[], [], [], []];
  for (let i = 0; i <= around; i++) {
    const a = ((i % around) / around) * Math.PI * 2;
    for (const y of heights) {
      const g = Math.max(0, grows(a, y));
      const skin = skinAt(profile, a, y);
      skin.at.addScaledVector(skin.out, g > 0 ? g : -0.0004); // (its edge goes in under the skin)
      thick.push(g);
      at.push(skin.at.x, skin.at.y, skin.at.z);
      colours.push(...paint(a, y, g));
    }
  }
  for (let i = 0; i < around; i++) {
    for (let j = 0; j < up; j++) {
      const f = cell(i, j, up + 1);
      if (f.some((v) => thick[v] > 0)) faces.push(...f);
    }
  }
  return sewn(made(at, colours, faces), up + 1);
}

/** A flat strap laid through `at`: `wide` at each place along it (0..1), `thick` through, its broad side looking the way `out` says there, turned from it about its own length by `turned`. */
export function strap(at: readonly At[], out: (p: THREE.Vector3) => THREE.Vector3, wide: (u: number) => number, thick: number, paint: (u: number, edge: number) => Rgb, steps = at.length * 5, turned: (u: number) => number = () => 0): THREE.BufferGeometry {
  const path = new THREE.CatmullRomCurve3(at.map((p) => new THREE.Vector3(...p)));
  const section = [[0.5, 0], [0.34, 0.5], [0, 0.62], [-0.34, 0.5], [-0.5, 0], [-0.34, -0.5], [0, -0.5], [0.34, -0.5]] as const; // (a rib along its broad side)
  const [points, colours, faces]: number[][] = [[], [], []];
  const n = section.length, up = n + 1;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const [p, t] = [path.getPoint(u), path.getTangent(u)];
    const o = out(p).clone();
    o.addScaledVector(t, -o.dot(t)).normalize().applyAxisAngle(t, turned(u));
    const side = new THREE.Vector3().crossVectors(o, t); // (so that the section runs outward)
    for (let k = 0; k <= n; k++) {
      const [x, y] = section[k % n];
      const q = p.clone().addScaledVector(side, x * wide(u)).addScaledVector(o, y * thick);
      points.push(q.x, q.y, q.z);
      colours.push(...paint(u, Math.abs(x) * 2));
      if (i < steps && k < n) {
        const a = i * up + k;
        faces.push(a, a + 1, a + up, a + up + 1, a + up, a + 1);
      }
    }
  }
  for (const end of [0, steps]) { // its two ends shut
    const p = path.getPoint(end / steps), c = points.length / 3;
    points.push(p.x, p.y, p.z);
    colours.push(...paint(end / steps, 1));
    for (let k = 0; k < n; k++) faces.push(c, end * up + (end ? k : k + 1), end * up + (end ? k + 1 : k));
  }
  return made(points, colours, faces);
}

/** A form coloured place by place: by the angle about its middle, the height, and how far out it is. */
export function dyed(geo: THREE.BufferGeometry, paint: (a: number, y: number, r: number) => Rgb): THREE.BufferGeometry {
  const at = geo.getAttribute('position');
  const colours = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) colours.set(paint(Math.atan2(at.getX(i), at.getZ(i)), at.getY(i), Math.hypot(at.getX(i), at.getZ(i))), i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geo;
}

/** A tube along points. */
export const wire = (at: readonly At[], r: number, c: Rgb, steps = at.length * 5, sides = 5): THREE.BufferGeometry =>
  tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at.map(([x, y, z]) => new THREE.Vector3(x, y, z))), steps, r, sides, false), c);

/** A run of wax gone down from (r, y) at the angle `a`: thin where it left the rest, a bead at its end. */
export const drip = (r: number, y: number, a: number, long: number, c: Rgb, bead = 0.0029): THREE.BufferGeometry => {
  const end = Math.min(0, bead * 2.4 - long);
  return lathe([[0, -long], [bead * 0.72, bead * 0.34 - long], [bead, bead * 1.1 - long], [bead * 0.78, end], [bead * 0.58, end * 0.55], [bead * 0.8, 0], [0, bead * 0.5]], c, 8).translate(Math.sin(a) * r, y, Math.cos(a) * r);
};

/** From its middle out, what a thing stands on, as it shows when he tips it up to pour and as it lies on the ground: a boss (the scar of a glass-blower's rod, a rivet), a hollow, dark inside, the bead it stands on. Shares of its width and of its depth, and how much of its colour is lit there. */
const FOOT = [[0, 0.45, 1.05], [0.14, 0.45, 1.15], [0.21, 1, 0.42], [0.46, 0.94, 0.5], [0.7, 0.6, 0.68], [0.79, 0.04, 1.15], [0.91, 0, 1.34], [1, 0.24, 1.1]] as const;
export const foot = (r: number, deep: number, c: Rgb, sides = 24): THREE.BufferGeometry => {
  const geo = new THREE.LatheGeometry(FOOT.map(([out, up]) => new THREE.Vector2(Math.max(1e-4, out * r), up * deep)), sides);
  const col = new Float32Array(geo.getAttribute('position').count * 3);
  for (let i = 0; i < col.length / 3; i++) col.set(scaleRgb(c, FOOT[i % FOOT.length][2]), i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
};

/** A strip of a hand's writing along x at (x, y, z): words of every length. */
export const written = (w: number, x: number, y: number, z: number, seed: number, c: Rgb): THREE.BufferGeometry[] => {
  const out: THREE.BufferGeometry[] = [];
  for (let at = -w / 2, k = 0; at < w / 2 - 0.004; k++) {
    const long = Math.min(w / 2 - at, 0.006 + 0.012 * Math.abs(Math.sin(seed * 7.3 + k * 2.9)));
    out.push(box(long, 0.0022, 0.0012, x + at + long / 2, y + 0.0009 * Math.sin(seed + k * 1.7), z, c));
    at += long + 0.0035;
  }
  return out;
};
