/**
 * A walk into a gate that does not lead through it (systems/gateWalk.ts, ui/journeys.ts and ui/veil.ts together, the water and the sight of the world written down): whoever dies on the way wakes at their sign,
 * and whoever a horror takes hold of is back before the gate, in the fight; neither is shown the far land come, nor walking on into it (2026-12-30: both were, for the veil went on as the gate's).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyInput } from '../src/core/input';
import { LANDS, type Walks } from '../src/render/deep/walker';
import type { Stand } from '../src/render/passage';
import type { JourneyEar } from '../src/render/audio/journeyAudio';
import type { GateSeen, Sight } from '../src/render/sight';
import { setArena } from '../src/systems/bossFight';
import { gatePlace } from '../src/systems/checkpoints';
import type { Entity } from '../src/core/ecs';
import type { Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame, stepGame } from '../src/systems/game';
import { aboutGate, GATE_WALK } from '../src/systems/gateWalk';
import type { Deep } from '../src/ui/deep';
import { createJourneys, UNMADE_MS } from '../src/ui/journeys';
import { createVeil } from '../src/ui/veil';
import type { VeilWords } from '../src/ui/veilWords';
import { goTo, record } from './worldHelpers';

let clock = 0;
beforeEach(() => {
  clock = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
});
afterEach(() => vi.restoreAllMocks());

const GATE = gatePlace('hub_australia')!;
const BEYOND = { at: [0, 2, 2.8], turn: Math.PI, tilt: 0, roll: 0, focal: 0.77 } as const;

/** One who has just stepped into the gate; and all that is seen and heard of it, a frame of the screen to each step of the world. */
function entered() {
  const g = createWorldGame();
  Object.assign(g.player.levels, { vigour: 15, might: 14 }); // (the gate has nothing to warn them of)
  const told: string[] = [];
  const at = (): string => ((clock - 1000) / 1000).toFixed(2);
  let awake = false;
  const deep = new Proxy({ get awake() { return awake; }, again: () => Promise.resolve() } as Record<string, unknown>, {
    get: (own, name: string) => own[name] ?? ((...a: unknown[]): void => {
      if (name === 'begin' || name === 'turns') awake = true;
      if (name === 'rest') awake = false;
      if (name === 'mouth' && a[0] === BEYOND) told.push('the far land');
      else if (name === 'begin' || name === 'turns') told.push(`${name} ${(a[0] as { way: string }).way}`);
      else if (['shut', 'back', 'lift', 'rest', 'given'].includes(name)) told.push(name);
    }),
  });
  const words = new Proxy({} as Record<string, unknown>, { get: (_, name: string) => (...a: unknown[]): void => void ((name === 'say' || name === 'come') && told.push(`${name} ${a.filter((x) => x !== undefined).join(' · ')} @${at()}`)) });
  const seen: GateSeen = {
    heart: { x: GATE.x, y: GATE.y + 2, z: GATE.z }, faces: { x: 0, z: 1 }, eye: () => ({ at: [0, 2, 5], turn: 0, tilt: 0, roll: 0, focal: 0.77 }), beyond: () => BEYOND, pane: () => null,
    walks: () => (g.player.gatePass ? ({ at: [0, 0, 1] } as unknown as Walks) : null), lit: { sky: [0, 0, 1], lamp: [1, 1, 0], mist: [0, 1, 0], edge: [0.4, 0, 0.7] },
    opening: { corners: [] } as unknown as GateSeen['opening'], land: Promise.resolve(null),
  };
  const sight: Sight = { passage: { stand: null as Stand | null }, seen: () => ({ x: 0.4, y: 0.8, metre: 0.06 }), flame: () => ({ ...pos() }), who: () => ({ ...pos(), around: 0.6, tall: 1.8 }), roofed: () => false, stress: () => 0, gate: () => seen };
  const veil = createVeil(() => deep as unknown as Deep, words as unknown as VeilWords);
  const ear = new Proxy({} as Record<string, unknown>, { get: (_, name: string) => (...a: unknown[]): void => void (['closes', 'turns', 'opens', 'whole'].includes(name) && told.push(name === 'turns' || name === 'whole' ? `hears ${name}` : `hears ${name} ${String(a[0])}`)) });
  veil.sees(sight);
  veil.hears(ear as unknown as JourneyEar);
  const j = createJourneys(g, veil);
  const pos = () => g.ecs.c.transform.get(g.player.id)!.pos;
  let landed = 0; // frames on which the world waited for one who comes through
  /** A frame: a step of the world, unless it stands still, and what is seen after it. */
  const frame = async (held = emptyInput()): Promise<void> => {
    clock += 1000 / 60;
    const f = j.before(held);
    if (f && !g.cutscene) stepGame(g, f); // (as main.ts has it: no step is made while the scene of a horror's coming plays)
    j.update(0);
    if (veil.landing) landed++;
    veil.frame(clock);
    await Promise.resolve();
  };
  const until = async (done: () => boolean, each?: () => void, held?: ReturnType<typeof emptyInput>): Promise<void> => {
    for (let i = 0; i < 1200 && !done(); i++) {
      await frame(held);
      each?.();
    }
    expect(done()).toBe(true);
  };
  /** Until so many frames of the walk are behind them. */
  const walks = (frames: number): Promise<void> => until(() => g.player.gatePass!.frame >= frames);
  const go = async (): Promise<void> => {
    goTo(g, GATE.arrive.x, GATE.arrive.z);
    stepGame(g, emptyInput());
    await until(() => !!g.player.gatePass, () => {
      const p = pos();
      g.camera.yaw = g.camera.prevYaw = Math.atan2(GATE.x - p.x, GATE.z - p.z);
    }, { ...emptyInput(), moveY: 1 });
  };
  return { g, j, veil, told, pos, go, walks, frame, until, stand: () => sight.passage.stand, landed: () => landed };
}
/** They bleed to death there. */
const dies = (g: Game): void => {
  const id = g.player.id;
  g.ecs.c.health.get(id)!.hp = 0;
  Object.assign(g.ecs.c.actor.get(id)!, { move: 'death', frame: 0 });
  g.events.emit('Died', { entity: id, killer: null, at: { ...g.ecs.c.transform.get(id)!.pos } });
};
/** A horror takes hold of them, and stands where it is. */
const takesHold = (g: Game, met = true): Entity => {
  const boss = spawnCreature(g, 'keziah_mason', { x: GATE.x + 26, z: GATE.z, yaw: 0 })!;
  g.ecs.c.fight.get(boss)!.engaged = met; // (else its fight begins now, and says so)
  Object.assign(g.ecs.c.brain.get(boss)!, { state: 'engage', target: g.player.id, cooldown: 1e9 });
  g.ecs.c.body.get(boss)!.fixed = true;
  setArena(g, boss, { x: GATE.x, z: GATE.z, radius: 40 });
  return boss;
};

