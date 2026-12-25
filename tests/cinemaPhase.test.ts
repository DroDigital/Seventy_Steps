/**
 * The scenes of a change of phase (2026-12-25; data/cutscenesPhase*.ts, render/cinemaDirector.ts): every horror that fights from a script has
 * one for each phase after its first and no two are alike; each lasts as long as the change it shows, which the investigator does not stand
 * in front of; it cannot be skipped until it has been seen through; and the fight waits for it.
 */

import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyInput } from '../src/core/input';
import type { Scene } from '../src/data/cutscenes';
import { phaseScene } from '../src/data/cutscenesPhase';
import { DEEP_CHANGES } from '../src/data/cutscenesPhaseDeep';
import { EARTH_CHANGES } from '../src/data/cutscenesPhaseEarth';
import { assetsOf } from '../src/data/modelAssets';
import { clipStage } from '../src/data/modelStages';
import { ENTITIES, variantOf } from '../src/data/registry';
import { SAMPLE_SETS } from '../src/data/samples';
import { STINGERS } from '../src/data/sounds';
import { BOSS, SIM } from '../src/data/tuning';
import { createCinema } from '../src/render/cinema';
import { createDirector } from '../src/render/cinemaDirector';
import { frameOf, sceneLength, shotAt, type Anchor } from '../src/render/cinemaPlan';
import { parseModel } from '../src/render/models/modelFormat';
import { startMove } from '../src/systems/actions';
import { strike, type Blow } from '../src/systems/combat';
import { toCombatant } from '../src/systems/creatures';
import { stepGame } from '../src/systems/game';
import type { CinemaUi } from '../src/ui/cinemaUi';
import { bossGame, calm, engage, type BossGame } from './bossHelpers';

const BOSSES = ENTITIES.map((d) => (d.bossVariant?.bossScript ? variantOf(d, 'boss')! : d)).filter((d) => d.bossScript); // (the Shoggoth and the Polyp have theirs as bosses only)
const CHANGES = BOSSES.flatMap((d) => d.bossScript!.phases.slice(1).map((phase, i) => ({ def: d, k: i + 1, phase, scene: phaseScene(d.id, i + 1)! })));
const name = (id: string, k: number): string => `${id}@${k}`;

const clipsOf = (asset: string) => {
  const b = readFileSync(`public/creatures/models/${asset}.s7m`);
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).clips;
};

