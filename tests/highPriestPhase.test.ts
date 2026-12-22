import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getEntity, variantOf } from '../src/data/registry';
import { createCreatureViews } from '../src/render/creatureViews';
import type { SpriteAtlas } from '../src/render/sprites/atlas';
import type { ReviewedManifest } from '../src/render/sprites/reviewed';
import { fightSystem, resetFight } from '../src/systems/bossFight';
import { bodyOf } from '../src/systems/creatures';
import { actBegins } from '../src/systems/fightPhase';
import { createWorldGame } from '../src/systems/game';
import { hooksOf } from '../src/systems/reality';
import { setSanity } from '../src/systems/sanity';
import { parseSave, snapshot } from '../src/systems/save';
import { worldLayout } from '../src/world/placements';
import { bossGame, calm, engage } from './bossHelpers';
import { place, steps } from './helpers';
import { goTo, record, run, slay } from './worldHelpers';

const pack = JSON.parse(readFileSync('public/creatures/reviewed/index.json', 'utf8')) as ReviewedManifest;
const atlas: SpriteAtlas = {
  width: 64, height: 64, data: new Uint8Array(64 * 64 * 4), frames: new Map(), eyes: new Float32Array(4), eyeColors: new Float32Array(3),
  reviewed: { manifest: pack, pages: pack.pages.map(() => ({}) as HTMLImageElement) },
};
const model = 'creature:high_priest#eldritch';

