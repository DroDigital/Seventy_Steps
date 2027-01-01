/**
 * Reads the photographed grounds (2026-12-31; data/groundScans.ts, docs/GROUNDS.md): one picture each, its colour above and its height below it. They are
 * read on the threads that make the world's surfaces ahead (render/madeWorker.ts), and what `generateTexture` and the relief's forms ask here is answered
 * from what has come; from the painted ground that stands in for it where nothing has. No Three.js.
 */
import { SCAN_SIZE, type ScanKind } from '../data/groundScans';

interface Scan {
  /** RGBA8, SCAN_SIZE a side. */
  pixels: Uint8Array;
  /** 0..255 at each texel. */
  height: Uint8Array;
}
const come = new Map<ScanKind, Scan>();

const N = SCAN_SIZE;

/** The picture's own bytes, as the file has them. */
async function bytesOf(url: string): Promise<Uint8ClampedArray> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const bitmap = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' });
  if (bitmap.width !== N || bitmap.height !== 2 * N) throw new Error(`${url}: ${bitmap.width} x ${bitmap.height}`);
  const canvas = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: N, height: 2 * N }) : new OffscreenCanvas(N, 2 * N);
  const pen = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  pen.drawImage(bitmap, 0, 0);
  bitmap.close();
  return pen.getImageData(0, 0, N, 2 * N).data;
}

/** Reads one, from the folder `base` (which a worker cannot tell for itself: its own address is another). */
export async function readScan(kind: ScanKind, base: string): Promise<void> {
  if (come.has(kind)) return;
  const both = await bytesOf(`${base}ground/${kind}.webp`);
  const pixels = new Uint8Array(both.buffer.slice(0, N * N * 4));
  const height = new Uint8Array(N * N);
  for (let i = 0; i < height.length; i++) height[i] = both[(N * N + i) * 4]!;
  come.set(kind, { pixels, height });
}

/** Its colour, or none if it has not come. */
export const scanPixels = (kind: ScanKind): Uint8Array | undefined => come.get(kind)?.pixels;
/** Its height at (u, v), 0..1, the mean of the texels that a tile of `size` has there; or none. */
export function scanHeight(kind: ScanKind, u: number, v: number, size: number): number | undefined {
  const height = come.get(kind)?.height;
  if (!height) return undefined;
  const k = Math.max(1, Math.round(N / size));
  const [x0, y0] = [Math.floor((u * N) / k) * k, Math.floor((v * N) / k) * k];
  let sum = 0;
  for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) sum += height[((y0 + y) % N) * N + ((x0 + x) % N)]!;
  return sum / (k * k * 255);
}
/** What is held for a scan is given up once its texture and its form are made (a thread has no more use for it). */
export const dropScan = (kind: ScanKind): void => void come.delete(kind);
