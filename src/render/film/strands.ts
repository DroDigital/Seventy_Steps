/**
 * Strands for hair that is only painted (2027-01-01). Whoever wears a hat has a head of hair made for them when it comes off (hair.ts); one who wears none in the world has his as a colour on the skin, and it ends
 * at the brow in an edge like a cap's, and his beard is as smooth as his cheek. Over that colour single strands are laid, thousands of them, each in the colour it grows from and combed as hair and beard lie:
 * back from the brow and down behind, out from under the nose, down from the cheeks, and off the chin. Some have their roots a little way out in the skin, so that it has no edge. Render only.
 * (Only who is looked at from near by, and is none of those whose heads are as the author likes them: tried on Peaslee they glittered about his head, and on Dr. Armitage they made a white beard dark.)
 */

import * as THREE from 'three';
import { boundTo } from '../figureModels';
import type { Figure } from '../figures';
import type { Rgb } from '../palette';
import { clothOf, lightOf, repaint } from './redress';
import { casts, matter } from './setKit';
import { chances } from './wisps';

const CELL = 0.014; // metres: what of a head is near a place is looked up by these
const STEPS = 5;
const TRIES = 26000; // places on a head that are asked whether hair grows there
const WIDE = [0.0007, 0.0015] as const;
const LIGHTEST = 1.35; // times as light as most of it a strand is in hair of another colour, at the most
const PALE = [0.25, 0.6] as const; // how light hair is from where on it is less and less dark hair's: nothing in it is whiter than white, its roots lie in no dark of their own...
const LIFTED = 1.35; // ...and the picture of strands (fine.ts `strands`: 0.71 as light as what it lies on), made for dark hair, turned a grey head's into black scratches on the brow
const PICTURE = 0.16; // metres of a strand's length for one height of its picture (fine.ts `strands`)
const FRINGE = { edge: 0.016, far: [0.034, 0.02], many: 9, thins: 2.6 } as const; // one that grows so near the edge of what is painted has so many before it, with their roots out in the skin, as far as that (metres; the second: before a beard, and where the hair is dyed, for a light one on a brow is seen from across a room), and the fewer the farther
const DEEP = 0.42; // as light as most of it, at the least, is what is dyed: the shade in a beard was black, and stayed so in a white one
const ALIKE = { dark: [0.28, 0.5], light: [1.5, 2.3] } as const; // how many times as light as the most of it something is that is less and less hair: a pale brow has as little colour, and so have the rims of spectacles
const EYE = { aside: 0.027, over: 0.015 }; // metres about the middle of an eye: no white of it is hair...
const NOSE = { aside: 0.018, under: 0.005 }; // ...and a nose, so broad to either side and down to so far under its tip, has none...
const FOREHEAD = { from: 0.012, to: 0.088, aside: 0.055 } as const; // ...nor a forehead, metres over the eyes, but for the brows and what the hair sends out on it: what is painted there is its furrows
const BROWS = { many: 560, in: 0.022, out: 0.027, high: 0.0122, arch: 0.0058, thick: 0.0042, dark: 0.8 } as const; // hairs of each; metres it goes on to either side of the middle of an eye; how high over that it begins, how much higher it goes, and how thick it is; and how light it is beside the rest of somebody's hair
const LIPS = { at: 0.032, aside: 0.027, over: 0.004, under: 0.011 } as const; // metres: a mouth's line is so far under the tip of the nose, and about the middle of it what is dark is no shade in a beard, but the lips
const LIP = [0.065, 0.045] as const; // metres under the tip of the nose between which a moustache turns into a beard...
const CHIN = [0.055, 0.095] as const; // ...and a beard on the cheeks into the one on the chin
const BROW = { from: 0.012, to: 0.052 }; // metres over the eyes

/** How hair lies in one part of a head: how long it is there, and how far its ends stand off, metres. */
interface Cut {
  long: readonly [number, number];
  off: readonly [number, number];
}
const CUTS = {
  crown: { long: [0.016, 0.03], off: [0.001, 0.0034] },
  side: { long: [0.009, 0.017], off: [0.0006, 0.002] },
  brow: { long: [0.007, 0.011], off: [0.0005, 0.0016] },
  cheek: { long: [0.009, 0.018], off: [0.0008, 0.003] },
  chin: { long: [0.018, 0.036], off: [0.0015, 0.0065] },
} as const satisfies Record<string, Cut>;

