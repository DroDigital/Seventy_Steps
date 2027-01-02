/**
 * The breast of a hospital's nightshirt, as it lies on somebody asleep (2027-01-02, the review: "below the beard it ends in a hard, faceted edge ... no neck, collar or shoulder joins it to a body"). The linen of
 * the ward's sleepers is the coat they wear in the world, dyed: good enough across a room, but from over the bed it is a torn collar and lapels. So for the one whose face is looked into a shirt is cut and laid
 * over what of him the sheet leaves free: cloth over his breast, his shoulders and his arms as they lie, drawn smooth as cloth is; open at the throat, with a band for a collar, its front held by buttons, and
 * folds from where it is held to where it is drawn. Metres, in the bed's own frame: across, up, and along it with the head at -z. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import { turned } from './furnish';
import { sheet } from './setKit';
import { chances } from './wisps';

const AREA = { aside: 0.38, from: -0.7, to: -0.26, cell: 0.005, bed: 0.562 } as const; // what of the bed it is laid over, in cells; and how high the bed is
const SPANS = 4; // cells to either side over which cloth lies across what is hollow
const LOOSE = 0.004; // metres it lies over them
const PRESSED = { by: 0.005, aside: 1.5 } as const; // ...and so much lower than that it lies from the edge of the sheet on (a pucker of it stood through that by their other arm); and by so many times that more where it ends beyond the arm, and the sheet goes down to the bed
const WASHED: Rgb = [0.66, 0.64, 0.59];
const SKIN: Rgb = [0.5, 0.345, 0.265];
const HAIR: Rgb = [0.055, 0.045, 0.042];
const BONE: Rgb = [0.74, 0.7, 0.61];

const smooth = (from: number, to: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
type Height = (x: number, z: number) => number;

/** How high cloth lies over somebody: over the highest of `faces` (corners in `at`, three numbers each) and of their `neck` at every place, across their hollows, and off them down to the bed. */
function draped(at: ArrayLike<number>, faces: readonly number[], neck: Height): Height {
  const { aside, from, to, cell, bed } = AREA;
  const [nx, nz] = [Math.round((2 * aside) / cell) + 1, Math.round((to - from) / cell) + 1];
  let high = new Float32Array(nx * nz).fill(NaN);
  const corner = (i: number): [number, number, number] => [(at[faces[i] * 3] + aside) / cell, at[faces[i] * 3 + 1], (at[faces[i] * 3 + 2] - from) / cell];
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
    const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
    if (Math.abs(area) < 1e-9) continue;
    for (let j = Math.max(0, Math.ceil(Math.min(a[2], b[2], c[2]))); j <= Math.min(nz - 1, Math.max(a[2], b[2], c[2])); j++) {
      for (let k = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); k <= Math.min(nx - 1, Math.max(a[0], b[0], c[0])); k++) {
        const u = ((k - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (j - a[2])) / area;
        const v = ((b[0] - a[0]) * (j - a[2]) - (k - a[0]) * (b[2] - a[2])) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const y = a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]);
        if (y > bed && !(high[j * nx + k] >= y)) high[j * nx + k] = y; // (and not the back of their shirt, seen through its open front)
      }
    }
  }
  /** Each cell by what is round about it, across and then along. */
  const passed = (was: Float32Array, reach: number, by: (had: number, its: number) => number, first: number, last = (x: number): number => x): Float32Array<ArrayBuffer> => {
    let now = was;
    for (const along of [false, true]) {
      const out = new Float32Array(now.length);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        let had = first;
        for (let d = -reach; d <= reach; d++) {
          const [x, z] = along ? [i, Math.min(nz - 1, Math.max(0, j + d))] : [Math.min(nx - 1, Math.max(0, i + d)), j];
          had = by(had, now[z * nx + x]);
        }
        out[j * nx + i] = last(had);
      }
      now = out;
    }
    return now as Float32Array<ArrayBuffer>;
  };
  high.forEach((y, n) => {
    const its = neck((n % nx) * cell - aside, Math.floor(n / nx) * cell + from);
    if (its > (Number.isNaN(y) ? 0 : y)) high[n] = its;
  });
  // where there is nobody it goes from the nearest of them down to the bed: a skin stretched over the gap
  const open = high.map((y) => (Number.isNaN(y) ? 1 : 0));
  high = high.map((y) => (Number.isNaN(y) ? bed : y));
  const edge = (i: number, j: number): boolean => i === 0 || i === nx - 1 || j === 0;
  for (let n = 0; n < 500; n++) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const o = j * nx + i;
    if (!open[o] || edge(i, j)) continue;
    high[o] = (high[o - 1] + high[o + 1] + high[o - nx] + high[j === nz - 1 ? o - nx : o + nx]) / 4;
  }
  high = passed(passed(high, SPANS, Math.max, -Infinity), SPANS, Math.min, Infinity);
  for (let n = 0; n < 3; n++) high = passed(high, 2, (had, its) => had + its, 0, (sum) => sum / 5);
  const spline = (t: number): readonly number[] => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6];
  return (x, z) => {
    const [fx, fz] = [Math.min(nx - 1.001, Math.max(0, (x + aside) / cell)), Math.min(nz - 1.001, Math.max(0, (z - from) / cell))];
    const [i, j] = [Math.floor(fx), Math.floor(fz)];
    const [wx, wz] = [spline(fx - i), spline(fz - j)];
    let y = 0;
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) y += wx[a] * wz[b] * high[Math.min(nz - 1, Math.max(0, j + b - 1)) * nx + Math.min(nx - 1, Math.max(0, i + a - 1))];
    return y;
  };
}

