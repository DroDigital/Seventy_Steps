/**
 * 2026-12-21, the surface displaced up close (docs/SURFACE_MAPS.md): the near field's engine (render/nearEngine.ts) in a thread of its own, so
 * that no frame waits while a wall is read. It works a few milliseconds at a time and hears what it is told between; the table's rows go to
 * the scene's side (render/displaceField.ts) as they are written, and always before the picture that draws them.
 */
import { TABLE_WIDTH } from './displaceTess';
import { createNearEngine, type NearEngine, type NearEngineTuning, type NearPicture, type NearTold } from './nearEngine';

/** Every message names its era: a field begun again counts on, and what the last one's engine still had to say is not heard. */
export type ToWorker = { kind: 'begin'; era: number; tuning: NearEngineTuning } | NearTold;
export type FromWorker = { era: number } & ({ kind: 'rows'; rows: Uint32Array<ArrayBuffer>; at: number[] } | { kind: 'picture'; picture: NearPicture } | { kind: 'rest'; n: number });

const ROW = TABLE_WIDTH * 4;
const SLICE = 6; // milliseconds worked before the next message is heard
const SENT = 16; // rows written before they are sent ahead of their picture

const port = self as unknown as { onmessage: ((e: MessageEvent<ToWorker>) => void) | null; postMessage(m: FromWorker, transfer: Transferable[]): void };
const next = new MessageChannel(); // (a timer would wait four milliseconds)
let engine: NearEngine | null = null;
let era = 0;
let looked = 0;
let running = false;

function send(picture: NearPicture | null): void {
  const dirty = engine!.table.dirty;
  if (dirty.size > 0 && (picture || dirty.size >= SENT || engine!.resting)) {
    const at = [...dirty];
    dirty.clear();
    const rows = new Uint32Array(at.length * ROW);
    at.forEach((r, i) => rows.set(engine!.table.u.subarray(r * ROW, (r + 1) * ROW), i * ROW));
    port.postMessage({ era, kind: 'rows', rows, at }, [rows.buffer]);
  }
  if (picture) port.postMessage({ era, kind: 'picture', picture }, picture.draws.map((d) => d.cells.buffer));
}

next.port1.onmessage = () => {
  running = false;
  if (!engine) return;
  const until = performance.now() + SLICE;
  send(engine.step(() => performance.now() > until));
  if (engine.resting) port.postMessage({ era, kind: 'rest', n: looked }, []);
  else go();
};

function go(): void {
  if (running) return;
  running = true;
  next.port2.postMessage(0);
}

port.onmessage = (e) => {
  const m = e.data;
  if (m.kind === 'begin') {
    engine = createNearEngine(m.tuning);
    era = m.era;
    looked = 0;
    return;
  }
  if (m.kind === 'look') looked = m.look.n;
  engine?.told(m);
  go();
};
