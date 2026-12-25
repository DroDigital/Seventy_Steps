import { modelled, paintModel } from '../src/render/beastStage';

/** A creature's picture on a page, read back. */
export interface BeastDrawn {
  there: number; // the share of the picture it takes
  thin: number; // the share of that which the page shows through
  edge: number; // the most of it there is in any texel of the picture's rim, 0..1
  colour: [number, number, number]; // on the whole, 0..255
}

/** Draws creatures as the journal's pages do, once each is ready; null for one that has no model or whose model could not be read. */
export async function drawBeasts(keys: readonly string[], size: number): Promise<Record<string, BeastDrawn | null>> {
  const drawn: Record<string, BeastDrawn | null> = {};
  for (const key of keys) {
    const ctx = Object.assign(document.createElement('canvas'), { width: size, height: size }).getContext('2d', { willReadFrequently: true })!;
    while (modelled(key) && !paintModel(ctx, key, size, size, { still: true })) await new Promise((then) => setTimeout(then, 20));
    drawn[key] = modelled(key) ? read(ctx.getImageData(0, 0, size, size).data, size) : null;
  }
  return drawn;
}

function read(px: Uint8ClampedArray, size: number): BeastDrawn {
  let [there, thin, edge] = [0, 0, 0];
  const colour: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < size * size; i++) {
    const a = px[i * 4 + 3]!;
    const [x, y] = [i % size, Math.floor(i / size)];
    if (!x || !y || x === size - 1 || y === size - 1) edge = Math.max(edge, a / 255);
    if (a < 26) continue;
    there++;
    if (a < 190) thin++;
    for (let k = 0; k < 3; k++) colour[k]! += px[i * 4 + k]!;
  }
  return { there: there / (size * size), thin: thin / Math.max(1, there), edge, colour: colour.map((c) => c / Math.max(1, there)) as [number, number, number] };
}