/** The neck it is about, of the one who lies there so: the middle of it where the band stands, how it rises toward the head, and how wide the band is. */
const NECK = { x: -0.01, y: 0.617, z: -0.56, rises: 0.24, round: 0.0735 } as const;
const BAND = { high: 0.031, thick: 0.0019, open: 0.5, leans: [0.04, 0.34], about: [0.55, 1.5], lies: 0.0045 } as const; // how high it stands; how far from the front, radians, either end of it lies; how it leans: its ends lie on the throat (and so much nearer to it), and from there round to the sides it has fallen away from it
const SLIT = { foot: -0.447, head: -0.5526, half: 0.0333 } as const; // where its front is open from, to the band, and half as wide as it stands there
const PLACKET = { half: 0.0135, thick: 0.0016, foot: -0.27 } as const;
const BUTTON = { z: -0.425, round: 0.0061 } as const;

/** Where the band stands on the shirt, `a` radians round the neck from its front, their left the positive. */
const foot = (a: number): readonly [number, number, number] => {
  const z = -0.548 - 0.042 * (1 - Math.cos(a));
  return [NECK.x + NECK.round * Math.sin(a), NECK.y + NECK.rises * (NECK.z - z) + NECK.round * Math.cos(a), z];
};
/** How high the neck itself is there: nothing beside it, and nothing under the breast. */
const neckAt: Height = (x, z) => {
  const aside = (x - NECK.x) / (NECK.round - 0.006);
  return Math.abs(aside) >= 1 || z > -0.545 ? 0 : NECK.y + NECK.rises * (NECK.z - z) + (NECK.round - 0.006) * Math.sqrt(1 - aside ** 2);
};
/** Half as wide as its front stands open there. */
const gapes = (z: number): number => SLIT.half * Math.max(0, Math.min(1, (SLIT.foot - z) / (SLIT.foot - SLIT.head))) ** 1.3;

/** What is seen of him where it stands open: from under his beard down the throat, over the hollow between the collar bones, to the breast. */
const THROAT = { head: -0.612, foot: -0.43, round: 0.0664, about: 2.1, half: 0.052, under: 0.002, neck: -0.566, breast: -0.518 } as const; // from where to where along the bed; how wide the neck is there and how far round it is made, radians; half the breadth of the breast, and so far under the shirt; and between which two the one goes over into the other
const HOLLOW = { z: -0.535, deep: 0.0075, aside: 0.011, along: 0.0125 } as const;
const SINEW = { from: 0.2, opens: 8.5, high: 0.0032, wide: 0.17 } as const; // those that go up from it on either side to behind the ears: where on the neck, radians, how fast they part, per metre
const BREAST_HAIR = { many: 130, long: [0.007, 0.016], wide: 0.00055, steps: 4 } as const;