const smooth = (from: number, to: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
const between = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k;

/** A place on the head: where, which way is out, and where on the page that is. */
class Spot {
  readonly at = new THREE.Vector3();
  readonly out = new THREE.Vector3();
  u = 0;
  v = 0;
}

/** The skin of a head, to be gone over: what of it is nearest to a place. */
function skinOf(g: THREE.BufferGeometry, mine: (v: number) => boolean) {
  const [pos, nor, uv, index] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('uv'), g.index!];
  const faces: number[] = [];
  const size: number[] = [];
  const cells = new Map<number, number[]>();
  const key = (x: number, y: number, z: number): number => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
  const [a, b, c, ab, ac, ap, q, best] = Array.from({ length: 8 }, () => new THREE.Vector3());
  let whole = 0;
  for (let i = 0; i < index.count; i += 3) {
    const face = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (!face.every(mine)) continue;
    const n = faces.length / 3;
    faces.push(...face);
    [a, b, c].forEach((p, k) => p.fromBufferAttribute(pos, face[k]));
    whole += ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() / 2;
    size.push(whole);
    const [from, to] = [[0, 1, 2].map((k) => Math.floor(Math.min(a.getComponent(k), b.getComponent(k), c.getComponent(k)) / CELL)), [0, 1, 2].map((k) => Math.floor(Math.max(a.getComponent(k), b.getComponent(k), c.getComponent(k)) / CELL))];
    for (let x = from[0]; x <= to[0]; x++) for (let y = from[1]; y <= to[1]; y++) for (let z = from[2]; z <= to[2]; z++) {
      const k = key(x, y, z);
      const all = cells.get(k);
      if (all) all.push(n);
      else cells.set(k, [n]);
    }
  }
  const seen = new Int32Array(size.length).fill(-1);
  let asked = 0;

  /** The shares of a face's corners in the point of it that is nearest to `p`. */
  const nearestOn = (n: number, p: THREE.Vector3): [number, number, number] => {
    [a, b, c].forEach((to, k) => to.fromBufferAttribute(pos, faces[n * 3 + k]));
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    ap.subVectors(p, a);
    const [d1, d2] = [ab.dot(ap), ac.dot(ap)];
    if (d1 <= 0 && d2 <= 0) return [1, 0, 0];
    ap.subVectors(p, b);
    const [d3, d4] = [ab.dot(ap), ac.dot(ap)];
    if (d3 >= 0 && d4 <= d3) return [0, 1, 0];
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) return [1 - d1 / (d1 - d3), d1 / (d1 - d3), 0];
    ap.subVectors(p, c);
    const [d5, d6] = [ab.dot(ap), ac.dot(ap)];
    if (d6 >= 0 && d5 <= d6) return [0, 0, 1];
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) return [1 - d2 / (d2 - d6), 0, d2 / (d2 - d6)];
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
      const k = (d4 - d3) / (d4 - d3 + d5 - d6);
      return [0, 1 - k, k];
    }
    const sum = 1 / (va + vb + vc);
    return [1 - (vb + vc) * sum, vb * sum, vc * sum];
  };
  const put = (n: number, w: readonly number[], to: Spot): void => {
    to.at.set(0, 0, 0);
    to.out.set(0, 0, 0);
    to.u = to.v = 0;
    for (let k = 0; k < 3; k++) {
      const v = faces[n * 3 + k];
      to.at.addScaledVector(q.fromBufferAttribute(pos, v), w[k]);
      to.out.addScaledVector(q.set(nor.getX(v), nor.getY(v), nor.getZ(v)).normalize(), w[k]);
      to.u += uv.getX(v) * w[k];
      to.v += uv.getY(v) * w[k];
    }
    to.out.normalize();
  };
  return {
    /** Somewhere on it, anywhere as soon as anywhere else. */
    anywhere(chance: () => number, to: Spot): void {
      const at = chance() * whole;
      let [low, high] = [0, size.length - 1];
      while (low < high) {
        const middle = (low + high) >> 1;
        if (size[middle] < at) low = middle + 1;
        else high = middle;
      }
      let [s, t] = [chance(), chance()];
      if (s + t > 1) [s, t] = [1 - s, 1 - t];
      put(low, [1 - s - t, s, t], to);
    },
    /** How far forward it comes there, `x` across and `y` up. */
    before(x: number, y: number): number {
      let far = -Infinity;
      for (let n = 0; n < size.length; n++) {
        [a, b, c].forEach((to, k) => to.fromBufferAttribute(pos, faces[n * 3 + k]));
        const all = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
        const s = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / all;
        const t = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / all;
        if (s >= 0 && t >= 0 && s + t <= 1) far = Math.max(far, a.z + (b.z - a.z) * s + (c.z - a.z) * t);
      }
      return far;
    },
    /** The place on it that is nearest to `p`; false where there is none within a finger's breadth. */
    nearest(p: THREE.Vector3, to: Spot): boolean {
      asked++;
      const [x, y, z] = [Math.floor(p.x / CELL), Math.floor(p.y / CELL), Math.floor(p.z / CELL)];
      let least = CELL * CELL;
      let found = -1;
      let its: readonly number[] = [];
      for (let i = x - 1; i <= x + 1; i++) for (let j = y - 1; j <= y + 1; j++) for (let k = z - 1; k <= z + 1; k++) for (const n of cells.get(key(i, j, k)) ?? []) {
        if (seen[n] === asked) continue;
        seen[n] = asked;
        const w = nearestOn(n, p);
        best.set(0, 0, 0);
        for (let m = 0; m < 3; m++) best.addScaledVector(q.fromBufferAttribute(pos, faces[n * 3 + m]), w[m]);
        const far = best.distanceToSquared(p);
        if (far >= least) continue;
        [least, found, its] = [far, n, w];
      }
      if (found < 0) return false;
      put(found, its, to);
      return true;
    },
  };
}

