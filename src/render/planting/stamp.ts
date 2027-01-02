/**
 * Sets a planted realm's forms down on the land (2027-01-01; docs/FLORA.md): each form is put together once for each of its drawings and variants, and from then on copied, turned, sized, leaned to the
 * ground and toned, into the one mesh of a square of land. What is written is as small as it can be (32 bytes a point), so a field of it is light to hold and to send. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { createRng, hash2, type Rng } from '../../core/rng';
import { PLANTINGS } from '../../data/plantings';
import type { Growth, Level } from '../../world/planting';
import type { Family, Form } from './family';
import { Sprout } from './sprout';

/** A mesh's units to a metre: its points are whole numbers of them, up to 32 m from its middle. */
export const UNITS = 1024;
/** A tint is written at this share of itself, so that it may go a quarter over what is painted (shaders/planted.ts gives it back). */
export const TINT = 0.8;

interface Made {
  count: number;
  index: Uint16Array;
  place: Float32Array;
  normal: Float32Array;
  uv: Uint16Array;
  tint: Float32Array;
  wind: Float32Array;
}

const made = new WeakMap<Form, Map<number, Made>>();

/** A sprout's points, packed. */
const packed = (b: Sprout): Made => ({
  count: b.count, index: Uint16Array.from(b.index), place: Float32Array.from(b.place), normal: Float32Array.from(b.normal),
  uv: Uint16Array.from(b.uv, (x) => Math.round(Math.min(1, Math.max(0, x)) * 65535)), tint: Float32Array.from(b.tint), wind: Float32Array.from(b.wind),
});

/** A form's drawing, put together the first time it is asked for. */
function madeOf(f: Family, name: string, level: Level, n: number): Made {
  const form = f.forms[name];
  if (!form) throw new Error(`no form ${name} in ${f.region}`);
  let all = made.get(form);
  if (!all) made.set(form, (all = new Map()));
  const key = level * 64 + n;
  let m = all.get(key);
  if (m) return m;
  const b = new Sprout(f.sheet);
  form.make(b, level, createRng(Math.floor(hash2(name.length * 977 + name.charCodeAt(0) * 31 + name.charCodeAt(1), n, 211) * 4294967296)), n); // (the same chances in each of its drawings: the same plant, seen nearer or farther)
  m = packed(b);
  all.set(key, m);
  return m;
}

/** All of a family's forms put together, a few at a time (what is set down first would else wait for it). */
export function* makeForms(f: Family): Generator<void> {
  for (const name of Object.keys(f.forms)) {
    for (const level of [0, 1, 2] as const) for (let n = 0; n < f.forms[name]!.variants[level]; n++) madeOf(f, name, level, n);
    yield;
  }
}

const grown = <T extends Int16Array | Uint16Array | Int8Array | Uint8Array | Uint32Array>(a: T, need: number, make: (n: number) => T): T => {
  if (a.length >= need) return a;
  const b = make(Math.max(need, a.length * 2));
  b.set(a as never);
  return b;
};

/** What a square's mesh is made of. */
export interface Cut {
  /** place (3) and lean; foot (3) and height, which is below nothing for what is stiff; each four to a point. */
  readonly place: Int16Array;
  readonly root: Int16Array;
  readonly uv: Uint16Array;
  readonly normal: Int8Array;
  readonly tint: Uint8Array;
  readonly wind: Uint8Array;
  readonly index: Uint16Array | Uint32Array;
  /** Those of them that throw a shadow on the land. */
  readonly casts: Uint16Array | Uint32Array;
  readonly count: number;
  readonly plants: number;
  /** How low and how high it reaches, in metres from its middle. */
  readonly low: number;
  readonly high: number;
}

/** A plant of at least this height throws a shadow (metres). */
const CASTS = 0.75;

