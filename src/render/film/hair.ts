/**
 * The bare heads of the films (2026-12-25): the world's people wear hats that are one with their bodies, and under a hat there is nothing. With the hat off, the
 * skull goes on up from the edge it left, in the skin of the face below it, and is one with the body; hair is combed back over it from a
 * hairline that rises at the temples, past the ears and down over what is painted behind them to the nape (backHair.ts). Render only.
 */

import * as THREE from 'three';
import { boundTo, dropFaces } from '../figureModels';
import { underOf } from './backHair';
import type { Figure } from '../figures';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import { groomed, lightOf } from './redress';
import { casts, matter } from './setKit';
import { wisps, type Head } from './wisps';

const HAT = 0.12; // a corner that goes with the hat's joint by more than this is the hat's
const TALL = 0.098; // from the edge the hat left up to the crown, metres
const BAND: Readonly<Record<string, number>> = { gilman: 0.03 }; // metres that a cap goes on under what goes with its joint: its band, and the root of its peak
const EARS = [1.85, 2.3] as const; // radians from the front between which the hair goes down behind an ear
const [ROUND, UP] = [192, 56];

/** The skull: from the azimuth (0 the front, a half turn the back) and how far up it (0 the edge, a quarter turn the crown), a place on it, `out` metres off its skin. */
type Skull = (round: number, up: number, out: number, to: THREE.Vector3) => THREE.Vector3;

/** Finds it from the edge the hat left, smoothed: as the body was made, metres; its crown so `tall` over that. */
function skullOf(g: THREE.BufferGeometry, edge: ReadonlySet<number>, tall: number): Skull {
  const pos = g.getAttribute('position');
  const at = [...edge].map((v) => new THREE.Vector3().fromBufferAttribute(pos, v));
  const middle = (k: 'x' | 'z'): number => {
    const all = at.map((p) => p[k]).sort((a, b) => a - b);
    return (all[Math.floor(all.length * 0.04)] + all[Math.ceil(all.length * 0.96) - 1]) / 2;
  };
  const [cx, cz] = [middle('x'), middle('z')];
  const polar = at.map((p) => ({ round: Math.atan2(p.x - cx, p.z - cz), far: Math.hypot(p.x - cx, p.z - cz), y: p.y }));
  const ring = Array.from({ length: 48 }, (_, i) => {
    const round = (i / 48) * Math.PI * 2 - Math.PI;
    let [far, y, sum] = [0, 0, 0];
    for (const p of polar) {
      const off = Math.atan2(Math.sin(p.round - round), Math.cos(p.round - round));
      const w = Math.exp(-((off / 0.26) ** 2)) + 1e-9;
      far += p.far * w;
      y += p.y * w;
      sum += w;
    }
    return [far / sum, y / sum];
  });
  const top = ring.reduce((sum, [, y]) => sum + y, 0) / ring.length; // (the edge is higher at the brow than at the nape: they must come to one crown)
  const between = (p: number, a: number, b: number, q: number, k: number): number => a + 0.5 * k * (b - p + k * (2 * p - 5 * a + 4 * b - q + k * (3 * (a - b) + q - p)));
  return (round, up, out, to) => {
    const turn = ((round + Math.PI) / (Math.PI * 2)) * 48;
    const i = Math.floor(turn);
    const k = turn - i;
    const [p, a, b, q] = [-1, 0, 1, 2].map((n) => ring[(((i + n) % 48) + 48) % 48]);
    const far = between(p[0], a[0], b[0], q[0], k);
    const [c, s] = [Math.cos(up), Math.sin(up)];
    const low = between(p[1], a[1], b[1], q[1], k);
    const y = up > 0 ? low + (top - low) * s * s : low;
    const over = (far + out) * (up < 0 ? 1 : c ** 0.86); // (a skull is squarer than a ball)
    return to.set(cx + Math.sin(round) * over, y + (tall + out) * s, cz + Math.cos(round) * over);
  };
}

