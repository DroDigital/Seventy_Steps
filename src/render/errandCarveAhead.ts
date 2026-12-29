/**
 * 2026-12-28: a thing somebody sends one to fetch, asked for before it is seen, its carving done off the frame (render/errandCarveWorker.ts): when
 * its place comes near (actorViews.ts) and when a favour that wants it is open (ui/findCard.ts), first as it lies on the ground and then as it is
 * turned in the hand. Nothing waits for one: it lies there when it is made, and a page shows its sign until then (ui/leafArt.ts). What is not
 * carved is a few milliseconds' work and is made at once; and so is everything where there is no worker to be had, where it is asked for.
 */
import { QUESTS } from '../data/quests';
import type { Game } from '../systems/components';
import { hasErrand } from '../systems/errands';
import { isDone, stageOf, UNSTARTED } from '../systems/quests';
import { keepShape, type Cutting } from './carve';
import type { CutShape } from './errandCarveWorker';
import { cuttingsOf, errandForm, formName, isErrandForm, isMade } from './errandCurios';
import { flatStone } from './errandFigures';

let worker: Worker | null | undefined; // (null: there is none to be had)
const asked = new Map<string, { left: Set<string>; make: () => void }>(); // what was sent for, by name: the shapes still being cut for it, and what makes it of them
const waiting: { id: string; fine: boolean; then: () => void }[] = [];

/** Calls whoever waited for what is made by now. */
function tell(): void {
  for (const w of waiting.splice(0)) {
    if (formReady(w.id, w.fine)) w.then();
    else waiting.push(w);
  }
}

function begin(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  try {
    const w = new Worker(new URL('./errandCarveWorker.ts', import.meta.url), { type: 'module' });
    w.onmessage = ({ data: { key, shape } }: MessageEvent<CutShape>) => {
      keepShape(key, shape);
      for (const a of asked.values()) if (a.left.delete(key) && !a.left.size) a.make(); // (here, between two pictures, and not in one)
      tell();
    };
    w.onerror = (e) => { // it could not be begun, or fell over a shape: what is left is cut here, when it is asked for
      console.warn('things to fetch: no worker', e.message);
      w.terminate();
      worker = null;
      tell();
    };
    return w;
  } catch {
    return null;
  }
}

/** Sends what has to be cut for a thing to the worker, once; false: there is none. */
function send(name: string, cuttings: () => Cutting[], make: () => void): boolean {
  if (worker === undefined) worker = begin();
  if (!worker) return false;
  if (asked.has(name)) return true;
  const all = cuttings();
  asked.set(name, { left: new Set(all.map((c) => c.key)), make });
  if (!all.length) make();
  for (const c of all) worker.postMessage(c);
  return true;
}

/** Whether a thing is made (`fine`: as it is turned in the hand); if it is not, both its forms are asked for, the plain one first (and with no worker, this one made now). */
export function formReady(id: string, fine = true): boolean {
  if (!isErrandForm(id) || isMade(id, fine)) return true;
  const sent = [false, true].every((f) => send(formName(id, f), () => cuttingsOf(id, f), () => void errandForm(id, f)));
  if (!sent) errandForm(id, fine);
  return isMade(id, fine);
}

/** Whether a thing can be laid on the ground: it, and the flat stone a small one is set on. */
export function layReady(id: string): boolean {
  if (!flatStone.ready() && !send('the flat stone', flatStone.cuttings, flatStone.make)) flatStone.make();
  return formReady(id, false) && flatStone.ready();
}

/** Calls `then` when a thing that was not ready is made; at once if it is by now. */
export function whenForm(id: string, fine: boolean, then: () => void): void {
  if (formReady(id, fine)) then();
  else waiting.push({ id, fine, then });
}

/** Asks for what the open favours want and the investigator has not got, the one that is followed first. With no worker it is left till it is wanted. */
export function askAhead(g: Game): void {
  if (worker === undefined) worker = begin();
  if (!worker) return;
  const open = Object.keys(QUESTS).filter((id) => stageOf(g, id) !== UNSTARTED && !isDone(g, id));
  open.sort((a, b) => Number(b === g.overworld?.tracked) - Number(a === g.overworld?.tracked));
  for (const id of open) {
    const goal = QUESTS[id]!.stages[stageOf(g, id)]!.goal;
    if (goal.kind === 'fetch' && isErrandForm(goal.thing) && !hasErrand(g, goal.thing)) formReady(goal.thing);
  }
}
