/**
 * What the world is made of and no file holds, made off the page's own thread from the moment the game is opened (2026-12-28; docs/TITLE.md): the leaf
 * atlas, the water's small waves and every surface that is worn somewhere in the world (render/wornSurfaces.ts), each with the form it is lit by; the
 * bodies of what is thrown; and last what the game begun will ask for all at once, the far silhouettes and the openings of
 * the gates. Some seventeen seconds' work, dealt out among as many threads as the machine can spare (render/madeWorker.ts). What is wanted before it has
 * come is made where it is wanted, as all of it would be with no thread to be had.
 */
import { isScan, SCAN_KINDS } from '../data/groundScans';
import { SHOT_FORMS } from '../data/shotForms';
import { keepFar } from './farShapes';
import type { Made, Task } from './madeWorker';
import { keepOpening } from './portalOutline';
import { keepForm } from './reliefAtlas';
import { keepBody } from './shotBodies';
import { keepFoliage } from './textureFoliage';
import { keepWaves } from './waterWaves';
import type { TextureKind } from './textures';
import { keepTexture } from './worldMaterial';
import { WORN } from './wornSurfaces';

const MOST = 4; // threads
/** About how long each takes, in tenths of a second: a surface is painted once, and finished for each of its seeds. */
const costOf = (task: Task): number => ('leaves' in task ? 8 : 'waves' in task || 'far' in task ? 3 : 'surface' in task ? 1 + 0.3 * task.seeds.length : 'scan' in task ? 1 : 0.8);

const [FIRST, ...OTHERS] = WORN.map(([surface, ...seeds]): Task => ({ surface, seeds }));
const SCANNED = SCAN_KINDS.map((scan) => ({ scan, base: new URL(import.meta.env.BASE_URL, typeof document === 'undefined' ? 'http://localhost' : document.baseURI).href }));
const BODIES: readonly Task[] = SHOT_FORMS.map((body) => ({ body }));
const REST: readonly Task[] = [{ far: true }, { openings: true }]; // (nobody waits for these)

/** The tasks dealt out to `threads`, each to the one that has the least to do; each does its own in their order. */
export function deal(tasks: readonly Task[], threads: number): Task[][] {
  const hands = Array.from({ length: threads }, () => ({ tasks: [] as Task[], cost: 0 }));
  for (const task of tasks) {
    const least = hands.reduce((a, b) => (b.cost < a.cost ? b : a));
    least.tasks.push(task);
    least.cost += costOf(task);
  }
  return hands.map((h) => h.tasks);
}

function keep(made: NonNullable<Made>): void {
  if ('leaves' in made) return keepFoliage(made.leaves);
  if ('waves' in made) return keepWaves(made.waves);
  if ('body' in made) return keepBody(made.body, made);
  if ('far' in made) return made.far.forEach(keepFar);
  if ('openings' in made) return made.openings.forEach(([frame, field]) => keepOpening(frame, field));
  for (const { seed, pixels, form } of made.painted) {
    keepTexture(made.surface, seed, pixels);
    if (form) keepForm(made.surface, seed, form);
  }
}

/** Some of the work: `come` hears how much of it has come (0..1), and the promise is kept when all has, or none will. */
export type Coming = (come?: (share: number) => void) => Promise<void>;

function coming(count: number): { one(): void; over(): void; readonly wait: Coming } {
  let [left, tell] = [count, (_share: number): void => undefined];
  let over = (): void => undefined;
  const all = new Promise<void>((resolve) => (over = resolve));
  return {
    one() {
      tell(1 - --left / count);
      if (left === 0) over();
    },
    over: () => over(),
    wait(come) {
      if (come) tell = come;
      return all;
    },
  };
}

/**
 * Begins all of it. `near`: the grounds of the realms that will be about the investigator (render/groundsSent.ts realmsAbout), which the menu waits for as it does for
 * every surface that is painted. 2027-01-01: the photographed grounds of all the others are read behind it, before the far silhouettes: each is a fifth of a second's work
 * for a thread, and the menu would stand waiting for lands that are hours away. One wanted sooner is painted, and put right when it comes (`keepTexture`).
 */
export function makeAhead(near: Iterable<TextureKind> = []): { readonly surfaces: Coming; readonly bodies: Coming } {
  const first = new Set(near);
  const [sooner, later] = [SCANNED.filter((t) => first.has(t.scan)), SCANNED.filter((t) => !first.has(t.scan))];
  const SURFACES: readonly Task[] = [FIRST!, { leaves: true }, { waves: true }, ...sooner, ...OTHERS]; // (the leaves are the longest of them)
  /** Whether it is one of the surfaces that the menu waits for. */
  const covers = (made: NonNullable<Made>): boolean => ('surface' in made && (!isScan(made.surface) || first.has(made.surface))) || 'leaves' in made || 'waves' in made;
  const [surfaces, bodies] = [coming(SURFACES.length), coming(BODIES.length)];
  const threads = typeof Worker === 'undefined' ? 0 : Math.max(1, Math.min(MOST, (navigator.hardwareConcurrency || 4) - 1)); // (the page has one to itself)
  let at = 0; // how many are at work
  const done = (): void => {
    if (--at > 0) return;
    surfaces.over(); // (whatever did not come, will not)
    bodies.over();
  };
  try {
    for (const tasks of threads ? deal([...SURFACES, ...BODIES, ...later, ...REST], threads) : []) {
      const worker = new Worker(new URL('./madeWorker.ts', import.meta.url), { type: 'module' });
      at++;
      worker.onmessage = ({ data }: MessageEvent<Made>) => {
        if (data) {
          keep(data);
          if (covers(data)) surfaces.one();
          else if ('body' in data) bodies.one();
          return;
        }
        worker.terminate();
        done();
      };
      worker.onerror = (e) => {
        console.warn('made ahead: a thread is gone', e.message);
        worker.terminate();
        done();
      };
      worker.postMessage(tasks);
    }
  } catch (e) {
    console.warn('made ahead: no thread to be had', e);
  }
  if (at === 0) done();
  return { surfaces: surfaces.wait, bodies: bodies.wait };
}
