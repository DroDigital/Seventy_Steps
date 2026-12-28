/** How a picture of a creature's sheet is read (render/models/modelSheet.ts), by the worker that does it (pictureWorker.ts) and, where there is none to be had, on the main thread. */

const PATIENCE = 20_000; // milliseconds a picture is waited for: one that never answers would keep the others waiting

/** The picture at `url`, opened: its rows from the bottom, as a texture's run, and its colours as they are in the file. Throws where it cannot be had. */
export async function openPicture(url: string): Promise<ImageBitmap> {
  const response = await fetch(url, { signal: AbortSignal.timeout(PATIENCE) });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return createImageBitmap(await response.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
