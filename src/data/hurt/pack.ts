/**
 * How a baked hurt shape's numbers are written into its file (data/hurt/shape.ts says what they are): block by block (a capsule in a
 * clip: its count of keys, their times, six numbers a key), each time as the step from the one before, each key's first end and the
 * step from it to its second end as their steps from the key before's (the first key's as they are), every number zig-zagged and written four bits a character, the fifth bit
 * saying another follows. The 32 characters are the digits and punctuation, no letter: a run of them can never spell a word (the
 * demo's leak check reads every word of the build for the names of what it must not hold, tools/demo/leak.ts). Pure.
 */

const ALPHABET = '0123456789!#%()*+,-./:;=?[]^{|}~';
const VALUE = new Int8Array(128).fill(-1);
for (let i = 0; i < ALPHABET.length; i++) VALUE[ALPHABET.charCodeAt(i)] = i;

/** A key's number as it is written: its first end as it is, its second as the step from the first (the two ends of a part's capsule turn together, so that step changes slowly). */
const along = (v: ArrayLike<number>, keys: number, i: number): number => v[keys + i] - (i % 6 >= 3 ? v[keys + i - 3] : 0);

/** The numbers of a shape's blocks as text. */
export function packValues(values: ArrayLike<number>): string {
  const out: string[] = [];
  const put = (n: number): void => {
    let u = n >= 0 ? n * 2 : -n * 2 - 1;
    do {
      const low = u & 15;
      u = Math.floor(u / 16);
      out.push(ALPHABET[low | (u > 0 ? 16 : 0)]);
    } while (u > 0);
  };
  for (let o = 0; o < values.length;) {
    const n = values[o];
    put(n);
    for (let i = 0; i < n; i++) put(values[o + 1 + i] - (i ? values[o + i] : 0));
    const keys = o + 1 + n;
    for (let i = 0; i < n * 6; i++) put(along(values, keys, i) - (i >= 6 ? along(values, keys, i - 6) : 0));
    o = keys + n * 6;
  }
  return out.join('');
}

/** The numbers back from their text: `size` of them. */
export function unpackValues(text: string, size: number): Int16Array {
  const values = new Int16Array(size);
  let at = 0;
  const get = (): number => {
    let [u, shift] = [0, 1];
    for (;;) {
      const c = text.charCodeAt(at++); // (NaN past the end)
      const v = c < 128 ? VALUE[c] : -1;
      if (v < 0) throw new Error('a hurt shape\'s numbers are not as the bake writes them');
      u += (v & 15) * shift;
      shift *= 16;
      if (v < 16) break;
    }
    return u & 1 ? -(u + 1) / 2 : u / 2;
  };
  let o = 0;
  while (o < size) {
    const n = (values[o] = get());
    for (let i = 0; i < n; i++) values[o + 1 + i] = get() + (i ? values[o + i] : 0);
    const keys = o + 1 + n;
    for (let i = 0; i < n * 6; i++) values[keys + i] = get() + (i >= 6 ? along(values, keys, i - 6) : 0) + (i % 6 >= 3 ? values[keys + i - 3] : 0);
    o = keys + n * 6;
  }
  if (at !== text.length || o !== size) throw new Error('a hurt shape\'s numbers are not as many as it says');
  return values;
}
