/**
 * The bare heads of the films (2026-12-25): the world's people wear hats that are one with their bodies, and under a hat there is nothing. With the hat off, the
 * skull goes on up from the edge it left, in the skin of the face below it, and is one with the body; hair is combed back over it from a
 * hairline that rises at the temples, past the ears and down over what is painted behind them to the nape (backHair.ts). Render only.
 */

import * as THREE from 'three';
import { boundTo, dropFaces } from '../figureModels';
import { underOf } from './backHair';
import { firstHairs, paled, sparse } from './firstHairs';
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

/** Joins the skull to one level of the body along its `rim`, in the usual colour of the skin of the brow and cheeks, and of the `hair` behind the temples. */
function joined(g: THREE.BufferGeometry, rim: readonly (readonly [number, number])[], skull: Skull, head: number, page: { data: Uint8Array; width: number; height: number }, near: THREE.Vector3, hair: Rgb): THREE.BufferGeometry {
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
  const [u0, v0] = [uv.getX(from), uv.getY(from)];
  const dome = sheet((round, k, to) => skull(round, k * Math.PI * 0.5, -0.008 * (1 - smooth(0.12, 0.24, k * Math.PI * 0.5)), to)); // (its edge lies under what joins it to the face)
  const all = [...rim.flat()]; // from the face's own edge up to the skull, with no gap between
  const middle = skull(0, Math.PI * 0.5, 0, new THREE.Vector3());
  const STEPS = 6;
  const [skirt, slope] = [new Float32Array(all.length * 3 * (STEPS + 1)), new Float32Array(all.length * 3 * (STEPS + 1))];
  const [a, b, n0, off, own] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const nor = g.getAttribute('normal');
  all.forEach((v, i) => {
    a.fromBufferAttribute(pos, v);
    n0.set(nor.getX(v), nor.getY(v), nor.getZ(v)).normalize();
    const round = Math.atan2(a.x - middle.x, a.z - middle.z);
    off.copy(a).sub(skull(round, 0, 0, b));
    const soon = 1 - 0.82 * smooth(0.006, 0.02, off.length()); // (from a brim's edge straight in to it)
    for (let s = 0; s <= STEPS; s++) { // as the face stands off the skull there, less and less
      const up = 0.24 * (s / STEPS);
      const less = 1 - smooth(0, soon, s / STEPS);
      skull(round, up, 0.0005 * (s / STEPS), b); // (and begins in the face's own edge, with no step between)
      own.copy(skull(round, up, 0.01, own)).sub(b).normalize();
      b.addScaledVector(off, less).toArray(skirt, (i * (STEPS + 1) + s) * 3);
      own.lerp(n0, less).normalize().toArray(slope, (i * (STEPS + 1) + s) * 3);
    }
  });
  const joint = (name: 'position' | 'normal', to: Float32Array): THREE.BufferAttribute => new THREE.Float32BufferAttribute([...dome.getAttribute(name).array, ...to], 3);
  const [p, n] = [joint('position', skirt), joint('normal', slope)];
  const first = dome.getAttribute('position').count;
  const far = rim.map((edge) => edge.some((v) => skull(Math.atan2(pos.getX(v) - middle.x, pos.getZ(v) - middle.z), 0, 0, a).distanceTo(b.fromBufferAttribute(pos, v)) > 0.045)); // (a scrap of a brim: nothing goes up from that)
  const sewn = rim.flatMap((_, i) => far[i] ? [] : Array.from({ length: STEPS }, (_s, s) => {
    const [p0, q0] = [first + 2 * i * (STEPS + 1) + s, first + (2 * i + 1) * (STEPS + 1) + s];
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
  grown('uv', (i) => [u0 + (n.getX(i) * 3) / page.width, v0 + (n.getY(i) * 3) / page.height]);
  const under = hair.map((h, k) => (0.75 * h * 255) / Math.max(20, texel(u0, v0, k)));
  grown('color', (i) => {
    const behind = smooth(0.95, 1.25, Math.abs(Math.atan2(p.getX(i) - middle.x, p.getZ(i) - middle.z)));
    return under.map((h) => shade + (h - shade) * behind);
  });
  const edge = (i: number): number | undefined => (i >= first && (i - first) % (STEPS + 1) === 0 ? all[(i - first) / (STEPS + 1)] : undefined); // (whose corner of the face it is: that goes wherever the face does)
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
  return 0.0013 * one(x * 6 + 3) + 0.0008 * one(x * 15 + 40) + 0.0004 * one(x * 37 + 90);
}

/** Takes the hat off someone whose hat is one with their body (`who`), and gives them the head that was under it, with hair of the colour `hair`. */
export function bareheaded(f: Figure, hair: Rgb, who: string): void {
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
  const were = levels.map((o) => o.geometry.getAttribute('position').count); // (what comes after those is the skull's)
  const page = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value.image as { data: Uint8Array; width: number; height: number };
  const brow = skull(0, 0, 0, new THREE.Vector3());
  const middle = skull(0, Math.PI * 0.5, 0, new THREE.Vector3());
  const own = boundTo(f, (name) => /^(head|jaw)/.test(name))(finest);
  const worn = finest.getAttribute('aWorn');
  const under = underOf(finest, page, (v) => own(v) > 0.5 && !(worn && worn.getX(v) > 0.5), middle.x, middle.z, middle.y - tall);
  levels.forEach((o, i) => (o.geometry = joined(o.geometry, rims[i], skull, head, page, brow, hair)));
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
    its.applyMatrix4(skin.inverseBind[head]);
    skin.bones[head].add(casts(new THREE.Mesh(its, matter('hair'))));
  }
  begins();

  /** Where it begins is no line: the skin before it is paler and has single hairs on it, and shows through the first of the rest. */
  function begins(): void {
    const seen = (of: THREE.BufferGeometry, v: number): Rgb => {
      const [x, y] = [Math.floor(of.getAttribute('uv').getX(v) * page.width), Math.floor(of.getAttribute('uv').getY(v) * page.height)];
      const o = (Math.min(page.height - 1, y) * page.width + Math.min(page.width - 1, x)) * 4;
      return [page.data[o] / 255, page.data[o + 1] / 255, page.data[o + 2] / 255];
    };
    const [body, brows] = [levels[0].geometry, were[0] + 9 * (ROUND + 1) + 9]; // (a corner of the skull in the middle of the brow)
    const its = body.getAttribute('color');
    const bare = seen(body, brows).map((c, k) => c * its.getComponent(brows, k)) as unknown as Rgb;
    levels.forEach((o, i) => paled(o.geometry, (v) => v >= were[i], (v) => seen(o.geometry, v), place, line, hair));
    sparse(g, ROUND, UP, bare);
    const few = firstHairs(place, line, lie, hair, bare);
    few.applyMatrix4(skin!.inverseBind[head]);
    skin!.bones[head].add(new THREE.Mesh(few, matter('hair')));
  }
}
