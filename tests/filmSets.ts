/**
 * The films' sets without a page (2026-12-27): what they ask a browser for is stood in for (a canvas that takes whatever is drawn on it, pictures that have come at once), what they fetch is read
 * from public/, and a scene can be gone through moment by moment as the game does (render/film/filmStage.ts `paint`), but for the drawing. For tests/filmLaid.test.ts.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { vi } from 'vitest';
import type { FilmScene } from '../src/data/film';
import type { FilmSet } from '../src/render/film/filmSet';

const nothing = (): void => undefined;
/** A pen that does nothing, and says what it is asked in numbers that will do. */
function pen(canvas: { width: number; height: number }): object {
  const told: Record<string, unknown> = {
    canvas,
    measureText: (text: string) => ({ width: text.length * 8 }),
    getImageData: (_x: number, _y: number, width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
    createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
    createLinearGradient: () => ({ addColorStop: nothing }),
    createRadialGradient: () => ({ addColorStop: nothing }),
    createPattern: () => ({ setTransform: nothing }),
  };
  return new Proxy(told, { get: (its, name: string) => its[name] ?? nothing, set: (its, name: string, value) => ((its[name] = value), true) });
}
class Picture {
  width = 1;
  height = 1;
  onload?: () => void;
  set src(_: string) {
    queueMicrotask(() => this.onload?.());
  }
}

/** Stands in for a page until `vi.unstubAllGlobals()`. */
export function pageless(): void {
  vi.stubGlobal('document', {
    createElement: () => {
      const canvas = { width: 1, height: 1, style: {}, toDataURL: () => '' };
      const its = pen(canvas);
      return Object.assign(canvas, { getContext: () => its });
    },
  });
  vi.stubGlobal('Image', Picture);
  vi.stubGlobal('fetch', async (url: string) => {
    try {
      return new Response(Uint8Array.from(readFileSync(`public/${url.replace(/^\/|\?.*$/g, '')}`)));
    } catch {
      return new Response(null, { status: 404 });
    }
  });
}

/** Everything the films' people are made of. */
export async function bringAll(): Promise<void> {
  const [{ loadFigureModels }, { bringBodies }, { bringHands }, { bringMoves }, { bringNets }] = await Promise.all([
    import('../src/render/figureModels'), import('../src/render/film/ownBodies'), import('../src/render/film/handModel'), import('../src/render/film/moves'), import('../src/render/film/coatNets'),
  ]);
  const everybody = readdirSync('public/people').filter((f) => f.endsWith('.s7m')).map((f) => f.slice(0, -4));
  await Promise.all([loadFigureModels(everybody), bringBodies(), bringHands(), bringMoves(), bringNets()]);
}

const made = new Map<string, FilmSet>();
/**
 * Goes to a moment of a scene, `dt` seconds after the last: the set it is on then. (`sets`: those already made. A film of the game makes its own, and what is cut as it is first seen is cut for that
 * scene.)
 */
export async function goer(scene: FilmScene, sets: Map<string, FilmSet> = made): Promise<(t: number, dt: number) => FilmSet> {
  const [{ SETS }, { shotAt }, { momentOf }, { bringProps }, { loadCreatureModels }, { bringLaid }, { loadLanternModel }] = await Promise.all([
    import('../src/render/film/sets'), import('../src/data/film'), import('../src/render/film/filmSet'), import('../src/render/film/propModel'), import('../src/render/models/modelLoad'),
    import('../src/render/film/laid'), import('../src/render/lanternModel'),
  ]);
  const ids = [...new Set([scene.set, ...scene.shots.map((s) => s.set ?? scene.set)])];
  await Promise.all([
    bringProps(ids.flatMap((i) => SETS[i]!.things ?? [])), loadCreatureModels(ids.flatMap((i) => SETS[i]!.bodies ?? [])), bringLaid([scene.id]),
    ids.some((i) => SETS[i]!.lantern) ? loadLanternModel() : null,
  ]);
  for (const id of ids) if (!sets.has(id)) sets.set(id, SETS[id]!.make());
  return (t, dt) => {
    const { index } = shotAt(scene, t);
    const set = sets.get(scene.shots[index].set ?? scene.set)!;
    set.tick(momentOf(scene, t, dt, index));
    set.root.updateMatrixWorld(true);
    return set;
  };
}
