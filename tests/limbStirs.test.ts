import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { emptyInput, type InputFrame } from '../src/core/input';
import type { Stage } from '../src/data/asks/types';
import { STILL, STIR_DEFS, type StirKind } from '../src/data/limbStirs';
import { SIM } from '../src/data/tuning';
import { createActorViews } from '../src/render/actorViews';
import { loadFigureModels } from '../src/render/figureModels';
import { growthOn } from '../src/render/growthViews';
import { createGame, stepGame } from '../src/systems/game';
import { stir, stirNow } from '../src/systems/limbs';
import { setStage } from '../src/systems/outsideLever';
import { createOverworld } from '../src/systems/overworld';

const fileOf = (url: string): string => `public/${url.replace(/^.*?(people|creatures)\//, '$1/').replace(/\?.*$/, '')}`;
beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(fileOf(String(url)))).buffer));
  await loadFigureModels(['investigator']);
});

/** Him in the game at a stage of the way, posed and drawn as the game does it, a foe 1.7 m to his left that does nothing. */
async function scene(at: Stage) {
  const g = createGame({ bare: true, creature: 'deep_one', luck: false } as Parameters<typeof createGame>[0]);
  const c = g.ecs.c;
  const me = g.player.id;
  const foe = [...c.dread].find(([, d]) => d.id === 'deep_one')![0];
  for (const e of [...c.combatant.keys()]) if (e !== me && e !== foe) g.ecs.despawn(e);
  g.overworld = createOverworld('arkham');
  setStage(g, at);
  const put = (e: Entity, x: number, z: number, yaw: number): void => {
    const t = c.transform.get(e)!;
    Object.assign(t.pos, { x, z });
    Object.assign(t.prev, { x, z });
    t.yaw = t.prevYaw = yaw;
  };
  put(me, 0, 0, 0);
  put(foe, 1.7, 0.1, -Math.PI / 2);
  Object.assign(c.brain.get(foe)!, { cooldown: 1e9, speed: 0 });
  c.health.get(foe)!.hp = c.health.get(foe)!.max = 4000;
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
  for (let i = 0; i < (at === 3 ? 320 : 220); i++) step(); // (the first of them takes its time to come: render/growthComing.ts)
  const f = [...views.figures()].find(([id]) => id === me)![1];
  return { g, me, foe, f, growth: growthOn(g)!, step };
}
type Stood = Awaited<ReturnType<typeof scene>>;

/** What each of them is at, for a man who stands at the middle of the world and looks north (+z), his left at +x. */
const about = (s: Stood): Record<StirKind, Parameters<typeof stir>[2]> => ({
  strike: { target: s.foe }, snuff: {}, topple: { spot: { x: 1.0, y: 0.35, z: 0.3 } }, knock: { spot: { x: 0.85, y: 1.25, z: 0 }, way: { x: -1, z: 0 } }, fetch: { target: s.me, spot: { x: 1.3, y: 0.02, z: 0.7 } },
  warn: { target: s.foe }, feel: { spot: { x: 0.85, y: 1.25, z: 0 }, way: { x: -1, z: 0 } }, point: {}, close: { spot: { x: 1.1, y: 0, z: 0.6 } }, hide: {}, fidget: {},
});
/** Where its end is to be on the frame on which the thing is done, where that is one place. */
const SPOTS: Partial<Record<StirKind, (s: Stood) => THREE.Vector3>> = {
  strike: ({ g, foe }) => { // where the wound is drawn (render/models/modelBlows.ts `slap`): the near side of it, at the height of its breast
    const [{ pos }, body] = [g.ecs.c.transform.get(foe)!, g.ecs.c.body.get(foe)!];
    return new THREE.Vector3(pos.x - body.radius * 0.8, pos.y + Math.min(1.45, body.aimHeight), pos.z);
  },
  snuff: (s) => s.f.lantern!.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.1, 0)),
  topple: () => new THREE.Vector3(1.0, 0.35, 0.3), knock: () => new THREE.Vector3(0.83, 1.25, 0), fetch: () => new THREE.Vector3(1.3, 0.07, 0.7),
};

