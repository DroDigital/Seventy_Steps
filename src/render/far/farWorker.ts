/** A thread that unpacks the far bodies (render/far/farLibrary.ts): over two hundred thousand corners to some, which would stop a frame if the page did it. */

import { readFarModel, type FarModel } from './farFormat';

export interface Unpacked { ask: number; model?: FarModel; error?: string }

const port = self as unknown as { onmessage: ((e: MessageEvent<{ ask: number; buffer: ArrayBuffer }>) => void) | null; postMessage(m: Unpacked, transfer?: Transferable[]): void };

port.onmessage = ({ data: { ask, buffer } }) => {
  readFarModel(buffer).then(
    (model) => port.postMessage({ ask, model }, [model.place, model.normal, model.matter, model.drawn, model.joints, model.page].flatMap((a) => (a ? [a.buffer as ArrayBuffer] : []))),
    (e: unknown) => port.postMessage({ ask, error: String(e) }),
  );
};
