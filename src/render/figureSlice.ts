/**
 * Rings laid into a figure's parts where they bend (2026-12-06, Phase 6c, render/figureSkin.ts): a limb modelled with a ring at each end
 * folds as a mitre however its points are weighted, so the triangles of a part are cut along planes across the limb about each joint that
 * blends, and the bend is a curve. A cut triangle's pieces lie in its own plane, wound as it was; their new corners take its normal, its
 * colour and its UVs along the edge they lie on, so nothing drawn at rest changes. An edge two triangles share is cut at one point for both
 * (from its far side to its near side of the plane, whichever triangle asks), so no gap opens.
 * Pure: no Three.js; a soup is three corners a triangle, every attribute laid out the same way.
 */

/** A triangle soup: each attribute an array of `size` numbers a corner, three corners a triangle. */
export interface Soup {
  size: Readonly<Record<string, number>>;
  data: Record<string, number[]>;
}

const EPS = 1e-6; // metres: a corner this near the plane is on it

/** The soup's triangles, each one that crosses the plane through `point` across `normal` cut in two or three along it. `position` is the attribute cut by. */
export function slice(soup: Soup, point: readonly [number, number, number], normal: readonly [number, number, number]): Soup {
  const names = Object.keys(soup.size);
  const pos = soup.data.position;
  const corners = pos.length / 3;
  const d = new Float64Array(corners);
  let crossed = false;
  for (let i = 0; i < corners; i++) {
    const x = (pos[i * 3] - point[0]) * normal[0] + (pos[i * 3 + 1] - point[1]) * normal[1] + (pos[i * 3 + 2] - point[2]) * normal[2];
    d[i] = Math.abs(x) < EPS ? 0 : x;
  }
  for (let t = 0; t < corners && !crossed; t += 3) crossed = Math.min(d[t], d[t + 1], d[t + 2]) < 0 && Math.max(d[t], d[t + 1], d[t + 2]) > 0;
  if (!crossed) return soup;
  // Each corner of the pieces is one of the soup's (b < 0) or a point of the edge a-b, `t` of the way: laid out once, then every attribute follows
  const [from, to, share]: number[][] = [[], [], []];
  const put = (a: number): void => void (from.push(a), to.push(-1), share.push(0));
  /** The point of the edge i-j on the plane: always measured from the corner under the plane, so both triangles on the edge find the same point. */
  const cut = (i: number, j: number): void => {
    const [a, b] = d[i] < 0 ? [i, j] : [j, i];
    from.push(a), to.push(b), share.push(d[a] / (d[a] - d[b]));
  };
  for (let t = 0; t < corners; t += 3) {
    const [lo, hi] = [Math.min(d[t], d[t + 1], d[t + 2]), Math.max(d[t], d[t + 1], d[t + 2])];
    if (lo >= 0 || hi <= 0) {
      put(t), put(t + 1), put(t + 2);
      continue;
    }
    const on = d[t] === 0 ? 0 : d[t + 1] === 0 ? 1 : d[t + 2] === 0 ? 2 : -1;
    if (on >= 0) { // one corner on the plane, the others each side: two pieces through it
      const [a, b, c] = [t + on, t + ((on + 1) % 3), t + ((on + 2) % 3)];
      put(a), put(b), cut(b, c);
      put(a), cut(b, c), put(c);
      continue;
    }
    const under = (d[t] < 0 ? 1 : 0) + (d[t + 1] < 0 ? 1 : 0) + (d[t + 2] < 0 ? 1 : 0);
    const alone = [0, 1, 2].find((k) => d[t + k] < 0 === (under === 1))!; // the corner by itself on its side
    const [a, b, c] = [t + alone, t + ((alone + 1) % 3), t + ((alone + 2) % 3)];
    put(a), cut(a, b), cut(c, a);
    cut(a, b), put(b), put(c);
    cut(a, b), put(c), cut(c, a);
  }
  const out: Soup = { size: soup.size, data: {} };
  for (const n of names) {
    const [size, src] = [soup.size[n], soup.data[n]];
    const dst = new Array<number>(from.length * size);
    for (let i = 0; i < from.length; i++) {
      const [a, b, t] = [from[i] * size, to[i] * size, share[i]];
      for (let k = 0; k < size; k++) dst[i * size + k] = b < 0 ? src[a + k] : src[a + k] + (src[b + k] - src[a + k]) * t;
    }
    out.data[n] = dst;
  }
  return out;
}

/** Six times the volume the soup's triangles close, signed: positive when they are wound outward. */
export function volume6(soup: Soup): number {
  const p = soup.data.position;
  let v = 0;
  for (let i = 0; i < p.length; i += 9) {
    v += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  }
  return v;
}

/** The soup's pieces: the corners of each set of triangles that hang together (corners within a tenth of a millimetre of one place are one). */
export function pieces(soup: Soup): number[][] {
  const p = soup.data.position;
  const [seen, root, of] = [new Map<string, number>(), [] as number[], [] as number[]];
  const find = (x: number): number => {
    while (root[x] !== x) x = root[x] = root[root[x]];
    return x;
  };
  for (let i = 0; i < p.length; i += 3) {
    const key = `${Math.round(p[i] * 1e4)},${Math.round(p[i + 1] * 1e4)},${Math.round(p[i + 2] * 1e4)}`;
    const id = seen.get(key) ?? (seen.set(key, root.length), root.push(root.length) - 1);
    of.push(id);
    if (of.length % 3 !== 1) root[find(id)] = find(of[of.length - 2]);
  }
  const out = new Map<number, number[]>();
  of.forEach((id, i) => (out.get(find(id)) ?? out.set(find(id), []).get(find(id))!).push(i));
  return [...out.values()];
}
