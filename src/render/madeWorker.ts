/**
 * A thread that makes what no file holds before it is wanted (2026-12-28; render/madeAhead.ts deals the work out): the leaf atlas; the small waves of all
 * the water; a surface's picture, in every seed it is worn with, and the form it is lit by; the body of a thing that is thrown;
 * the far silhouettes; the openings of the gates between the realms.
 */
import type { GateFrame } from '../data/gateFrames';
import { SHOT_FORMS, type ShotForm } from '../data/shotForms';
import { farNumbers, type FarNumbers } from './farShapes';
import { everyOpening, type OutlineField } from './portalOutline';
import { SCAN_KINDS, type ScanKind } from '../data/groundScans';
import { dropScan, readScan } from './groundScans';
import { packHeight } from './relief';
import { reliefSet } from './reliefMaps';
import { numbersIn, sculptedOf, type Sculpted } from './sculpted';
import { SHAPES } from './shotShapes';
import { generateFoliage, type Level } from './textureFoliage';
import { generateTexture, TEXTURE_KINDS, type TextureKind } from './textures';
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

const port = self as unknown as { onmessage: ((e: MessageEvent<unknown>) => void) | null; postMessage(m: Made, transfer?: Transferable[]): void };

function validSeeds(value: unknown): value is number[] {
  if (!Array.isArray(value)) return false;
  for (const seed of value) if (!Number.isFinite(seed)) return false;
  return true;
}

/** A ground or a wall's surface in each of `seeds`, with the form it is lit by. */
const surfaceOf = (surface: TextureKind, seeds: readonly number[]): Made => ({
  surface,
  painted: seeds.map((seed) => {
    const pixels = generateTexture(surface, seed);
    packHeight(pixels, surface, seed);
    return { seed, pixels, form: reliefSet(surface, seed, pixels)?.data ?? null };
  }),
});

// Only names from the game's lists may select a builder, including the ones used for surface colour and relief.
function make(task: unknown): Made {
  if (!task || typeof task !== 'object') return null;
  if ('leaves' in task && task.leaves === true) return { leaves: generateFoliage() };
  if ('waves' in task && task.waves === true) return { waves: wavesTile() };
  if ('surface' in task) {
    const kind = TEXTURE_KINDS.find((name) => name === task.surface);
    if (!kind || !('seeds' in task) || !validSeeds(task.seeds)) return null;
    return surfaceOf(kind, task.seeds);
  }
  if ('body' in task) {
    const body = SHOT_FORMS.find((name) => name === task.body);
    return body ? { body, ...sculptedOf(SHAPES[body]()) } : null;
  }
  if ('far' in task && task.far === true) return { far: farNumbers() };
  if ('openings' in task && task.openings === true) return { openings: everyOpening() };
  return null;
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

/** A photographed ground with its form, of a name from the game's list and from the game's own files; if its file cannot be read, the painted one that stands in for it. */
async function read(task: { scan: unknown; base?: unknown }): Promise<Made> {
  const kind = SCAN_KINDS.find((name) => name === task.scan); // (the painted kinds' list does not hold them)
  if (!kind || typeof task.base !== 'string') return null;
  await readScan(kind, task.base).catch((e: unknown) => console.warn('a ground could not be read', e));
  const made = surfaceOf(kind, [1]);
  dropScan(kind);
  return made;
}

port.onmessage = async ({ data }) => {
  if (!Array.isArray(data)) return;
  for (const task of data as unknown[]) {
    const made = task && typeof task === 'object' && 'scan' in task ? await read(task) : make(task);
    if (made) port.postMessage(made, numbersOf(made));
  }
  port.postMessage(null);
};