/** A square in the making: one at a time, in lists that are kept and written over. */
export class Plot {
  private place = new Int16Array(4 * 16384);
  private root = new Int16Array(4 * 16384);
  private uv = new Uint16Array(2 * 16384);
  private normal = new Int8Array(4 * 16384);
  private tint = new Uint8Array(4 * 16384);
  private wind = new Uint8Array(4 * 16384);
  private index = new Uint32Array(3 * 16384);
  private casts = new Uint32Array(3 * 4096);
  private points = 0;
  private corners = 0;
  private thrown = 0;
  private plants = 0;
  private low = 1e9;
  private high = -1e9;
  private at = { x: 0, y: 0, z: 0 };
  private family: Family | null = null;
  private turns = false;
  private level: Level = 0;

  /** Begins one about a point of the land. */
  begin(family: Family, level: Level, x: number, y: number, z: number): void {
    [this.points, this.corners, this.thrown, this.plants, this.low, this.high] = [0, 0, 0, 0, 1e9, -1e9];
    this.at = { x, y, z };
    [this.family, this.level] = [family, level];
    this.turns = PLANTINGS[family.region]?.way === 'turning';
  }

  private hold(points: number, corners: number): void {
    const n = this.points + points;
    this.place = grown(this.place, n * 4, (k) => new Int16Array(k));
    this.root = grown(this.root, n * 4, (k) => new Int16Array(k));
    this.uv = grown(this.uv, n * 2, (k) => new Uint16Array(k));
    this.normal = grown(this.normal, n * 4, (k) => new Int8Array(k));
    this.tint = grown(this.tint, n * 4, (k) => new Uint8Array(k));
    this.wind = grown(this.wind, n * 4, (k) => new Uint8Array(k));
    this.index = grown(this.index, this.corners + corners, (k) => new Uint32Array(k));
    this.casts = grown(this.casts, this.thrown + corners, (k) => new Uint32Array(k));
  }

  /** Sets one plant down. `firm`: it is laid low by nothing (what climbs, what hangs). */
  readonly set = (g: Growth, firm = false): void => {
    const f = this.family!;
    const form = f.forms[g.form];
    if (!form) throw new Error(`no form ${g.form} in ${f.region}`);
    const own = (g.seed * 13.37) % 1;
    this.lay(madeOf(f, g.form, this.level, Math.floor(own * form.variants[this.level] * 0.9999)), g, form, own, form.bows ? g.lean + (own - 0.5) * 0.9 : g.yaw, firm);
  };

  /** Lays one stem of what climbs along the face of a thing: points of the land, and the way each looks. */
  drape(form: Form, line: readonly V3[], out: readonly V3[], r: Rng): void {
    const foot = line[0]!;
    const b = new Sprout(this.family!.sheet);
    form.drape!(b, line.map((p) => ({ x: p.x - foot.x, y: p.y - foot.y, z: p.z - foot.z })), out, r);
    this.lay(packed(b), { form: '', x: foot.x, y: foot.y, z: foot.z, tall: 1, yaw: 0, lean: 0, gx: 0, gz: 0, seed: r(), tone: 0.5 }, form, r(), 0, true);
  }

