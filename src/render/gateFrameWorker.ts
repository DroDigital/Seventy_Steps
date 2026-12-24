/**
 * 2026-12-24: the gates' frames built in a thread of their own (render/gateFrameAhead.ts asks for them): each is some tens of thousands of faces
 * and a fifth of a second's work, which no picture should wait for. A frame goes back as its pieces' arrays.
 */
import { isGateFrame, type GateFrame } from '../data/gateFrames';
import type { FramePiece } from './gateFrameKit';
import { gateFrame } from './gateFrames';

export type SentPiece = Omit<FramePiece, 'geo'> & { attributes: { name: string; size: number; array: Float32Array<ArrayBuffer> }[]; index: Uint32Array<ArrayBuffer> | null };
export type SentFrame = { theme: GateFrame; pieces: SentPiece[] };

const port = self as unknown as { onmessage: ((e: MessageEvent<GateFrame>) => void) | null; postMessage(m: SentFrame, transfer: Transferable[]): void };
port.onmessage = ({ data: theme }) => {
  if (!isGateFrame(theme)) return;
  const pieces = gateFrame(theme).map(({ geo, ...rest }): SentPiece => ({
    ...rest,
    attributes: Object.entries(geo.attributes).map(([name, a]) => ({ name, size: a.itemSize, array: new Float32Array(a.array) })),
    index: geo.index ? new Uint32Array(geo.index.array) : null,
  }));
  port.postMessage({ theme, pieces }, pieces.flatMap((p) => [...p.attributes.map((a) => a.array.buffer), ...(p.index ? [p.index.buffer] : [])]));
};
