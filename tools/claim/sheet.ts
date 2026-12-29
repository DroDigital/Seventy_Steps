/**
 * What tools/claim_shots.mjs and tools/claim_studio.mjs do with their pictures, in the browser both have open: laid on one sheet with the seconds
 * under them, compared, and counted.
 *
 * The counts (docs/OUTSIDENESS.md 4: never more than three changes of brightness in a second). A picture is cut into 16 by 9 fields; a field's
 * brightness is the mean of its pixels' relative luminance (sRGB, as WCAG 2.3.1 measures a flash). A change is a rise or a fall of at least a
 * tenth of white whose darker end is under 0.8; `changes` is the most any one field made within any second, `wide` the most made by a quarter of the
 * fields at once, `whole` that of the whole picture. `red`: the share of the pixels whose red is four fifths of their light and more (WCAG's
 * saturated red), at its most; `reddish`: the share that reads as red at all (red over 0.35 and twice the others). `mean`: the brightness from the
 * darkest picture to the brightest, and `step`: the largest change of it from one picture to the next.
 */

export interface Picture { data: Uint8ClampedArray<ArrayBuffer>; width: number; height: number }
export interface Shot { label: string; picture: Picture }
export interface Counts { frames: number; seconds: number; perSecond: number; changes: number; wide: number; whole: number; red: number; reddish: number; mean: [number, number]; step: number }

const [ACROSS, DOWN] = [16, 9];
const LEAST = 0.1;

const linear = Float32Array.from({ length: 256 }, (_, v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

function look(p: Picture): { fields: Float32Array; whole: number; red: number; reddish: number } {
  const [fields, n] = [new Float32Array(ACROSS * DOWN), new Float32Array(ACROSS * DOWN)];
  let [red, reddish, sum] = [0, 0, 0];
  for (let y = 0; y < p.height; y++) {
    for (let x = 0; x < p.width; x++) {
      const i = (y * p.width + x) * 4;
      const [r, g, b] = [linear[p.data[i]!]!, linear[p.data[i + 1]!]!, linear[p.data[i + 2]!]!];
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const f = Math.floor((y * DOWN) / p.height) * ACROSS + Math.floor((x * ACROSS) / p.width);
      fields[f]! += l;
      n[f]! += 1;
      sum += l;
      if (r > 0.02 && r / (r + g + b) >= 0.8) red++;
      if (p.data[i]! > 89 && p.data[i]! > 2 * Math.max(p.data[i + 1]!, p.data[i + 2]!)) reddish++;
    }
  }
  const all = p.width * p.height;
  return { fields: fields.map((v, i) => v / n[i]!), whole: sum / all, red: red / all, reddish: reddish / all };
}

/** The moments at which a course of brightness, having turned, has gone a tenth of white or more. */
function turns(course: readonly number[]): number[] {
  const at: number[] = [];
  let [low, high, way] = [course[0]!, course[0]!, 0];
  course.forEach((v, i) => {
    if (way <= 0) low = Math.min(low, v);
    if (way >= 0) high = Math.max(high, v);
    if (way <= 0 && v - low >= LEAST && low < 0.8) {
      at.push(i);
      way = 1;
      high = v;
    } else if (way >= 0 && high - v >= LEAST && v < 0.8) {
      at.push(i);
      way = -1;
      low = v;
    }
  });
  return at;
}

const most = (at: readonly number[], span: number): number => at.reduce((best, from) => Math.max(best, at.filter((i) => i >= from && i < from + span).length), 0);

/** Takes the pictures of a strip one at a time, and says at the end what was counted. */
export function counter(perSecond: number): { add(p: Picture): void; counts(): Counts } {
  const seen: ReturnType<typeof look>[] = [];
  return {
    add: (p) => void seen.push(look(p)),
    counts() {
      const span = Math.max(1, Math.round(perSecond));
      const fields = Array.from({ length: ACROSS * DOWN }, (_, f) => most(turns(seen.map((s) => s.fields[f]!)), span)).sort((a, b) => b - a);
      const whole = seen.map((s) => s.whole);
      const round = (v: number): number => Number(v.toFixed(4));
      return {
        frames: seen.length,
        seconds: round((seen.length - 1) / perSecond),
        perSecond: round(perSecond),
        changes: fields[0]!,
        wide: fields[(ACROSS * DOWN) / 4]!,
        whole: most(turns(whole), span),
        red: round(Math.max(...seen.map((s) => s.red))),
        reddish: round(Math.max(...seen.map((s) => s.reddish))),
        mean: [round(Math.min(...whole)), round(Math.max(...whole))],
        step: round(Math.max(0, ...whole.slice(1).map((v, i) => Math.abs(v - whole[i]!)))),
      };
    },
  };
}

const canvasOf = (p: Picture): HTMLCanvasElement => {
  const c = Object.assign(document.createElement('canvas'), { width: p.width, height: p.height });
  c.getContext('2d')!.putImageData(new ImageData(p.data, p.width, p.height), 0, 0);
  return c;
};

/** One picture as a PNG's data URL, `times` its size. */
export function png(p: Picture, times = 1): string {
  const big = Object.assign(document.createElement('canvas'), { width: p.width * times, height: p.height * times });
  const x = big.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  x.drawImage(canvasOf(p), 0, 0, big.width, big.height);
  return big.toDataURL('image/png');
}

/** The pictures side by side, each with its words under it. */
export function sheet(shots: readonly Shot[], cols: number, times = 1): string {
  const [w, h] = [shots[0]!.picture.width * times, shots[0]!.picture.height * times];
  const c = Object.assign(document.createElement('canvas'), { width: cols * (w + 4) - 4, height: Math.ceil(shots.length / cols) * (h + 22) });
  const x = c.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#111';
  x.fillRect(0, 0, c.width, c.height);
  x.font = '14px monospace';
  shots.forEach((s, i) => {
    const [px, py] = [(i % cols) * (w + 4), Math.floor(i / cols) * (h + 22)];
    x.drawImage(canvasOf(s.picture), px, py, w, h);
    x.fillStyle = '#ddd';
    x.fillText(s.label, px + 6, py + h + 16);
  });
  return c.toDataURL('image/png');
}

/** How far two pictures lie apart: the mean difference of their channels and its share of white, and the share of the pixels that differ by more than a twentieth; `apart`: where, eight times over. */
export function compared(a: Picture, b: Picture): { mean: number; share: number; pixels: number; apart: Picture } {
  let [sum, off] = [0, 0];
  const data = new Uint8ClampedArray(a.data.length);
  for (let i = 0; i < a.data.length; i += 4) {
    let worst = 0;
    for (let k = 0; k < 3; k++) {
      const d = Math.abs(a.data[i + k]! - b.data[i + k]!);
      sum += d;
      worst = Math.max(worst, d);
      data[i + k] = d * 8;
    }
    data[i + 3] = 255;
    if (worst > 13) off++;
  }
  const n = a.data.length / 4;
  const mean = sum / (n * 3);
  return { mean: Number(mean.toFixed(3)), share: Number((mean / 255).toFixed(5)), pixels: Number((off / n).toFixed(5)), apart: { data, width: a.width, height: a.height } };
}