type Colour = [number, number, number];
interface Page {
  data: Uint8Array;
  width: number;
  height: number;
}
/** How surely a colour is hair's: it has hardly one of its own, where skin is red, and is about as light as most of it (`usual`, where that is known; with `shade`, or darker). */
function hairy(its: Rgb, usual = 0, shade = false): number {
  const plain = 1 - smooth(0.27, 0.38, (its[0] - its[2]) / Math.max(0.03, its[0]));
  if (!usual) return plain;
  const as = lightOf(its) / usual;
  return plain * (shade ? 1 : smooth(ALIKE.dark[0], ALIKE.dark[1], as)) * (1 - smooth(ALIKE.light[0], ALIKE.light[1], as));
}
/** What is painted at a place, 0..1, and how surely that is hair. */
function paintedAt({ data, width, height }: Page, { u, v }: Spot, to: Colour, usual = 0): number {
  const i = (Math.min(height - 1, Math.max(0, Math.floor(v * height))) * width + Math.min(width - 1, Math.max(0, Math.floor(u * width)))) * 4;
  for (let k = 0; k < 3; k++) to[k] = data[i + k] / 255;
  return hairy(to, usual);
}

/** What a head's strands are called, where they hang on it. */
export const STRANDS = 'strands';

/** Lays strands over what hair and beard are painted on the head of `f`; in the colour `dyed`, where it is given, and what is painted with them. */
export function stranded(f: Figure, dyed?: Rgb): void {
  const skin = f.skin;
  const eyes = (skin?.mesh.material as THREE.ShaderMaterial | undefined)?.uniforms.uEyes?.value as THREE.Vector4 | undefined; // (where the two are, across and up, metres, of a figure as it was made)
  if (!skin || !eyes) return;
  const g = skin.mesh.geometry;
  const [own, worn] = [boundTo(f, (name) => /^(head|jaw)/.test(name))(g), g.getAttribute('aWorn')];
  const mine = (v: number): boolean => own(v) > 0.5 && !(worn && worn.getX(v) > 0.5);
  const head = skinOf(g, mine);
  const pageNow = (): Page => (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value.image as Page;
  const [middle, level] = [(eyes.x + eyes.z) / 2, (eyes.y + eyes.w) / 2];
  const chance = chances(1541);
  const at0 = g.getAttribute('position');
  let [tip, far] = [level - 0.06, 0]; // of the nose
  for (let v = 0; v < at0.count; v++) if (at0.getZ(v) > far && at0.getY(v) < level - 0.02 && at0.getY(v) > level - 0.09 && Math.abs(at0.getX(v) - middle) < 0.02 && mine(v)) [tip, far] = [at0.getY(v), at0.getZ(v)];
  const bare = (p: THREE.Vector3): boolean => p.z > 0 && ((Math.abs(p.x - middle) < NOSE.aside && p.y < level + BROW.from && p.y > tip - NOSE.under)
    || [[eyes.x, eyes.y], [eyes.z, eyes.w]].some(([x, y]) => ((p.x - x) / EYE.aside) ** 2 + ((p.y - y) / EYE.over) ** 2 < 1));

  const forehead = (p: THREE.Vector3): boolean => p.z > 0.03 && p.y > level + FOREHEAD.from && p.y < level + FOREHEAD.to && Math.abs(p.x - middle) < FOREHEAD.aside;
  /** How surely a place on a beard that is painted as dark as `light` (1: as his skin) is hair in its own shade, and not skin. */
  const shaded = ({ x, y, z }: THREE.Vector3, light: number): number => {
    const lips = z > 0.05 && Math.abs(x - middle) < LIPS.aside && y > tip - LIPS.at - LIPS.under && y < tip - LIPS.at + LIPS.over;
    return lips ? 0 : smooth(tip - 0.003, tip - 0.011, y) * smooth(0.66, 0.46, light);
  };

  /** Which way hair lies at a place, and how it is cut there. */
  const way = (p: THREE.Vector3, to: THREE.Vector3): Cut => {
    const [up, aside] = [p.y - level, p.x - middle];
    const side = Math.sign(aside) || 1;
    const round = Math.abs(Math.atan2(aside, p.z + 0.01)); // from the front
    if (up > BROW.from && up < BROW.to && round < 0.95 && p.z > 0.03) {
      to.set(side, 0.35 - Math.abs(aside) / 0.07, -0.3);
      return CUTS.brow;
    }
    if (up > 0 || round > 1.75) { // back over the crown, down the sides, and down behind
      const sides = smooth(0.13, 0.04, up) * smooth(0.5, 1.2, round);
      const behind = smooth(1.9, 2.7, round) * smooth(0.2, 0.1, up);
      const brow = smooth(1.3, 0.6, round); // (and up from there, where it stands straight over the brow)
      to.set(aside * 2.4, 0.7 * brow - 0.85 * sides - 1.3 * behind, -1 + 0.25 * sides + behind);
      return sides + behind > 0.5 ? CUTS.side : CUTS.crown;
    }
    const under = tip - p.y;
    const lip = smooth(0.062, 0.03, Math.abs(aside)) * smooth(LIP[0], LIP[1], under); // from under the nose out to both sides
    const chin = smooth(CHIN[0], CHIN[1], under);
    to.set(side * (0.12 + 0.9 * lip) - aside * 3 * chin, -1 + 0.25 * lip, 0.1 + 0.35 * chin);
    return chin > 0.5 ? CUTS.chin : CUTS.cheek;
  };

  const [pos, nor, uv, tone, index] = [[] as number[], [] as number[], [] as number[], [] as number[], [] as number[]];
  const on = new Spot();
  const [lies, p, q, side, was] = Array.from({ length: 5 }, () => new THREE.Vector3());

  /** One strand from `root`, of the colour `its`; `thin`: how much less there is of it than of one that grows in the midst. */
  const grow = (root: Spot, its: Rgb, thin: number): void => {
    const keen = [chance(), chance(), chance(), chance(), chance()];
    const cut = way(root.at, lies);
    lies.addScaledVector(root.out, -lies.dot(root.out)).normalize();
    const long = between(cut.long, keen[0]) * (0.5 + 0.5 * thin);
    const wide = between(WIDE, keen[1]) * thin;
    const off = between(cut.off, keen[2] ** 2) * thin;
    // they lie together in locks a finger's breadth across, and each a little its own way
    const lock = Math.sin(root.at.x * 310 + 2 * Math.sin(root.at.y * 190)) * Math.sin(root.at.y * 260 + root.at.z * 230);
    const astray = 0.3 * lock + 0.55 * (keen[3] - 0.5);
    lies.applyAxisAngle(root.out, astray);
    const pale = smooth(PALE[0], PALE[1], lightOf(its));
    const light = (0.75 + 0.1 * pale + (0.75 - 0.4 * pale) * keen[4] ** 2 + 0.12 * lock) * (1 + (LIFTED - 1) * pale);
    const deep = 0.4 * (1 - 0.65 * pale); // by how much less light falls on its root
    const [first, had] = [pos.length / 3, index.length];
    on.at.copy(root.at);
    on.out.copy(root.out);
    was.copy(lies);
    for (let s = 0; s <= STEPS; s++) {
      const k = s / STEPS;
      p.copy(on.at).addScaledVector(on.out, -0.0004 + off * Math.min(1, 1.5 * k) ** 1.3);
      side.crossVectors(on.out, was).normalize();
      const half = wide * Math.min(1, 0.35 + k * 3) * (1 - 0.75 * smooth(0.55, 1, k)) * 0.5;
      const depth = light * (1 - deep * (1 - Math.min(1, 2 * k)));
      for (const hand of [-1, 1]) {
        q.copy(p).addScaledVector(side, hand * half);
        pos.push(q.x, q.y, q.z);
        q.copy(on.out).addScaledVector(side, hand * 0.5).normalize(); // (round, as a strand is)
        nor.push(q.x, q.y, q.z);
        uv.push(keen[1] * 3 + keen[3] + hand * 0.004, (k * long) / PICTURE + keen[0]);
        for (let c = 0; c < 3; c++) tone.push(its[c] * depth);
      }
      if (s === STEPS) return;
      const o = first + s * 2;
      index.push(o, o + 3, o + 1, o, o + 2, o + 3);
      // so far on along the skin, the way hair lies where it has come to
      way(on.at, lies);
      lies.addScaledVector(on.out, -lies.dot(on.out)).normalize().applyAxisAngle(on.out, astray);
      was.lerp(lies, 0.5).normalize();
      if (!head.nearest(q.copy(on.at).addScaledVector(was, long / STEPS), on)) break;
      was.addScaledVector(on.out, -was.dot(on.out)).normalize();
    }
    for (const all of [pos, nor, tone]) all.length = first * 3; // (it has run off what is the head's)
    uv.length = first * 2;
    index.length = had;
  };

  const [root, out, back] = [new Spot(), new Spot(), new THREE.Vector3()];
  const [here, there]: Colour[] = [[0, 0, 0], [0, 0, 0]];
  /** How light most of it is, as it is painted now; 0 where there is none (the whites of two eyes, or a shade on a cheek). */
  const usualOn = (page: Page): number => {
    const all: number[] = [];
    for (let n = 0; n < TRIES / 10; n++) {
      head.anywhere(chance, root);
      if (!bare(root.at) && paintedAt(page, root, here) > 0.95) all.push(lightOf(here));
    }
    return all.length < TRIES / 500 ? 0 : all.sort((a, b) => a - b)[all.length >> 1];
  };
  /** And how light his cheeks are. */
  const skinLight = (page: Page): number => {
    const all: number[] = [];
    for (let n = 0; n < TRIES / 10; n++) {
      head.anywhere(chance, root);
      if (root.at.z > 0.04 && root.at.y < level - 0.015 && paintedAt(page, root, here) < 0.05) all.push(lightOf(here));
    }
    return all.sort((a, b) => a - b)[all.length >> 1] ?? 0.5;
  };
  let usual = usualOn(pageNow());
  if (!usual) return;
  if (dyed) {
    const cloth = clothOf(skin);
    const fair = skinLight(pageNow());
    const wanted = (shares: readonly number[], face: readonly number[]): boolean => shares.every((its) => its > 0.5) && !face.some(cloth);
    repaint(skin, wanted, /^(head|jaw)/, (was, x, y, z, _way, gloss) => {
      const its = forehead(p.set(x, y, z)) ? 0 : Math.max(bare(p) ? 0 : hairy(was, usual, true), shaded(p, lightOf(was) / fair));
      if (its <= 0) return null;
      const light = Math.max(DEEP, Math.min(LIGHTEST, lightOf(was) / usual) ** 0.85);
      return [...was.map((c, k) => c + (dyed[k] * light - c) * its), gloss];
    });
    usual = usualOn(pageNow());
  }
  const page = pageNow();
  const mean: Colour = [0, 0, 0];
  let asked = 0;
  for (let n = 0; n < TRIES; n++) {
    head.anywhere(chance, root);
    if (chance() > paintedAt(page, root, here, usual) || bare(root.at) || forehead(root.at)) continue;
    grow(root, here, 1);
    asked++;
    here.forEach((c, k) => void (mean[k] += c));
    way(root.at, back);
    back.addScaledVector(root.out, -back.dot(root.out)).normalize();
    let edge = 0;
    for (let far = FRINGE.edge / 6; far <= FRINGE.edge && !edge; far += FRINGE.edge / 6) {
      if (!head.nearest(p.copy(root.at).addScaledVector(back, -far), out)) break;
      const hairs = paintedAt(page, out, there, usual);
      if (lightOf(there) < 0.5 * usual) break; // (the wire of spectacles)
      if (hairs < 0.1) edge = far;
    }
    if (!edge) continue;
    const as = 1 + smooth(PALE[0], PALE[1], usual) * (Math.min(1.5, Math.max(1, usual / Math.max(0.03, lightOf(here)))) - 1); // (on bare skin a pale head's are as light as the rest of it, and not as the shade they come out of)
    here.forEach((c, k) => void (here[k] = c * as));
    const tuft = 0.5 + 0.5 * Math.sin(root.at.x * 270 + root.at.y * 130 + 2.2 * Math.sin(root.at.x * 97 - root.at.y * 71)); // (no hair begins in a line: it stands out farther here than there)
    const reach = FRINGE.far[dyed || root.at.y < level ? 1 : 0];
    for (let m = 0; m < FRINGE.many * (0.45 + 1.1 * tuft); m++) {
      const far = chance() ** FRINGE.thins * (0.55 + 0.45 * tuft);
      if (!head.nearest(p.copy(root.at).addScaledVector(back, -edge - reach * (far - 0.05)), out) || bare(out.at)) continue;
      const down = 0.45 * smooth(0.1, 0.8, far); // (the farthest are hardly more than down, and the skin shows through them)
      grow(out, [here[0] + (there[0] - here[0]) * down, here[1] + (there[1] - here[1]) * down, here[2] + (there[2] - here[2]) * down], 0.88 - 0.6 * far);
    }
  }
  mean.forEach((c, k) => void (mean[k] = (c / Math.max(1, asked)) * BROWS.dark));
  for (const [x, y] of [[eyes.x, eyes.y], [eyes.z, eyes.w]]) for (let n = 0; n < BROWS.many; n++) { // thick in their midst, and thin at both ends
    const k = chance();
    const full = Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * k) ** 0.8);
    const up = BROWS.high + BROWS.arch * Math.sin(Math.PI * (0.06 + 0.78 * k)) + BROWS.thick * (chance() + chance() - 1) * (0.35 + 0.65 * full);
    const aside = (Math.sign(x - middle) || 1) * (k * (BROWS.in + BROWS.out) - BROWS.in);
    if (head.nearest(p.set(x + aside, y + up, head.before(x + aside, y + up)), out)) grow(out, mean, 0.3 + 0.3 * full * chance()); // (a brow's hairs are half as broad as those of a head)
  }
  const grown = new THREE.BufferGeometry();
  grown.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  grown.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  grown.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  grown.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  grown.setIndex(index);
  const at = skin.names.indexOf('head');
  grown.applyMatrix4(skin.inverseBind[at]);
  const its = casts(new THREE.Mesh(grown, matter('hair')));
  its.name = STRANDS;
  skin.bones[at].add(its);
}

/** Leaves of somebody's strands only the share `some` (they were laid in no order): who is never seen from near needs no more. */
export function thinned(f: Figure, some: number): void {
  const head = f.skin?.bones[f.skin.names.indexOf('head')];
  const whole = head?.children.find((o): o is THREE.Mesh => o.name === STRANDS);
  if (!head || !whole) return;
  const { attributes, index } = whole.geometry as THREE.BufferGeometry;
  const fewer = new THREE.BufferGeometry();
  for (const name of Object.keys(attributes)) fewer.setAttribute(name, attributes[name]);
  const one = STEPS * 6;
  fewer.setIndex([...(index!.array as Uint32Array).subarray(0, Math.floor((index!.count / one) * some) * one)]);
  const its = whole.clone(); // (the whole of it goes on being somebody else's)
  its.geometry = fewer;
  head.remove(whole);
  head.add(its);
}
