/** How a picture of a creature's sheet is read (render/models/modelSheet.ts), by the worker that does it (pictureWorker.ts) and, where there is none to be had, on the main thread. */

const PATIENCE = 20_000; // milliseconds without a byte of any picture, after which those still awaited are given up: one that never answers would be waited for without end

let heard = 0; // when something last came, of whichever picture: on a slow line most of them only wait for their turn

/** The bytes at `url`. Throws where they cannot be had, or stop coming. */
async function read(url: string): Promise<Blob> {
  const stop = new AbortController();
  heard = performance.now();
  const watch = setInterval(() => {
    if (performance.now() - heard > PATIENCE) stop.abort(new Error(`${url}: nothing came`));
  }, 1000);
  try {
    const response = await fetch(url, { signal: stop.signal });
    if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
    const parts: BlobPart[] = [];
    for (const reader = response.body.getReader(); ;) {
      const { done, value } = await reader.read();
      heard = performance.now();
      if (done) return new Blob(parts, { type: response.headers.get('content-type') ?? '' });
      parts.push(value as BlobPart);
    }
  } finally {
    clearInterval(watch);
  }
}

/** The picture at `url`, opened: its rows from the bottom, as a texture's run, and its colours as they are in the file. Throws where it cannot be had. */
export async function openPicture(url: string): Promise<ImageBitmap> {
  return createImageBitmap(await read(url), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