describe('the scenes of a change of phase', () => {
  it('are one for every phase after the first of every horror with a script, and for nothing else', () => {
    expect(CHANGES.length).toBeGreaterThan(55);
    for (const { def, k, scene } of CHANGES) {
      expect(scene, name(def.id, k)).toBeDefined();
      expect(scene.id).toBe(`phase:${def.id}:${k}`);
      expect(scene.firm, 'the director says which are firm').toBeUndefined();
    }
    const all = { ...EARTH_CHANGES, ...DEEP_CHANGES };
    expect(Object.keys(all).length).toBe(Object.keys(EARTH_CHANGES).length + Object.keys(DEEP_CHANGES).length);
    for (const [id, scenes] of Object.entries(all)) expect(scenes.length, id).toBe((BOSSES.find((d) => d.id === id)?.bossScript?.phases.length ?? 1) - 1);
    expect(phaseScene('cthulhu', 0)).toBeUndefined();
    expect(phaseScene('deep_one', 1)).toBeUndefined();
  });

  it('are each their own: no two are looked at alike, and no two say the same', () => {
    expect(new Set(CHANGES.map(({ scene }) => JSON.stringify(scene.shots))).size).toBe(CHANGES.length);
    const words = CHANGES.map(({ scene }) => scene.beats.flatMap((b) => b.caption ?? []));
    for (const [i, w] of words.entries()) expect(w.length, name(CHANGES[i].def.id, CHANGES[i].k)).toBeGreaterThan(0);
    expect(new Set(words.flat()).size).toBe(words.flat().length);
  });

  it('let the world run at its own pace, last as long as the change they show, and no longer than they need', () => {
    for (const { def, k, phase, scene } of CHANGES) {
      const who = name(def.id, k);
      expect([scene.sim, scene.slow], who).toEqual(['slow', 1]);
      const acts = assetsOf(def).flatMap((a) => [...clipsOf(a).values()]).filter((c) => /^phase(@|$)/.test(c.name) && clipStage(c.name) <= k);
      const last = Math.max(...acts.map((c) => clipStage(c.name))); // (the phase's own act, or the one it shares with the phase before)
      const opening = phase.opening ?? def.eldritchVariant?.bossScript?.phases[k]?.opening; // (Nyarlathotep's last body fights from a script of its own)
      const frames = opening?.frames ?? Math.max(0, ...acts.filter((c) => clipStage(c.name) === last).map((c) => c.frames));
      expect(frames, `${who}: its change is an act of its model's`).toBeGreaterThan(60);
      const len = sceneLength(scene);
      expect(len, who).toBeGreaterThan(frames / SIM.hz + 0.3);
      expect(len, who).toBeGreaterThan(2.7);
      expect(len, who).toBeLessThan(frames / SIM.hz + 2.1);
    }
  });

  it('are made of beats that fall inside them, of sounds there are, and let the screen go clear again', () => {
    for (const { def, k, scene } of CHANGES) {
      const [who, len] = [name(def.id, k), sceneLength(scene)];
      for (const s of scene.shots) expect(s.dur, who).toBeGreaterThan(0.4);
      for (const b of scene.beats) {
        expect(b.at, who).toBeGreaterThanOrEqual(0);
        expect(b.at, who).toBeLessThan(len);
        if (b.caption) expect(b.caption.length, who).toBeLessThan(64);
        if (b.caption) expect(len - b.at, `${who}: its words are up while it plays`).toBeGreaterThan(1);
        if (b.set) expect(SAMPLE_SETS, `${who} ${b.set}`).toHaveProperty(b.set);
        if (b.sound) expect(STINGERS, `${who} ${b.sound}`).toHaveProperty(b.sound);
        expect(b.does, `${who}: the change is the fight's own act`).toBeUndefined();
      }
      const fades = scene.beats.filter((b) => b.fade).sort((a, b) => a.at - b.at);
      if (fades.length) expect(fades[fades.length - 1].fade, who).toBe('clear');
    }
  });

  it('look past the investigator, who stands before the horror as the blow that brought it on was struck', () => {
    const HALF = 0.38; // half a man's breadth, and a little
    for (const { def, k, scene } of CHANGES) {
      const { radius, height } = toCombatant(def);
      const horror: Anchor = { x: 0, y: 0, z: 0, yaw: 0, height };
      for (const gap of [1.1, 2, 3.5, 6]) {
        const me: Anchor = { x: 0, y: 0, z: radius + gap, yaw: Math.PI, height: 1.8 };
        for (let t = 0; t < sceneLength(scene); t += 0.1) {
          const { shot, u } = shotAt(scene, t);
          const aimed = shot.aim === 'other' ? shot.on === 'player' : shot.on === 'target';
          const f = frameOf(shot, u, shot.on === 'target' ? horror : me, shot.on === 'target' ? me : horror, t);
          for (const n of [f.pos.x, f.pos.y, f.pos.z, f.look.x, f.look.y, f.look.z, f.fov, f.roll]) expect(Number.isFinite(n)).toBe(true);
          expect(f.fov).toBeGreaterThan(25);
          expect(f.fov).toBeLessThan(110);
          if (!aimed) continue;
          for (let s = 0; s <= 1; s += 0.02) { // along the line of sight, whether it goes through him
            const at = { x: f.pos.x + (f.look.x - f.pos.x) * s, y: f.pos.y + (f.look.y - f.pos.y) * s, z: f.pos.z + (f.look.z - f.pos.z) * s };
            const through = Math.hypot(at.x - me.x, at.z - me.z) < HALF && at.y < me.y + me.height && at.y > me.y;
            expect(through, `${name(def.id, k)} at ${t.toFixed(1)} s, ${gap} m off`).toBe(false);
          }
        }
      }
    }
  });
});

const BLOW: Blow = { damage: 40, poise: 5, guard: 0, hitstop: 0, parryable: false, interrupts: false };
const DT = 1 / SIM.hz;

