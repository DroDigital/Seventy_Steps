/**
 * 2026-12-25: every thrown thing's body sculpted in a thread of its own while the title stands (render/shotBodies.ts), each a twentieth of a
 * second's work or more, so no frame waits for the first stone of a kind to be flung.
 */
import type { ShotForm } from '../data/shotForms';
import { SHAPES } from './shotShapes';

export interface Body { form: ShotForm; index: Uint32Array<ArrayBuffer>; attrs: { name: string; size: number; array: Float32Array<ArrayBuffer> }[] }

const port = self as unknown as { onmessage: ((e: MessageEvent<readonly ShotForm[]>) => void) | null; postMessage(m: Body | null, transfer?: Transferable[]): void };
port.onmessage = ({ data }) => {
  for (const form of data) {
    const g = SHAPES[form]();
    const attrs = Object.entries(g.attributes).map(([name, a]) => ({ name, size: a.itemSize, array: a.array as Float32Array<ArrayBuffer> }));
    const index = Uint32Array.from(g.index!.array);
    port.postMessage({ form, index, attrs }, [index.buffer, ...attrs.map((a) => a.array.buffer)]);
  }
  port.postMessage(null);
};
