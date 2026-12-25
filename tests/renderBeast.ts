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

/** A creature's face in a list as it first comes to be drawn while another goes about its page `beside` it, a tenth of a second to a picture, and the same drawn `alone`; null where it is given up. */
export async function drawBeside(moving: string, waiting: string, size: number): Promise<{ beside: BeastDrawn; alone: BeastDrawn } | null> {
  const [page, face] = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: size, height: size }).getContext('2d', { willReadFrequently: true })!) as [CanvasRenderingContext2D, CanvasRenderingContext2D];
  const drawn = (): BeastDrawn | null => (paintModel(face, waiting, size, size, { small: 'face' }) ? read(face.getImageData(0, 0, size, size).data, size) : null);
  for (let time = 0; modelled(waiting); time += 0.1) {
    paintModel(page, moving, size, size, { time });
    const beside = drawn();
    if (beside) return { beside, alone: (drawn(), drawn()!) };
    await new Promise((then) => requestAnimationFrame(then));
  }
  return null;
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
