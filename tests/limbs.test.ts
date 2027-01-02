import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { ACTIONS } from '../src/core/bindings';
import { BUTTONS, emptyInput } from '../src/core/input';
import type { Stage } from '../src/data/asks/types';
import { STIR_DEFS, STIR_KINDS, STIRS, type StirKind } from '../src/data/limbStirs';
import type { HitDef } from '../src/data/moves';
import { WEAPON_IDS, WEAPONS } from '../src/data/weapons';
import { startMove } from '../src/systems/actions';
import { strike } from '../src/systems/combat';
import { createGame, stepGame } from '../src/systems/game';
import type { GameEvents } from '../src/systems/gameEvents';
import { lanternLit } from '../src/systems/lanternLight';
import { limbSystem, meanOf, stir, stirHeard, stirIf, stirNow } from '../src/systems/limbs';
import { setStage } from '../src/systems/outsideLever';
import { createOverworld } from '../src/systems/overworld';
import { setSanity } from '../src/systems/sanity';
import { stirringFrom } from '../src/systems/stirClock';
import { worldLayout } from '../src/world/placements';

const HZ = 60;

/** Him at a stage of the way with a foe that does nothing, `left` degrees to his left and so many metres off; no foe with `away` 0. */
function scene(at: Stage, { away = 0, left = 90, id = 'deep_one', hp = 4000, seed = 5 } = {}) {
  const g = createGame({ bare: true, creature: id, luck: false, seed } as Parameters<typeof createGame>[0]);
  const c = g.ecs.c;
  const me = g.player.id;
  const foe = [...c.dread].find(([, d]) => d.id === id)![0];
  g.overworld = createOverworld('arkham');
  setStage(g, at);
  const put = (e: Entity, x: number, z: number, yaw: number): void => {
    const t = c.transform.get(e)!;
    Object.assign(t.pos, { x, z });
    Object.assign(t.prev, { x, z });
    t.yaw = t.prevYaw = yaw;
  };
  put(me, 0, 0, 0);
  if (!away) g.ecs.despawn(foe);
  else {
    const a = (left * Math.PI) / 180;
    put(foe, Math.sin(a) * away, Math.cos(a) * away, a + Math.PI);
    Object.assign(c.brain.get(foe)!, { cooldown: 1e9, speed: 0, state: 'engage', target: me });
    c.health.get(foe)!.hp = c.health.get(foe)!.max = hp;
  }
  const hits: GameEvents['Hit'][] = [];
  g.events.on('Hit', (e) => void hits.push(e));
  const clear = (): void => {
    for (const e of [...c.brain.keys()]) if (e !== foe) g.ecs.despawn(e);
  };
  const step = (n = 1, input = emptyInput()): void => {
    for (let i = 0; i < n; i++) {
      clear();
      stepGame(g, input);
    }
  };
  step();
  return { g, me, foe, hits, step };
}

/** Seconds of play at which one begins, over so many minutes of standing under the sky. */
function begins(at: Stage, minutes: number, sane = 100, seed = 5): { when: number; kind: StirKind }[] {
  const { g } = scene(at, { seed });
  const out: { when: number; kind: StirKind }[] = [];
  let was: unknown = null;
  for (let i = 0; i < minutes * 60 * HZ; i++) {
    if (i % 600 === 0) setSanity(g, sane);
    g.frame++;
    limbSystem(g); // (the rule alone: nothing else of the game has a say in it)
    const now = stirNow(g);
    if (now && now !== was) out.push({ when: i / HZ, kind: now.kind });
    was = now;
  }
  return out;
}

