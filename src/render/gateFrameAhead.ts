/**
 * 2026-12-24: a gate's frame, asked for while its gate is still out of sight and built off the frame (render/gateFrameWorker.ts); where there is no
 * worker to be had, it is built where it is asked for. The world has a gate for every way between the realms, and only those near are ever wanted.
 */
import { BufferAttribute, BufferGeometry } from 'three';
import type { GateFrame } from '../data/gateFrames';
import type { SentFrame } from './gateFrameWorker';
import { gateFrame, isBuilt, keepFrame } from './gateFrames';

let worker: Worker | null | undefined; // (null: there is none to be had)
const asked = new Set<GateFrame>();

function begin(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  try {
    const w = new Worker(new URL('./gateFrameWorker.ts', import.meta.url), { type: 'module' });
    w.onmessage = ({ data: { theme, pieces } }: MessageEvent<SentFrame>) => {
      keepFrame(theme, pieces.map(({ attributes, index, ...rest }) => {
        const geo = new BufferGeometry();
        for (const a of attributes) geo.setAttribute(a.name, new BufferAttribute(a.array, a.size));
        if (index) geo.setIndex(new BufferAttribute(index, 1));
        return { ...rest, geo };
      }));
    };
    w.onerror = (e) => {
      console.warn('gates: no worker', e.message);
      w.terminate();
      worker = null;
    };
    return w;
  } catch {
    return null;
  }
}

/** Whether the frame is built; if it is not, it is asked for (and with no worker, built now). */
export function frameReady(theme: GateFrame): boolean {
  if (isBuilt(theme)) return true;
  if (worker === undefined) worker = begin();
  if (!worker) {
    gateFrame(theme);
    return true;
  }
  if (!asked.has(theme)) {
    asked.add(theme);
    worker.postMessage(theme);
  }
  return false;
}