interface Fold {
  from: readonly [number, number];
  to: readonly [number, number];
  wide: number;
  high: number;
  bent: number;
}
/** Where it is drawn: from the band's ends and its buttons to under the arms and over the shoulders; aside, and along the bed. */
const DRAWN: readonly (readonly [from: readonly [number, number], to: readonly [number, number], wide: number, high: number])[] = [
  [[0.043, -0.512], [0.2, -0.4], 0.009, 0.0046],
  [[0.055, -0.532], [0.235, -0.478], 0.008, 0.0038],
  [[0.03, -0.482], [0.165, -0.335], 0.01, 0.0042],
  [[0.016, -0.43], [0.115, -0.3], 0.0075, 0.0036],
  [[0.016, -0.422], [0.175, -0.372], 0.007, 0.003],
  [[0.075, -0.562], [0.225, -0.53], 0.008, 0.0034],
  [[0.215, -0.515], [0.3, -0.37], 0.01, 0.005],
  [[0.25, -0.55], [0.335, -0.43], 0.009, 0.004],
  [[0.19, -0.44], [0.285, -0.3], 0.009, 0.004],
];

export interface Shirtfront {
  cloth: THREE.BufferGeometry[];
  bone: THREE.BufferGeometry[];
  skin: THREE.BufferGeometry;
  hair: THREE.BufferGeometry;
}