describe('one who walks into a gate', () => {
  it('comes through, where nothing befalls them: the far land is shown, and the world waits for them to come to their place', async () => {
    const s = entered();
    await s.go();
    await s.until(() => !s.veil.active);
    expect(s.told).toContain('the far land');
    expect(s.told).toContain('hears opens gate');
    expect(s.landed() / 60).toBeCloseTo(LANDS, 1);
    expect(aboutGate(GATE, s.pos()).ahead).not.toBeLessThan(-400); // (elsewhere altogether)
  });

  it.each([4, 40, 80, 92, 100])('and dies %i frames into the walk is not shown to come through: this side goes into the dark, UNMADE has it to itself, and they wake at their sign as after any death', async (frames) => {
    const s = entered();
    const risen = record(s.g, 'Respawned');
    await s.go();
    await s.walks(frames);
    const [died, before] = [clock, s.told.length];
    dies(s.g);
    await s.until(() => risen.length > 0);
    await s.until(() => !s.veil.active);
    const after = s.told.slice(before);
    expect(after).not.toContain('the far land');
    expect(after).not.toContain('hears turns'); // (nothing draws back: they are not to be seen lying there, and then not)
    expect(after.filter((x) => x.startsWith('hears opens'))).toEqual(['hears opens death']);
    expect(after).toContain('turns death'); // the water shows neither the gate nor whoever walks on in it
    expect(s.landed()).toBe(0);
    const said = after.filter((x) => /^say \S/.test(x));
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/^say MISKATONIC QUAD/);
    const named = s.told.filter((x) => x.startsWith('come')).map((x) => x.split('@').map((y) => Number(y.replace(/[^\d.]/g, '')))); // (told to come so many seconds later; and when that was)
    const last = named.at(-1);
    if (last) expect(last[0]! + last[1]! - (died - 1000) / 1000).toBeGreaterThan(UNMADE_MS / 1000);
  });

  it.each([4, 40, 80, 92, 100])('and is taken hold of by a horror %i frames into the walk is out before the gate again, without a leap, and the world comes back as it went', async (frames) => {
    const s = entered();
    await s.go();
    const [moved, notices] = [record(s.g, 'Travelled'), record(s.g, 'Notice')];
    const side = Math.sign(aboutGate(GATE, s.g.player.gatePass!.from).ahead);
    await s.walks(frames);
    const before = s.told.length;
    takesHold(s.g);
    let [most, was] = [0, { ...s.pos() }];
    const goes = (): void => {
      const p = s.pos();
      most = Math.max(most, Math.hypot(p.x - was.x, p.z - was.z), Math.abs(p.y - was.y));
      was = { ...p };
      const stand = s.stand();
      if (stand) expect(stand.go).toBe(1); // (it is this side that comes back, and no other place)
    };
    const from = clock;
    await s.until(() => !s.veil.active && !s.g.player.gatePass, goes);
    expect((clock - from) / 1000).toBeLessThan(1.3);
    expect(most).toBeLessThan(0.16);
    const { ahead, across } = aboutGate(GATE, s.pos());
    expect(ahead * side).toBeGreaterThan(GATE_WALK.touch); // at its veil, on the side they came from...
    expect(ahead * side).toBeLessThan(GATE_WALK.touch + 0.2);
    expect(Math.abs(across)).toBeLessThan(GATE_WALK.opening);
    const after = s.told.slice(before);
    expect(after).not.toContain('the far land');
    expect(after.some((x) => x.startsWith('hears opens'))).toBe(false);
    expect(after).toContain('hears turns');
    expect([s.landed(), moved.length, s.j.busy]).toEqual([0, 0, false]);
    expect(notices.map((n) => n.text)).toEqual(['The gate will not open while a horror holds you']);
    for (let i = 0; i < 60; i++) await s.frame({ ...emptyInput(), moveY: 1 }); // ...and it is shut to them still
    expect(aboutGate(GATE, s.pos()).ahead * side).toBeGreaterThan(GATE_WALK.touch);
    expect(moved).toHaveLength(0);
  });

  it.each([4, 40, 80, 92, 100])('and by one that they meet for the first time, %i frames into the walk: the scene of its coming is seen, and not played behind the veil; and they stand before the gate as it ends', async (frames) => {
    const s = entered();
    await s.go();
    const [moved, engaged] = [record(s.g, 'Travelled'), record(s.g, 'BossEngaged')];
    s.g.events.on('BossEngaged', () => void (s.g.cutscene = true)); // (as render/cinemaDirector.ts and cinema.ts have it)
    const side = Math.sign(aboutGate(GATE, s.g.player.gatePass!.from).ahead);
    await s.walks(frames);
    const before = s.told.length;
    takesHold(s.g, false);
    await s.until(() => engaged.length > 0);
    const from = clock;
    await s.until(() => !s.veil.active);
    expect((clock - from) / 1000).toBeLessThan(1);
    expect([s.g.cutscene, s.g.player.gatePass, s.j.busy, moved.length]).toEqual([true, null, false, 0]);
    const out = aboutGate(GATE, s.pos()).ahead * side;
    expect(out).toBeGreaterThan(GATE_WALK.touch);
    expect(out).toBeLessThan(GATE_WALK.touch + 0.2);
    const after = s.told.slice(before);
    expect(after).not.toContain('the far land');
    expect(after).toContain('hears turns');
    s.g.cutscene = false;
    for (let i = 0; i < 30; i++) await s.frame();
    expect(aboutGate(GATE, s.pos()).ahead * side).toBeGreaterThan(GATE_WALK.touch);
  });
});
