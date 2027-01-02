/**
 * The same fight, whatever the screen's rate (docs/BOSS_SOLID.md): where a horror's parts are is where it is drawn, so nothing that a picture does may reach it. What a blow does to it (the part
 * that is thrown, what hangs loose and is knocked) was told to it as it was drawn, and a fight at 30 pictures a second was another than at 144 (2027-01-02).
 */

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { assetsOf } from '../src/data/modelAssets';
import { getEntity } from '../src/data/registry';
import type { Look } from '../src/render/creatureLook';
import { livingBodies } from '../src/render/models/livingBodies';
import { loadCreatureModels } from '../src/render/models/modelLoad';
import { createModelViews, type ModelDraw } from '../src/render/models/modelViews';
import { MODELS } from '../src/render/models/modelSwitch';
import { aloftLift } from '../src/systems/aloft';
import { hoverOf } from '../src/systems/components';
import { resolveCreature } from '../src/systems/creatures';
import { holdAsDrawn } from '../src/systems/drawnPose';
import { stepGame } from '../src/systems/game';
import { setLock } from '../src/systems/lockOn';
import { bossGame, engage } from './bossHelpers';

const fetched = globalThis.fetch;
const all = MODELS.all;
beforeAll(() => {
  globalThis.fetch = (async (url: string) => new Response(new Uint8Array(readFileSync(`public/creatures/models/${String(url).split('/').pop()}`)))) as typeof fetch;
  MODELS.all = true;
});
afterAll(() => {
  globalThis.fetch = fetched;
  MODELS.all = all;
});

/** A bout of so many frames with `id`, its pictures drawn `hz` times a second as the game draws them: where both are after each frame, and the blows that found it. */
async function bout(id: string, hz: number, frames: number): Promise<{ trail: string[]; hits: number }> {
  const def = resolveCreature(id)!;
  await loadCreatureModels(assetsOf(getEntity(id)!));
  const b = bossGame(id, undefined, 7);
  const { g, boss } = b;
  const c = g.ecs.c;
  for (const [e, m] of [...c.model]) if (m === 'dummy') g.ecs.despawn(e);
  g.world.colliders = [];
  let now = 0;
  g.seaTime = () => now;
  const living = livingBodies(g);
  holdAsDrawn(g, living);
  const views = createModelViews(new THREE.Scene(), g, () => undefined, undefined, undefined, living);
  const camera = new THREE.PerspectiveCamera();
  engage(b);
  let hits = 0;
  g.events.on('Hit', (e) => void (e.target === boss && hits++));
  const look: Look = { state: 'idle', frame: 0, opacity: 1, sink: 0, lash: 0 };
  const draw = (alpha: number): void => {
    const tr = c.transform.get(boss)!;
    const post = c.body.get(boss)!.post;
    const faces = tr.prevYaw + Math.atan2(Math.sin(tr.yaw - tr.prevYaw), Math.cos(tr.yaw - tr.prevYaw)) * alpha;
    const [x, z] = [tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha];
    const y = tr.prev.y + (tr.pos.y - tr.prev.y) * alpha + hoverOf(c.brain.get(boss)) + aloftLift(c.actor.get(boss), alpha);
    camera.position.set(x, y + 2, z + 8);
    views.begin(now + alpha / 60, camera);
    views.draw({
      id: boss, cid: id, def, look, x, y, z, yaw: post ?? faces, facing: post === undefined ? undefined : faces, alpha, flash: 0, weird: 0, sky: 1, realm: [0.5, 0.5, 0.5], out: 0, wade: 0, voice: 0,
    } as unknown as ModelDraw);
    views.end();
  };
  const trail: string[] = [];
  let owed = 0;
  for (let f = 0; f < frames; f++) {
    const [me, him, hp] = [c.transform.get(g.player.id)!, c.transform.get(boss)!, c.health.get(g.player.id)!];
    hp.hp = hp.max;
    c.health.get(boss)!.hp = c.health.get(boss)!.max;
    if (g.lock.target !== boss) setLock(g, boss);
    const input = emptyInput();
    input.moveY = 1; // he presses on at it, and round it, and strikes
    input.moveX = Math.floor(f / 240) % 2 ? 0.6 : -0.6;
    input.pressed.light = f % 45 === 20;
    input.pressed.dodge = f % 170 === 100;
    now += 1 / 60;
    stepGame(g, input);
    owed += hz / 60;
    const n = Math.floor(owed + 1e-9);
    for (let i = 1; i <= n; i++) draw(Math.min(1, (i - (owed - hz / 60)) / (hz / 60)));
    owed -= n;
    trail.push([me.pos.x, me.pos.z, him.pos.x, him.pos.z].map((v) => v.toFixed(6)).join(' '));
  }
  return { trail, hits };
}

it.each(['rhan_tegoth', 'yig'])('%s, wounded again and again, is fought alike at 30, 60 and 144 pictures a second', async (id) => {
  const of60 = await bout(id, 60, 500);
  expect(of60.hits, 'blows that found it').toBeGreaterThan(2);
  for (const hz of [30, 144]) {
    const { trail } = await bout(id, hz, 500);
    expect(trail.findIndex((at, f) => at !== of60.trail[f]), `the first frame that is another at ${hz}`).toBe(-1);
  }
}, 120000);

it('a horror that is drawn before the first step of the game has a pose, and that is a number', async () => {
  await loadCreatureModels(assetsOf(getEntity('yig')!));
  const { g, boss } = bossGame('yig', undefined, 7);
  const t = g.ecs.c.transform.get(boss)!;
  const shown = livingBodies(g).shown({ id: boss, def: resolveCreature('yig')!, ...t.pos, yaw: t.yaw, alpha: 0, voice: 0 }, 0, () => undefined)!;
  expect([...shown.pose.rot, ...shown.pose.pos].every(Number.isFinite)).toBe(true);
});
