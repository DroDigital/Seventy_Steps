/**
 * 2026-12-23: the leaf atlas and the open grounds painted in a thread of their own while the title stands (render/groundWarm.ts), each a tenth
 * of a second's work or so and the atlas most of one, so no frame waits for the ground of a realm come upon. What it is asked for it paints in order.
 */
import { tileOf } from './groundPaint';
import { generateFoliage, type Level } from './textureFoliage';
import './textureGround';
import './textureGroundFar';
import './textureBuilt';
import './texturePlaces';

export type Asked = { kinds: readonly string[]; seed: number };
export type Painted = { kind: 'foliage'; levels: Level[] } | { kind: 'ground'; name: string; seed: number; rgb: Float32Array<ArrayBuffer>; h: Float32Array<ArrayBuffer> } | { kind: 'done' };

const port = self as unknown as { onmessage: ((e: MessageEvent<Asked>) => void) | null; postMessage(m: Painted, transfer?: Transferable[]): void };
port.onmessage = ({ data: { kinds, seed } }) => {
  const levels = generateFoliage();
  port.postMessage({ kind: 'foliage', levels }, levels.map((l) => l.data.buffer as ArrayBuffer));
  for (const name of kinds) {
    const { rgb, h } = tileOf(name, seed) as { rgb: Float32Array<ArrayBuffer>; h: Float32Array<ArrayBuffer> };
    port.postMessage({ kind: 'ground', name, seed, rgb, h }, [rgb.buffer, h.buffer]);
  }
  port.postMessage({ kind: 'done' });
};
