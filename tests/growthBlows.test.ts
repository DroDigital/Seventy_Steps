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
import { SIX } from '../src/render/growthSix';
import { growthOn } from '../src/render/growthViews';
import { shadowsOf } from '../src/render/growthShadows';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import type { Growth } from '../src/render/playerGrowth';
import { createGame, stepGame } from '../src/systems/game';
import { limbActs } from '../src/systems/limbs';
import { setLock } from '../src/systems/lockOn';
import { setStage } from '../src/systems/outsideLever';
import { createOverworld } from '../src/systems/overworld';
import { press } from './helpers';

const fileOf = (url: string): string => `public/${url.replace(/^.*?(people|creatures)\//, '$1/').replace(/\?.*$/, '')}`;
let limbsModel: CreatureModel;
beforeAll(async () => {
  limbsModel = parseModel(Uint8Array.from(readFileSync('public/creatures/models/worn/outsideness.s7m')).buffer);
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
  for (let i = 0; i < (at === 3 ? 320 : 200); i++) step(); // (the first of them takes its time to come: render/growthComing.ts)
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

interface Spot { at: number; side: number; out: number; high: number }
type Stood = Pick<Awaited<ReturnType<typeof scene>>, 'g' | 'growth' | 'step'>;
/** The way the end of limb `k` goes through the blow it is at. */
function follow({ g, growth, step }: Stood, k: number, begin?: InputFrame): { moved: number; track: Spot[] } {
  const was = tip(growth, k);
  const track: Spot[] = [];
  let moved = 0;
  if (begin) step(begin);
  for (let i = 0; i < 140; i++) {
    step();
    const x = limbActs(g)[0];
    if (!x) break;
    if (x.at < STILL) moved = Math.max(moved, tip(growth, k).distanceTo(was));
    track.push({ at: x.at, ...seen(g, tip(growth, k)) });
  }
  return { moved, track };
}
const show = (track: readonly Spot[]): void => {
  if (process.env.SHOW) console.log(track.filter((t, i) => t.at % 2 === 0 && track.findIndex((q) => q.at === t.at) === i).map((t) => `${t.at}: ${t.side.toFixed(0)} ${t.out.toFixed(2)} ${t.high.toFixed(2)}`).join(' | '));
};

describe('the limbs on him, as they strike (render/growthBlows.ts)', () => {
  const on = (track: readonly Spot[], at: number): Spot => track.find((t) => t.at === at)!;

  it('keeps still for a tenth of a second, goes across before him on the frames it lands on, and comes home after him', async () => {
    const { g, growth, step, foe } = await scene(4, 2.8);
    setLock(g, foe);
    const { moved, track } = follow({ g, growth, step }, 0, press('limb'));
    const [from, to] = LIMB_BLOWS.hand.lands[0]!;
    show(track);
    expect(moved, 'metres its end goes while it is to be still').toBeLessThan(0.3);
    expect(on(track, from).side).toBeLessThan(-35);
    expect(on(track, to).side).toBeGreaterThan(35);
    for (let n = from; n <= to; n++) expect(on(track, n).out, `frame ${n}`).toBeGreaterThan(2.9);
    expect(on(track, LIMB_BLOWS.hand.back - 2).out).toBeLessThan(1.5);
  });

  it('strikes by itself what his blow has struck, on its frame', async () => {
    const { g, growth, step, foe } = await scene(3, 2.2);
    setLock(g, foe);
    step(press('heavy'));
    for (let i = 0; i < 60 && !limbActs(g).length; i++) step();
    const c = g.ecs.c;
    const [from, to] = LIMB_BLOWS.own.lands[0]!;
    let near = Infinity;
    for (let i = 0; i < 60 && limbActs(g).length; i++) {
      step();
      const { at } = limbActs(g)[0] ?? { at: 0 };
      if (at < from || at > to) continue;
      const [end, body] = [tip(growth, 0), c.transform.get(foe)!.pos];
      near = Math.min(near, Math.hypot(end.x - body.x, end.z - body.z) - c.body.get(foe)!.radius);
      if (process.env.SHOW) console.log(at, seen(g, end), seen(g, new THREE.Vector3(body.x, body.y, body.z)));
    }
    expect(near, 'metres between its end and the body it strikes').toBeLessThan(0.3);
  });

  it('beckons as a finger does: out, and in, and out, and in', async () => {
    const { g, growth, step, foe } = await scene(4, 9);
    setLock(g, foe);
    const { track } = follow({ g, growth, step }, 0, press('limb'));
    show(track);
    const at = LIMB_BLOWS.beckon.lands[0]![0];
    for (const [out, drawn] of [[at, at + 7], [at + 13, at + 20]]) expect(on(track, out).out - on(track, drawn).out).toBeGreaterThan(0.3);
  });

  it('brings all of them down about him on each stroke of the rhythm, and each somewhere else', async () => {
    const { g, growth, step } = await scene(5, 9);
    step(press('limb'));
    const held = press('limb');
    held.pressed.limb = false;
    for (let i = 0; i < 60 && !limbActs(g).length; i++) step(held);
    const tracks = SIX.map((): Spot[] => []);
    for (let i = 0; i < 130 && limbActs(g).length; i++) {
      step();
      SIX.forEach((_, k) => tracks[k]!.push({ at: limbActs(g)[0]?.at ?? 999, ...seen(g, tip(growth, k)) }));
    }
    tracks.forEach((t, k) => console.log(k, [26, 30, 34, 36, 38, 46, 50, 54, 56, 66, 74, 76, 90, 110].map((n) => `${n}: ${on(t, n).side.toFixed(0)} ${on(t, n).out.toFixed(1)} ${on(t, n).high.toFixed(1)}`).join(' | ')));
    for (const [from, to] of LIMB_BLOWS.rhythm.lands) {
      const down = tracks.filter((t) => t.some((q) => q.at >= from && q.at <= to && q.out > 2.4 && q.high < 0.9));
      expect(down.length, `on the ground at ${from}`).toBeGreaterThanOrEqual(5);
    }
  });

  it('brings others up out of the ground about a great one, over its head, and down on it on the frame they land', async () => {
    const { g, growth, step, foe } = await scene(5, 8, 'shoggoth');
    void growth;
    const scratch = new THREE.Scene();
    const shadows = shadowsOf(scratch, g, limbsModel);
    setLock(g, foe);
    step(press('limb'));
    let [top, near, under] = [0, Infinity, Infinity];
    const { height, radius } = g.ecs.c.body.get(foe)!;
    for (let i = 0; i < 150; i++) {
      step();
      shadows.follow(1 / 60, 0);
      const x = limbActs(g).find((q) => q.kind === 'shadows');
      const end = shadows.tip(0, new THREE.Vector3());
      const body = g.ecs.c.transform.get(foe)!.pos;
      if (!end || !x) continue;
      if (x.at < 12) under = Math.min(under, end.y - body.y);
      if (x.at < LIMB_BLOWS.shadows.lands[0]![0] - 4) top = Math.max(top, end.y - body.y);
      if (x.at === LIMB_BLOWS.shadows.lands[0]![0]) near = Math.hypot(end.x - body.x, end.z - body.z);
      if (process.env.SHOW && i % 3 === 0) console.log(x.at, (end.y - body.y).toFixed(2), Math.hypot(end.x - body.x, end.z - body.z).toFixed(2));
    }
    expect(under, 'it comes up out of the ground').toBeLessThan(0.5);
    expect(top, 'over its head').toBeGreaterThan(Math.min(7, height));
    expect(near, 'onto it').toBeLessThan(radius);
    expect(shadows.tip(0, new THREE.Vector3()), 'and is gone again').toBeNull();
  });
});