describe('what the limbs on him do of themselves (docs/OUTSIDENESS.md 7.3)', () => {
  it('is nobody’s to ask for: there is no button, no key and no move for it', () => {
    expect([...ACTIONS, ...BUTTONS].filter((a) => /limb|hand|stir/.test(a))).toEqual([]);
    for (const w of WEAPON_IDS) expect(Object.keys(WEAPONS[w].moves).filter((m) => /lash|beckon|raise|score|limb/.test(m)), w).toEqual([]);
  });

  it('never stirs before the Oath, and draws nothing from the game’s chance there', () => {
    for (const at of [0, 1, 2] as const) expect(begins(at, 20), `stage ${at}`).toEqual([]);
    const { g, step } = scene(0);
    const other = scene(0);
    delete other.g.overworld!.stirring;
    step(300);
    other.step(300);
    expect(g.rng()).toBe(other.g.rng());
    expect(g.overworld!.stirring).toBeUndefined();
  });

  it('comes every few minutes, oftener with each stage and with a failing mind, never twice within a minute and never the same twice running', () => {
    const mean = (at: 3 | 4 | 5, sane: number): number => {
      const all: number[] = [];
      for (const seed of [1, 2]) {
        const list = begins(at, 110, sane, seed);
        list.slice(1).forEach((b, i) => {
          all.push(b.when - list[i]!.when);
          expect(b.kind, 'the same twice running').not.toBe(list[i]!.kind);
        });
      }
      expect(Math.min(...all), `stage ${at}, ${sane}`).toBeGreaterThanOrEqual(STIRS.least);
      expect(Math.max(...all) / Math.min(...all), 'nobody can count on it').toBeGreaterThan(1.3);
      return all.reduce((a, b) => a + b) / all.length / 60;
    };
    const five = mean(5, 100);
    expect(five).toBeGreaterThan(2.4);
    expect(five).toBeLessThan(5);
    expect(mean(5, 5)).toBeLessThan(five * 0.75);
  }, 120_000);

  it('has the means the author was told, by stage and by mind', () => {
    expect(([3, 4, 5] as const).map((s) => [meanOf(s, 100), meanOf(s, 0)])).toEqual([[7, 3], [5, 2.2], [3.5, 1.5]]);
    for (const s of [3, 4, 5] as const) expect(meanOf(s, 50)).toBeCloseTo((meanOf(s, 0) + meanOf(s, 100)) / 2);
  });

  it('ends at once when the step lets go of him, and the clock with it', () => {
    const { g, step } = scene(4);
    stir(g, 'snuff');
    step(50);
    expect(lanternLit(g)).toBe(false);
    setStage(g, 2);
    step();
    expect(stirNow(g)).toBeNull();
    expect(lanternLit(g)).toBe(true);
    expect(g.overworld!.stirring).toBeUndefined();
  });

  it('counts only time in play, and comes through a save', () => {
    const { g, step } = scene(4);
    step(60);
    const { since } = g.overworld!.stirring!;
    g.player.listening = g.player.id;
    (g.player as { kneeling: unknown }).kneeling = null;
    g.cutscene = true;
    step(60);
    expect(g.overworld!.stirring!.since).toBe(since);
    expect(stirringFrom(JSON.parse(JSON.stringify(g.overworld!.stirring)))).toEqual(g.overworld!.stirring);
    for (const bad of [undefined, null, {}, { since: 'x', gone: 0, due: 1 }, { since: -1, gone: 0, due: 1 }]) expect(stirringFrom(bad)).toBeUndefined();
    expect(stirringFrom({ since: 3, gone: 9, due: 9, last: 'dance' })).toEqual({ since: 3, gone: 2, due: 2, last: null });
  });

  it('gives nothing, taken together: half of it is no use, a third is a nuisance, and little is a help', () => {
    const quiet = STIR_KINDS.filter((k) => k !== 'strike').map((k) => STIR_DEFS[k].worth);
    const share = (w: string): number => quiet.filter((x) => x === w).length / quiet.length;
    expect(share('none')).toBeGreaterThanOrEqual(0.45);
    expect(share('nuisance')).toBeGreaterThanOrEqual(0.28);
    expect(share('help')).toBeLessThanOrEqual(0.2);
  });
});

describe('the one blow it strikes of itself', () => {
  it.each(WEAPON_IDS)('is a fifth to a quarter of a light blow of the %s, no critical, nothing off a stance, and stops nobody', (weapon) => {
    const { g, me, foe, hits, step } = scene(4, { away: 1.8 });
    g.player.arms.push(weapon);
    g.player.weapon = weapon;
    const c = g.ecs.c;
    const poise = c.poise.get(foe)!.value;
    const hp = c.health.get(me)!.hp;
    startMove(c.actor.get(foe)!, 'parried'); // (it stands wide open, and that is nothing to it)
    const x = stirIf(g, 'strike')!;
    x.errs = false;
    step(STIR_DEFS.strike.does);
    expect(hits.filter((h) => h.limb)).toHaveLength(1);
    const [hit] = hits;
    const light = (WEAPONS[weapon].moves.light1 as { hit: HitDef }).hit.damage;
    expect(hit!.outcome).toBe('hit');
    expect(hit!.keen).toBeUndefined();
    expect(hit!.damage).toBeGreaterThanOrEqual(Math.floor(light * 0.19));
    expect(hit!.damage).toBeLessThanOrEqual(Math.ceil(light * 0.25));
    expect(c.poise.get(foe)!.value).toBe(poise);
    expect(c.actor.get(foe)!.move).toBe('parried');
    expect(c.actor.get(me)!.hitstop).toBe(0);
    expect(c.health.get(me)!.hp).toBe(hp);
  });

  it('goes only for what is close on its own side, and sometimes finds nothing', () => {
    expect(stirIf(scene(4, { away: 1.8, left: 0 }).g, 'strike')).toBeNull();
    expect(stirIf(scene(4, { away: 1.8, left: -90 }).g, 'strike')).toBeNull();
    expect(stirIf(scene(4, { away: 6, left: 90 }).g, 'strike')).toBeNull();
    expect(stirIf(scene(4, { away: 1.8, left: 180 }).g, 'strike')).not.toBeNull();
    const errs = Array.from({ length: 60 }, (_, seed) => stirIf(scene(4, { away: 1.8, seed: seed + 1 }).g, 'strike')!.errs).filter(Boolean).length;
    expect(errs).toBeGreaterThan(6);
    expect(errs).toBeLessThan(32);
  });

  it('is all that happens in a fight, and holds up no move of his', () => {
    const { g, me, step } = scene(5, { away: 1.8 });
    const a = g.ecs.c.actor.get(me)!;
    const plain = scene(5, { away: 1.8 });
    const b = plain.g.ecs.c.actor.get(plain.me)!;
    stirIf(g, 'strike')!.errs = false;
    startMove(a, 'heavy1');
    startMove(b, 'heavy1');
    for (let i = 0; i < 60; i++) {
      step();
      plain.step();
      expect([a.move, a.frame, a.hitstop], `frame ${i}`).toEqual([b.move, b.frame, b.hitstop]);
    }
  });
});

