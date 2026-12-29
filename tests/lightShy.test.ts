/**
 * What keeps out of the light (2026-12-28, asked: "deterrence of specific foes that only approach when the light is extinguished"; docs/LANTERN.md): the
 * four of whom the tales say it, while sanctuary oil burns: they stop at its edge, strike nobody in it, come in when it is out, and fight when cornered.
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { distXZ } from '../src/core/geom';
import { LANTERN_OILS, LIGHT_SHY } from '../src/data/lanternOils';
import { ENTITIES } from '../src/data/registry';
import type { Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { inLight, reachOf } from '../src/systems/lanternLight';
import { emptyLantern, fillLantern } from '../src/systems/lanternOil';
import { isLightShy } from '../src/systems/lightShy';
import { place, press, steps } from './helpers';
import { record } from './worldHelpers';

/** A foe `z` metres off in an empty arena, hunting the investigator. */
function hunted(id: string, z: number): { g: Game; e: Entity } {
  const g = createGame();
  for (const x of [...g.ecs.c.combatant.keys()]) if (x !== g.player.id) g.ecs.despawn(x);
  place(g, g.player.id, 0, 0, 0);
  const e = spawnCreature(g, id, { x: 0, z, yaw: Math.PI })!;
  const br = g.ecs.c.brain.get(e)!;
  Object.assign(br, { state: 'engage', target: g.player.id, last: { x: 0, z: 0 } });
  return { g, e };
}
const gap = (g: Game, e: Entity): number => distXZ(g.ecs.c.transform.get(e)!.pos, g.ecs.c.transform.get(g.player.id)!.pos);
/** Runs `n` steps; the nearest it came, and the blows it struck. */
function watch(g: Game, e: Entity, n: number): { nearest: number; last: number; blows: number } {
  const hits = record(g, 'Hit');
  let nearest = Infinity;
  for (let i = 0; i < n; i++) {
    steps(g, 1);
    nearest = Math.min(nearest, gap(g, e));
  }
  return { nearest, last: gap(g, e), blows: hits.filter((h) => h.attacker === e).length };
}

describe('who shuns the light', () => {
  it('the ghasts, who "die in the light", the bholes, who "creep only in the dark", the Mi-Go it "hurts and hampers and confuses", and the beast in the cave; nobody else', () => {
    expect(ENTITIES.filter((d) => d.shunsLight).map((d) => d.id).sort()).toEqual(['beast_in_the_cave', 'dhole', 'ghast', 'mi_go']);
  });
});

