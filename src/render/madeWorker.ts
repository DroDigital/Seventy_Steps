/**
 * A thread that makes what no file holds before it is wanted (2026-12-28; render/madeAhead.ts deals the work out): the leaf atlas; the small waves of all
 * the water; a surface's picture, in every seed it is worn with, and the form it is lit by; the body of a thing that is thrown; a sound that is drawn;
 * the far silhouettes; the openings of the gates between the realms.
 */
import type { GateFrame } from '../data/gateFrames';
import type { ShotForm } from '../data/shotForms';
import { drawSound, type DrawnSound } from './audio/drawnSounds';
import type { Samples } from './audio/rainTexture';
import { farNumbers, type FarNumbers } from './farShapes';
import { everyOpening, type OutlineField } from './portalOutline';
import { packHeight } from './relief';
import { reliefSet } from './reliefMaps';
import { numbersIn, sculptedOf, type Sculpted } from './sculpted';
import { SHAPES } from './shotShapes';
import { generateFoliage, type Level } from './textureFoliage';
import { generateTexture, type TextureKind } from './textures';
import { wavesTile } from './waterWaves';

export type Task =
  | { leaves: true } | { waves: true } | { surface: TextureKind; seeds: readonly number[] }
  | { body: ShotForm }
  | { sound: DrawnSound } | { far: true } | { openings: true };

export interface Painted {
  seed: number;
  pixels: Uint8Array;
  form: Uint8Array | null; // (none where the kind takes no relief)
}
/** What a task came to, or `null` when there is no more to do. */
export type Made =
  | { leaves: Level[] } | { waves: Uint8Array } | { surface: TextureKind; painted: Painted[] }
  | ({ body: ShotForm } & Sculpted)
  | { sound: DrawnSound; channels: Samples[] } | { far: FarNumbers[] } | { openings: (readonly [GateFrame, OutlineField])[] }
  | null;

const port = self as unknown as { onmessage: ((e: MessageEvent<readonly Task[]>) => void) | null; postMessage(m: Made, transfer?: Transferable[]): void };

function make(task: Task): Made {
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
  if ('sound' in task) return { sound: task.sound, channels: drawSound(task.sound) };
  if ('far' in task) return { far: farNumbers() };
  return { openings: everyOpening() };
}

/** The numbers themselves, which are handed over and not copied. */
function numbersOf(made: NonNullable<Made>): Transferable[] {
  const arrays = 'leaves' in made ? made.leaves.map((l) => l.data)
    : 'waves' in made ? [made.waves]
    : 'surface' in made ? made.painted.flatMap((p) => (p.form ? [p.pixels, p.form] : [p.pixels]))
    : 'body' in made ? numbersIn(made)
    : 'sound' in made ? made.channels
    : 'far' in made ? made.far.flatMap(numbersIn)
    : made.openings.map(([, field]) => field.data);
  return [...new Set(arrays.map((a) => a.buffer as ArrayBuffer))];
}

port.onmessage = ({ data }) => {
  for (const task of data) {
    const made = make(task)!;
    port.postMessage(made, numbersOf(made));
  }
  port.postMessage(null);
};