const [EAST, WEST, OVER, UNDER] = Array.from({ length: 4 }, () => new THREE.Vector3());
/** Which way the skull faces at a place. */
function facing(skull: Skull, round: number, up: number, to: THREE.Vector3): THREE.Vector3 {
  const h = 1e-3;
  skull(round + h, up, 0, EAST).sub(skull(round - h, up, 0, WEST));
  skull(round, up + h, 0, OVER).sub(skull(round, up - h, 0, UNDER));
  return to.crossVectors(EAST, OVER).normalize();
}

/** A sheet over the skull, rows of `ROUND` + 1 points from its lower edge to the crown. */
function sheet(point: (round: number, k: number, to: THREE.Vector3) => void): THREE.BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  const p = new THREE.Vector3();
  for (let j = 0; j <= UP; j++) {
    for (let i = 0; i <= ROUND; i++) {
      point((i / ROUND) * Math.PI * 2, j / UP, p);
      pos.push(p.x, p.y, p.z);
      if (!i || !j) continue;
      const [a, b, c, d] = [(j - 1) * (ROUND + 1) + i - 1, (j - 1) * (ROUND + 1) + i, j * (ROUND + 1) + i, j * (ROUND + 1) + i - 1];
      index.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const n = g.getAttribute('normal');
  for (let j = 0; j <= UP; j++) { // one normal where its two ends meet
    const [a, b] = [j * (ROUND + 1), j * (ROUND + 1) + ROUND];
    p.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, p.x, p.y, p.z);
    n.setXYZ(b, p.x, p.y, p.z);
  }
  return g;
}

/** The edge the hat leaves on one level of the body: each side of its faces that a face with no hat in it keeps, in the turn the hat's had it. */
function rimOf(g: THREE.BufferGeometry, hat: (v: number) => number): [number, number][] {
  const rim: [number, number][] = [];
  const index = g.index!;
  for (let i = 0; i < index.count; i += 3) {
    const face = [0, 1, 2].map((k) => index.getX(i + k));
    if (!face.some((v) => hat(v) > HAT)) continue;
    for (let k = 0; k < 3; k++) if (hat(face[k]) <= HAT && hat(face[(k + 1) % 3]) <= HAT) rim.push([face[k], face[(k + 1) % 3]]);
  }
  return rim;
}

const LAPS = { down: 0.006, over: 0.0006 } as const; // metres that what goes up over the brow begins below the face's edge, and over its skin
const PIECE = 0.0015; // metres: so short is the face's edge cut over the eyes of somebody who sits or stands, that what is painted there goes on over it
const FADES = [1, 0.42, 0.12]; // how much of that is left, row by row up the brow (4 mm each): a brow ends as hairs do
interface Page {
  data: Uint8Array;
  width: number;
  height: number;
}
/** A place on the face's edge: so far from one of its corners to the next. */
interface Spot {
  v: number;
  w: number;
  k: number;
}

/** What the face is painted with along its edge, each corner of it with those about it that are of skin: 0-255, as the light of the page has it, by the azimuth. */
function faceAt(g: THREE.BufferGeometry, edge: readonly number[], page: Page, middle: THREE.Vector3): (round: number) => number[] {
  const [pos, uv, light] = [g.getAttribute('position'), g.getAttribute('uv'), g.getAttribute('color')];
  const its = edge.map((v) => {
    const sum = [0, 0, 0];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const [x, y] = [Math.floor(uv.getX(v) * page.width) + i, Math.floor(uv.getY(v) * page.height) + j];
      const o = (Math.min(page.height - 1, Math.max(0, y)) * page.width + Math.min(page.width - 1, Math.max(0, x))) * 4;
      for (let k = 0; k < 3; k++) sum[k] += (page.data[o + k] * light.getX(v)) / 25;
    }
    return { round: Math.atan2(pos.getX(v) - middle.x, pos.getZ(v) - middle.z), sum, skin: smooth(14, 34, sum[0] - sum[2]) + 1e-3 };
  });
  return (round) => {
    const out = [0, 0, 0];
    let all = 0;
    for (const o of its) {
      const off = Math.atan2(Math.sin(o.round - round), Math.cos(o.round - round));
      const w = Math.exp(-((off / 0.2) ** 2)) * o.skin;
      all += w;
      for (let k = 0; k < 3; k++) out[k] += o.sum[k] * w;
    }
    return out.map((c) => c / all);
  };
}

