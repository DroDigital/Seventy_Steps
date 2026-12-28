/** Opens the pictures of the creatures' sheets off the main thread (render/models/pictures.ts): a frame that turned one over itself would be some hundredths of a second longer. */
import { openPicture } from './pictureOpen';

export interface Asked { id: number; url: string }
export interface Opened { id: number; image?: ImageBitmap; error?: string }

self.onmessage = async ({ data: { id, url } }: MessageEvent<Asked>) => {
  try {
    const image = await openPicture(url);
    self.postMessage({ id, image } satisfies Opened, { transfer: [image] });
  } catch (error) {
    self.postMessage({ id, error: String(error) } satisfies Opened);
  }
};
