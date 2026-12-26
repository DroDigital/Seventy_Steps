/** What the map asks to be drawn, and in what order (2026-12-26: every region known was queued as it stands in the realm's list, and the ground the investigator stood on could be the last). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EXPLORE } from '../src/data/tuning';
import { cellsOf } from '../src/systems/exploration';
import { createWorldGame } from '../src/systems/game';
import { artWaiting } from '../src/ui/mapArt';
import { createMapPainter, type MapPainter } from '../src/ui/mapPainter';
import type { MapView } from '../src/ui/mapView';
import { realmOf } from '../src/world/mapData';
import { regionRect } from '../src/world/worldMap';

/** A canvas that draws nothing: only what is asked for matters here. */
const ANSWERS: Readonly<Record<string, unknown>> = {
  createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
  createLinearGradient: () => ({ addColorStop: () => undefined }),
  createRadialGradient: () => ({ addColorStop: () => undefined }),
  measureText: () => ({ width: 10 }),
};
const canvas = (): unknown => {
  const g = new Proxy<Record<string, unknown>>({}, { get: (set, k: string) => set[k] ?? ANSWERS[k] ?? (() => undefined) });
  return { width: 0, height: 0, getContext: () => g };
};

const realm = realmOf('vermont');
const middle = (id: string): { cx: number; cz: number } => {
  const rc = regionRect(realm.find((r) => r.id === id)!);
  return { cx: (rc.x0 + rc.x1) / 2, cz: (rc.z0 + rc.z1) / 2 };
};
const mini = (at: { cx: number; cz: number }): MapView => ({ ...at, scale: 64 / EXPLORE.minimap, w: 128, h: 128 });

describe('the map is drawn where it is looked at', () => {
  let painter: MapPainter;
  const show = (view: MapView, full = false): string[] => {
    painter.paint((canvas() as HTMLCanvasElement).getContext('2d')!, view, realm, full);
    return artWaiting();
  };
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: canvas });
    const g = createWorldGame();
    for (const r of realm) g.overworld!.explored.set(r.id, new Uint8Array(cellsOf(r).cols * cellsOf(r).rows).fill(1));
    painter = createMapPainter(g);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('a region out of view is not begun, what is in view goes before what was asked for earlier, and the ground stood on first of all', () => {
    expect(realm.at(-1)!.id).toBe('vermont'); // the last of its realm's list, with all of it known
    expect(show(mini(middle('vermont')))).toEqual(['vermont']);
    expect(show(mini(middle('arkham')))).toEqual(['arkham', 'vermont']);
    const [a, h] = [regionRect(realm.find((r) => r.id === 'arkham')!), regionRect(realm.find((r) => r.id === 'hub')!)];
    const border = a.x1 === h.x0 ? a.x1 : a.x0; // a step inside the hub, both of them in view
    const inHub = border + Math.sign(h.x0 + h.x1 - 2 * border) * 5;
    expect(show(mini({ cx: inHub, cz: middle('arkham').cz })).slice(0, 2)).toEqual(['hub', 'arkham']);
  });

  it('the whole realm, opened, begins with the ground at its middle', () => {
    const all = show({ ...middle('innsmouth'), scale: 0.3, w: 1280, h: 720 }, true);
    expect(all[0]).toBe('innsmouth');
    expect([...all].sort()).toEqual(realm.map((r) => r.id).sort());
  });
});
