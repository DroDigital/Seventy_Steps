/**
 * What a small picture of a creature tells of it (2026-12-25): where in it the body is, square by square, how much of it is there at all, and how
 * bright it is. render/beastStage.ts takes such pictures of a creature from its four sides before a page first shows it, and holds the eye and
 * sets the light by them. Pure: pixels only, no Three.js.
 */

export const GAUGE = {
  across: 160, // squares across a picture...
  within: 4, // ...and pixels across a square: a blade seen from its edge is as thin as one of them
  hangs: 3, // so many squares apart a body still hangs together, and so near to it is a point of it
  specks: 0.04, // a piece that does not hang on it is of it where it is no less than this share of it
  there: 40, // of 255: where less than that is there of a pixel, nothing is
} as const;

/** A small picture: each pixel's red, green, blue and how much of it is there, row by row from the lowest; so many across a square. */
export interface Plate { readonly within: number; readonly texels: Uint8Array }

/** The square a pixel is in. */
function squareOf(pixel: number, within: number): number {
  const wide = GAUGE.across * within;
  return Math.floor(Math.floor(pixel / wide) / within) * GAUGE.across + Math.floor((pixel % wide) / within);
}

/** Which squares have something of the body in them: of all that hangs together (a thin tail, a veil that is laid by dots), and of what else is no speck beside that. What only flies about a body, a sheet of music in the wind, is not of it. */
export function bodyIn({ texels, within }: Plate): Uint8Array {
  const { across, hangs } = GAUGE;
  const free = new Uint8Array(across * across);
  for (let i = 0; i < texels.length / 4; i++) if (texels[i * 4 + 3]! >= GAUGE.there) free[squareOf(i, within)] = 1;
  const piece = new Uint16Array(free.length);
  const queue = new Int32Array(free.length);
  const sizes = [0];
  for (let from = 0; from < free.length; from++) {
    if (!free[from]) continue;
    let [next, end] = [0, 0];
    const add = (i: number): void => {
      [free[i], piece[i]] = [0, sizes.length];
      queue[end++] = i;
    };
    for (add(from); next < end; next++) {
      about(queue[next]! % across, Math.floor(queue[next]! / across), hangs, (i) => {
        if (free[i]) add(i);
      });
    }
    sizes.push(end);
  }
  const least = Math.max(1, Math.max(...sizes) * GAUGE.specks);
  return Uint8Array.from(piece, (p) => (sizes[p]! >= least ? 1 : 0));
}

/** Every square no more than `reach` from this one. */
function about(x: number, y: number, reach: number, then: (i: number) => void): void {
  const last = GAUGE.across - 1;
  for (let v = Math.max(0, y - reach); v <= Math.min(last, y + reach); v++) {
    for (let u = Math.max(0, x - reach); u <= Math.min(last, x + reach); u++) then(v * GAUGE.across + u);
  }
}

/** Whether there is anything of the body by this square, for a point of it that is `radius` squares wide. */
export function anyBy(body: Uint8Array, x: number, y: number, radius: number): boolean {
  let any = false;
  about(x, y, Math.ceil(radius) + GAUGE.hangs, (i) => {
    any ||= body[i] === 1;
  });
  return any;
}

/** From which square to which the body goes, or null where there is nothing of it. */
export function sidesOf(body: Uint8Array): [left: number, foot: number, right: number, head: number] | null {
  const n: number = GAUGE.across;
  let [x0, y0, x1, y1] = [n, n, -1, -1];
  for (let i = 0; i < body.length; i++) {
    if (!body[i]) continue;
    const [x, y] = [i % n, Math.floor(i / n)];
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  }
  return x1 < 0 ? null : [x0, y0, x1, y1];
}

/** How many pixels of the body are how bright, of 256. */
export function shineOf({ texels, within }: Plate, body: Uint8Array): Uint32Array {
  const shine = new Uint32Array(256);
  for (let i = 0; i < texels.length; i += 4) {
    if (texels[i + 3]! >= GAUGE.there && body[squareOf(i / 4, within)]) shine[Math.round(0.2126 * texels[i]! + 0.7152 * texels[i + 1]! + 0.0722 * texels[i + 2]!)]!++;
  }
  return shine;
}

/** How bright a body is on the whole (0 to 1), by how many of its pixels are how bright. */
export const meanOf = (shine: Uint32Array): number => shine.reduce((a, n, i) => a + n * i, 0) / Math.max(1, shine.reduce((a, n) => a + n, 0)) / 255;

/** The share of a body that is there where it is seen: what is only partly there is drawn by the game as dots, with nothing between one and the next. */
export function thereOf({ texels, within }: Plate): number {
  const n = GAUGE.across * within;
  const at = (x: number, y: number): boolean => texels[(y * n + x) * 4 + 3]! >= GAUGE.there;
  let [dots, gaps] = [0, 0];
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    if (at(x, y)) dots++;
    else if ((at(x - 1, y) && at(x + 1, y)) || (at(x, y - 1) && at(x, y + 1))) gaps++;
  }
  return dots / Math.max(1, dots + gaps);
}