/** The shirt over `faces` of somebody (corners in `at`, in the bed's frame). */
export function shirtfront(at: ArrayLike<number>, faces: readonly number[]): Shirtfront {
  const over = draped(at, faces, neckAt);
  const chance = chances(5150);
  const about = (x: number, by: number): number => x + by * (chance() - 0.5);
  const folds: Fold[] = [-1, 1].flatMap((side) => DRAWN.map(([from, to, wide, high]) => ({
    from: [NECK.x + side * about(from[0], 0.008), about(from[1], 0.012)],
    to: [NECK.x + side * about(to[0], 0.03), about(to[1], 0.03)],
    wide: about(wide, 0.003),
    high: about(high, 0.0016),
    bent: about(0, 0.03),
  } as const)));
  /** How far a fold lifts it there, and how deep in one that is: metres, and 0 to 1. */
  const folded = (x: number, z: number): readonly [number, number] => {
    let [up, deep] = [0, 0];
    for (const { from, to, wide, high, bent } of folds) {
      const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
      const long = Math.hypot(dx, dz);
      const k = ((x - from[0]) * dx + (z - from[1]) * dz) / long ** 2;
      if (k < -0.05 || k > 1) continue;
      const d = ((x - from[0]) * dz - (z - from[1]) * dx) / long - bent * Math.sin(Math.PI * k);
      const w = wide * (0.7 + 0.9 * k); // (narrow where it is held, and it runs out wide)
      const much = high * smooth(-0.05, 0.16, k) * (1 - smooth(0.5, 1, k));
      const under = Math.exp(-(((d - 1.75 * w) / (1.1 * w)) ** 2));
      up += much * (Math.exp(-((d / w) ** 2)) - 0.5 * under);
      deep += (much / 0.005) * under;
    }
    return [up * (1 - 0.7 * smooth(-0.4, -0.34, z)), Math.min(1, deep)]; // (under the sheet it is pressed flat)
  };
  const lies: Height = (x, z) => over(x, z) + LOOSE + folded(x, z)[0] - PRESSED.by * smooth(-0.392, -0.352, z) * (1 + PRESSED.aside * smooth(0.315, 0.37, Math.abs(x)));

  /** Its edge at the neck: down the one side of the slit and up the other, and round under the band; `p` from -1, behind on their right, over 0, the slit's foot. */
  const FRONT = 0.3;
  const edge = (p: number): readonly [number, number, number] => {
    const [side, far] = [Math.sign(p) || 1, Math.abs(p)];
    if (far >= FRONT) return foot(side * (BAND.open + ((far - FRONT) / (1 - FRONT)) * (2.7 - BAND.open)));
    const t = far / FRONT;
    const z = SLIT.foot + (SLIT.head - SLIT.foot) * t;
    const x = NECK.x + side * (gapes(z) + 0.0004);
    const top = foot(side * BAND.open)[1];
    return [x, lies(x, z) + (top - lies(x, z)) * smooth(0.6, 1, t), z];
  };
  /** And its outer one: under the sheet, over the arms and under the pillow. */
  const rim = (p: number): readonly [number, number] => {
    const [side, q] = [Math.sign(p) || 1, Math.abs(p)];
    if (q < 0.45) return [side * 0.37 * (q / 0.45), AREA.to - 0.01];
    if (q < 0.8) return [side * 0.37, AREA.to - 0.01 - (0.33 * (q - 0.45)) / 0.35];
    return [side * (0.37 - 0.27 * ((q - 0.8) / 0.2)), -0.6 - 0.075 * smooth(0.8, 0.9, q)];
  };
  const spread = (u: number, v: number): readonly [number, number, number, number, number] => {
    const p = 2 * u - 1;
    const [a, b] = [edge(p), rim(p)];
    const r = (1 - v) ** 1.35;
    const [x, z] = [a[0] + (b[0] - a[0]) * r, a[2] + (b[1] - a[2]) * r];
    const off = r * Math.hypot(b[0] - a[0], b[1] - a[2]);
    const gathers = Math.abs(p) > FRONT ? 0.0012 * Math.sin(Math.abs(p) * 190 + 2.5 * Math.sin(p * 31)) * smooth(0, 0.006, off) * Math.exp(-off / 0.028) : 0; // (it is gathered into the band)
    const y = lies(x, z) + gathers;
    return [x, a[1] + (y - a[1]) * smooth(0, 0.012, off), z, off, p];
  };
  const body = sheet(240, 96, (u, v) => {
    const [x, y, z] = spread(u, v);
    return [x, y, z];
  }, (u, v) => {
    const [x, , z, off, p] = spread(u, v);
    const shade = (1 - 0.3 * folded(x, z)[1]) * (1 - (Math.abs(p) > FRONT ? 0.45 : 0.15) * Math.exp(-off / 0.007));
    return [WASHED[0] * shade, WASHED[1] * shade, WASHED[2] * shade];
  });

  // the band: up its outer side, over its edge and down within
  const band = sheet(220, 28, (u, v) => {
    const a = BAND.open + u * 2 * (Math.PI - BAND.open);
    const far = Math.max(0, Math.min(a, 2 * Math.PI - a) - BAND.open); // radians from the nearer end
    const high = BAND.high * (1 - 0.4 * (1 - Math.sqrt(1 - Math.max(0, 1 - far / 0.13) ** 2))); // (its corners are round)
    const aside = smooth(BAND.about[0], BAND.about[1], far + BAND.open);
    const leans = BAND.leans[0] + (BAND.leans[1] - BAND.leans[0]) * aside;
    const [side, s] = [v < 0.46 ? 1 : v > 0.54 ? -1 : (0.5 - v) / 0.04, v < 0.46 ? v / 0.46 : v > 0.54 ? (1 - v) / 0.46 : 1 + 0.03 * Math.cos(((v - 0.5) / 0.08) * Math.PI)];
    const bent = leans * (0.35 + 0.65 * s); // (it goes over in a curve, and not as a board does)
    const out = high * s * Math.sin(bent) + (side * BAND.thick * Math.cos(bent)) / 2 + 0.0011 * Math.sin(a * 19 + 1) * s * aside - BAND.lies * s * (1 - aside);
    const up = high * s * Math.cos(bent) - (side * BAND.thick * Math.sin(bent)) / 2;
    const [x, y, z] = foot(a);
    return [x + out * Math.sin(a), y + NECK.rises * up + out * Math.cos(a), z - up + 0.003];
  }, (_, v) => {
    const s = 1 - Math.abs(2 * v - 1);
    const shade = (v > 0.5 ? 0.62 + 0.3 * s : 0.74 + 0.26 * smooth(0, 0.25, s)) * (1 - 0.2 * Math.exp(-(((s - 0.86) / 0.035) ** 2))); // (its stitches)
    return [WASHED[0] * shade, WASHED[1] * shade, WASHED[2] * shade];
  });

  // the two strips its front is hemmed with: their left one goes down over the right
  const middle = (side: number, z: number): number => {
    const apart = smooth(0, 0.3, (SLIT.foot - z) / (SLIT.foot - SLIT.head));
    return NECK.x + side * (gapes(z) + (PLACKET.half - 0.001) * apart) + (side > 0 ? 0.0015 : -0.004) * (1 - apart);
  };
  const strip = (side: number, last: number): THREE.BufferGeometry => sheet(26, 130, (u, v) => {
    const [w, z] = [2 * u - 1, last + (SLIT.head - 0.001 - last) * v];
    const x = middle(side, z) + w * PLACKET.half;
    const plate = 1 - smooth(0.84, 1, Math.abs(w)) ** 2;
    return [x, lies(x, z) + 0.0004 + PLACKET.thick * plate + (side > 0 ? 0.0012 : 0) + 0.00035 * Math.sin(z * 900) * Math.exp(-(((Math.abs(w) - 0.76) / 0.1) ** 2)), z]; // (and a little puckered along its stitches)
  }, (u, v) => {
    const [w, z] = [Math.abs(2 * u - 1), last + (SLIT.head - last) * v];
    const shade = (1 - 0.24 * Math.exp(-(((w - 0.76) / 0.05) ** 2))) * (1 - 0.35 * smooth(0.9, 1, w)) * (1 - 0.12 * Math.exp(-(((z - BUTTON.z) / 0.011) ** 2)) * (1 - smooth(0.4, 0.8, w)));
    return [WASHED[0] * shade, WASHED[1] * shade, WASHED[2] * shade];
  });

  // what it leaves free of him
  const bare = (u: number, v: number): readonly [number, number, number] => {
    const [s, z] = [2 * u - 1, THROAT.foot + (THROAT.head - THROAT.foot) * v];
    const a = s * THROAT.about;
    const k = smooth(THROAT.neck, THROAT.breast, z);
    const sinews = SINEW.from + SINEW.opens * Math.max(0, HOLLOW.z - 0.01 - z);
    const round = THROAT.round + SINEW.high * (1 - k) * Math.exp(-(((Math.abs(a) - sinews) / SINEW.wide) ** 2)) - 0.006 * smooth(-0.59, THROAT.head, z); // (and it goes in under the jaw)
    const x = NECK.x + round * Math.sin(a) * (1 - k) + THROAT.half * s * k;
    const neck = NECK.y + NECK.rises * (NECK.z - z) + round * Math.cos(a);
    const breast = k > 0 ? over(x, z) - THROAT.under : 0;
    const hollow = HOLLOW.deep * Math.exp(-(((x - NECK.x) / HOLLOW.aside) ** 2) - ((z - HOLLOW.z) / HOLLOW.along) ** 2);
    return [x, neck * (1 - k) + breast * k - hollow, z];
  };
  const skin = sheet(72, 84, bare, (u, v) => {
    const [x, , z] = bare(u, v);
    const s = Math.abs(2 * u - 1);
    const near = Math.exp(-Math.max(0, z < SLIT.head ? (1 - s) * 0.05 : gapes(z) - Math.abs(x - NECK.x)) / 0.006); // (what stands over it takes it its light)
    const shade = (1 - 0.5 * near) * (1 - 0.45 * smooth(-0.572, -0.6, z)) * (1 + 0.05 * Math.sin(x * 410 + 3 * Math.sin(z * 260)) * Math.sin(z * 370 + 2 * Math.sin(x * 190)));
    const red = 0.05 * Math.exp(-(((z + 0.505) / 0.03) ** 2));
    return [SKIN[0] * shade * (1 + red), SKIN[1] * shade * (1 - red), SKIN[2] * shade * (1 - red)];
  });
  const hair = breastHair(bare, chance);

  // and what it is buttoned with: one that is closed, and the collar's, which is not
  const button = (at_: THREE.Vector3, out: THREE.Vector3, round: number): THREE.BufferGeometry[] => {
    const k = round / 0.0061;
    const disc = turned([[0, 0.0012], [0.0029, 0.001], [0.0041, 0.0023], [0.0055, 0.0022], [0.0061, 0.0008], [0.0057, 0]].map(([r, y]) => [r * k, y * k] as const).reverse(), BONE, 40);
    const holes = [-1, 1].flatMap((x) => [-1, 1].map((z) => turned([[0.0006 * k, 0], [0, 0.0001]], [0.06, 0.055, 0.05], 10).translate(x * 0.0012 * k, 0.00125 * k, z * 0.0012 * k)));
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), out.normalize());
    return [disc, ...holes].map((g) => g.applyQuaternion(turn).translate(at_.x, at_.y, at_.z));
  };
  const [x, z] = [middle(1, BUTTON.z), BUTTON.z];
  const closed = button(new THREE.Vector3(x, lies(x, z) + 0.0018 + PLACKET.thick, z), new THREE.Vector3(lies(x - 0.004, z) - lies(x + 0.004, z), 0.008, lies(x, z - 0.004) - lies(x, z + 0.004)), BUTTON.round);
  const a = -BAND.open - 0.16;
  const [bx, by, bz] = foot(a);
  const undone = button(new THREE.Vector3(bx + 0.0005 * Math.sin(a), by + NECK.rises * 0.0155 + 0.0005 * Math.cos(a), bz - 0.0125), new THREE.Vector3(Math.sin(a), Math.cos(a), 0.24), 0.0052);
  return { cloth: [body, band, strip(-1, BUTTON.z + 0.002), strip(1, PLACKET.foot)], bone: [...closed, ...undone], skin, hair };
}