const BONES = ['head', 'torso', 'armL', 'elbowL', 'handL', 'armR', 'elbowR', 'handR', 'legL', 'kneeL', 'footL', 'legR', 'kneeR', 'footR', 'lantern'] as const;
/** The whole of a stir, frame by frame: the ends, how long each is from its opening to its end, and his bones. */
async function follow(kind: StirKind, at: Stage) {
  const s = await scene(at);
  const tip = (k = 0): THREE.Vector3 => s.growth.tip(k, new THREE.Vector3());
  const was = tip();
  stir(s.g, kind, about(s)[kind]).errs = false;
  const row: { at: number; tip: THREE.Vector3; long: number; head: THREE.Quaternion }[] = [];
  const drawn: unknown[] = [];
  let begun = 0;
  for (let i = 0; i < STIR_DEFS[kind].frames + 30; i++) {
    s.step();
    const x = stirNow(s.g);
    const { joints, hidden } = s.growth.lie(0);
    let long = 0;
    for (let n = hidden * 3; n + 5 < joints.length; n += 3) long += Math.hypot(joints[n + 3]! - joints[n]!, joints[n + 4]! - joints[n + 1]!, joints[n + 5]! - joints[n + 2]!);
    if (x && x.at < STILL) begun = Math.max(begun, tip().distanceTo(was));
    if (x) row.push({ at: x.at, tip: tip(), long, head: s.f.head.quaternion.clone() });
    if (process.env.DRAW && i % 4 === 0) {
      const limbs = [0, 1, 2, 3, 4, 5].filter((k) => s.growth.shows[k]!.on).map((k) => { const l = s.growth.lie(k); return [...l.joints].slice(l.hidden * 3).map((v) => +v.toFixed(3)); });
      drawn.push({ at: x?.at ?? -1, bones: Object.fromEntries(BONES.map((b) => [b, (s.f as unknown as Record<string, THREE.Object3D>)[b]!.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(3))])), limbs });
    }
  }
  if (process.env.DRAW) writeFileSync(`${process.env.DRAW}/${kind}_${at}.json`, JSON.stringify(drawn));
  const spot = SPOTS[kind]?.(s);
  const done = row.find((r) => r.at === STIR_DEFS[kind].does)!;
  const long = Math.min(...row.filter((r) => r.at > STILL).map((r) => r.long));
  const quick = Math.max(...row.slice(1).map((r, n) => r.tip.distanceTo(row[n]!.tip)));
  if (process.env.SHOW) console.log(kind, at, 'begun', begun.toFixed(3), 'misses by', spot ? done.tip.distanceTo(spot).toFixed(3) : '-', 'shortest', long.toFixed(2), 'of', row[0]!.long.toFixed(2), 'quickest', quick.toFixed(3));
  return { ...s, row, begun, done, long, quick, spot };
}

describe('the limbs on him as they stir (render/limbStirs.ts)', () => {
  it.each(Object.keys(STIR_DEFS) as StirKind[])('%s: still at first, whole all the way, and there on the frame on which it is done', async (kind) => {
    const r = await follow(kind, Math.max(4, STIR_DEFS[kind].from) as Stage);
    expect(r.begun, 'for a tenth of a second nothing of it moves').toBeLessThan(0.05);
    if (r.spot) expect(r.done.tip.distanceTo(r.spot), 'it is where the thing is').toBeLessThan(kind === 'strike' ? 0.2 : 0.14);
    if (kind !== 'hide') expect(r.long, 'it is a limb, and never a stump').toBeGreaterThan(0.45);
    else expect(r.long, 'it is up his sleeve, and nobody sees it').toBeLessThan(0.12);
    expect(r.quick, 'it goes, and does not leap').toBeLessThan(kind === 'strike' ? 0.5 : 0.25);
    const last = r.row.at(-1)!;
    expect(last.tip.distanceTo(r.row[0]!.tip), 'it hangs again about where it hung').toBeLessThan(0.45);
  }, 120000);
});
