/**
 * What a change of phase leaves where the first body was (`model.husk`, render/models/modelHusk.ts), among what the game draws
 * (render/models/modelViews.ts): it plays its change once, whatever phases come after, and lies beside what the later body's own death
 * leaves (2026-12-22, Phase 16c: the High Priest is the first horror of three phases to leave a body, and the first whose second one
 * leaves something too). Held with the Whisperer's two bodies, given a third phase and a part to leave.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getEntity, variantOf } from '../src/data/registry';
import type { Look } from '../src/render/creatureLook';
import { loadCreatureModels, loadedModel } from '../src/render/models/modelLoad';
import { HUSK_CLIP } from '../src/render/models/modelHusk';
import { MODELS } from '../src/render/models/modelSwitch';
import { createModelViews, type ModelDraw } from '../src/render/models/modelViews';
import { startMove } from '../src/systems/actions';
import { fightSystem } from '../src/systems/bossFight';
import { bossGame, calm, engage } from './bossHelpers';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');

beforeEach(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(join(DIR, String(url).split('/').pop()!)))));
  MODELS.all = true;
  await loadCreatureModels(['whisperer', 'whisperer_eldritch']);
});
afterEach(() => {
  MODELS.all = false;
  vi.unstubAllGlobals();
});

/** The Whisperer's fight just after its change of body, with a third phase under a fifth of its health, and what is drawn of it. */
function changed() {
  const b = bossGame('whisperer');
  const { g, boss, fight } = b;
  engage(b);
  calm(b);
  const h = g.ecs.c.health.get(boss)!;
  h.hp = h.max * 0.49;
  fightSystem(g);
  const [first, second] = fight.script.phases;
  fight.script = { ...fight.script, phases: [first, second, { ...second, hpBelow: 0.2, opening: undefined }] };
  const thing = variantOf(getEntity('whisperer')!, 'eldritch')!;
  const at = g.ecs.c.transform.get(boss)!.pos;
  const look: Look = { state: 'idle', frame: 0, opacity: 1, sink: 0, lash: 0 };
  const draw: ModelDraw = { id: boss, cid: 'whisperer', variant: 'eldritch', def: { ...thing, model: { ...thing.model!, keeps: ['body'] } }, look, x: at.x, y: at.y, z: at.z, yaw: 0, alpha: 0, flash: 0, weird: 0, sky: 1, realm: [0.5, 0.5, 0.5], out: 0, wade: 0 };
  const views = createModelViews(new THREE.Scene(), g, () => undefined);
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(at.x, at.y + 2, at.z + 8);
  let time = 1;
  /** Draws a frame of the game (without its body: it is gone): how many bodies and remains were drawn, and the marks passed since the last. */
  const frame = (body = true): { drawn: number; marks: number } => {
    const was = views.stats.markers;
    views.begin((time += 0.02), camera);
    if (body) expect(views.draw(draw)).toBe(true);
    views.end();
    return { drawn: views.stats.drawn, marks: views.stats.markers - was };
  };
  return { g, boss, fight, h, look, frame };
}

describe('what a change of phase leaves', () => {
  it('plays its change once, and lies as it ended when a later phase begins', () => {
    const { g, boss, fight, h, frame } = changed();
    const torn = Object.values(loadedModel('whisperer')!.clips.get(HUSK_CLIP)!.markers).flat().length;
    for (const loop of ['idle', 'fly']) loadedModel('whisperer_eldritch')!.clips.get(loop)!.markers = {}; // (the beat of the later body's wings, heard since 2026-12-25: only what the first one's change marks is counted here)
    expect(fight.phase).toBe(1);
    Object.assign(g.ecs.c.actor.get(boss)!, { move: null, frame: 0 }); // (the later body stands, and marks nothing of its own)
    frame();
    fight.frames += 400;
    expect(frame().marks, 'its change, passed whole').toBe(torn);
    h.hp = h.max * 0.19;
    fightSystem(g);
    expect(fight.phase).toBe(2);
    for (let k = 0; k < 4; k++) {
      expect(frame().marks, `${k * 60} frames into its third phase`).toBe(0);
      fight.frames += 60;
    }
  });

  it('lies on beside what the later body leaves of its own as it dies', () => {
    const { g, boss, fight, look, frame } = changed();
    fight.frames += 400;
    Object.assign(g.ecs.c.actor.get(boss)!, { move: null, frame: 0 });
    expect(frame().drawn, 'the body, and what it came out of').toBe(2);
    const a = g.ecs.c.actor.get(boss)!;
    startMove(a, 'death');
    a.frame = 70;
    Object.assign(look, { state: 'death', dissolve: 0.9 });
    expect(frame().drawn, 'what goes, what stays of it, and what it came out of').toBe(3);
    frame(false);
    expect(frame(false).drawn, 'its death over: both that are left').toBe(2);
  });
});