/** A fight in the arena with the cinema and its director over it, stepped as main.ts steps them. */
function shown(id: string, variant?: 'boss') {
  const b: BossGame = bossGame(id, variant);
  const ui = { bars: vi.fn(), fade: vi.fn(), caption: vi.fn(), title: vi.fn(), hint: vi.fn(), clear: vi.fn(), wipe: vi.fn() } satisfies CinemaUi;
  const cinema = createCinema(b.g, ui, { stinger: vi.fn(), sample: vi.fn() } as never, { spawn: vi.fn() } as never, { enabled: () => true });
  createDirector(b.g, cinema, vi.fn());
  const run = async (seconds: number): Promise<void> => {
    for (let i = 0; i < seconds * SIM.hz; i++) if (cinema.step(DT)) stepGame(b.g, emptyInput());
    await Promise.resolve();
  };
  /** Out of whatever scene is on. */
  const past = async (): Promise<void> => {
    for (let i = 0; i < 40 && cinema.active; i++) {
      cinema.skip();
      await run(0.5);
    }
    expect(cinema.active).toBe(false);
  };
  const health = b.g.ecs.c.health.get(b.boss)!;
  const wound = (share: number): void => void (health.hp = Math.round(health.max * share));
  return { ...b, ui, cinema, run, past, health, wound };
}

beforeEach(() => {
  vi.stubGlobal('addEventListener', vi.fn());
  vi.stubGlobal('document', { addEventListener: vi.fn() });
});
afterEach(() => vi.unstubAllGlobals());

