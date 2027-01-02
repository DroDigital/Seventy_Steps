/** The pictures of the creatures' sheets (render/models/modelSheet.ts), opened by a worker; by this thread where there is no worker to be had. */
import { openPicture } from './pictureOpen';
import type { Asked, Opened } from './pictureWorker';

interface Waiting { url: string; done: (image: ImageBitmap) => void; failed: (error: unknown) => void }

const waiting = new Map<number, Waiting>();
let worker: Worker | null | undefined; // (null: there is none)
let asked = 0;

/** The worker is no more: what it was asked for is opened here. */
function without(): void {
  worker?.terminate();
  worker = null;
  for (const { url, done, failed } of waiting.values()) openPicture(url).then(done, failed);
  waiting.clear();
}

function begin(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  try {
    const w = new Worker(new URL('./pictureWorker.ts', import.meta.url), { type: 'module' });
    w.onmessage = ({ data: { id, image, error } }: MessageEvent<Opened>) => {
      const one = waiting.get(id);
      waiting.delete(id);
      if (!one) image?.close();
      else if (image) one.done(image);
      else one.failed(new Error(error));
    };
    w.onerror = (e) => {
      console.warn('pictures: no worker', e.message);
      without();
    };
    return w;
  } catch {
    return null;
  }
}

/** The picture at `path` (from the game's own root), `size` as it must be. */
export async function pictureAt(path: string, size: readonly [number, number]): Promise<ImageBitmap> {
  if (worker === undefined) worker = begin();
  const image = await (worker ? new Promise<ImageBitmap>((done, failed) => {
    const [id, url] = [asked++, new URL(path, document.baseURI).href]; // (a worker's own root is where its script lies)
    waiting.set(id, { url, done, failed });
    worker!.postMessage({ id, url } satisfies Asked);
  }) : openPicture(path));
  const { width, height } = image;
  if (width === size[0] && height === size[1]) return image;
  image.close(); // (from then on it says 0 x 0)
  throw new Error(`${path} is ${width} x ${height}, not ${size.join(' x ')}`);
}
