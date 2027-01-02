/**
 * The pictures of what may be seen at any moment, sent for before it is (2026-12-28; render/models/modelForesight.ts, modelViews.ts `expect`,
 * actorViews.ts): a sheet takes a while to be made, and what wears one is seen whole from its first frame. So they are asked for while a horror is
 * not yet roused, while an ambusher lies hidden, while a fight has servants to call up or another body to come to, and for the people behind the eye.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { createActorViews } from '../src/render/actorViews';
import { createCreatureViews } from '../src/render/creatureViews';
import { loadFigureModels } from '../src/render/figureModels';
import { nextBodies } from '../src/render/models/modelForesight';
import { loadCreatureModels } from '../src/render/models/modelLoad';
import { SHEETS, SheetStore } from '../src/render/models/modelSheet';
import { MODELS } from '../src/render/models/modelSwitch';
import type { SpriteAtlas } from '../src/render/sprites/atlas';
import { lieInWait } from '../src/systems/ambush';
import type { Game } from '../src/systems/components';
import { defOf, spawnCreature } from '../src/systems/creatures';
import { createWorldGame } from '../src/systems/game';
import { setSanity } from '../src/systems/sanity';
import { bossGame, engage } from './bossHelpers';
import { place } from './helpers';

const next = (g: Game, id: Entity): string[] => nextBodies(g, id, defOf(g, id)!).map(({ asset, skin }) => `${asset}:${skin}`).sort();

describe('what may be seen next where a creature stands', () => {
  it('is the later body of its fight, and whom it calls up once its fight has begun', () => {
    const priest = bossGame('high_priest');
    expect(next(priest.g, priest.boss)).toEqual(['high_priest_eldritch:base']);
    engage(priest);
    expect(next(priest.g, priest.boss)).toEqual(['high_priest_eldritch:base', 'man_of_leng:base']);
    const cthulhu = bossGame('cthulhu');
    engage(cthulhu);
    expect(cthulhu.fight.phase).toBe(0);
    expect(next(cthulhu.g, cthulhu.boss), 'from the first, though they come in a later phase').toContain('star_spawn:base');
  });

  it('is whom an ordinary creature calls, while it fights', () => {
    const { g, boss: priest } = bossGame('dagon_priest');
    const brain = g.ecs.c.brain.get(priest)!;
    brain.state = 'idle';
    expect(next(g, priest)).toEqual([]);
    brain.state = 'engage';
    expect(next(g, priest)).toEqual(['deep_one:base']);
    setSanity(g, 45);
    expect(next(g, priest), 'to a mind near breaking, as it is and as it is about to be').toEqual(['dagon_priest:base', 'deep_one:base', 'deep_one_eldritch:base']);
    setSanity(g, 20);
    expect(next(g, priest), 'to a broken one, as it will come up').toEqual(['dagon_priest:base', 'deep_one_eldritch:base']);
  });

  it('is what a mind near breaking is about to see', () => {
    const { g, boss: ghoul } = bossGame('ghoul');
    g.ecs.c.swap.set(ghoul, { id: 'ghoul', eldritch: false });
    expect(next(g, ghoul)).toEqual([]);
    setSanity(g, 45);
    expect(next(g, ghoul)).toEqual(['ghoul:eldritch']);
  });
});

describe('what is about and not to be seen', () => {
  const file = (url: string): Response => new Response(Uint8Array.from(readFileSync(join('public', url))).buffer);
  const atlas: SpriteAtlas = { width: 8, height: 8, data: new Uint8Array(256), frames: new Map(), eyes: new Float32Array(4), eyeColors: new Float32Array(3) };
  const card = (): THREE.WebGLRenderer => ({ domElement: { addEventListener() {} } }) as unknown as THREE.WebGLRenderer;
  let sent: string[] = [];
  let now = 0;

  beforeAll(async () => {
    vi.stubGlobal('fetch', async (url: string) => file(String(url)));
    MODELS.all = true;
    await Promise.all([loadCreatureModels(['cthulhu', 'ghoul', 'zoog']), loadFigureModels(['investigator', 'gilman', 'dyer', 'zadok'])]);
    vi.unstubAllGlobals();
  }, 60_000);

  beforeEach(() => {
    [sent, now] = [[], 10_000];
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.spyOn(SheetStore.prototype, 'ahead').mockImplementation((model, skin) => void sent.push(`${model.id}:${skin}`));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('has its pictures made: a horror not yet roused, and a foe that lies in wait; asked again every little while, also while the game stands still behind a veil', () => {
    const g = createWorldGame();
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    const spawn = (id: string, away: number): Entity => spawnCreature(g, id, { x: at.x + away, z: at.z, yaw: 0 })!;
    spawn('cthulhu', 30);
    lieInWait(g, spawn('ghoul', 8));
    spawn('zoog', -8);
    const views = createCreatureViews(new THREE.Scene(), g, atlas, undefined, undefined, undefined, card());
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(at.x, at.y + 2, at.z + 6);
    const frame = (): string[] => {
      sent = [];
      views.update(1, 5, camera); // (the same moment of the game each time)
      return sent.sort();
    };
    expect(frame(), 'the zoog is drawn, and asks for its own as it is').toEqual(['cthulhu:base', 'ghoul:base']);
    now += SHEETS.ahead * 900;
    expect(frame()).toEqual([]);
    now += SHEETS.ahead * 200;
    expect(frame()).toEqual(['cthulhu:base', 'ghoul:base']);
  }, 60_000);

  it("has them made of everyone near the investigator, whichever way the eye looks, and of nobody far off", () => {
    const g = createWorldGame();
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    const who = (id: string): Entity => [...g.ecs.c.npc].find(([, n]) => n === id)![0];
    const people = ['gilman', 'dyer', 'zadok'];
    for (const id of [...g.ecs.c.model.keys()]) if (id !== g.player.id && !people.includes(g.ecs.c.npc.get(id) ?? '')) g.ecs.c.model.delete(id);
    place(g, who('gilman'), at.x, at.z + 5, 0);
    place(g, who('dyer'), at.x + SHEETS.about - 5, at.z, 0);
    place(g, who('zadok'), at.x + SHEETS.about + 5, at.z, 0);
    const views = createActorViews(new THREE.Scene(), g, undefined, undefined, card());
    views.update(1, 5);
    expect(sent.sort()).toEqual(['dyer:base', 'gilman:base', 'investigator:base']);
  }, 60_000);
});