describe('the High Priest reveals its true form in phase two', () => {
  it('binds the approved eldritch art in phases two and three, from every direction and during every pose', () => {
    const b = bossGame('high_priest');
    const { g, boss, fight } = b;
    const views = createCreatureViews(new THREE.Scene(), g, atlas);
    const camera = new THREE.PerspectiveCamera();
    const actor = g.ecs.c.actor.get(boss)!;
    const tr = g.ecs.c.transform.get(boss)!;
    const h = g.ecs.c.health.get(boss)!;
    engage(b);
    calm(b);
    expect(g.ecs.c.model.get(boss)).toBe('creature:high_priest');

    for (const [fraction, phase] of [[0.49, 1], [0.19, 2]]) {
      h.hp = h.max * fraction;
      fightSystem(g);
      expect(fight.phase).toBe(phase);
      expect(g.ecs.c.model.get(boss)).toBe(model);
      expect(h.hp / h.max).toBeCloseTo(fraction);
      expect(g.ecs.c.body.get(boss)).toMatchObject(bodyOf(variantOf(getEntity('high_priest')!, 'eldritch')!));
      expect(g.ecs.c.brain.get(boss)!.def.attacks.map(a => a.move)).toContain(phase === 1 ? 'priest_incense' : 'priest_sweep');

      for (const [direction, x, z] of [['front', 0, 8], ['left', 8, 0], ['back', 0, -8], ['right', -8, 0]] as const) {
        camera.position.set(tr.pos.x + x, tr.pos.y + 1.6, tr.pos.z + z);
        for (const move of [null, 'evade', phase === 1 ? 'priest_incense' : 'priest_sweep', 'stagger'] as const) {
          actor.move = move;
          actor.frame = 10;
          views.update(1, 5, camera);
          const drawn = views.debugFrames().find(frame => frame.id === boss);
          expect(drawn, `${phase}/${direction}/${move}`).toMatchObject({ key: 'high_priest#eldritch', direction });
          expect(drawn!.source).toMatch(/^sprites\/high_priest\/eldritch\/64x64\//);
          expect(views.painted.has(boss)).toBe(true);
        }
      }
    }
  });

  it('stays revealed whatever the mind does, and a failing mind alone never shows it: its second body is the silk slipped, and comes with its phase (2026-12-22, Phase 16c)', () => {
    const b = bossGame('high_priest');
    const { g, boss, fight } = b;
    engage(b);
    const h = g.ecs.c.health.get(boss)!;
    h.hp *= 0.49;
    fightSystem(g);
    for (const sanity of [20, 100]) {
      setSanity(g, sanity);
      expect(g.ecs.c.model.get(boss)).toBe(model);
    }
    resetFight(g, boss, fight);
    expect(g.ecs.c.model.get(boss)).toBe('creature:high_priest');
    expect(h.hp / h.max).toBeCloseTo(0.49);
    for (const sanity of [20, 100]) {
      setSanity(g, sanity);
      expect(g.ecs.c.model.get(boss)).toBe('creature:high_priest');
    }
    engage(b);
    expect(fight.phase).toBe(1);
    expect(g.ecs.c.model.get(boss)).toBe(model);
  });

  it('leaves what it sheds where it stood when it changed, since it walks, and comes forward out of it; a fight given up forgets the place (2026-12-22, Phase 16c)', () => {
    const b = bossGame('high_priest');
    const { g, boss, fight } = b;
    const opening = variantOf(getEntity('high_priest')!, 'eldritch')!.bossScript!.phases[1].opening!;
    engage(b);
    expect(fight.stood).toBeUndefined();
    const tr = g.ecs.c.transform.get(boss)!;
    place(g, boss, tr.pos.x + 3, tr.pos.z, 0.7); // (off its post)
    const at = { x: tr.pos.x, z: tr.pos.z, yaw: tr.yaw };
    const h = g.ecs.c.health.get(boss)!;
    h.hp = h.max * 0.49;
    fightSystem(g);
    expect(g.ecs.c.actor.get(boss)!.move).toBe(opening.move);
    const left = { ...at, frames: fight.frames, opening };
    expect(fight.stood).toEqual(left);
    steps(g, opening.frames - 2);
    expect(Math.hypot(tr.pos.x - at.x, tr.pos.z - at.z)).toBeGreaterThan(opening.advance!.distance * 0.8);
    h.hp = h.max * 0.19;
    fightSystem(g);
    expect(fight.phase).toBe(2);
    expect(fight.stood, 'its last phase changes no body').toEqual(left);
    resetFight(g, boss, fight);
    expect(fight.stood).toBeUndefined();
  });

  it('brings its lamp out before it uses it: no blow begins until the last phase has settled, though its brain was ready', () => {
    const settles = variantOf(getEntity('high_priest')!, 'eldritch')!.bossScript!.phases[2].settles!;
    for (const seed of [1, 2, 3, 4]) {
      const b = bossGame('high_priest');
      const { g, boss, fight } = b;
      engage(b);
      const h = g.ecs.c.health.get(boss)!;
      h.hp = h.max * 0.49;
      fightSystem(g);
      steps(g, 190 + seed * 7);
      Object.assign(g.ecs.c.actor.get(boss)!, { move: null, frame: 0 });
      g.ecs.c.brain.get(boss)!.cooldown = 0;
      h.hp = h.max * 0.19;
      fightSystem(g);
      expect(fight.phase).toBe(2);
      let waited = 0;
      while (g.ecs.c.actor.get(boss)!.move === null && waited < 600) {
        steps(g, 1);
        waited++;
      }
      expect(waited, `seed ${seed}`).toBeGreaterThanOrEqual(settles - 1);
      expect(waited, `seed ${seed}`).toBeLessThan(600);
    }
  });

  it('met again under a fifth of its health, slips its silk before the light fails and before its lamp is brought out (2026-12-22)', () => {
    const b = bossGame('high_priest');
    const { g, boss, fight } = b;
    const h = g.ecs.c.health.get(boss)!;
    h.hp = h.max * 0.19;
    engage(b);
    calm(b);
    const opening = variantOf(getEntity('high_priest')!, 'eldritch')!.bossScript!.phases[1].opening!;
    expect([fight.phase, g.ecs.c.actor.get(boss)!.move]).toEqual([2, opening.move]);
    expect(actBegins(fight), 'its lamp, as the slip ends').toBe(fight.stood!.frames + opening.frames);
    expect(hooksOf(fight)).toEqual([]);
    steps(g, opening.untouched);
    expect(hooksOf(fight)).toEqual(['darkness']);
  });

  it('dies in the body its fight ended in, though the mind mends as it falls (2026-12-22)', () => {
    const b = bossGame('high_priest');
    const { g, boss, fight } = b;
    engage(b);
    calm(b);
    const h = g.ecs.c.health.get(boss)!;
    h.hp = h.max * 0.49;
    fightSystem(g);
    setSanity(g, 20);
    expect(g.ecs.c.model.get(boss)).toBe(model);
    h.hp = 0;
    g.events.emit('Died', { entity: boss, killer: g.player.id, at: { ...g.ecs.c.transform.get(boss)!.pos } });
    expect(fight.engaged).toBe(false);
    setSanity(g, 100); // (a relic's mercy for the kill, a draught of laudanum)
    expect(g.ecs.c.model.get(boss)).toBe(model);
  });

  it('keeps an explicitly requested eldritch preview through resets', () => {
    const { g, boss, fight } = bossGame('high_priest', 'eldritch');
    resetFight(g, boss, fight);
    setSanity(g, 100);
    expect(g.ecs.c.model.get(boss)).toBe(model);
  });

  it('restores the masked first phase when the investigator respawns', () => {
    const b = bossGame('high_priest');
    const { g, boss, fight } = b;
    engage(b);
    calm(b);
    const h = g.ecs.c.health.get(boss)!;
    h.hp *= 0.19;
    fightSystem(g);
    expect(g.ecs.c.model.get(boss)).toBe(model);
    const respawned = record(g, 'Respawned');
    slay(g, boss);
    for (let i = 0; i < 400 && respawned.length === 0; i++) run(g, 1);
    expect(respawned).toHaveLength(1);
    expect(fight.phase).toBe(0);
    expect(fight.engaged).toBe(false);
    expect(h.hp).toBe(h.max);
    expect(g.ecs.c.model.get(boss)).toBe('creature:high_priest');
  });

  it('reveals the wounded phase again after a world save is reloaded', () => {
    const g = createWorldGame();
    const spawn = worldLayout().spawns.find(s => s.id === 'boss:high_priest')!;
    goTo(g, spawn.at.x, spawn.at.z + 4);
    run(g, 1);
    const boss = g.overworld!.alive.get(spawn.id)!;
    expect(boss).toBeDefined();
    const h = g.ecs.c.health.get(boss)!;
    h.hp = h.max * 0.19;
    const saved = parseSave(JSON.stringify(snapshot(g)))!;
    const loaded = createWorldGame({ save: saved });
    run(loaded, 1);
    const back = loaded.overworld!.alive.get(spawn.id)!;
    expect(back).toBeDefined();
    const health = loaded.ecs.c.health.get(back)!;
    expect(health.hp / health.max).toBeCloseTo(0.19);
    Object.assign(loaded.ecs.c.brain.get(back)!, { state: 'engage', target: loaded.player.id });
    fightSystem(loaded);
    expect(loaded.ecs.c.fight.get(back)!.phase).toBe(2);
    expect(loaded.ecs.c.model.get(back)).toBe(model);
    expect(health.hp / health.max).toBeCloseTo(0.19);
  });
});
