/**
 * A thread that makes what no file holds before it is wanted (2026-12-28; render/madeAhead.ts deals the work out): the leaf atlas; the small waves of all
 * the water; a surface's picture, in every seed it is worn with, and the form it is lit by; the body of a thing that is thrown;
 * the far silhouettes; the openings of the gates between the realms.
 */
import type { GateFrame } from '../data/gateFrames';
import type { ShotForm } from '../data/shotForms';
import { farNumbers, type FarNumbers } from './farShapes';
import { everyOpening, type OutlineField } from './portalOutline';
import type { ScanKind } from '../data/groundScans';
import { dropScan, readScan } from './groundScans';
import { packHeight } from './relief';
import { reliefSet } from './reliefMaps';
import { numbersIn, sculptedOf, type Sculpted } from './sculpted';
import { SHAPES } from './shotShapes';
import { generateFoliage, type Level } from './textureFoliage';
import { generateTexture, type TextureKind } from './textures';
import { wavesTile } from './waterWaves';

export type Task =
  | { leaves: true } | { waves: true } | { surface: TextureKind; seeds: readonly number[] }
  | { scan: ScanKind; base: string } // (2026-12-31: a photographed ground, read from its file: render/groundScans.ts)
  | { body: ShotForm }
  | { far: true } | { openings: true };

export interface Painted {
  seed: number;
  pixels: Uint8Array;
  form: Uint8Array | null; // (none where the kind takes no relief)
}
/** What a task came to, or `null` when there is no more to do. */
export type Made =
  | { leaves: Level[] } | { waves: Uint8Array } | { surface: TextureKind; painted: Painted[] }
  | ({ body: ShotForm } & Sculpted)
  | { far: FarNumbers[] } | { openings: (readonly [GateFrame, OutlineField])[] }
  | null;

const port = self as unknown as { onmessage: ((e: MessageEvent<readonly Task[]>) => void) | null; postMessage(m: Made, transfer?: Transferable[]): void };

function make(task: Exclude<Task, { scan: ScanKind }>): Made {
  if ('leaves' in task) return { leaves: generateFoliage() };
  if ('waves' in task) return { waves: wavesTile() };
  if ('surface' in task) {
    const kind = task.surface;
    return { surface: kind, painted: task.seeds.map((seed) => {
      const pixels = generateTexture(kind, seed);
      packHeight(pixels, kind, seed);
      return { seed, pixels, form: reliefSet(kind, seed, pixels)?.data ?? null };
    }) };
  }
  if ('body' in task) return { body: task.body, ...sculptedOf(SHAPES[task.body]()) };
  if ('far' in task) return { far: farNumbers() };
  return { openings: everyOpening() };
}

/** The numbers themselves, which are handed over and not copied. */
function numbersOf(made: NonNullable<Made>): Transferable[] {
  const arrays = 'leaves' in made ? made.leaves.map((l) => l.data)
    : 'waves' in made ? [made.waves]
    : 'surface' in made ? made.painted.flatMap((p) => (p.form ? [p.pixels, p.form] : [p.pixels]))
    : 'body' in made ? numbersIn(made)
    : 'far' in made ? made.far.flatMap(numbersIn)
    : made.openings.map(([, field]) => field.data);
  return [...new Set(arrays.map((a) => a.buffer as ArrayBuffer))];
}

/** A photographed ground with its form; if its file cannot be read, the painted one that stands in for it. */
async function read({ scan, base }: Extract<Task, { scan: ScanKind }>): Promise<Made> {
  await readScan(scan, base).catch((e: unknown) => console.warn('a ground could not be read', e));
  const made = make({ surface: scan, seeds: [1] });
  dropScan(scan);
  return made;
}

port.onmessage = async ({ data }) => {
  for (const task of data) {
    const made = ('scan' in task ? await read(task) : make(task))!;
    port.postMessage(made, numbersOf(made));
  }
  port.postMessage(null);
};