  private lay(m: Made, g: Growth, form: Form, own: number, yaw: number, firm: boolean): void {
    const f = this.family!;
    this.hold(m.count, m.index.length);
    const [c, s, k] = [Math.cos(yaw), Math.sin(yaw), g.tall];
    const [ox, oy, oz] = [g.x - this.at.x, g.y - this.at.y, g.z - this.at.z];
    const [rx, ry, rz] = [Math.round(ox * UNITS), Math.round(oy * UNITS), Math.round(oz * UNITS)];
    const mm = firm ? 10 : Math.round(Math.min(32, g.tall) * 1000) * (form.stiff ? -1 : 1); // (below nothing: it does not bend, and is smaller where it must be low)
    const [ta, tb] = f.tones;
    const even = (1 + (form.uneven ?? 0.06) * (own - 0.5) * 2) * 255 * TINT;
    const [tr, tg, tl] = [(ta[0] + (tb[0] - ta[0]) * g.tone) * even, (ta[1] + (tb[1] - ta[1]) * g.tone) * even, (ta[2] + (tb[2] - ta[2]) * g.tone) * even];
    const phase = Math.round((this.turns ? (((yaw / (Math.PI * 2)) % 1) + 1) % 1 : (g.seed * 7.7) % 1) * 255); // (what turns after one must know which way it was set down: shaders/ways.ts)
    const first = this.points;
    const { place, root, uv, normal, tint, wind } = this;
    for (let i = 0; i < m.count; i++) {
      const px = m.place[i * 3]!;
      const py = m.place[i * 3 + 1]!;
      const pz = m.place[i * 3 + 2]!;
      const dx = (px * c + pz * s) * k;
      const dz = (pz * c - px * s) * k;
      const o = (first + i) * 4;
      const y = oy + py * k + g.gx * dx + g.gz * dz;
      if (y < this.low) this.low = y;
      if (y > this.high) this.high = y;
      place[o] = Math.round((ox + dx) * UNITS);
      place[o + 1] = Math.round(y * UNITS);
      place[o + 2] = Math.round((oz + dz) * UNITS);
      place[o + 3] = Math.round(Math.min(1, m.wind[i * 4 + 3]! * k) * 32767);
      root[o] = rx;
      root[o + 1] = ry;
      root[o + 2] = rz;
      root[o + 3] = mm;
      const nx = m.normal[i * 3]!;
      const nz = m.normal[i * 3 + 2]!;
      normal[o] = Math.round((nx * c + nz * s) * 127);
      normal[o + 1] = Math.round(m.normal[i * 3 + 1]! * 127);
      normal[o + 2] = Math.round((nz * c - nx * s) * 127);
      tint[o] = Math.min(255, m.tint[i * 4]! * tr);
      tint[o + 1] = Math.min(255, m.tint[i * 4 + 1]! * tg);
      tint[o + 2] = Math.min(255, m.tint[i * 4 + 2]! * tl);
      tint[o + 3] = Math.round(Math.min(1, m.tint[i * 4 + 3]!) * 255);
      wind[o] = phase;
      wind[o + 1] = Math.round(Math.min(1, m.wind[i * 4]!) * 255);
      wind[o + 2] = Math.round(Math.min(1, m.wind[i * 4 + 1]!) * 255);
      wind[o + 3] = Math.round((m.wind[i * 4 + 2]! % 1) * 255);
      uv[(first + i) * 2] = m.uv[i * 2]!;
      uv[(first + i) * 2 + 1] = m.uv[i * 2 + 1]!;
    }
    for (let i = 0; i < m.index.length; i++) this.index[this.corners + i] = first + m.index[i]!;
    this.corners += m.index.length;
    if (form.casts && g.tall > CASTS) {
      for (let i = 0; i < m.index.length; i++) this.casts[this.thrown + i] = first + m.index[i]!;
      this.thrown += m.index.length;
    }
    this.points += m.count;
    this.plants++;
  }

  /** What has been laid, cut to its size; null if nothing grows there. */
  cut(): Cut | null {
    const n = this.points;
    if (n === 0) return null;
    const list = (a: Uint32Array, k: number): Uint16Array | Uint32Array => (n > 65535 ? a.slice(0, k) : Uint16Array.from(a.subarray(0, k)));
    return {
      place: this.place.slice(0, n * 4), root: this.root.slice(0, n * 4), uv: this.uv.slice(0, n * 2), normal: this.normal.slice(0, n * 4), tint: this.tint.slice(0, n * 4), wind: this.wind.slice(0, n * 4),
      index: list(this.index, this.corners), casts: list(this.casts, this.thrown), count: n, plants: this.plants, low: this.low, high: this.high,
    };
  }
}
