/**
 * The paper of the light table (tools/act_sheet.mjs): letters of five dots' height, curves over time, and the PNG. Development only.
 */

import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { Picture, type Rgb } from './raster';

const FORMS: Record<string, string> = {
  '0': '757', '1': '262227', '2': '71747', '3': '71317', '4': '55711', '5': '74717', '6': '74757', '7': '71222', '8': '75757', '9': '75717',
  a: '25755', b: '65656', c: '34443', d: '65556', e: '74647', f: '74644', g: '34553', h: '55755', i: '72227', j: '11152', k: '55655', l: '44447', m: '57755', n: '65555', o: '25552', p: '65644', q: '25563', r: '65655', s: '34216', t: '72222', u: '55557', v: '55552', w: '55775', x: '55255', y: '55222', z: '71247',
  '.': '00002', ',': '00024', ':': '02020', '-': '00700', '+': '02720', '/': '11244', '(': '12221', ')': '42224', '%': '51245', '_': '00007', '=': '07070', "'": '22000', '>': '42124', '<': '12421', '?': '71202',
};
FORMS['0'] = '75557';
FORMS['1'] = '26227';

/** Writes `text` with its upper left corner at (x, y); `by` dots to a dot. */
export function write(pic: Picture, x: number, y: number, text: string, c: Rgb, by = 2): void {
  let at = x;
  for (const ch of text.toLowerCase()) {
    const rows = FORMS[ch];
    if (rows)
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 3; i++)
          if ((Number(rows[j]) >> (2 - i)) & 1) for (let k = 0; k < by * by; k++) pic.dot(at + i * by + (k % by), y + j * by + Math.floor(k / by), c);
    at += 4 * by;
  }
}
export const widthOf = (text: string, by = 2): number => text.length * 4 * by;

/** Lays a part of one picture on another. */
export function lay(on: Picture, x: number, y: number, p: Picture, from = 0, w = p.w, top = 0, h = p.h): void {
  for (let j = 0; j < h; j++) {
    if (y + j < 0 || y + j >= on.h) continue;
    on.rgb.set(p.rgb.subarray(((top + j) * p.w + from) * 3, ((top + j) * p.w + from + w) * 3), ((y + j) * on.w + x) * 3);
  }
}

export interface Curve {
  c: Rgb;
  of: Float32Array; // a value for every step
}

/** Curves over the time of a row of frames: `x(t)` says where a moment stands. */
export function curves(on: Picture, y: number, h: number, times: readonly number[], x: (t: number) => number, all: readonly Curve[], title: string, marks: readonly number[], unit: string): void {
  let [lo, hi] = [Infinity, -Infinity];
  for (const { of } of all) for (const v of of) [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
  const step = [0.05, 0.1, 0.25, 0.5, 1, 2, 5].find((s) => (hi - lo) / s <= 5) ?? 10;
  lo = Math.floor(lo / step) * step;
  hi = Math.max(lo + step, Math.ceil(hi / step) * step);
  const at = (v: number): number => y + h - ((v - lo) / (hi - lo)) * h;
  const [a, b] = [x(times[0]!), x(times[times.length - 1]!)];
  for (const t of marks) on.line(x(t), y, x(t), y + h, [44, 46, 52]);
  for (let v = lo; v <= hi + 1e-6; v += step) {
    on.line(a, at(v), b, at(v), [54, 57, 64]);
    write(on, 6, Math.round(at(v)) - 4, `${v.toFixed(step < 0.1 ? 2 : step < 1 ? 2 : 0)}${unit}`, [130, 134, 140], 1);
  }
  write(on, Math.round(a) + 4, y + 2, title, [170, 174, 180], 1);
  for (const { c, of } of all) for (let i = 1; i < times.length; i++) on.line(x(times[i - 1]!), at(of[i - 1]!), x(times[i]!), at(of[i]!), c);
}

export function savePng(path: string, p: Picture): void {
  const raw = Buffer.alloc((p.w * 3 + 1) * p.h);
  for (let y = 0; y < p.h; y++) raw.set(p.rgb.subarray(y * p.w * 3, (y + 1) * p.w * 3), y * (p.w * 3 + 1) + 1);
  const chunk = (name: string, data: Buffer): Buffer => {
    const body = Buffer.concat([Buffer.from(name), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(p.w, 0);
  head.writeUInt32BE(p.h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
}
