/**
 * A crowd of one kind drawn as its model (render/models/modelViews.ts): every creature the world lets live at once has a row of its
 * kind's batch, and one the batch has no row for is given back to be drawn as its sprite, never said to be drawn and left unseen
 * (2026-12-25, the review of PR 430: the twenty-fifth ghoul of a pack hunted and struck unseen).
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getEntity } from '../src/data/registry';
import { WORLD } from '../src/data/tuning';
import type { Look } from '../src/render/creatureLook';
import { loadCreatureModels, loadedModel } from '../src/render/models/modelLoad';
import { swarmOf } from '../src/render/models/modelSwarm';
import { MODELS } from '../src/render/models/modelSwitch';
import { createModelViews, type ModelDraw } from '../src/render/models/modelViews';
import { createGame } from '../src/systems/game';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');

beforeEach(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(join(DIR, String(url).split('/').pop()!)))));
  MODELS.all = true;
  await loadCreatureModels(['ghoul', 'rat_swarm']);
});
afterEach(() => {
  MODELS.all = false;
  vi.unstubAllGlobals();
});

/** `n` of creature `cid` drawn in one frame: how many were said to be drawn, and how many rows were. */
function crowd(cid: string, n: number): { said: number; rows: number } {
  const views = createModelViews(new THREE.Scene(), createGame(), () => undefined);
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 2, 8);
  const look: Look = { state: 'idle', frame: 0, opacity: 1, sink: 0, lash: 0 };
  let said = 0;
  views.begin(1, camera);
  for (let i = 0; i < n; i++) {
    const draw: ModelDraw = { id: 10_000 + i, cid, variant: undefined, def: getEntity(cid)!, look, x: (i % 10) * 2, y: 0, z: -Math.floor(i / 10) * 2, yaw: 0, alpha: 0, flash: 0, weird: 0, sky: 1, realm: [0.5, 0.5, 0.5], out: 0, wade: 0 };
    if (views.draw(draw)) said++;
  }
  const rows = views.stats.drawn;
  views.end();
  return { said, rows };
}

describe('a crowd of one kind', () => {
  it('is drawn whole, as many as the world lets live at once', () => {
    expect(crowd('ghoul', WORLD.maxActive)).toEqual({ said: WORLD.maxActive, rows: WORLD.maxActive });
    const members = swarmOf(loadedModel('rat_swarm')!)!.count;
    expect(crowd('rat_swarm', WORLD.maxActive)).toEqual({ said: WORLD.maxActive, rows: WORLD.maxActive * members });
  });

  it('says it drew only those it did: the rest are drawn as their sprites', () => {
    const { said, rows } = crowd('ghoul', 400);
    expect(said).toBe(rows);
    expect(said).toBeLessThan(400);
    expect(crowd('rat_swarm', 400).said).toBeLessThan(400);
  });
});
