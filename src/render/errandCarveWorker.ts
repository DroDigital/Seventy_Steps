/**
 * 2026-12-28: small sculptures cut in a thread of their own (render/errandCarveAhead.ts asks for them), as the gates' frames are built in one
 * (gateFrameWorker.ts): the finest is half a second's work or more, which no picture should wait for. It is sent what a solid says of itself
 * (carveShape.ts) and sends back its points and faces; what it is, what it is called and how it is coloured are never known here, so that
 * nothing of the rest of the game goes into the demo with it.
 */
import type { Cutting } from './carve';
import { shapeOf, solidOf, type Shape } from './carveShape';

export interface CutShape {
  key: string;
  shape: Shape;
}

const port = self as unknown as { onmessage: ((e: MessageEvent<Cutting>) => void) | null; postMessage(m: CutShape, transfer: Transferable[]): void };
port.onmessage = ({ data: { key, solid, box, cell, hollow } }) => {
  const shape = shapeOf(solidOf(solid), box, cell, hollow);
  port.postMessage({ key, shape }, [shape.points.buffer, shape.normals.buffer, shape.open.buffer, shape.index.buffer]);
};
