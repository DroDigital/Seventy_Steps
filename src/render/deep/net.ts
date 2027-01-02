/**
 * The meshes of the thing in the deep (thing.ts), sheets of so many squares, and the order in which those are drawn (2026-12-30). A corner is told by nothing but its number, and what it takes to reckon where that
 * lies is the most of what a picture costs a machine with no graphics card: the processor that draws there reckons corners four at a time, the next four that the list names, and keeps the last ones it had, each
 * in one of 64 places by the last six binary figures of its number. So the list names squares of four new corners each first, and then those between them, all of whose corners are kept still; that takes a third
 * of the time that a list row by row does. What is seen is the same in any order: it is light laid upon light. Pure numbers (tests/deepNet.test.ts).
 */

export interface Net {
  /** Squares across, and down. */
  readonly across: number;
  readonly along: number;
}

/** So many of the 64 places to a row of a strip: four rows of it are kept at a time. */
const WIDE = 16;

/** How far on in their numbers the corner under a corner is: such that four rows, one under another, have places of their own. */
export function strideOf(across: number): number {
  const wide = Math.ceil((across + 1) / WIDE);
  return WIDE * (wide % 2 ? wide : wide + 1);
}

/** The corners of its faces, three to each. */
export function facesOf({ across, along }: Net): Uint16Array<ArrayBuffer> {
  const stride = strideOf(across);
  const faces: number[] = [];
  const square = (r: number, c: number): void => {
    const [a, b] = [r * stride + c, (r + 1) * stride + c];
    faces.push(a, b, a + 1, b + 1, a + 1, b); // (the first four are its four corners)
  };
  for (let from = 0; from < across; from += WIDE - 1) { // strip by strip: the last corners of one are the first of the next
    const to = Math.min(across, from + WIDE - 1);
    for (let r = 0; r <= along; r += 2) {
      if (r < along) {
        for (let c = from; c < to; c += 2) square(r, c); // four new corners each...
        for (let c = from + 1; c < to; c += 2) square(r, c); // ...those between them...
      }
      if (r > 0) for (let c = from; c < to; c++) square(r - 1, c); // ...and the row that joins them to the last
    }
  }
  return new Uint16Array(faces);
}
