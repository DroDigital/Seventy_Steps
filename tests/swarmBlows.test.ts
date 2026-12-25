/** A swarm's bite is drawn from the members that bite (render/models/modelSwarmViews.ts, render/foeBody.ts): the views' own bodies, as the game draws them. */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyInput } from '../src/core/input';
import { createRng } from '../src/core/rng';
import { getEntity } from '../src/data/registry';
import { SWARM } from '../src/data/swarmTuning';
import type { TrailRow } from '../src/render/bodyTrails';
import type { Look } from '../src/render/creatureLook';
import { createFoeFx } from '../src/render/foeFx';
import type { GroundFx } from '../src/render/groundFx';
import { createMatterForms } from '../src/render/matterForms';
import { createBodyPoints } from '../src/render/models/bodyPoints';
import { loadCreatureModels, loadedModel } from '../src/render/models/modelLoad';
import { reachOf, swarmOf } from '../src/render/models/modelSwarm';
import { MODELS } from '../src/render/models/modelSwitch';
import { createModelViews } from '../src/render/models/modelViews';
import type { ParticleSpec, Particles } from '../src/render/particles';
import { startMove } from '../src/systems/actions';
import { creatureModel } from '../src/systems/creatures';
import { createGame, stepGame } from '../src/systems/game';
import { place } from './helpers';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');
const BITES = [['rat_swarm', 'rats_devour'], ['child_of_yig', 'brood_prick']] as const;

beforeEach(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(join(DIR, String(url).split('/').pop()!)))));
  MODELS.all = true;
  await loadCreatureModels(BITES.map(([id]) => id));
});
afterEach(() => {
  MODELS.all = false;
  vi.unstubAllGlobals();
});

/** One bite of swarm `cid` played through in the arena, drawn as the game draws it: the tracks and marks laid, and where the swarm stood. */
function bite(cid: string, move: string): { rows: TrailRow[]; jaws: number; specks: number; far: number } {
  const g = createGame({ creature: cid });
  const c = g.ecs.c;
  const foe = [...c.model].find(([, m]) => m === creatureModel(cid))![0];
  c.brain.delete(foe);
  c.health.get(g.player.id)!.hp = c.health.get(g.player.id)!.max = 1e7;
  const views = createModelViews(new THREE.Scene(), g, () => undefined);
  const camera = new THREE.PerspectiveCamera();
  const [rows, look]: [TrailRow[], Look] = [[], { state: 'idle', frame: 0, opacity: 1, sink: 0, lash: 0 }];
  let [specks, far, time] = [0, 0, 1];
  const jaws = new Set<string>();
  const particles = { spawn: (_p: ParticleSpec) => void specks++, update: () => undefined } as Particles;
  const ground = new Proxy({}, { get: (_t, k) => (k === 'count' ? () => 0 : () => undefined) }) as GroundFx;
  const forms = createMatterForms(g, particles, { throw: () => undefined, update: () => undefined }, { throw: () => undefined, update: () => undefined });
  const lay = (key: string, row: TrailRow): void => {
    jaws.add(key);
    const at = c.transform.get(foe)!.pos;
    rows.push(row);
    far = Math.max(far, Math.hypot(row.tip.x - at.x, row.tip.z - at.z));
  };
  const fx = createFoeFx(g, particles, ground, { points: createBodyPoints((id) => views.posed(id)), trails: { lay, update: () => undefined, count: () => 0 }, forms }, { rng: createRng(5) });
  const at = { ...c.transform.get(foe)!.pos };
  place(g, g.player.id, at.x, at.z + 1.2, Math.PI);
  camera.position.set(at.x, 2, at.z + 6);
  const act = c.actor.get(foe)!;
  const draw = (): void => {
    const tr = c.transform.get(foe)!;
    time += 1 / 60;
    views.begin(time, camera);
    expect(views.draw({ id: foe, cid, variant: undefined, def: getEntity(cid)!, look, x: tr.pos.x, y: tr.pos.y, z: tr.pos.z, yaw: tr.yaw, alpha: 0, flash: 0, weird: 0, sky: 1, realm: [0.5, 0.5, 0.5], out: 0, wade: 0 })).toBe(true);
    views.end();
    fx.update(0, time);
  };
  for (let n = 0; n < 20; n++) draw();
  startMove(act, move);
  for (let n = 0; n < 300 && act.move === move; n++) {
    stepGame(g, emptyInput());
    draw();
  }
  return { rows, jaws: jaws.size, specks, far };
}

describe('the bite of a swarm', () => {
  for (const [cid, move] of BITES) {
    it(`${cid}: the jaw of each that bites leaves its track, among the swarm`, () => {
      const { rows, jaws, specks, far } = bite(cid, move);
      expect(rows.length).toBeGreaterThan(8);
      expect(jaws).toBe(SWARM.leads);
      expect(specks).toBeGreaterThan(0);
      expect(far).toBeLessThan(reachOf(swarmOf(loadedModel(cid)!)!) + 0.6); // (a head's length past where a member may be)
    });
  }
});