/** Joins the skull to one level of the body along its `rim`, in the usual colour of the skin of the brow and cheeks, and of the `hair` behind the temples. `lies`: whether they lie asleep, and a long lens looks along
 *  that seam: then it laps over the face and goes over into it by degrees (2027-01-02: every brow in the row had a straight line across it). Whoever sits or stands has the brows he has had, whole: what is
 *  painted along the face's edge goes on a little way over it, and grows less (they ended there as if cut with a rule). */
function joined(g: THREE.BufferGeometry, rim: readonly (readonly [number, number])[], skull: Skull, head: number, page: Page, near: THREE.Vector3, hair: Rgb, lies: boolean): THREE.BufferGeometry {
  const [pos, uv, bones] = [g.getAttribute('position'), g.getAttribute('uv'), g.getAttribute('aSkinIndex')];
  const texel = (u: number, v: number, k: number): number => page.data[(Math.min(page.height - 1, Math.floor(v * page.height)) * page.width + Math.min(page.width - 1, Math.floor(u * page.width))) * 4 + k];
  const skins: { v: number; light: number }[] = []; // the corners about the brow that have skin on every side of them: the red of a colour over its blue
  for (const v of new Set(g.index!.array)) {
    if (bones.getX(v) !== head || Math.abs(pos.getY(v) - near.y) > 0.05 || pos.getZ(v) < near.z - 0.07) continue;
    let [least, sum] = [999, 0];
    for (const [i, j] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) {
      const [r, gr, b] = [0, 1, 2].map((k) => texel(uv.getX(v) + i / page.width, uv.getY(v) + j / page.height, k));
      least = Math.min(least, r - b);
      sum += r + gr + b;
    }
    if (least > 30) skins.push({ v, light: sum });
  }
  skins.sort((a, b) => a.light - b.light);
  const from = skins[Math.floor(skins.length * 0.55)]?.v ?? 0;
  const shade = Math.min(0.9, g.getAttribute('color').getX(from));
  const texelOf = (at: number, size: number): number => (lies ? (Math.floor(at * size) + 0.5) / size : at);
  const [u0, v0] = [texelOf(uv.getX(from), page.width), texelOf(uv.getY(from), page.height)];
  const dips = lies ? [0.12, 0.24] : [0.05, 0.16]; // (its edge lies under what joins it to the face; and where the two meet it is to face as a brow does, not as its edge)
  const dome = sheet((round, k, to) => skull(round, k * Math.PI * 0.5, -0.008 * (1 - smooth(dips[0], dips[1], k * Math.PI * 0.5)), to));
  const middle = skull(0, Math.PI * 0.5, 0, new THREE.Vector3());
  const [a, b, n0, off, own] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const all: Spot[] = rim.flatMap(([v, w]) => { // from the face's own edge up to the skull, with no gap between
    const long = a.fromBufferAttribute(pos, v).distanceTo(b.fromBufferAttribute(pos, w));
    const before = [a, b].every((at) => Math.abs(Math.atan2(at.x - middle.x, at.z - middle.z)) < 1.7); // (on beyond the temples to where the hair is over it: a long straight edge there went in under the skull too soon, where that bends away, and caught the lamp)
    const many = lies || !before ? 1 : Math.ceil(long / PIECE);
    return Array.from({ length: many }, (_, i) => [{ v, w, k: i / many }, { v, w, k: (i + 1) / many }]).flat();
  });
  const STEPS = 6;
  const lap = lies ? 1 : 0; // (the first row lies a little way down over the face then: along its bare edge ran a bright line)
  const ROWS = lap + STEPS + 1;
  const [skirt, slope] = [new Float32Array(all.length * 3 * ROWS), new Float32Array(all.length * 3 * ROWS)];
  const nor = g.getAttribute('normal');
  all.forEach(({ v, w, k }, i) => {
    a.fromBufferAttribute(pos, v).lerp(b.fromBufferAttribute(pos, w), k);
    n0.fromBufferAttribute(nor, v).lerp(b.fromBufferAttribute(nor, w), k).normalize();
    const round = Math.atan2(a.x - middle.x, a.z - middle.z);
    off.copy(a).sub(skull(round, 0, 0, b));
    const soon = 1 - 0.82 * smooth(0.006, 0.02, off.length()); // (from a brim's edge straight in to it)
    if (lap) {
      own.set(0, -1, 0).addScaledVector(n0, n0.y).normalize();
      b.copy(a).addScaledVector(own, LAPS.down).addScaledVector(n0, LAPS.over).toArray(skirt, i * ROWS * 3);
      n0.toArray(slope, i * ROWS * 3);
    }
    for (let s = 0; s <= STEPS; s++) { // as the face stands off the skull there, less and less
      const ends = !lies && s === STEPS; // (and it ends under the skull: where it ended over it, its edge threw a shadow up the brow from a lamp below)
      const up = ends ? 0.3 : 0.24 * (s / STEPS);
      const less = 1 - smooth(0, soon, s / STEPS);
      skull(round, up, ends ? -0.0008 : lies ? 0.0005 : 0.0005 * (s / STEPS), b); // (and begins in the face's own edge, with no step between)
      if (lies) own.copy(skull(round, up, 0.01, own)).sub(b).normalize();
      else facing(skull, round, up, own);
      b.addScaledVector(off, less).toArray(skirt, (i * ROWS + lap + s) * 3);
      own.lerp(n0, less).normalize().toArray(slope, (i * ROWS + lap + s) * 3);
    }
  });
  const joint = (name: 'position' | 'normal', to: Float32Array): THREE.BufferAttribute => new THREE.Float32BufferAttribute([...dome.getAttribute(name).array, ...to], 3);
  const [p, n] = [joint('position', skirt), joint('normal', slope)];
  const first = dome.getAttribute('position').count;
  const scrap = (v: number): boolean => skull(Math.atan2(pos.getX(v) - middle.x, pos.getZ(v) - middle.z), 0, 0, a).distanceTo(b.fromBufferAttribute(pos, v)) > 0.045; // (of a brim: nothing goes up from that)
  const far = all.filter((_, i) => i % 2 === 0).map(({ v, w }) => scrap(v) || scrap(w));
  const sewn = far.flatMap((none, i) => none ? [] : Array.from({ length: ROWS - 1 }, (_s, s) => {
    const [p0, q0] = [first + 2 * i * ROWS + s, first + (2 * i + 1) * ROWS + s];
    return [p0, q0, q0 + 1, p0, q0 + 1, p0 + 1];
  }).flat());
  const [was, more] = [pos.count, p.count];
  const out = new THREE.BufferGeometry();
  const grown = (name: string, of: (i: number) => readonly number[]): void => {
    const old = g.getAttribute(name) as THREE.BufferAttribute;
    const array = new (old.array.constructor as new (n: number) => THREE.TypedArray)((was + more) * old.itemSize);
    array.set(old.array);
    const now = new THREE.BufferAttribute(array, old.itemSize, old.normalized);
    for (let i = 0; i < more; i++) of(i).forEach((x, k) => now.setComponent(was + i, k, x));
    out.setAttribute(name, now);
  };
  const place = (i: number): readonly number[] => [p.getX(i), p.getY(i), p.getZ(i)];
  grown('position', place);
  grown('normal', (i) => [n.getX(i), n.getY(i), n.getZ(i)]);
  const skinAt = (i: number): readonly [number, number] => (lies ? [u0, v0] : [u0 + (n.getX(i) * 3) / page.width, v0 + (n.getY(i) * 3) / page.height]); // (one texel of the page for all of it, for who lies: seven by seven of them, as big as a thumb, met in straight lines)
  grown('uv', skinAt);
  const own0 = [0, 1, 2].map((k) => Math.max(20, texel(u0, v0, k)));
  const skin = own0.map((c, k) => {
    let sum = 0;
    for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) sum += texel(u0 + x / page.width, v0 + y / page.height, k) / 49;
    return (shade * sum) / c; // (what they come to)
  });
  const under = hair.map((h, k) => (0.75 * h * 255) / own0[k]);
  const face = faceAt(g, rim.flat(), page, middle); // (and from there on up it goes over from what the face is painted with to that: the one was lighter than the other, in a straight line across the brow)
  const near0 = all.map(({ v, w, k }) => face(Math.atan2(mix(pos.getX(v), pos.getX(w), k) - middle.x, mix(pos.getZ(v), pos.getZ(w), k) - middle.z)));
  /** A colour of the page between its texels, as it is drawn. */
  const drawn = (u: number, v: number, k: number): number => {
    const [x, y] = [u * page.width - 0.5, v * page.height - 0.5];
    const [x0, y0] = [Math.floor(x), Math.floor(y)];
    const at = (i: number, j: number): number => page.data[(Math.min(page.height - 1, Math.max(0, y0 + j)) * page.width + Math.min(page.width - 1, Math.max(0, x0 + i))) * 4 + k];
    return mix(mix(at(0, 0), at(1, 0), x - x0), mix(at(0, 1), at(1, 1), x - x0), y - y0);
  };
  const light = g.getAttribute('color');
  const painted = lies ? [] : all.map(({ v, w, k }) => [0, 1, 2].map((c) => drawn(mix(uv.getX(v), uv.getX(w), k), mix(uv.getY(v), uv.getY(w), k), c) * mix(light.getComponent(v, c), light.getComponent(w, c), k)));
  grown('color', (i) => {
    const behind = smooth(0.95, 1.25, Math.abs(Math.atan2(p.getX(i) - middle.x, p.getZ(i) - middle.z)));
    const row = i < first ? STEPS : Math.max(0, ((i - first) % ROWS) - lap);
    const gone = smooth(0, 1, row / STEPS);
    if (!lies) {
      const base = under.map((h) => shade + (h - shade) * behind);
      if (gone === 1) return base;
      const [spot, [u, v]] = [Math.floor((i - first) / ROWS), skinAt(i)];
      return base.map((c, k) => c * gone + (near0[spot][k] * (1 - gone) + (painted[spot][k] - near0[spot][k]) * (FADES[row] ?? 0)) / Math.max(20, drawn(u, v, k)));
    }
    const uneven = 1 + 0.035 * Math.sin(p.getX(i) * 190 + 2 * Math.sin(p.getY(i) * 130)) * Math.sin(p.getY(i) * 210 + p.getZ(i) * 160); // (as skin is)
    return under.map((h, k) => {
      const there = (skin[k] + (h - skin[k]) * behind) * uneven;
      return gone === 1 ? there : there * gone + (near0[Math.floor((i - first) / ROWS)][k] / own0[k]) * (1 - gone);
    });
  });
  const edge = (i: number): number | undefined => { // (whose corner of the face it is: that goes wherever the face does)
    if (i < first || (i - first) % ROWS > lap) return undefined;
    const { v, w, k } = all[Math.floor((i - first) / ROWS)];
    return k < 0.5 ? v : w;
  };
  const weights = g.getAttribute('aSkinWeight');
  const four = (of: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, v: number): readonly number[] => [of.getX(v), of.getY(v), of.getZ(v), of.getW(v)];
  grown('aSkinIndex', (i) => (edge(i) === undefined ? [head, 0, 0, 0] : four(bones, edge(i)!)));
  grown('aSkinWeight', (i) => (edge(i) === undefined ? [1, 0, 0, 0] : four(weights, edge(i)!)));
  for (const [name, of] of [['aHung', place], ['aWorn', () => [0, 0]], ['aFar', () => [0]]] as const) if (g.getAttribute(name)) grown(name, of); // (nothing of a head is of a coat, nor swings with an arm)
  for (const name of Object.keys(g.attributes)) if (!out.getAttribute(name)) throw Error(`A bare head knows nothing of ${name}`);
  out.setIndex([...g.index!.array, ...[...dome.index!.array, ...sewn].map((i) => i + was)]);
  out.boundingSphere = g.boundingSphere;
  return out;
}

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const smooth = (from: number, to: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

/** How far up the skull the hairline is: a widow's peak, high at the temples, down before the ears and past the edge behind them. */
function hairline(round: number): number {
  const off = Math.abs(Math.atan2(Math.sin(round), Math.cos(round)));
  const lock = 0.02 * Math.sin(round * 23) + 0.014 * Math.sin(round * 41 + 1);
  const brow = 0.5 + 0.13 * smooth(0.1, 0.62, off);
  return brow + lock - (brow + 0.1) * smooth(0.72, 1.3, off);
}

/** Combed hair lies in locks, some broad and some fine and none as far from the next as another: how far out it stands there, metres, by how far across the head it is and how far up. */
function locks(across: number, up: number): number {
  const x = across + 0.05 * Math.sin(up * 2.3 + across * 3);
  const one = (n: number): number => {
    const i = Math.floor(n);
    const at = (j: number): number => 2 * (((Math.sin(j * 127.1 + 311.7) * 43758.5453) % 1 + 1) % 1) - 1;
    return at(i) + (at(i + 1) - at(i)) * smooth(0, 1, n - i);
  };
  const whorl = smooth(0, 0.34, Math.cos(up)); // (at the crown they all meet, each as thick as the next: where they did not, a crease ran over it, and a lamp from below caught it as a bright thread)
  return whorl * (0.0013 * one(x * 6 + 3) + 0.0008 * one(x * 15 + 40) + 0.0004 * one(x * 37 + 90));
}

/** Takes the hat off someone whose hat is one with their body (`who`), and gives them the head that was under it, with hair of the colour `hair`; `lies`: who is asleep in a bed (`joined`). */
export function bareheaded(f: Figure, hair: Rgb, who: string, lies = false): void {
  const skin = f.skin;
  if (!skin?.names.includes('hat')) return;
  const bound = boundTo(f, (name) => name === 'hat');
  const band = BAND[who] ?? 0;
  const hat = (g: THREE.BufferGeometry): ((v: number) => number) => {
    const [share, pos] = [bound(g), g.getAttribute('position')];
    if (!band) return share;
    let foot = Infinity;
    for (let v = 0; v < pos.count; v++) if (share(v) > HAT) foot = Math.min(foot, pos.getY(v));
    return (v) => (pos.getY(v) > foot - band ? 1 : share(v));
  };
  const head = skin.names.indexOf('head');
  const finest = skin.mesh.geometry;
  const levels: THREE.Mesh[] = [];
  skin.mesh.parent!.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material === skin.mesh.material && o.geometry.getAttribute('aSkinIndex')) levels.push(o);
  });
  const rims = levels.map((o) => rimOf(o.geometry, hat(o.geometry)));
  const tall = TALL + band;
  const skull = skullOf(finest, new Set(rimOf(finest, hat(finest)).flat()), tall);
  dropFaces(f, (g) => {
    const share = hat(g);
    return (v) => share(v) > HAT;
  }, true);
  const page = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value.image as Page;
  const brow = skull(0, 0, 0, new THREE.Vector3());
  const middle = skull(0, Math.PI * 0.5, 0, new THREE.Vector3());
  const own = boundTo(f, (name) => /^(head|jaw)/.test(name))(finest);
  const worn = finest.getAttribute('aWorn');
  const under = underOf(finest, page, (v) => own(v) > 0.5 && !(worn && worn.getX(v) > 0.5), middle.x, middle.z, middle.y - tall);
  levels.forEach((o, i) => (o.geometry = joined(o.geometry, rims[i], skull, head, page, brow, hair, lies)));
  if (lightOf(hair) < 0.5) groomed(skin, hair, under.nape); // (white hair is painted as it is)

  const rim = new THREE.Vector3();
  /** A place on the head as hair lies on it: over the edge the hat left the skull, as the head stands out there; under it the head itself. */
  const place: Head = (round, up, out, to) => {
    skull(round, 0, 0, rim);
    if (up < 0) {
      const y = rim.y + tall * up;
      const far = under.far(round, y) + out;
      return to.set(middle.x + Math.sin(round) * far, y, middle.z + Math.cos(round) * far);
    }
    const stands = (under.far(round, rim.y) - Math.hypot(rim.x - middle.x, rim.z - middle.z)) * (1 - smooth(0, 0.24, up));
    skull(round, up, out, to);
    to.x += Math.sin(round) * stands;
    to.z += Math.cos(round) * stands;
    return to;
  };
  /** How far up it begins: at the hairline before, and behind at the nape. */
  const line = (round: number): number => {
    const off = Math.abs(Math.atan2(Math.sin(round), Math.cos(round)));
    const behind = smooth(EARS[0], EARS[1], off);
    return hairline(round) - (behind ? ((skull(round, 0, 0, rim).y - under.nape) / tall - 0.1) * behind : 0);
  };
  /** How far off the skin it lies: flat where it begins, and fuller farther back. */
  const over = (round: number, up: number): number => {
    const from = line(round);
    const k = (up - from) / (Math.PI * 0.5 - from);
    return -0.002 + (0.0115 + locks(Math.sin(round) * Math.cos(up) + 0.6 * Math.cos(round), up)) * (0.42 * smooth(0, 0.1, k) + 0.58 * smooth(0.04, 0.4, k));
  };
  const g = sheet((round, k, to) => {
    const from = line(round);
    const up = k < 1 ? from + (Math.PI * 0.5 - from) * k : Math.PI * 0.5; // (a rounding past the crown is no place on it)
    place(round, up, over(round, up), to);
  });
  const pos = g.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  const low = middle.y - TALL * 1.25;
  /** The strands run back from the brow, over the crown and past the ears, by the angle about the way he faces; and behind they fall. */
  const lie = ({ x, y, z }: THREE.Vector3): readonly [number, number] => {
    const across = Math.atan2(x - middle.x, y - low) * 0.1;
    const falls = smooth(middle.z - 0.025, middle.z - 0.085, z);
    return [(across + ((x - middle.x) * 1.15 - across) * falls) / 0.16, (z + (middle.z - 0.155 - low + y - z) * falls) / 0.16];
  };
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) uv.set(lie(p.fromBufferAttribute(pos, i)), i * 2);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  tint(g, hair);
  const tone = g.getAttribute('color');
  for (let i = 0; i < pos.count; i++) { // the skin shows through where it begins
    const row = Math.floor(i / (ROUND + 1)) / UP;
    const thin = 0.82 + 0.18 * smooth(0, 0.16, row);
    tone.setXYZ(i, tone.getX(i) * thin, tone.getY(i) * thin * (0.96 + 0.04 * smooth(0, 0.16, row)), tone.getZ(i) * thin * (0.9 + 0.1 * smooth(0, 0.16, row)));
  }
  for (const its of [g, wisps('brow', place, line, over, lie, hair), wisps('nape', place, line, over, lie, hair)]) {
    const mesh = new THREE.Mesh(its.applyMatrix4(skin.inverseBind[head]), matter('hair'));
    skin.bones[head].add(its === g ? casts(mesh) : mesh); // (a strand is finer than a lamp's map of shadows can tell: those at the brow lay on the hair behind them as the teeth of a comb)
  }
}
