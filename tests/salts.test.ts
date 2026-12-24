// 2026-12-23: "Lamp oil burns blue if you add the right salts. Don't ask me which." (Dr. Morgan). Bought by their look, chosen, spent with the flask, learnt by burning.
import { beforeEach, describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { weaknessLine } from '../src/data/bestiaryFacts';
import { PLAYER_MOVES } from '../src/data/moves';
import { OVERHEARD } from '../src/data/overheard';
import { hintGiven } from '../src/data/fieldGuide';
import { FLAME_WEAK, SALT_CARRY, SALT_IDS, SALTS, type SaltId } from '../src/data/salts';
import { SHOPS, WARES } from '../src/data/wares';
import { FLAME_HUES } from '../src/render/flameRamp';
import { joinCompanion } from '../src/systems/coop';
import { defOf, spawnCreature } from '../src/systems/creatures';
import { applyCarry, carryOf, parseCarry } from '../src/systems/cycles';
import type { Game } from '../src/systems/components';
import { createGame, createWorldGame } from '../src/systems/game';
import { knowsSalt, learnSalt, saltName } from '../src/systems/salts';
import { flameWeight } from '../src/systems/saltedFire';
import { spawnPool } from '../src/systems/hazards';
import { parseSave, snapshot } from '../src/systems/save';
import { buy, carried } from '../src/systems/trade';
import { createHints } from '../src/ui/hints';
import { place, press, steps } from './helpers';
import { record } from './worldHelpers';

const THROW = PLAYER_MOVES.throw.volley!;

/** An arena with nothing in it but the investigator, a pocket of oil and a paper of each salt. */
function bench(): Game {
  const g = createGame();
  for (const id of [...g.ecs.c.combatant.keys()]) if (id !== g.player.id) g.ecs.despawn(id);
  place(g, g.player.id, 0, 0, 0);
  g.player.oil = 5;
  g.player.salts = { copper: 2, verdigris: 2, potash: 2 };
  return g;
}

/** A foe that only stands there, `z` metres ahead. */
function stand(g: Game, id: string, z: number, x = 0): Entity {
  const e = spawnCreature(g, id, { x, z, yaw: Math.PI })!;
  g.ecs.c.brain.delete(e);
  return e;
}

/** Who stands beside a pool with nothing of theirs in it: a man, upright. (Fire on the ground takes a foe by its own limbs, systems/hurtParts.ts `onGround`, and a ghoul's hands are half a metre out.) */
const NARROW = 'cthulhu_cultist';

const hp = (g: Game, e: Entity): number => g.ecs.c.health.get(e)!.hp;

/** Throws a flask with `salt` in it and steps until it has broken; the pool it left. */
function throwOne(g: Game, salt: SaltId | null): { x: number; z: number; radius: number; left: number; salt?: SaltId } {
  g.player.salt = salt;
  steps(g, 1, press('throw'));
  for (let i = 0; i < 200 && ![...g.ecs.c.hazard.values()].length; i++) steps(g, 1);
  const [[id, h]] = [...g.ecs.c.hazard];
  const at = g.ecs.c.transform.get(id)!.pos;
  return { x: at.x, z: at.z, radius: h.radius, left: h.life, salt: h.salt };
}

describe('the salts as they are sold and spoken of', () => {
  it('are what Dr. Morgan mutters about: one of them burns blue, and each burns the colour of its crystals', () => {
    expect(OVERHEARD.morgan!.join(' ')).toMatch(/burns blue/);
    expect(SALT_IDS.filter((id) => SALTS[id].hue === 'cold')).toHaveLength(1);
    expect(new Set(SALT_IDS.map((id) => SALTS[id].hue)).size).toBe(SALT_IDS.length);
    for (const id of SALT_IDS) expect(FLAME_HUES[SALTS[id].hue], id).toBeDefined();
    expect(SALT_IDS.map((id) => [WARES[id].name, SALTS[id].hue])).toEqual([['Blue crystals', 'cold'], ['Green crystals', 'sickly'], ['Violet crystals', 'violet']]);
  });

  it('are sold by Morgan and by the lamp traders, without end, by their look alone', () => {
    const g = createWorldGame();
    for (const id of SALT_IDS) {
      expect(SHOPS.morgan).toContain(id);
      expect(SHOPS.wayside).toContain(id);
      expect(WARES[id].stock).toBeUndefined();
      expect(saltName(g, id)).toBe(WARES[id].name);
      expect(`${WARES[id].name} ${WARES[id].note}`, 'the seller knows neither its name nor what it is good for').not.toMatch(/muriate|verdigris|permanganate|potash|\blight\b(?! is behind)|wide|at once/i);
    }
  });

  it('a paper costs its Echoes, and no more are sold than fit', () => {
    const g = createWorldGame();
    g.player.echoes = WARES.copper.price * (SALT_CARRY + 2);
    const stones = g.player.stones;
    for (let i = 0; i < SALT_CARRY; i++) expect(buy(g, 'copper')).toBe(true);
    expect(buy(g, 'copper')).toBe(false);
    expect(carried(g, 'copper')).toMatchObject({ have: SALT_CARRY, most: SALT_CARRY });
    expect(g.player.echoes).toBe(WARES.copper.price * 2);
    expect([g.player.stones, g.player.salts.verdigris]).toEqual([stones, 0]);
  });

  it('the first of each bought is explained at once: a flask how it is thrown, a salt how it is chosen', () => {
    const g = createWorldGame();
    createHints(g);
    g.player.echoes = 1e4;
    const given = () => (['oil', 'salts'] as const).map((id) => hintGiven(g.overworld!.told, id));
    expect(given()).toEqual([false, false]);
    buy(g, 'copper');
    expect(given()).toEqual([false, true]);
    buy(g, 'oil');
    expect(given()).toEqual([true, true]);
  });
});

describe('choosing a salt for the next flask', () => {
  let g: Game;
  beforeEach(() => { g = bench(); });

  it('goes round those carried and back to plain oil, and takes no move and no paper', () => {
    g.player.salts.verdigris = 0;
    const seen = [];
    for (let i = 0; i < 3; i++) (steps(g, 1, press('salt')), seen.push(g.player.salt));
    expect(seen).toEqual(['copper', 'potash', null]);
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBeNull();
    expect(g.player.salts).toEqual({ copper: 2, verdigris: 0, potash: 2 });
  });

  it('with none carried, the press is answered and nothing is chosen', () => {
    g.player.salts = { copper: 0, verdigris: 0, potash: 0 };
    const refused = record(g, 'Refused');
    steps(g, 1, press('salt'));
    expect(refused).toEqual([{ entity: g.player.id, want: 'salt' }]);
    expect(g.player.salt).toBeNull();
  });

  it('a throw spends a paper with its flask; plain oil spends none; the last paper gone, the next is plain', () => {
    expect(throwOne(g, null).salt).toBeUndefined();
    expect(g.player.salts).toEqual({ copper: 2, verdigris: 2, potash: 2 });
    g = bench();
    g.player.salts.copper = 1;
    expect(throwOne(g, 'copper').salt).toBe('copper');
    expect([g.player.salts.copper, g.player.salt, g.player.oil]).toEqual([0, null, 4]);
  });

  it('a flask already in the hand keeps its salt though another is chosen as it is thrown', () => {
    g.player.salt = 'copper';
    steps(g, 1, press('throw'));
    steps(g, 4);
    steps(g, 1, press('salt'));
    expect(g.player.salt).toBe('verdigris');
    for (let i = 0; i < 200 && !g.ecs.c.hazard.size; i++) steps(g, 1);
    expect([...g.ecs.c.hazard.values()][0].salt).toBe('copper');
  });

  it('no paper is spent on a throw refused for want of oil', () => {
    g.player.oil = 0;
    g.player.salt = 'potash';
    steps(g, 1, press('throw'));
    expect(g.player.salts.potash).toBe(2);
  });

  it('the companion of local co-op neither chooses nor spends the host’s', () => {
    joinCompanion(g);
    g.player.salt = null;
    g.coop!.input = press('salt');
    steps(g, 2);
    expect([g.player.salt, g.coop!.seat.salt]).toEqual([null, null]);
    expect(g.player.salts).toEqual({ copper: 2, verdigris: 2, potash: 2 });
  });
});

describe('what each fire does', () => {
  it('verdigris runs wider and burns more than twice as long; plain oil and the blue flame are as they were', () => {
    const [plain, blue, green] = ([null, 'copper', 'verdigris'] as const).map((s) => throwOne(bench(), s));
    expect(plain.radius).toBe(THROW.pool!.radius);
    expect(blue.radius).toBe(plain.radius);
    expect(green.radius).toBeGreaterThan(plain.radius * 1.5);
    expect(green.left).toBeGreaterThan(plain.left * 2);
  });

  it('permanganate of potash strikes at once all who stand near where it breaks, not the investigator, not beyond its reach, and leaves little burning', () => {
    const spot = throwOne(bench(), 'potash');
    const hurt = (salt: SaltId | null, x: number, z: number): number => {
      const g = bench();
      const e = stand(g, NARROW, z, x);
      const [was, mine] = [hp(g, e), hp(g, g.player.id)];
      throwOne(g, salt);
      expect(hp(g, g.player.id)).toBe(mine);
      return was - hp(g, e);
    };
    const side = SALTS.potash.burst!.radius - 0.4;
    expect(hurt('potash', spot.x + side, spot.z)).toBeGreaterThanOrEqual(SALTS.potash.burst!.damage * 0.8);
    expect(hurt(null, spot.x + side, spot.z)).toBe(0);
    expect(hurt('potash', spot.x + side + 3, spot.z)).toBe(0);
    expect(spot.left).toBeLessThan(THROW.pool!.life / 2);
  });

  it('its burst does not pass a wall', () => {
    const spot = throwOne(bench(), 'potash');
    const g = bench();
    const e = stand(g, NARROW, spot.z, spot.x + 2.2);
    g.world.colliders.push({ kind: 'box', min: { x: spot.x + 0.9, y: 0, z: spot.z - 4 }, max: { x: spot.x + 1.2, y: 4, z: spot.z + 4 } });
    const was = hp(g, e);
    throwOne(g, 'potash');
    expect(hp(g, e)).toBe(was);
  });

  it('fire hurts what the bestiary says fire hurts, and the blue flame what light does: each its own kind alone', () => {
    const g = bench();
    const [wet, dark, other] = [stand(g, 'deep_one', 30), stand(g, 'ghast', 34), stand(g, 'ghoul', 38)];
    const of = (e: Entity, salt?: SaltId): number => flameWeight(g, { owner: g.player.id, fire: true, salt }, e);
    expect([of(wet), of(wet, 'verdigris'), of(wet, 'potash'), of(wet, 'copper')]).toEqual([FLAME_WEAK.fire, FLAME_WEAK.fire, FLAME_WEAK.fire, 1]);
    expect([of(dark), of(dark, 'potash'), of(dark, 'copper')]).toEqual([1, 1, FLAME_WEAK.light]);
    expect([of(other), of(other, 'copper')]).toEqual([1, 1]);
    expect(flameWeight(g, { owner: wet, fire: true }, dark), 'a horror’s own fire weighs what it did').toBe(1);
    expect(flameWeight(g, { owner: g.player.id }, wet), 'what does not burn').toBe(1);
    expect(weaknessLine(defOf(g, dark)!), 'and the journal says so').toMatch(/light/i);
  });

  it('a pool’s tick carries that weight', () => {
    const tick = (salt?: SaltId): number => {
      const g = bench();
      const e = stand(g, 'ghast', 12);
      const was = hp(g, e);
      spawnPool(g, g.player.id, 'player', { x: 0, z: 12 }, THROW.pool!, undefined, salt);
      steps(g, THROW.pool!.tick + 1);
      return was - hp(g, e);
    };
    expect(tick()).toBeGreaterThan(0);
    expect(tick('copper') / tick()).toBeCloseTo(FLAME_WEAK.light, 0);
    expect(tick('copper')).toBeGreaterThan(tick());
  });
});

describe('what is known of them', () => {
  it('is learnt by burning one, once, and then it goes by its name', () => {
    const g = createWorldGame();
    g.player.salts.potash = 2;
    const said = record(g, 'Notice');
    expect(knowsSalt(g, 'potash')).toBe(false);
    learnSalt(g, 'potash');
    learnSalt(g, 'potash');
    expect(said.map((n) => n.text)).toEqual(['PERMANGANATE OF POTASH · ITS VIOLET FLAME GOES UP ALL AT ONCE']);
    expect(saltName(g, 'potash')).toBe('Permanganate of potash');
    expect(saltName(g, 'copper')).toBe('Blue crystals');
  });

  it('a flask thrown in the world teaches it as it breaks', () => {
    const g = createWorldGame();
    [g.player.oil, g.player.salts.verdigris, g.player.salt] = [1, 1, 'verdigris'];
    steps(g, 1, press('throw'));
    expect(knowsSalt(g, 'verdigris')).toBe(false);
    steps(g, 240);
    expect(knowsSalt(g, 'verdigris')).toBe(true);
  });

  it('is kept by a save, with the papers and the choice; a save from before has none', () => {
    const g = createWorldGame();
    [g.player.salts, g.player.salt] = [{ copper: 3, verdigris: 0, potash: 1 }, 'potash'];
    learnSalt(g, 'copper');
    const text = JSON.stringify(snapshot(g));
    const back = createWorldGame({ save: parseSave(text)! });
    expect([back.player.salts, back.player.salt, knowsSalt(back, 'copper')]).toEqual([{ copper: 3, verdigris: 0, potash: 1 }, 'potash', true]);
    const { salts: _s, salt: _c, ...old } = JSON.parse(text) as Record<string, unknown>;
    const before = createWorldGame({ save: parseSave(JSON.stringify(old))! });
    expect([before.player.salts, before.player.salt]).toEqual([{ copper: 0, verdigris: 0, potash: 0 }, null]);
    const odd = createWorldGame({ save: parseSave(JSON.stringify({ ...old, salts: { copper: 99, brimstone: 4 }, salt: 'verdigris' }))! });
    expect([odd.player.salts, odd.player.salt], 'no more than fit, no salt there is not, and none chosen that is not carried').toEqual([{ copper: SALT_CARRY, verdigris: 0, potash: 0 }, null]);
  });

  it('goes on into the next journey, and the papers do not', () => {
    const g = createWorldGame();
    g.player.salts.copper = 4;
    learnSalt(g, 'copper');
    const next = createWorldGame();
    applyCarry(next, parseCarry(JSON.parse(JSON.stringify(carryOf(g))))!);
    expect([knowsSalt(next, 'copper'), knowsSalt(next, 'potash'), next.player.salts.copper]).toEqual([true, false, 0]);
  });
});