describe('the harmless rest', () => {
  it('covers his lantern for a second and lets it burn again', () => {
    const { g, step } = scene(3);
    stirIf(g, 'snuff');
    let dark = 0;
    for (let i = 0; i < STIR_DEFS.snuff.frames; i++) {
      step();
      if (!lanternLit(g)) dark++;
    }
    expect(dark).toBeGreaterThan(40);
    expect(dark).toBeLessThan(70);
    expect(lanternLit(g)).toBe(true);
  });

  it('feels along a wall at his left, and takes no lamp-post for one', () => {
    const { g, me } = scene(4);
    const { x, y, z } = g.ecs.c.transform.get(me)!.pos;
    const had = g.world.colliders.length;
    const stands = (wide: number) => {
      g.world.colliders.length = had;
      g.world.colliders.push({ kind: 'box', min: { x: x + 0.9, y: y - 1, z: z - wide }, max: { x: x + 1.1, y: y + 4, z: z + wide } });
      return stirIf(g, 'feel');
    };
    expect(stands(0.1)).toBeNull();
    expect(stands(3)?.spot?.x).toBeCloseTo(x + 0.9, 1);
  });

  it('lies still beside an Elder Sign', () => {
    const { g, me } = scene(4);
    expect(stirIf(g, 'fidget')).not.toBeNull();
    const sign = worldLayout().signs[0]!;
    Object.assign(g.ecs.c.transform.get(me)!.pos, { x: sign.x + 2, y: sign.y, z: sign.z });
    expect(stirIf(g, 'fidget')).toBeNull();
  });

  it('is heard where it knocks, as far as a blow of his and no longer than a rap', () => {
    const { g, step } = scene(3);
    stir(g, 'knock', { spot: { x: 1, y: 1.2, z: 0 }, way: { x: -1, z: 0 } });
    let loud = 0;
    for (let i = 0; i < STIR_DEFS.knock.frames; i++) {
      step();
      if (stirHeard(g) > 0) loud++;
    }
    expect(loud).toBe(6);
  });

  it('closes the eyes of one who fell beside him, for as long as he lies there', () => {
    const { g, foe, step } = scene(4, { away: 1.3, left: 80, hp: 1 });
    strike(g, g.player.id, foe, { damage: 50, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false }, g.ecs.c.transform.get(g.player.id)!.pos);
    step(3 * HZ);
    expect(stirIf(g, 'close')?.target, 'it is that one it goes to (the picture knows where his face has come to lie)').toBe(foe);
    step((STIRS.slain.seconds + 1) * HZ);
    expect(stirIf(g, 'close')).toBeNull();
  }, 60000);

  it('points at what has not seen him, and not at what has', () => {
    const points = (left: number, state: 'idle' | 'engage'): boolean => {
      const { g, foe } = scene(4, { away: 9, left });
      g.ecs.c.brain.get(foe)!.state = state;
      return stirIf(g, 'warn') !== null;
    };
    expect(points(170, 'idle')).toBe(true);
    expect(points(170, 'engage')).toBe(false);
    expect(points(10, 'idle'), 'what is before him he sees himself').toBe(false);
  });

  it('lets go when he walks off or does something else', () => {
    const { g, me, step } = scene(3);
    stir(g, 'feel', { spot: { x: 1, y: 1.2, z: 0 }, way: { x: -1, z: 0 } });
    step(20);
    startMove(g.ecs.c.actor.get(me)!, 'light1');
    step();
    expect(stirNow(g)!.over).toBeGreaterThanOrEqual(0);
    step(30);
    expect(stirNow(g)).toBeNull();
  });
});
