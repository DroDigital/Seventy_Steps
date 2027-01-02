/**
 * 2026-12-23, snow that gives way (docs/SURFACE_MAPS.md): a field of what has been pressed into the snow, texel by texel, and how it fills in again.
 *  - It is kept in square pieces (`SNOW.field.tile` texels a side) that lie where they were pressed: how deep each texel is (metres; less than nothing
 *    where snow was pushed up), how firmly it is trodden, how much broken snow lies on it. A piece ages only when it is looked at (`fill`), by the
 *    snow's own clock, which runs fast in a snowfall and a gale: so a kilometre of trail costs nothing until one comes back along it.
 *  - What presses it is a shape (`press`): the signed distance inside its edge, and how deep it goes. Nothing is ever pressed shallower than it was;
 *    beyond the edge a lip is pushed up, and what spills off it into a print beside it lies in that.
 *  - The pieces about the investigator are laid into the bytes of a texture (`SnowSheet`) of three layers, wrapped like a torus so it never has to
 *    be moved: near and fine, far and coarse, and the wind's drifts (render/snowDrifts.ts). `sent` says which rectangles have changed.
 * Pure: no Three.js; the texture, and what is given to the GPU, is render/snow.ts.
 */

import { SNOW } from '../data/snowTuning';

const F = SNOW.field;
const T: number = F.tile;
const PIECE = T * F.texel; // metres a side of a piece
const NEAR = F.size / T; // pieces across the near layer, and the far one
const FAR = NEAR * F.coarse;
const SMALL = T / F.coarse; // texels a side of a piece in the far layer
export const LEVEL = Math.round((F.up / (F.up + F.down)) * 255); // the byte of snow no one has trodden
const PER = 255 / (F.up + F.down);

/** One piece of the field. */
interface Piece {
  tx: number;
  tz: number;
  h: Float32Array; // metres pressed in
  firm: Uint8Array; // how trodden it is, 0..255
  loose: Uint8Array; // broken snow lying on it
  at: number; // the snow's clock when it was last looked at
  most: number; // the deepest or highest of it, at the most
}

/** A shape pressing the snow: `inside`, metres inside its edge (less than nothing outside), and `depth`, how deep it goes there. */
export interface Press {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  inside(x: number, z: number): number;
  depth: number | ((x: number, z: number) => number);
  wall: number; // metres its sides slope over
  lip: number; // how high the snow is pushed up about it...
  spill: number; // ...and how far out
  firm?: number; // how trodden it leaves it (1)
  rough?: number; // how broken its edge is, metres
  clods?: number; // metres across the lumps its lip lies in (none: loose crumbs)
  old?: boolean; // it was there before all else (render/snowTrail.ts): nothing of it goes through what has been pushed up, or has fallen, since
}

