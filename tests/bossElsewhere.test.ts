/**
 * A horror that is gone from one place and there again in another (docs/BOSS_MOTION.md; the author, 2026-12-28: "make sure the bosses
 * feet/grounding never slides even when it turns on the spot"). It took no step to get there, however near it is: its feet stand under it at
 * once, where they were dragged across the floor after it. And the coffin-shaped clock that Zkauba goes into and comes out of stands where
 * he set it down, however he comes round as he steps out of it.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { castOf } from '../src/data/motion/casts';
import { ENTITIES } from '../src/data/registry';
import type { Look } from '../src/render/creatureLook';
import { loadCreatureModels } from '../src/render/models/modelLoad';
import { MODELS } from '../src/render/models/modelSwitch';
import { createModelViews, type ModelDraw } from '../src/render/models/modelViews';
import { resolveCreature, toCombatant } from '../src/systems/creatures';
import { bossGame, engage } from './bossHelpers';
import { living, sharpest, type Living, type Tick } from './lifeRig';

const DEG = Math.PI / 180;
const DIR = join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models');

describe('one that is gone and there again', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    MODELS.all = MODELS.volumes = false;
  });

  it.each(['simon_orne', 'joseph_curwen'])('%s, two paces off, stands on its feet there', async (id) => {
    vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(join(DIR, String(url).split('/').pop()!)))));
    MODELS.all = MODELS.volumes = true;
    await loadCreatureModels([id]);
    const b = bossGame(id);
    const { g, boss } = b;
    engage(b);
    const def = ENTITIES.find((d) => d.id === id)!;
    const { model } = living(id);
    const feet = ['footL', 'footR'].map((name) => model.bones.findIndex((bone) => bone.name === name));
    const [views, camera] = [createModelViews(new THREE.Scene(), g, () => undefined), new THREE.PerspectiveCamera()];
    const pos = g.ecs.c.transform.get(boss)!.pos;
    const look: Look = { state: 'idle', frame: 0, opacity: 1, sink: 0, lash: 0 };
    camera.position.set(pos.x, pos.y + 2, pos.z + 6);
    let time = 1;
    const drawn = (x: number, z: number): number => { // how far its feet are from where it stands, at the most
      const d: ModelDraw = { id: boss, cid: id, variant: undefined, def, look, x, y: pos.y, z, yaw: 0, alpha: 0, flash: 0, weird: 0, sky: 1, realm: [0.5, 0.5, 0.5], out: 0, wade: 0 };
      views.begin((time += 1 / 60), camera);
      expect(views.draw(d)).toBe(true);
      views.end();
      const mats = views.bones(boss)!;
      return Math.max(...feet.map((i) => {
        const [bx, by, bz] = model.bones[i].at;
        const at = [0, 2].map((r) => mats[i * 12 + r * 4] * bx + mats[i * 12 + r * 4 + 1] * by + mats[i * 12 + r * 4 + 2] * bz + mats[i * 12 + r * 4 + 3]);
        return Math.hypot(at[0] - x, at[1] - z);
      }));
    };
    let stood = 0;
    for (let k = 0; k < 40; k++) stood = drawn(pos.x, pos.z);
    expect(stood, 'they are where it stands to begin with').toBeLessThan(0.5);
    g.events.emit('Teleported', { entity: boss, from: { ...pos }, to: { x: pos.x + 1.4, y: pos.y, z: pos.z } });
    for (let k = 0; k < 6; k++) expect(drawn(pos.x + 1.4, pos.z), `picture ${k + 1} there`).toBeLessThan(stood + 0.12);
  });
});

describe('the clock that Zkauba sets down', () => {
  const { moves } = toCombatant(resolveCreature('zkauba')!);
  const [CLOCK, HANDS] = [moves.zkauba_clock!, moves.zkauba_hands!];
  const [from, to] = HANDS.hit!.window;
  const GOES = 50; // the frame it begins to go in

  /** He has gone into it, is elsewhere, and comes out of it, coming round at `rate` radians a second for as long as that blow follows who it strikes at. */
  const comesOut = (l: Living, rate: number): Tick[] => {
    const elsewhere = CLOCK.effect!.window[0];
    l.play(30);
    l.play(CLOCK.frames, (f) => ({ kind: 'attack', move: 'zkauba_clock', frame: f, frames: CLOCK.frames, cast: castOf(CLOCK), moved: f === elsewhere ? null : { left: 0, ahead: 0 } }));
    return l.play(HANDS.frames, (f) => ({ kind: 'attack', move: 'zkauba_hands', frame: f, frames: HANDS.frames, window: HANDS.hit!.window, turned: f < HANDS.track!.window[1] ? rate / 60 : 0 }));
  };
  const boneOf = (l: Living, name: string): number => l.model.bones.findIndex((b) => b.name === name);
  /** The way bone `b` faces, by the way its body does. */
  const faces = (t: Tick, b: number): number => {
    const [x, y, z, w] = t.q.subarray(b * 4, b * 4 + 4);
    return Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));
  };
  /** Where the clock stands in the world, and how it is turned there. */
  const stands = (l: Living, t: Tick): [x: number, z: number, yaw: number] => {
    const b = boneOf(l, 'clock');
    const [x, z, yaw] = t.place;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    return [x + t.p[b * 3] * c + t.p[b * 3 + 2] * s, z + t.p[b * 3 + 2] * c - t.p[b * 3] * s, faces(t, b) + yaw];
  };

  it('stands behind him before he goes into it, and he goes in as it stands', () => expect(CLOCK.track!.window[1]).toBeLessThanOrEqual(4));

  describe.each(['zkauba', 'zkauba_eldritch'])('%s', (id) => {
    it.each([-3, 3, 1])('coming round at %i radians a second, leaves it where it stands', (rate) => {
      const l = living(id);
      const ticks = comesOut(l, rate).slice(0, GOES + 1);
      const at = ticks.map((t) => stands(l, t));
      for (const [x, z, yaw] of at) {
        expect(Math.hypot(x - at[0][0], z - at[0][1]), 'metres over the floor').toBeLessThan(0.002);
        expect(Math.abs(yaw - at[0][2]) / DEG, 'degrees round').toBeLessThan(0.2);
      }
    });

    it('strikes where it was made to strike, whichever way he has come round', () => {
      const plain = comesOut(living(id), 0);
      for (const rate of [-3, 3]) {
        const l = living(id);
        const ticks = comesOut(l, rate);
        for (let f = from; f < to; f++) {
          for (const b of [l.rig.chest, l.rig.head]) {
            const off = Math.hypot(...[0, 1, 2].map((c) => ticks[f].p[b * 3 + c] - plain[f].p[b * 3 + c]));
            expect(off, `${l.model.bones[b].name} at frame ${f}`).toBeLessThan(0.12); // (it is moved so far from the clock's jamb, at the end of the blow)
          }
          expect(Math.abs(faces(ticks[f], l.rig.chest) - faces(plain[f], l.rig.chest)) / DEG, `turned, at frame ${f}`).toBeLessThan(6);
        }
      }
    });

    it('has neither his trunk nor an arm of his go through its side', () => {
      const [WIDE, FRONT] = [0.41, 0.29]; // where the hinge of its door is from the middle of it
      for (const rate of [-3, 3]) {
        const l = living(id);
        const ticks = comesOut(l, rate).slice(from, GOES);
        const b = boneOf(l, 'clock');
        for (const t of ticks) {
          const yaw = faces(t, b);
          const by = (bone: number): [side: number, ahead: number] => {
            const [dx, dz] = [t.p[bone * 3] - t.p[b * 3], t.p[bone * 3 + 2] - t.p[b * 3 + 2]];
            return [dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw)];
          };
          for (const bone of [l.rig.hips, l.rig.chest, l.rig.head]) {
            const [side, ahead] = by(bone);
            if (Math.abs(side) > WIDE - 0.12) expect(ahead, `${l.model.bones[bone].name} beside its opening`).toBeGreaterThan(FRONT + 0.08);
          }
        }
      }
    });

    it('and nothing of him leaps as he comes round before it', () => {
      const l = living(id);
      const trunk = [l.rig.hips, ...l.rig.trunk, l.rig.head, ...l.rig.arms.flatMap(({ upper, fore }) => [upper, fore])];
      const plain = sharpest(l, comesOut(l, 0), trunk).much;
      for (const rate of [-3, 3]) expect(sharpest(l, comesOut(living(id), rate), trunk).much, `at ${rate}`).toBeLessThan(plain + 6);
    });
  });
});
