import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { emptyInput, type InputFrame } from '../src/core/input';
import type { Stage } from '../src/data/asks/types';
import { LIMB_BLOWS, STILL } from '../src/data/limbBlows';
import { SIM } from '../src/data/tuning';
import { createActorViews } from '../src/render/actorViews';
import { loadFigureModels } from '../src/render/figureModels';
import { growthOn } from '../src/render/growthViews';
import type { Growth } from '../src/render/playerGrowth';
import { createGame, stepGame } from '../src/systems/game';
import { limbActs } from '../src/systems/limbs';
import { setLock } from '../src/systems/lockOn';
import { setStage } from '../src/systems/outsideLever';
import { createOverworld } from '../src/systems/overworld';
import { press } from './helpers';

const fileOf = (url: string): string => `public/${url.replace(/^.*?(people|creatures)\//, '$1/').replace(/\?.*$/, '')}`;
beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(fileOf(String(url)))).buffer));
  await loadFigureModels(['investigator']);
});

/** Him in the game at a stage of the way, posed and drawn as the game does it, a foe `away` metres before him that does nothing. */
async function scene(at: Stage, away: number, id = 'deep_one') {
  const g = createGame({ bare: true, creature: id, luck: false });
  const c = g.ecs.c;
  const me = g.player.id;
  const foe = [...c.dread].find(([, d]) => d.id === id)![0];
  for (const e of [...c.combatant.keys()]) if (e !== me && e !== foe) g.ecs.despawn(e);
  g.overworld = createOverworld('arkham');
  setStage(g, at);
  const put = (e: Entity, z: number, yaw: number): void => {
    const t = c.transform.get(e)!;
    Object.assign(t.pos, { x: 0, z });
    Object.assign(t.prev, { x: 0, z });
    t.yaw = t.prevYaw = yaw;
  };
  put(me, 0, 0);
  put(foe, away, Math.PI);
  Object.assign(c.brain.get(foe)!, { cooldown: 1e6, speed: 0 });
  c.health.get(foe)!.hp = c.health.get(foe)!.max = 1000;
  const views = createActorViews(new THREE.Scene(), g);
  let time = 0;
  const step = (input: InputFrame = emptyInput()): void => {
    for (const e of [...c.brain.keys()]) if (e !== foe) g.ecs.despawn(e);
    stepGame(g, input);
    views.update(1, (time += 1 / SIM.hz));
  };
  step();
  step();
  await vi.waitFor(() => expect(growthOn(g)).toBeTruthy());
  for (let i = 0; i < 200; i++) step();
  return { g, me, foe, growth: growthOn(g)!, step };
}
const tip = (growth: Growth, k: number): THREE.Vector3 => growth.tip(k, new THREE.Vector3());
/** Degrees to his right of where he faces, metres out, metres up. */
const seen = (g: Awaited<ReturnType<typeof scene>>['g'], p: THREE.Vector3) => {
  const t = g.ecs.c.transform.get(g.player.id)!;
  const [x, z] = [p.x - t.pos.x, p.z - t.pos.z];
  const a = t.yaw - Math.atan2(x, z);
  return { side: (Math.atan2(Math.sin(a), Math.cos(a)) * 180) / Math.PI, out: Math.hypot(x, z), high: p.y - t.pos.y };
};

describe('the limbs on him, as they strike (render/growthBlows.ts)', () => {
  it('keeps still for a tenth of a second, goes across before him on the frames it lands on, and comes home after him', async () => {
    const { g, growth, step, foe } = await scene(4, 2.8);
    setLock(g, foe);
    const at0 = tip(growth, 0);
    const [from, to] = LIMB_BLOWS.hand.lands[0]!;
    const track: { at: number; side: number; out: number; high: number }[] = [];
    let moved = 0;
    step(press('limb'));
    for (let i = 0; i < 90; i++) {
      step();
      const x = limbActs(g)[0];
      if (!x) break;
      if (x.at < STILL) moved = Math.max(moved, tip(growth, 0).distanceTo(at0));
      track.push({ at: x.at, ...seen(g, tip(growth, 0)) });
    }
    console.log(track.filter((t, i) => t.at % 2 === 0 && track.findIndex((q) => q.at === t.at) === i).map((t) => `${t.at}: ${t.side.toFixed(0)} ${t.out.toFixed(2)} ${t.high.toFixed(2)}`).join('\n'));
    const on = (at: number) => track.find((t) => t.at === at)!;
    expect(moved, 'metres its end goes while it is to be still').toBeLessThan(0.3);
    expect(on(from).side).toBeLessThan(-40);
    expect(on(to).side).toBeGreaterThan(35);
    for (let n = from; n <= to; n++) expect(on(n).out, `frame ${n}`).toBeGreaterThan(2.6);
    expect(on(LIMB_BLOWS.hand.back - 2).out).toBeLessThan(1.5);
  });
});