/** A few hairs on the breast that `bare` is, the more of them the farther from the throat. */
function breastHair(bare: (u: number, v: number) => readonly [number, number, number], chance: () => number): THREE.BufferGeometry {
  const { many, long, wide, steps } = BREAST_HAIR;
  const [pos, nor, col, index] = [[] as number[], [] as number[], [] as number[], [] as number[]];
  const [root, out, way, side, p, q] = Array.from({ length: 6 }, () => new THREE.Vector3());
  for (let n = 0; n < many; n++) {
    const [u, v] = [0.5 + 0.62 * (chance() - 0.5) * (1 - 0.3 * chance()), 0.5 * chance() ** 1.6];
    root.fromArray(bare(u, v));
    p.fromArray(bare(u + 0.01, v)).sub(root);
    q.fromArray(bare(u, v + 0.01)).sub(root);
    out.crossVectors(p, q).normalize();
    if (out.y < 0) out.negate();
    way.set((chance() - 0.5) * 1.6 - 9 * (root.x - NECK.x), 0, 0.35 + 0.8 * chance()).addScaledVector(out, -way.dot(out)).normalize();
    const [far, bends, off] = [long[0] + (long[1] - long[0]) * chance(), 1.6 * (chance() - 0.5), 0.0012 + 0.0026 * chance()];
    const first = pos.length / 3;
    const light = 0.7 + 0.9 * chance() ** 2;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      side.crossVectors(out, way).normalize();
      p.copy(root).addScaledVector(way, far * t).addScaledVector(side, far * bends * t * t * 0.5).addScaledVector(out, off * Math.sin(Math.PI * Math.min(1, 0.2 + t)) ** 0.8 * Math.min(1, 3 * t));
      for (const hand of [-1, 1]) {
        q.copy(p).addScaledVector(side, (hand * wide * (1 - 0.7 * t)) / 2);
        pos.push(q.x, q.y, q.z);
        q.copy(out).addScaledVector(side, hand * 0.5).normalize();
        nor.push(q.x, q.y, q.z);
        col.push(...HAIR.map((c) => c * light));
      }
      if (s < steps) index.push(first + s * 2, first + s * 2 + 3, first + s * 2 + 1, first + s * 2, first + s * 2 + 2, first + s * 2 + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}