describe('a change of phase, shown', () => {
  it('cannot be skipped the first time, and says nothing of skipping; the next time it can', async () => {
    const s = shown('wilbur_whateley');
    engage(s);
    await s.past();
    calm(s);
    s.ui.hint.mockClear();
    s.wound(0.35);
    await s.run(DT);
    expect(s.cinema.sceneId).toBe('phase:wilbur_whateley:1');
    const length = sceneLength(phaseScene('wilbur_whateley', 1)!);
    for (let t = 0; t < length - 0.2; t += 0.25) {
      s.cinema.skip();
      await s.run(0.25);
      if (t < length - 0.5) expect(s.cinema.active, `at ${t}`).toBe(true);
    }
    await s.run(0.5);
    expect(s.cinema.active).toBe(false);
    expect(s.ui.hint).not.toHaveBeenCalledWith(true);

    s.g.events.emit('Respawned', {} as never); // killed, and back to it
    s.wound(1);
    engage(s);
    calm(s);
    await s.run(0.2);
    expect(s.cinema.active, 'its arrival is not shown twice').toBe(false);
    s.wound(0.35);
    await s.run(1.5);
    expect(s.cinema.sceneId, 'its change is shown again').toBe('phase:wilbur_whateley:1');
    expect(s.ui.hint).toHaveBeenCalledWith(true);
    s.cinema.skip();
    await s.run(0.6);
    expect(s.cinema.active).toBe(false);
  });

  it('is kept in the save by its horror and its phase, once it has been seen through', async () => {
    const s = shown('hastur');
    const watched = new Set<string>(['hastur']);
    (s.g as { overworld: unknown }).overworld = { watched }; // only what the director reads of it
    const cinema = s.cinema;
    s.g.events.emit('BossPhase', { entity: s.boss, phase: 1 });
    expect(cinema.sceneId).toBe('phase:hastur:1');
    for (let i = 0; i < 60; i++) cinema.step(DT);
    await Promise.resolve();
    expect([...watched]).toEqual(['hastur']); // left now, it is met again as new
    while (cinema.active) cinema.step(DT);
    await Promise.resolve();
    await Promise.resolve();
    expect([...watched]).toEqual(['hastur', 'hastur@1']);
    s.fight.frames = 400;
    s.g.events.emit('BossPhase', { entity: s.boss, phase: 2 }); // another change is another scene, and not yet seen
    cinema.step(0.7);
    cinema.skip();
    for (let i = 0; i < 40; i++) cinema.step(DT);
    expect(cinema.sceneId).toBe('phase:hastur:2');
  });

  it('is not shown again for a fight taken up where its wounds left it', async () => {
    const s = shown('hypnos');
    engage(s);
    await s.past();
    calm(s);
    s.wound(0.4);
    await s.run(DT);
    await s.run(sceneLength(phaseScene('hypnos', 1)!) + 0.1);
    const me = s.g.ecs.c.health.get(s.g.player.id)!;
    me.hp = 0; // nothing left in its ring to hunt: it goes back to its place, with its wounds
    s.g.ecs.c.brain.get(s.boss)!.state = 'return';
    await s.run(DT);
    expect(s.fight.engaged).toBe(false);
    me.hp = me.max;
    engage(s);
    expect(s.fight.phase).toBe(1);
    expect(s.cinema.active).toBe(false);
  });

  it('comes twice, one after the other, where one blow took the horror past two of its phases', async () => {
    const s = shown('cthulhu');
    engage(s);
    await s.past();
    calm(s);
    s.wound(0.2);
    await s.run(DT);
    expect([s.cinema.sceneId, s.fight.phase]).toEqual(['phase:cthulhu:1', 1]);
    await s.run(sceneLength(phaseScene('cthulhu', 1)!) + 0.1);
    expect([s.cinema.sceneId, s.fight.phase]).toEqual(['phase:cthulhu:2', 2]);
    await s.run(sceneLength(phaseScene('cthulhu', 2)!) + 0.1);
    expect(s.cinema.active).toBe(false);
  });

  it('holds the fight: the horror takes no wound and begins no blow behind it, and gives a breath after it, not its whole rest again', async () => {
    const s = shown('rhan_tegoth');
    engage(s);
    await s.past();
    const actor = s.g.ecs.c.actor.get(s.boss)!;
    const brain = s.g.ecs.c.brain.get(s.boss)!;
    startMove(actor, Object.keys(actor.moves).find((m) => actor.moves[m].hit)!); // caught in a blow
    brain.cooldown = 0;
    s.wound(0.4);
    await s.run(DT);
    expect(s.cinema.sceneId).toBe('phase:rhan_tegoth:1');
    expect(actor.move, 'the blow is broken off').toBeNull();
    const hp = s.health.hp;
    expect(strike(s.g, s.g.player.id, s.boss, BLOW)).toBe('dodged');
    const length = sceneLength(phaseScene('rhan_tegoth', 1)!);
    for (let t = 0; t < length - 0.2; t += 0.2) {
      await s.run(0.2);
      expect(actor.move).toBeNull();
    }
    expect(s.health.hp).toBe(hp);
    while (s.cinema.active) await s.run(DT);
    expect(brain.cooldown).toBeGreaterThanOrEqual(BOSS.wake - 1);
    expect(brain.cooldown).toBeLessThan(BOSS.wake + 10);
    expect(strike(s.g, s.g.player.id, s.boss, BLOW)).not.toBe('dodged');
  });

  it('lets a new body come through its opening move, which the scene does not break off', async () => {
    for (const id of ['whisperer', 'high_priest', 'zkauba']) {
      const s = shown(id);
      engage(s);
      await s.past();
      calm(s);
      s.wound(0.45);
      await s.run(0.5);
      const opening = s.fight.script.phases[1].opening!;
      expect(s.cinema.sceneId).toBe(`phase:${id}:1`);
      expect(s.g.ecs.c.actor.get(s.boss)!.move, id).toBe(opening.move);
      const rest: Scene = phaseScene(id, 1)!;
      await s.run(sceneLength(rest) - 0.4);
      expect(s.g.ecs.c.actor.get(s.boss)!.move, `${id}: done before the scene is`).toBeNull();
    }
  });

  it('is shown of a horror that joins another\'s fight, and of one that is not there to be seen', async () => {
    for (const id of ['brown_jenkin', 'dunwich_horror']) {
      const s = shown(id);
      s.fight.frames = 100;
      s.g.events.emit('BossPhase', { entity: s.boss, phase: 1 });
      expect(s.cinema.sceneId, id).toBe(`phase:${id}:1`);
    }
  });

  it('is not shown to the dead', () => {
    const s = shown('hastur');
    startMove(s.g.ecs.c.actor.get(s.g.player.id)!, 'death');
    s.g.events.emit('BossPhase', { entity: s.boss, phase: 1 });
    expect(s.cinema.active).toBe(false);
  });
});
