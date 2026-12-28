/** Getting up on a mount and down again, in the game's own order (render/actorViews.ts, mountViews.ts): his legs come down under him, and are never drawn out after a footboard he has left. */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { emptyInput } from '../src/core/input';
import { MOUNT_QUEST } from '../src/data/mounts';
import { QUESTS } from '../src/data/quests';
import { SIM } from '../src/data/tuning';
import { createActorViews } from '../src/render/actorViews';
import { loadFigureModels } from '../src/render/figureModels';
import { buildFigure, type Figure } from '../src/render/figures';
import { forgetMountModels, loadMountModels } from '../src/render/mountModels';
import { createMountViews } from '../src/render/mountViews';
import { pose } from '../src/render/poses';
import { teleport } from '../src/systems/checkpoints';
import { createGame, createWorldGame, stepGame } from '../src/systems/game';
import { toggleMount } from '../src/systems/mounts';
import { STILL } from './figureSkinPoses';

beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(`public/${url.replace(/^.*?(mounts|people)\//, '$1/')}`)).buffer));
  try {
    await Promise.all([loadMountModels(), loadFigureModels(['investigator'])]);
  } finally {
    vi.unstubAllGlobals();
  }
});
afterAll(forgetMountModels);

type Ride = 'grey' | 'automobile';

/** The investigator on open ground, his stick held `ahead` (0 to 1), stepped and drawn a picture at a time. */
function outing(ride: Ride) {
  const g = createWorldGame();
  g.world = { ground: () => 0, colliders: [], off: new Set(), contain: () => {} };
  teleport(g, { x: 256, z: 240, yaw: 0 });
  g.overworld!.quests.set(MOUNT_QUEST, QUESTS[MOUNT_QUEST].stages.length);
  for (const id of [...g.ecs.c.model.keys()]) if (id !== g.player.id) g.ecs.c.model.delete(id);
  Object.assign(g.player.mount, { automobileOwned: true, selected: ride });
  const views = createActorViews(new THREE.Scene(), g);
  const input = emptyInput();
  let time = 0;
  const run = (frames: number, ahead: number, each?: (f: Figure) => void): void => {
    input.moveY = ahead;
    for (let i = 0; i < frames; i++) {
      stepGame(g, input);
      views.update(1, (time += 1 / SIM.hz));
      const f = new Map(views.figures()).get(g.player.id)!;
      f.root.updateMatrixWorld(true);
      each?.(f);
    }
  };
  return { run, toggle: () => expect(toggleMount(g)).toBe(true) };
}

/** The worst his legs do over the pictures it is shown: how far a joint turns in one of them (degrees), how far out from his hips a knee goes to the side (metres), and how near under his hips an ankle comes. */
function watcher() {
  const worst = { turn: 0, aside: 0, under: Infinity };
  let was: THREE.Quaternion[] = [];
  const watch = (f: Figure): void => {
    const now = [f.legR, f.kneeR, f.footR, f.legL, f.kneeL, f.footL].map((j) => j.getWorldQuaternion(new THREE.Quaternion()));
    was.forEach((q, i) => (worst.turn = Math.max(worst.turn, THREE.MathUtils.radToDeg(q.angleTo(now[i])))));
    was = now;
    const hips = f.body.getWorldPosition(new THREE.Vector3());
    const facing = f.root.getWorldQuaternion(new THREE.Quaternion()).invert();
    const from = (o: THREE.Object3D): THREE.Vector3 => o.getWorldPosition(new THREE.Vector3()).sub(hips).applyQuaternion(facing);
    for (const knee of [f.kneeR, f.kneeL]) worst.aside = Math.max(worst.aside, Math.abs(from(knee).x));
    for (const foot of [f.footR, f.footL]) worst.under = Math.min(worst.under, -from(foot).y);
  };
  return { worst, watch };
}

/** The driver and one who comes along, 1.6 m to his right (local co-op), as actorViews.ts places them. */
function together(ride: Ride) {
  const g = createGame(), view = createMountViews(new THREE.Scene(), g);
  const [driver, mate] = [buildFigure('player'), buildFigure('player')];
  const [x, z] = [256, 240];
  let time = 0;
  return (frames: number, aboard: boolean, each: (off: number) => void): void => {
    g.player.mount.active = aboard ? ride : null;
    for (let i = 0; i < frames; i++) {
      time += 1 / SIM.hz;
      for (const f of [driver, mate]) {
        f.root.position.set(f === driver ? x : x - 1.6, 0, z);
        f.root.quaternion.identity();
        pose(f, { ...STILL, time });
      }
      view.place(driver, time, 1 / SIM.hz);
      view.mate(mate, time, aboard);
      driver.root.updateMatrixWorld(true);
      each(Math.hypot(driver.root.position.x - x, driver.root.position.z - z));
    }
  };
}

const RIDES = (['grey', 'automobile'] as const).flatMap((ride) => ([['stood', 0], ['going', 1]] as const).flatMap(([was, before]) => ([['stands', 0], ['walks off', 1]] as const).map(([then, after]) => [ride, was, then, before, after] as const)));

describe('up on a mount and down again', () => {
  it.each(RIDES)('%s, %s, and he %s: his legs stay under him', (ride, _was, _then, before, after) => {
    const { run, toggle } = outing(ride);
    run(30, 0);
    const [up, down] = [watcher(), watcher()];
    run(1, 0, up.watch);
    toggle();
    run(40, before, up.watch);
    run(140, before);
    run(1, before, down.watch);
    toggle();
    run(40, after, down.watch);
    for (const { worst } of [up, down]) {
      expect(worst.turn, 'a joint, in one picture').toBeLessThan(18);
      expect(worst.aside, 'a knee, out to his side').toBeLessThan(0.3);
      expect(worst.under, 'an ankle, under his hips').toBeGreaterThan(0.3);
    }
  });

  it.each(['grey', 'automobile'] as const)('%s, called and sent away again before he is up: he goes back down as smoothly', (ride) => {
    const { run, toggle } = outing(ride);
    run(30, 0);
    const { worst, watch } = watcher();
    toggle();
    run(10, 0, watch);
    toggle();
    run(40, 0, watch); // (standing: the first stride of a walk turns a knee further than this by itself)
    expect(worst.turn, 'a joint, in one picture').toBeLessThan(18);
    expect(worst.aside, 'a knee, out to his side').toBeLessThan(0.3);
  });

  it.each(['grey', 'automobile'] as const)('%s, with one who comes along: the driver gets down from his own seat, and not from theirs', (ride) => {
    const step = together(ride);
    let seat = 0;
    step(10, false, () => {});
    step(60, true, (off) => (seat = off));
    let most = 0;
    step(30, false, (off) => (most = Math.max(most, off)));
    expect(most, 'metres off his place, at the most, against the seat itself').toBeLessThan(seat + 0.01);
  });
});