describe('sanctuary oil keeps them out', () => {
  it('a ghast comes to the edge of the light and no farther, goes about it, and strikes nobody inside', () => {
    const { g, e } = hunted('ghast', 14);
    fillLantern(g, 'sanctuary');
    expect(isLightShy(g, e)).toBe(true);
    const seen = watch(g, e, 60 * 20);
    expect(seen.nearest).toBeGreaterThan(LANTERN_OILS.sanctuary.reach - 0.2);
    expect(seen.last).toBeLessThan(LANTERN_OILS.sanctuary.reach + LIGHT_SHY.band + 4);
    expect(seen.blows).toBe(0);
    expect(g.ecs.c.brain.get(e)!.state).toBe('engage');
  });

  it('nor does one that only now takes notice of whom it shelters open with a blow or a shot', () => {
    for (const id of ['mi_go', 'ghast', 'dhole', 'beast_in_the_cave']) for (const z of [9.5, 11, 13]) {
      const { g, e } = hunted(id, z);
      Object.assign(g.ecs.c.brain.get(e)!, { state: 'idle', target: null, last: null, aware: 0, cooldown: 0 });
      fillLantern(g, 'sanctuary');
      let hunts = 0;
      for (let i = 0; i < 60 * 12; i++) {
        steps(g, 1);
        if (g.ecs.c.brain.get(e)!.state === 'engage') hunts++;
        expect(g.ecs.c.actor.get(e)!.move, `${id} from ${z} m, at step ${i}`).toBeNull();
      }
      if (id === 'mi_go') expect(hunts, 'it did take notice').toBeGreaterThan(60);
    }
  });

  it('it goes round, and does not stand like a post', () => {
    const { g, e } = hunted('ghast', 9);
    fillLantern(g, 'sanctuary');
    let turned = 0;
    let was = 0;
    for (let i = 0; i < 60 * 15; i++) {
      steps(g, 1);
      const p = g.ecs.c.transform.get(e)!.pos;
      const a = Math.atan2(p.x, p.z);
      if (i) turned += Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was)));
      was = a;
    }
    expect(turned).toBeGreaterThan(0.5);
  });

  it('several of them stand about the light and not in one another, and hold to it all the while', () => {
    const { g, e } = hunted('mi_go', 13);
    const three = [e, ...[-1.6, 1.6].map((x) => {
      const o = spawnCreature(g, 'mi_go', { x, z: 13.4, yaw: Math.PI })!;
      Object.assign(g.ecs.c.brain.get(o)!, { state: 'engage', target: g.player.id, last: { x: 0, z: 0 } });
      return o;
    })];
    fillLantern(g, 'sanctuary');
    steps(g, 60 * 9);
    let [closest, looks] = [0, 0];
    for (; looks < 20; looks++) {
      steps(g, 30);
      const at = three.map((o) => g.ecs.c.transform.get(o)!.pos);
      closest += Math.min(distXZ(at[0]!, at[1]!), distXZ(at[0]!, at[2]!), distXZ(at[1]!, at[2]!));
      expect(three.some((o) => inLight(g, o))).toBe(false);
      for (const o of three) expect(gap(g, o)).toBeLessThan(LANTERN_OILS.sanctuary.reach + LIGHT_SHY.gap + LIGHT_SHY.band + 3);
    }
    expect(closest / looks, 'the two that stand closest, on the average').toBeGreaterThan(LIGHT_SHY.apart * 0.85);
  });

  it('comes at once when the oil is out, or the hood is drawn', () => {
    for (const how of ['out', 'hood'] as const) {
      const { g, e } = hunted('ghast', 11);
      fillLantern(g, 'sanctuary');
      steps(g, 60 * 5);
      expect(gap(g, e), how).toBeGreaterThan(LANTERN_OILS.sanctuary.reach - 0.2);
      if (how === 'out') emptyLantern(g);
      else g.player.lantern.hooded = true;
      const seen = watch(g, e, 60 * 6);
      expect(seen.nearest, how).toBeLessThan(3);
      expect(seen.blows, how).toBeGreaterThan(0);
    }
  });

  it('comes nearer as the oil fails and the light draws in', () => {
    const { g, e } = hunted('ghast', 11);
    fillLantern(g, 'sanctuary');
    const far = watch(g, e, 60 * 8).last;
    g.player.lantern.left = 60 * 3;
    const near = watch(g, e, 60 * 2).last;
    expect(reachOf(g)).toBeLessThan(LANTERN_OILS.sanctuary.reach * 0.75);
    expect(near).toBeLessThan(far - 1);
  });

  it('caught in the light as it is lit, it gives ground', () => {
    const { g, e } = hunted('ghast', 3.5);
    fillLantern(g, 'sanctuary');
    const acts = record(g, 'BodyAct');
    watch(g, e, 60 * 4);
    expect(inLight(g, e)).toBe(false);
    expect(acts.filter((a) => a.entity === e && a.act === 'flinch').length).toBeGreaterThan(0);
  });

  it('with its back to a wall it turns and fights', () => {
    const { g, e } = hunted('ghast', 3.5);
    for (const [x0, z0, x1, z1] of [[-3, 4.6, 3, 5.2], [-3.6, 1, -3, 5.2], [3, 1, 3.6, 5.2]] as const) g.world.colliders.push({ kind: 'box', min: { x: x0, y: 0, z: z0 }, max: { x: x1, y: 5, z: z1 } });
    fillLantern(g, 'sanctuary');
    const seen = watch(g, e, 60 * 7);
    expect(seen.blows).toBeGreaterThan(0);
  });

  it('struck from inside the light it draws off farther', () => {
    const { g, e } = hunted('ghast', 9);
    fillLantern(g, 'sanctuary');
    steps(g, 60 * 5);
    const was = gap(g, e);
    g.events.emit('Hit', { attacker: g.player.id, target: e, outcome: 'hit' } as never);
    let farthest = 0;
    for (let i = 0; i < LIGHT_SHY.struck; i++) (steps(g, 1), (farthest = Math.max(farthest, gap(g, e))));
    expect(farthest).toBeGreaterThan(was + 1.5);
  });

  it('one that lies in wait does not spring while the light is on whom it waits for', () => {
    const { g, e } = hunted('ghast', 5);
    Object.assign(g.ecs.c.brain.get(e)!, { state: 'hidden', target: null });
    fillLantern(g, 'sanctuary');
    steps(g, 60 * 3);
    expect(g.ecs.c.brain.get(e)!.state).toBe('hidden');
  });
});

describe('what it does not do', () => {
  it('no other oil keeps them off, and no other foe is kept off', () => {
    const other = hunted('ghast', 9);
    fillLantern(other.g, 'petrol');
    expect(watch(other.g, other.e, 60 * 6).nearest).toBeLessThan(3);
    const ghoul = hunted('ghoul', 9);
    fillLantern(ghoul.g, 'sanctuary');
    expect(watch(ghoul.g, ghoul.e, 60 * 6).nearest).toBeLessThan(3);
  });

  it('it forgets the light once that is gone', () => {
    const { g, e } = hunted('ghast', 9);
    fillLantern(g, 'sanctuary');
    steps(g, 60);
    expect(g.ecs.c.brain.get(e)!.shy).toBeDefined();
    emptyLantern(g);
    steps(g, 2, press());
    expect(g.ecs.c.brain.get(e)!.shy).toBeUndefined();
  });
});
