/**
 * A boulder as ice and frost leave one (2027-01-02, asked of the stones of New England that stood in the mist as flat dark cut-outs): a body broken along a few planes, its edges worn round, its faces uneven,
 * sitting in the ground wider over its foot than at it. Each of its faces has a tone of its own, paler along an edge, darker where it is hollow, so that it has form in the shade too; and what lies on
 * it (lichen, moss, ash, snow) lies in patches on what faces up, in that thing's own colour and not in the stone's under it. A piece of it can be cut flat: the two halves of a split stone, a ledge.
 * Within the radius and the height asked for, so its rock's collider is as it was. render/rockForms.ts puts them together.
 */

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Rng } from '../core/rng';
import { ROCK } from '../data/propLooks';
import { tint, worldUv } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { noise3 } from './sculpt';

/** A plane it is broken along: the way it faces, and how far out from the middle it lies (1: the stone's own radius). */
type Cut = readonly [x: number, y: number, z: number, out: number];

export interface BrokenOpts {
  /** How finely its skin is drawn. */
  readonly fine?: number;
  /** How high its middle lies, of its height: its widest is there. */
  readonly seat?: number;
  /** How deep it is, of its breadth. */
  readonly deep?: number;
  /** A ledge: its sides upright, its top and its foot level. */
  readonly ledge?: boolean;
  /** Cut besides, as the frost opened it. */
  readonly cuts?: readonly Cut[];
  /** Planes drawn for another part of the same stone. */
  readonly planes?: readonly Cut[];
  /** Where in the noise that roughens it, if it is a part of another. */
  readonly salt?: number;
}

const balls = new Map<number, THREE.BufferGeometry>();
/** A ball of one skin, no point of it twice. */
function ballOf(fine: number): THREE.BufferGeometry {
  let ball = balls.get(fine);
  if (!ball) balls.set(fine, (ball = mergeVertices(new THREE.IcosahedronGeometry(1, fine).deleteAttribute('uv').deleteAttribute('normal'), 1e-4)));
  return ball;
}

/** The planes a stone is broken along: five to seven about its sides, one or two over it. */
export function breaks(rng: Rng, ledge = false): Cut[] {
  const out: Cut[] = [];
  const sides = (ledge ? 6 : 5) + Math.floor(rng() * 3);
  const turn = rng() * Math.PI * 2;
  for (let k = 0; k < sides; k++) {
    const a = turn + ((k + (rng() - 0.5) * 0.7) / sides) * Math.PI * 2;
    const up = ledge ? 0.1 * (rng() - 0.5) : 0.62 * rng() - 0.12;
    const flat = Math.sqrt(1 - up * up);
    out.push([Math.sin(a) * flat, up, Math.cos(a) * flat, (ledge ? 0.72 : 0.8) + 0.17 * rng()]);
  }
  for (let k = ledge || rng() < 0.4 ? 1 : 2; k > 0; k--) {
    const a = rng() * Math.PI * 2;
    const lean = ledge ? 0.06 * rng() : 0.16 + 0.42 * rng();
    out.push([Math.sin(a) * Math.sin(lean), Math.cos(lean), Math.cos(a) * Math.sin(lean), ledge ? 0.5 : 0.66 + 0.24 * rng()]);
  }
  if (ledge) out.push([0, -1, 0, 0.5]);
  return out;
}

const WORN = { stone: 26, ledge: 44 }; // how sharp its edges are: the greater, the less they are worn
const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A broken stone `w` in radius and `h` tall over its foot, of the colour `c`, `top` lying on `share` of what faces up. */
export function brokenStone(w: number, h: number, rng: Rng, c: Rgb, top: Rgb, share: number, o: BrokenOpts = {}): THREE.BufferGeometry {
  const ledge = o.ledge ?? false;
  const planes = [...(o.planes ?? breaks(rng, ledge)), ...(o.cuts ?? [])];
  const salt = o.salt ?? rng() * 90;
  const deep = o.deep ?? 0.8 + 0.2 * rng();
  const seat = o.seat ?? 0.36;
  const tones = planes.map((_, k) => 1 + ROCK.facets * (2 * (((k + 1) * 0.618034 + salt) % 1) - 1));
  const geo = ballOf(o.fine ?? 6).clone();
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count * 2), 2));
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const shade = new Float32Array(pos.count);
  const worn = ledge ? WORN.ledge : WORN.stone;
  let high = 0;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    let sum = ledge ? 0.02 : 1; // (the ball itself, that it goes no farther out; a ledge keeps its corners)
    let [first, second, face] = [1, 0, -1];
    for (const [k, [nx, ny, nz, out]] of planes.entries()) {
      const near = Math.max(0, x * nx + y * ny + z * nz) / out;
      sum += near ** worn;
      if (near > first) [second, first, face] = [first, near, k];
      else if (near > second) second = near;
    }
    const swell = noise3(x * 1.9 + salt, y * 1.9, z * 1.9) - 0.5;
    const chip = noise3(x * 5.2, y * 5.2 + salt, z * 5.2) - 0.5;
    const r = sum ** (-1 / worn) * (1 + 0.12 * swell + 0.085 * chip);
    pos.setXYZ(i, x * r * w, y * r, z * r * w * deep);
    high = Math.max(high, y * r);
    const edge = face < 0 ? 0 : ease(0.86, 1, second / first);
    shade[i] = (face < 0 ? 1 : tones[face]!) * (1 + 0.14 * edge) * (1 + 0.5 * chip) * (1 + 0.3 * swell);
  }
  const to = salt * 2.4;
  const back = ledge || o.cuts ? 0 : ROCK.back * Math.min(1, Math.max(0, (1.9 * w) / h - 1)); // (a broad one only: a tall one is a block)
  for (let i = 0; i < pos.count; i++) { // the ice came over it from the one side and broke it off at the other: it rises slowly and ends steep, and its head is over its steep end
    const along = (pos.getX(i) * Math.sin(to) + pos.getZ(i) * Math.cos(to)) / w;
    const up = (pos.getY(i) / high) * (1 - back * (1 - ease(-0.95, 0.42, along)));
    pos.setY(i, Math.max(-0.22 * h, h * (seat + up * (1 - seat))));
  }
  tint(geo, c);
  geo.computeVertexNormals();
  const [nor, col] = [geo.getAttribute('normal'), geo.getAttribute('color')];
  const laid = scaleRgb(top, ROCK.laid);
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const patch = noise3(x * 2.6 + salt, y * 2.6, z * 2.6 + salt) * 0.62 + noise3(x * 7.1, y * 7.1 + salt, z * 7.1) * 0.38;
    const cover = ease(1 - share - 0.16, 1 - share * 0.5, nor.getY(i) + 0.9 * (patch - 0.5)) * ease(0.02, 0.3, nor.getY(i));
    const own = scaleRgb(c, shade[i]! * ROCK.body);
    const lit = mixRgb(own, scaleRgb(laid, 0.5 + 0.5 * shade[i]!), cover);
    col.setXYZ(i, lit[0], lit[1], lit[2]);
  }
  return worldUv(geo, { x: salt, z: -salt });
}