/** A rectangle of a layer of the texture that has changed. */
export interface Sent {
  layer: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

const LEAST = 0.001; // metres a texel must change by to be worth the telling: less than one step of its byte, and a boot that rests is never quite still
const wrap = (c: number, n: number): number => ((c % n) + n) % n;
const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const keyOf = (tx: number, tz: number): number => (tx + 32768) * 65536 + (tz + 32768);

/** A texel's own chance, 0..1, the same each time. */
function hash(i: number, j: number): number {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A soft unevenness over the land, 0..1, its lumps `span` metres across. */
export function lumps(x: number, z: number, span: number): number {
  const [u, v] = [x / span, z / span];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [a, b] = [smooth(u - i), smooth(v - j)];
  const top = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * a;
  const low = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * a;
  return top + (low - top) * b;
}

/** How far the crust lets a weight in at a place, a share of its depth: the wind has packed it harder here than there. */
export const crustAt = (x: number, z: number): number => SNOW.crust.least + (SNOW.crust.most - SNOW.crust.least) * lumps(x, z, SNOW.crust.span);

/** What is left of a depth `gone` seconds of the snow's clock on. */
export const filled = (h: number, gone: number): number => {
  const left = Math.abs(h) * Math.exp(-gone / SNOW.fill.tau) - SNOW.fill.rate * gone;
  return left <= 0 ? 0 : h < 0 ? -left : left;
};

export class SnowField {
  private readonly pieces = new Map<number, Piece>();
  /** The snow's clock: seconds of a calm night. */
  clock = 0;
  /** The bytes of the texture's layers (RGBA: depth, firmness, broken snow, whether anything is pressed there), or none until it is wanted. */
  bytes: Uint8Array | null = null;
  /** The piece the window lies about. */
  cx = 0;
  cz = 0;
  private placed = false;
  private readonly held = [new Float64Array(NEAR * NEAR).fill(-1), new Float64Array(FAR * FAR).fill(-1)]; // which piece's marks each place of the two layers holds
  private changed = new Map<number, { p: Piece; x0: number; z0: number; x1: number; z1: number }>(); // pieces pressed or filled since they were laid, and where
  private sending: Sent[] = [];
  private next = 0;

  get count(): number {
    return this.pieces.size;
  }

  /** How deep the snow is pressed at a point (metres; less than nothing: pushed up). */
  at(x: number, z: number): number {
    const [i, j] = [Math.floor(x / F.texel), Math.floor(z / F.texel)];
    const p = this.pieces.get(keyOf(Math.floor(i / T), Math.floor(j / T)));
    return p ? filled(p.h[wrap(j, T) * T + wrap(i, T)]!, this.clock - p.at) : 0;
  }

  /** `dt` seconds go by, the snow filling in `fast` times as it does on a calm night. */
  pass(dt: number, fast: number): void {
    this.clock += dt * fast;
  }

  private piece(tx: number, tz: number): Piece {
    const key = keyOf(tx, tz);
    let p = this.pieces.get(key);
    if (p) {
      if (this.clock - p.at >= F.every) this.fillIn(p);
      return p;
    }
    if (this.pieces.size >= F.kept) this.pieces.delete(this.pieces.keys().next().value!);
    p = { tx, tz, h: new Float32Array(T * T), firm: new Uint8Array(T * T), loose: new Uint8Array(T * T), at: this.clock, most: 0 };
    this.pieces.set(key, p);
    return p;
  }

  /** A piece brought up to the clock; false: nothing is left in it. */
  private age(p: Piece): boolean {
    const gone = this.clock - p.at;
    if (gone <= 0) return p.most > 0;
    p.at = this.clock;
    p.most = filled(p.most, gone);
    const [keep, less, soft] = [Math.exp(-gone / SNOW.fill.tau), SNOW.fill.rate * gone, Math.exp((-gone * 1.6) / SNOW.fill.tau)];
    if (p.most <= 0) {
      p.h.fill(0);
      p.firm.fill(0);
      p.loose.fill(0);
      return false;
    }
    for (let i = 0; i < p.h.length; i++) {
      const h = p.h[i]!;
      if (h === 0) {
        if (p.firm[i]) p.firm[i] = 0;
        if (p.loose[i]) p.loose[i] = 0;
        continue;
      }
      const left = Math.abs(h) * keep - less;
      p.h[i] = left <= 0 ? 0 : h < 0 ? -left : left;
      p.firm[i] = p.firm[i]! * soft; // (new powder lies on what was trodden before the print is full)
      p.loose[i] = p.loose[i]! * soft;
    }
    return true;
  }

  /**
   * A piece whose time has come brought up to the clock, all of it to be laid again; false: nothing is left in it. (Only when its time has come, also where it
   * is pressed at every picture: aged a little each time, what is beside the boot of one who stands there was never laid again, and its bytes were rounded away.)
   */
  private fillIn(p: Piece): boolean {
    const left = this.age(p);
    this.mark(p, 0, 0, T - 1, T - 1);
    return left;
  }

  private mark(p: Piece, x0: number, z0: number, x1: number, z1: number): void {
    const key = keyOf(p.tx, p.tz);
    const c = this.changed.get(key);
    if (c && c.p === p) [c.x0, c.z0, c.x1, c.z1] = [Math.min(c.x0, x0), Math.min(c.z0, z0), Math.max(c.x1, x1), Math.max(c.z1, z1)];
    else this.changed.set(key, { p, x0, z0, x1, z1 });
  }

  /** Presses a shape into the snow. */
  press(s: Press): void {
    const out = s.lip > 0 ? s.spill : 0;
    const deep = typeof s.depth === 'number' ? s.depth : 0;
    const depthAt = typeof s.depth === 'number' ? null : s.depth;
    const firm = Math.round((s.firm ?? 1) * 255);
    const [i0, i1] = [Math.floor((s.x0 - out) / F.texel), Math.floor((s.x1 + out) / F.texel)];
    const [j0, j1] = [Math.floor((s.z0 - out) / F.texel), Math.floor((s.z1 + out) / F.texel)];
    for (let tz = Math.floor(j0 / T); tz <= Math.floor(j1 / T); tz++) {
      for (let tx = Math.floor(i0 / T); tx <= Math.floor(i1 / T); tx++) {
        let p: Piece | undefined;
        let [x0, z0, x1, z1] = [T, T, -1, -1];
        for (let j = Math.max(j0, tz * T); j <= Math.min(j1, tz * T + T - 1); j++) {
          for (let i = Math.max(i0, tx * T); i <= Math.min(i1, tx * T + T - 1); i++) {
            const [x, z] = [(i + 0.5) * F.texel, (j + 0.5) * F.texel];
            const chance = hash(i, j);
            let e = s.inside(x, z);
            if (s.rough) e += (chance - 0.5) * 2 * s.rough;
            if (e <= -out) continue;
            const d = e > 0 ? Math.min(F.down, depthAt ? depthAt(x, z) : deep) * smooth(e / s.wall) : 0;
            const rise = e <= 0 && out > 0 ? Math.min(F.up, s.lip) * smooth(1 + e / out) * (s.clods ? Math.max(0, 2.6 * lumps(x, z, s.clods) - 0.9 + 0.3 * chance) : 0.45 + 0.75 * chance) : 0;
            if (d <= 0.0005 && rise <= 0.0005) continue;
            p ??= this.piece(tx, tz);
            const at = (j - tz * T) * T + (i - tx * T);
            const was = p.h[at]!;
            if (s.old && (was < 0 || p.loose[at]! > 90)) continue;
            let is = was;
            if (d > was + LEAST) {
              is = d;
              p.firm[at] = Math.max(p.firm[at]!, firm * Math.min(1, d / 0.03));
              p.loose[at] = Math.min(p.loose[at]!, 90);
            } else if (rise > 0) {
              if (was > 0.012) { // it falls into the print beside it, once: what lies there already is not raised over and over by a foot that rests
                if (p.loose[at]! < 200) [is, p.loose[at]] = [Math.max(0.006, was - rise * 0.7), 255];
              } else if (-rise < was - LEAST) [is, p.loose[at]] = [-rise, Math.max(p.loose[at]!, 120 + 120 * chance)];
            }
            if (is === was) continue;
            p.h[at] = is;
            p.most = Math.max(p.most, Math.abs(is));
            const [lx, lz] = [i - tx * T, j - tz * T];
            [x0, z0, x1, z1] = [Math.min(x0, lx), Math.min(z0, lz), Math.max(x1, lx), Math.max(z1, lz)];
          }
        }
        if (p && x1 >= 0) this.mark(p, x0, z0, x1, z1);
      }
    }
  }

  /** Brings the window to the piece (x, z) lies in: the places that now stand for other pieces are cleared, or have those laid in them. */
  recentre(x: number, z: number): void {
    const [cx, cz] = [Math.floor(x / PIECE), Math.floor(z / PIECE)];
    if (this.placed && cx === this.cx && cz === this.cz) return;
    [this.cx, this.cz, this.placed] = [cx, cz, true];
    if (!this.bytes) return;
    // (a place holds nothing but where a piece was laid: only those need looking at, and the pieces there are)
    for (const layer of [0, 1]) {
      const [n, held] = [layer ? FAR : NEAR, this.held[layer]!];
      for (let k = 0; k < held.length; k++) {
        const key = held[k]!;
        if (key < 0) continue;
        const [tx, tz] = [Math.floor(key / 65536) - 32768, (key % 65536) - 32768];
        if (this.within(tx, tz, n) && this.pieces.has(key)) continue;
        held[k] = -1;
        this.lay(layer, tx, tz, null, 0, 0, T - 1, T - 1);
      }
    }
    for (const [key, p] of this.pieces) {
      const lacks = (layer: number, n: number): boolean => this.within(p.tx, p.tz, n) && this.held[layer]![wrap(p.tz, n) * n + wrap(p.tx, n)] !== key;
      if (lacks(0, NEAR) || lacks(1, FAR)) this.mark(p, 0, 0, T - 1, T - 1);
    }
  }

  private within(tx: number, tz: number, n: number): boolean {
    return tx >= this.cx - n / 2 && tx < this.cx + n / 2 && tz >= this.cz - n / 2 && tz < this.cz + n / 2;
  }

  /** The bytes of a rectangle of a piece laid in a layer (none: cleared). */
  private lay(layer: number, tx: number, tz: number, p: Piece | null, x0: number, z0: number, x1: number, z1: number): void {
    const out = this.bytes!;
    const base = layer * F.size * F.size;
    if (layer === 0) {
      const [ox, oz] = [wrap(tx, NEAR) * T, wrap(tz, NEAR) * T];
      for (let j = z0; j <= z1; j++) {
        for (let i = x0; i <= x1; i++) {
          const [k, o] = [j * T + i, (base + (oz + j) * F.size + ox + i) * 4];
          const h = p ? p.h[k]! : 0;
          out[o] = h === 0 ? LEVEL : Math.max(0, Math.min(255, Math.round((h + F.up) * PER)));
          out[o + 1] = p ? p.firm[k]! : 0;
          out[o + 2] = p ? p.loose[k]! : 0;
          out[o + 3] = h === 0 ? 0 : 255;
        }
      }
      this.sending.push({ layer, x: ox + x0, y: oz + z0, w: x1 - x0 + 1, h: z1 - z0 + 1 });
      return;
    }
    const C = F.coarse;
    const [ox, oz] = [wrap(tx, FAR) * SMALL, wrap(tz, FAR) * SMALL];
    const [a0, b0, a1, b1] = [Math.floor(x0 / C), Math.floor(z0 / C), Math.floor(x1 / C), Math.floor(z1 / C)];
    for (let b = b0; b <= b1; b++) {
      for (let a = a0; a <= a1; a++) {
        let [h, firm, loose, any] = [0, 0, 0, 0];
        if (p) for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
          const k = (b * C + j) * T + a * C + i;
          h += p.h[k]!;
          firm += p.firm[k]!;
          loose += p.loose[k]!;
          if (p.h[k] !== 0) any = 255;
        }
        const n = C * C, o = (base + (oz + b) * F.size + ox + a) * 4;
        out[o] = any ? Math.max(0, Math.min(255, Math.round((h / n + F.up) * PER))) : LEVEL;
        out[o + 1] = firm / n;
        out[o + 2] = loose / n;
        out[o + 3] = any;
      }
    }
    this.sending.push({ layer, x: ox + a0, y: oz + b0, w: a1 - a0 + 1, h: b1 - b0 + 1 });
  }

  /** Lets what is about the investigator fill in, a few pieces a frame, and lays what has changed in the texture's bytes. */
  settle(): void {
    if (!this.bytes) return;
    // the pieces the window shows, in turn: one is looked at again once the clock has moved on enough for it to be seen
    const held = this.held[1]!;
    for (let looked = 0, k = 0; looked < F.ages && k < 512; k++) {
      this.next = (this.next + 1) % held.length;
      const key = held[this.next]!;
      if (key < 0) continue;
      const p = this.pieces.get(key);
      if (!p || this.clock - p.at < F.every) continue;
      looked++;
      if (!this.fillIn(p)) this.pieces.delete(key);
    }
    let n = 0;
    for (const [key, c] of this.changed) {
      if (n++ >= F.sent) break;
      this.changed.delete(key);
      const { p } = c;
      const gone = this.pieces.get(key) !== p;
      for (const layer of [0, 1]) {
        const span = layer ? FAR : NEAR;
        if (!this.within(p.tx, p.tz, span)) continue;
        const slot = wrap(p.tz, span) * span + wrap(p.tx, span);
        const fresh = this.held[layer]![slot] !== key;
        if (gone && fresh) continue;
        this.held[layer]![slot] = gone ? -1 : key;
        if (fresh || gone) this.lay(layer, p.tx, p.tz, gone ? null : p, 0, 0, T - 1, T - 1);
        else this.lay(layer, p.tx, p.tz, p, c.x0, c.z0, c.x1, c.z1);
      }
    }
  }

  /** What has changed in the bytes since this was last asked. */
  sent(): Sent[] {
    const s = this.sending;
    this.sending = [];
    return s;
  }

  /** The bytes made (all of it untrodden), and what is there already to be laid in them. */
  begin(): Uint8Array {
    if (this.bytes) return this.bytes;
    this.bytes = new Uint8Array(F.size * F.size * 4 * 3);
    for (let o = 0; o < F.size * F.size * 4 * 2; o += 4) this.bytes[o] = LEVEL;
    for (const p of this.pieces.values()) this.mark(p, 0, 0, T - 1, T - 1);
    return this.bytes;
  }

  /** New snow everywhere (a new game). */
  clear(): void {
    this.pieces.clear();
    this.changed.clear();
    this.placed = false;
  }
}

/** The one field of the open world. */
export const snowField = new SnowField();

/** The point the window lies about, and how far it reaches from there: what the shaders are told. */
export const windowOf = (f: SnowField): { x: number; z: number; near: number; far: number } => ({ x: f.cx * PIECE, z: f.cz * PIECE, near: (NEAR / 2) * PIECE, far: (FAR / 2) * PIECE });
