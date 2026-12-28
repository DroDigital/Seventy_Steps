/**
 * When the people's bodies are fetched (2026-12-28; render/figureModels.ts, actorViews.ts): at the start the investigator's own and those of
 * whoever stands about where the game begins, for the first picture; anybody else's as one comes near them, before they can be seen; and the rest
 * one after another while the game runs, for the journal's portraits. It was all of them, of the whole world, before the first frame.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { NPCS } from '../src/data/npcs';
import { PEOPLE_VIEW } from '../src/data/peopleTuning';
import { createActorViews } from '../src/render/actorViews';
import { bodyReady, loadFigureModels } from '../src/render/figureModels';
import { createWorldGame } from '../src/systems/game';
import { npcEntity } from '../src/systems/npcs';

declare const __FIGURE_ASSETS__: readonly string[]; // (the build's list of those a body has been made for: vite.config.ts)

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('are those near the start first, whoever one comes to next, and the others in their own time', async () => {
  const fetched: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    fetched.push(/people\/(\w+)\.s7m/.exec(url)![1]!);
    return new Response(Uint8Array.from(readFileSync(join('public', url))).buffer);
  });
  vi.useFakeTimers({ toFake: ['setTimeout'] });
  const g = createWorldGame();
  const views = createActorViews(new THREE.Scene(), g);
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const away = (id: string): number => {
    const p = g.ecs.c.transform.get(npcEntity(g, id)!)!.pos;
    return Math.hypot(p.x - me.x, p.z - me.z);
  };
  const made = NPCS.map((n) => n.id).filter((id) => __FIGURE_ASSETS__.includes(id));
  const near = made.filter((id) => away(id) < PEOPLE_VIEW.asked);
  const nearest = made.reduce((a, b) => (away(b) < away(a) ? b : a));
  expect(fetched, 'nothing is fetched before the loading is asked for').toEqual([]);
  await loadFigureModels();
  expect(new Set(fetched)).toEqual(new Set(['investigator', nearest, ...near]));
  const start = fetched.length;
  expect(start).toBeLessThan(made.length);

  const other = made.reduce((a, b) => (away(b) > away(a) ? b : a));
  expect(fetched).not.toContain(other);
  const at = g.ecs.c.transform.get(npcEntity(g, other)!)!.pos;
  const drawn = (): boolean => [...views.figures()].some(([e]) => e === npcEntity(g, other));
  [me.x, me.z] = [at.x + PEOPLE_VIEW.built + 20, at.z];
  views.update(1, 0.1);
  expect(fetched, 'sent for before he can be seen').toContain(other);
  await vi.waitFor(() => expect(bodyReady(other)).toBe(true));
  me.x = at.x + PEOPLE_VIEW.built - 10;
  views.update(1, 0.2);
  expect(drawn()).toBe(true);
  expect(fetched.filter((id) => id === other), 'once').toHaveLength(1);

  for (let i = 0; i < made.length + 2; i++) await vi.advanceTimersByTimeAsync(1600);
  await vi.waitFor(() => expect(new Set(fetched)).toEqual(new Set(['investigator', ...made])));
  expect(fetched, 'each once').toHaveLength(new Set(fetched).size);
}, 60_000);
