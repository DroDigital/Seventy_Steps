/**
 * What was worked out ahead of time for the scenes of the films (2026-12-27; tools/film_lay.mjs): how their people's clothes lie (clothTrack.ts) and where their elbows fall (elbowTrack.ts),
 * a file to each scene, public/film/laid/<scene>.bin (tools/film/cloth/pack.py). Render only.
 */

import { giveTakes, type Take } from './clothTrack';
import { bringNets } from './coatNets';
import { giveFalls, type Falls } from './elbowTrack';

export interface Laid {
  takes: Take[];
  falls: Falls[];
}
interface Head {
  unit: number; // metres, where a stretch does not say its own
  takes: (Omit<Take, 'middle' | 'shapes' | 'size' | 'shares'> & { long: number; parts: number; unit?: number })[];
  falls: Falls[];
}

/** After four letters, how long what it says of itself is, and that (JSON): of every stretch of cloth its middle, the sizes of its shapes, each moment's shares, and the shapes. */
export function readLaid(data: ArrayBuffer): Laid {
  const long = new DataView(data).getUint32(4, true);
  const { unit, takes, falls } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 8, long))) as Head;
  let at = 8 + long;
  const next = (bytes: number): ArrayBuffer => {
    const its = data.slice(at, at + bytes);
    at += bytes + (-bytes & 3);
    return its;
  };
  return {
    falls,
    takes: takes.map(({ long: n, parts, unit: own = unit, ...k }) => ({
      ...k,
      middle: Float32Array.from(new Int16Array(next(n * 2)), (x) => x * own),
      size: new Float32Array(next(parts * 4)),
      shares: new Int16Array(next(k.count * parts * 2)),
      shapes: new Int8Array(next(parts * n)),
    })),
  };
}

export function giveLaid(scene: string, { takes, falls }: Laid): void {
  giveTakes(scene, takes);
  giveFalls(scene, falls);
}

const come = new Map<string, Promise<void>>();
/** Sends for what was laid for some scenes, and the nets it was laid by, once. Without it their clothes go as skin does, and an elbow falls as each moment has it: that is all. */
export async function bringLaid(ids: readonly string[]): Promise<void> {
  await Promise.all([bringNets(), ...ids.map((id) => {
    if (!come.has(id)) come.set(id, fetch(`${import.meta.env.BASE_URL}film/laid/${id}.bin`)
      .then(async (r) => giveLaid(id, readLaid(await (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))))
      .catch((e: unknown) => console.warn(`what was laid for ${id} did not come`, e)));
    return come.get(id);
  })]);
}
