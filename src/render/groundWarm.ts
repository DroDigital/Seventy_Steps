/**
 * 2026-12-23: has the leaf atlas and every open ground painted ahead, off the frame (render/groundWorker.ts), from the moment the game is opened.
 * Whatever is wanted before it has come is made where it is wanted, as it would be with no worker at all.
 */
import { keepTile, painted } from './groundPaint';
import type { Asked, Painted } from './groundWorker';
import { keepFoliage } from './textureFoliage';

const SEED = 1; // the terrain's (render/worldMaterial.ts: the seed of a material that names none)

export function warmGrounds(): void {
  if (typeof Worker === 'undefined') return;
  try {
    const worker = new Worker(new URL('./groundWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<Painted>) => {
      if (data.kind === 'foliage') keepFoliage(data.levels);
      else if (data.kind === 'ground') keepTile(data.name, data.seed, data);
      else worker.terminate();
    };
    worker.onerror = (e) => {
      console.warn('grounds: no worker', e.message);
      worker.terminate();
    };
    worker.postMessage({ kinds: painted(), seed: SEED } satisfies Asked);
  } catch {
    // no worker to be had: each is made as it is wanted
  }
}
