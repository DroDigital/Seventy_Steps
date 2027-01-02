/**
 * The oils for the lantern (2026-12-28, asked: "Players can acquire various oils to fuel the lantern, providing temporary buffs within its radius";
 * docs/LANTERN.md): how they are sold and spoken of, chosen, poured, burnt and learnt, the hood, and what a save, a companion and the next journey keep.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { t } from '../src/core/i18n';
import { LANGS } from '../src/data/lang';
import { GUIDE, hintGiven } from '../src/data/fieldGuide';
import { LANTERN_OIL_CARRY, LANTERN_OIL_IDS, LANTERN_OILS, LANTERN_WORK, type LanternOilId } from '../src/data/lanternOils';
import { PLAYER_MOVES } from '../src/data/moves';
import { SHOPS, WARES } from '../src/data/wares';
import type { Game } from '../src/systems/components';
import { joinCompanion } from '../src/systems/coop';
import { spawnCreature } from '../src/systems/creatures';
import { applyCarry, carryOf, parseCarry } from '../src/systems/cycles';
import { createGame, createWorldGame } from '../src/systems/game';
import { burnsFor, fillLantern, knowsLanternOil, lanternMove, lanternOilColour, lanternOilName, lanternOilNote, lanternShare, takeLanternOil, workHood } from '../src/systems/lanternOil';
import { burning, lanternLit, lanternOf, reachOf, strengthOf } from '../src/systems/lanternLight';
import { setSanity } from '../src/systems/sanity';
import { parseSave, snapshot } from '../src/systems/save';
import { buy, carried } from '../src/systems/trade';
import { createHints } from '../src/ui/hints';
import { place, press, steps } from './helpers';
import { record } from './worldHelpers';

const POUR = PLAYER_MOVES.pour;
const HOOD = PLAYER_MOVES.hood;

/** An arena with nobody in it but the investigator, and `flasks` in their pocket. */
function bench(flasks: Partial<Record<LanternOilId, number>> = {}): Game {
  const g = createGame();
  for (const id of [...g.ecs.c.combatant.keys()]) if (id !== g.player.id) g.ecs.despawn(id);
  place(g, g.player.id, 0, 0, 0);
  Object.assign(g.player.lantern.flasks, flasks);
  return g;
}
const moveNow = (g: Game): string | null => g.ecs.c.actor.get(g.player.id)!.move;

describe('the oils as they are sold and spoken of', () => {
  it('each has its own flame, its own colour in the flask, a time and a reach; none does nothing', () => {
    expect(new Set(LANTERN_OIL_IDS.map((id) => LANTERN_OILS[id].hue)).size).toBe(LANTERN_OIL_IDS.length);
    expect(new Set(LANTERN_OIL_IDS.map((id) => LANTERN_OILS[id].dry)).size).toBe(LANTERN_OIL_IDS.length);
    for (const id of LANTERN_OIL_IDS) {
      const o = LANTERN_OILS[id];
      expect((['mend', 'sear', 'ward', 'mind', 'hush', 'bare', 'breath', 'dull'] as const).filter((k) => o[k] !== undefined).length, id).toBeGreaterThan(0);
      expect(LANTERN_OILS[id].reach, id).toBeLessThanOrEqual(8); // within the light that is seen (LANTERN.range)
    }
  });

  it('the traders know neither the name nor what it is good for: a ware is told by its look; dream oil is sold by nobody', () => {
    const g = createWorldGame();
    for (const id of LANTERN_OIL_IDS) {
      expect(WARES[id].stock).toBeUndefined();
      expect(lanternOilName(g, id)).toBe(WARES[id].name);
      const said = `${WARES[id].name} ${WARES[id].note}`;
      expect(said, id).not.toContain(t(`lantern.${id}`));
      expect(said, id).not.toMatch(/olibanum|ghazi|dothur|petrol|heal|\bmends?\b|burns? foes?|\bwards?\b/i);
    }
    const sold = new Set(Object.values(SHOPS).flat());
    expect(LANTERN_OIL_IDS.filter((id) => !sold.has(id))).toEqual(['dothur']);
  });

  it('three of each are carried and no more; what does not fit is not sold', () => {
    const g = createWorldGame();
    g.player.echoes = WARES.petrol.price * (LANTERN_OIL_CARRY + 2);
    for (let i = 0; i < LANTERN_OIL_CARRY; i++) expect(buy(g, 'petrol')).toBe(true);
    expect(buy(g, 'petrol')).toBe(false);
    expect(carried(g, 'petrol')).toMatchObject({ have: LANTERN_OIL_CARRY, most: LANTERN_OIL_CARRY });
    expect(g.player.echoes).toBe(WARES.petrol.price * 2);
    expect(g.player.lantern.next, 'the first that is carried is ready to pour').toBe('petrol');
  });

  it('the first bought is explained at once, and the page it is explained on is filed', () => {
    const g = createWorldGame();
    createHints(g);
    g.player.echoes = 1e4;
    expect(hintGiven(g.overworld!.told, 'lantern')).toBe(false);
    buy(g, 'olibanum');
    expect(hintGiven(g.overworld!.told, 'lantern')).toBe(true);
    expect(hintGiven(g.overworld!.told, 'hood')).toBe(false);
    for (const page of ['lantern', 'hood', 'shy'] as const) expect(GUIDE[page], page).toBeDefined();
  });

  it('the hood is explained when it is first drawn, and what keeps out of the light when the first of that kind is met', () => {
    const g = createWorldGame();
    createHints(g);
    const told = (id: 'hood' | 'shy'): boolean => hintGiven(g.overworld!.told, id);
    expect([told('hood'), told('shy')]).toEqual([false, false]);
    workHood(g);
    expect([told('hood'), told('shy')]).toEqual([true, false]);
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    const meet = (id: string): void => {
      const entity = spawnCreature(g, id, { x: at.x + 9, z: at.z, yaw: 0 })!;
      g.events.emit('FirstSight', { entity, name: id, sanity: 0, insight: 0 });
    };
    meet('ghoul');
    expect(told('shy')).toBe(false);
    meet('mi_go');
    expect(told('shy')).toBe(true);
  });

  it('every language has a name, a note and a word on finding out for each, all of them different', () => {
    for (const { id: lang, table } of LANGS) {
      const said = LANTERN_OIL_IDS.flatMap((id) => [table[`lantern.${id}`]!, table[`lantern.${id}.note`]!, table[`lantern.${id}.found`]!]);
      expect(new Set(said).size, lang).toBe(said.length);
      for (const s of said) expect(s.length, `${lang}: ${s}`).toBeGreaterThan(5);
    }
  });
});

describe('choosing and pouring', () => {
  let g: Game;
  beforeEach(() => { g = bench({ olibanum: 1, petrol: 2 }); });

  it('goes round those carried and back to none, and takes no move and no flask', () => {
    const seen = [];
    for (let i = 0; i < 4; i++) (steps(g, 1, press('oil')), seen.push(g.player.lantern.next));
    expect(seen).toEqual(['olibanum', 'petrol', null, 'olibanum']);
    expect(moveNow(g)).toBeNull();
    expect(g.player.lantern.flasks).toMatchObject({ olibanum: 1, petrol: 2 });
  });

  it('with none carried, the press is answered and nothing is chosen', () => {
    g = bench();
    const refused = record(g, 'Refused');
    steps(g, 1, press('oil'));
    expect(refused).toEqual([{ entity: g.player.id, want: 'lantern' }]);
    expect(g.player.lantern.next).toBeNull();
  });

  it('is poured on the move’s own frame, one flask of it, and burns for its time', () => {
    g.player.lantern.next = 'petrol';
    const fed = record(g, 'LanternFed');
    steps(g, 1, press('pour'));
    expect(moveNow(g)).toBe('pour');
    steps(g, POUR.item! - 1);
    expect([g.player.lantern.oil, g.player.lantern.flasks.petrol]).toEqual([null, 2]);
    steps(g, 2);
    expect([g.player.lantern.oil, g.player.lantern.flasks.petrol]).toEqual(['petrol', 1]);
    expect(fed).toEqual([{ oil: 'petrol', was: null }]);
    expect(burning(g)).toBe(LANTERN_OILS.petrol);
    steps(g, burnsFor('petrol') - 5);
    expect(g.player.lantern.oil).toBe('petrol');
    steps(g, 10);
    expect(g.player.lantern.oil).toBeNull();
    expect(fed[1]).toEqual({ oil: null, was: 'petrol' });
    expect(burning(g)).toBeNull();
  });

  it('a blow that lands before it is tipped in keeps the flask', () => {
    g.player.lantern.next = 'petrol';
    steps(g, 1, press('pour'));
    steps(g, 6);
    const a = g.ecs.c.actor.get(g.player.id)!;
    Object.assign(a, { move: null, frame: 0 }); // struck out of it
    steps(g, 80);
    expect([g.player.lantern.oil, g.player.lantern.flasks.petrol]).toEqual([null, 2]);
  });

  it('the one chosen as he begins is the one that is poured, whatever is chosen on the way', () => {
    const changing = (b: Game, from: LanternOilId): (string | number | null)[] => {
      b.player.lantern.next = from;
      steps(b, 1, press('pour'));
      steps(b, 10);
      steps(b, 1, press('oil'));
      expect(b.player.lantern.next, 'the choice goes on').not.toBe(from);
      steps(b, POUR.frames);
      const { oil, flasks, next, pouring } = b.player.lantern;
      expect(pouring).toBeNull();
      return [oil, flasks.olibanum, flasks.petrol, next];
    };
    expect(changing(g, 'olibanum'), 'on to another: that one waits').toEqual(['olibanum', 0, 2, 'petrol']);
    expect(changing(bench({ olibanum: 1 }), 'olibanum'), 'on to none: the flask in his hand still goes in').toEqual(['olibanum', 0, 0, null]);
    const burns = bench({ olibanum: 1, petrol: 1 });
    fillLantern(burns, 'petrol');
    expect(changing(burns, 'olibanum'), 'on to the one that burns: no second flask of that').toEqual(['olibanum', 0, 1, 'petrol']);
  });

  it('is not poured over the same oil while that is nearly full, and is when it is further down', () => {
    g.player.lantern.next = 'petrol';
    fillLantern(g, 'petrol');
    expect(lanternMove(g)).toBeNull();
    const refused = record(g, 'Refused');
    steps(g, 1, press('pour'));
    expect(moveNow(g)).toBeNull();
    expect(refused.map((r) => r.want)).toEqual(['lantern']);
    g.player.lantern.left = burnsFor('petrol') * (LANTERN_WORK.topUp - 0.1);
    expect(lanternMove(g)).toBe('pour');
    g.player.lantern.next = 'olibanum';
    g.player.lantern.left = burnsFor('petrol');
    expect(lanternMove(g), 'another oil may be poured over it at any time').toBe('pour');
  });

  it('the last flask of a kind gone, another that is carried is next, and with none left the hand works the hood', () => {
    g.player.lantern.next = 'olibanum';
    steps(g, 1, press('pour'));
    steps(g, POUR.frames + 2);
    expect(g.player.lantern.next).toBe('petrol');
    g.player.lantern.flasks.petrol = 0;
    g.player.lantern.next = null;
    expect(lanternMove(g)).toBe('hood');
  });

  it('can be walked through, slower', () => {
    g.player.lantern.next = 'petrol';
    const at = { ...g.ecs.c.transform.get(g.player.id)!.pos };
    steps(g, 1, press('pour'));
    steps(g, 40, { ...press(), moveY: 1 });
    expect(moveNow(g)).toBe('pour');
    const now = g.ecs.c.transform.get(g.player.id)!.pos;
    expect(Math.hypot(now.x - at.x, now.z - at.z)).toBeGreaterThan(0.3);
  });
});

describe('the hood', () => {
  it('goes over the flame and comes up again; under it nothing burns away and nothing is lit', () => {
    const g = bench();
    fillLantern(g, 'sanctuary');
    const said = record(g, 'LanternHooded');
    steps(g, 1, press('pour'));
    expect(moveNow(g)).toBe('hood');
    steps(g, HOOD.frames + 2);
    expect(said).toEqual([{ hooded: true }]);
    expect([lanternLit(g), burning(g), reachOf(g)]).toEqual([false, null, 0]);
    const left = g.player.lantern.left;
    steps(g, 300);
    expect(g.player.lantern.left).toBe(left);
    steps(g, 1, press('pour'));
    steps(g, HOOD.frames + 2);
    expect(said).toEqual([{ hooded: true }, { hooded: false }]);
    expect(burning(g)).toBe(LANTERN_OILS.sanctuary);
    expect(g.player.lantern.left).toBeLessThan(left);
  });

  it('is quicker than pouring, and a pour lifts it', () => {
    expect(HOOD.frames).toBeLessThan(POUR.frames / 2);
    const g = bench({ river: 1 });
    g.player.lantern.hooded = true;
    g.player.lantern.next = 'river';
    steps(g, 1, press('pour'));
    steps(g, POUR.frames + 2);
    expect([g.player.lantern.hooded, g.player.lantern.oil]).toEqual([false, 'river']);
  });

  it('is opened though the oil chosen is in the lantern already: nothing burns away under it, so to wait would not help', () => {
    const g = bench({ olibanum: 1 });
    fillLantern(g, 'olibanum');
    Object.assign(g.player.lantern, { hooded: true, next: 'olibanum' });
    const refused = record(g, 'Refused');
    steps(g, 1, press('pour'));
    steps(g, HOOD.frames + 2);
    expect([g.player.lantern.hooded, g.player.lantern.flasks.olibanum, refused.length]).toEqual([false, 1, 0]);
    steps(g, 1, press('pour'));
    expect([moveNow(g), refused.length], 'open, there is nothing to do').toEqual([null, 1]);
  });

  it('the first flask that comes to hand while it is down is not chosen: the hand opens it, and does not pour over what is saved up', () => {
    const g = bench();
    fillLantern(g, 'sanctuary', 0.6);
    g.player.lantern.hooded = true;
    expect(takeLanternOil(g, 'petrol', LANTERN_OIL_CARRY)).toBe(true);
    expect([g.player.lantern.next, lanternMove(g)]).toEqual([null, 'hood']);
    steps(g, 1, press('pour'));
    steps(g, HOOD.frames + 2);
    expect([g.player.lantern.hooded, g.player.lantern.oil, g.player.lantern.flasks.petrol]).toEqual([false, 'sanctuary', 1]);
  });

  it('an Unmoored mind puts the lantern out, and the oil waits in it', () => {
    const g = createWorldGame();
    fillLantern(g, 'olibanum');
    setSanity(g, 5);
    expect([lanternLit(g), burning(g)]).toEqual([false, null]);
    const left = g.player.lantern.left;
    steps(g, 30);
    expect(g.player.lantern.left).toBe(left);
  });
});

describe('as it runs out', () => {
  it('its light draws in over the last seconds, and is whole until then', () => {
    const g = bench();
    fillLantern(g, 'sanctuary');
    expect([strengthOf(g), reachOf(g)]).toEqual([1, LANTERN_OILS.sanctuary.reach]);
    g.player.lantern.left = LANTERN_WORK.wanes * 60 * 0.5;
    expect(strengthOf(g)).toBeCloseTo(0.5, 5);
    expect(reachOf(g)).toBeLessThan(LANTERN_OILS.sanctuary.reach);
    expect(reachOf(g)).toBeGreaterThan(LANTERN_OILS.sanctuary.reach * LANTERN_WORK.shrink);
    expect(lanternShare(g)).toBeLessThan(0.1);
  });

  it('plain oil never does', () => {
    const g = bench();
    steps(g, 200);
    expect([lanternLit(g), strengthOf(g), lanternShare(g), g.player.lantern.oil]).toEqual([true, 1, 1, null]);
  });
});

describe('what is known of them, and what is kept', () => {
  it('is learnt by burning it, once; then it goes by its name and its flame', () => {
    const g = createWorldGame();
    const said = record(g, 'Notice');
    fillLantern(g, 'ghazi');
    expect(lanternOilColour(g, 'ghazi')).toBe(LANTERN_OILS.ghazi.dry);
    steps(g, LANTERN_WORK.learn + 5);
    expect(knowsLanternOil(g, 'ghazi')).toBe(true);
    expect([lanternOilName(g, 'ghazi'), lanternOilColour(g, 'ghazi')]).toEqual(['Oil of Ibn Ghazi', LANTERN_OILS.ghazi.flame]);
    expect(lanternOilNote(g, 'ghazi')).toBe(t('lantern.ghazi.note'));
    expect(said.map((n) => n.text)).toEqual([t('lantern.ghazi.found')]);
    fillLantern(g, 'ghazi');
    steps(g, LANTERN_WORK.learn + 5);
    expect(said).toHaveLength(1);
  });

  it('a save holds the oil that burns and its time, the hood, the flasks and the choice; a save from before has plain oil', () => {
    const g = createWorldGame();
    fillLantern(g, 'river', 0.5);
    Object.assign(g.player.lantern, { hooded: true, next: 'petrol' });
    Object.assign(g.player.lantern.flasks, { petrol: 2, river: 1 });
    const text = JSON.stringify(snapshot(g));
    const back = createWorldGame({ save: parseSave(text)! });
    expect(back.player.lantern).toEqual(g.player.lantern);
    const { lantern: _l, ...old } = JSON.parse(text) as Record<string, unknown>;
    const before = createWorldGame({ save: parseSave(JSON.stringify(old))! });
    expect(before.player.lantern).toEqual({ oil: null, left: 0, hooded: false, flasks: { olibanum: 0, petrol: 0, sanctuary: 0, river: 0, ghazi: 0, dothur: 0 }, next: null, pouring: null });
  });

  it('a save that holds what cannot be is read for what can: no more than fit, no oil there is not, none chosen that is not carried', () => {
    const g = createWorldGame();
    const old = JSON.parse(JSON.stringify(snapshot(g))) as Record<string, unknown>;
    const odd = createWorldGame({ save: parseSave(JSON.stringify({ ...old, lantern: { oil: 'whale', left: 9e9, flasks: { petrol: 99, whale: 4, river: 'x' }, next: 'river' } }))! });
    expect(odd.player.lantern).toEqual({ oil: null, left: 0, hooded: false, flasks: { olibanum: 0, petrol: LANTERN_OIL_CARRY, sanctuary: 0, river: 0, ghazi: 0, dothur: 0 }, next: null, pouring: null });
    const long = createWorldGame({ save: parseSave(JSON.stringify({ ...old, lantern: { oil: 'petrol', left: 9e9 } }))! });
    expect(long.player.lantern.left).toBe(burnsFor('petrol'));
  });

  it('what was learnt goes on into the next journey, and the flasks do not', () => {
    const g = createWorldGame();
    g.player.lantern.flasks.dothur = 2;
    fillLantern(g, 'dothur');
    steps(g, LANTERN_WORK.learn + 5);
    const next = createWorldGame();
    applyCarry(next, parseCarry(JSON.parse(JSON.stringify(carryOf(g))))!);
    expect([knowsLanternOil(next, 'dothur'), knowsLanternOil(next, 'petrol'), next.player.lantern.flasks.dothur, next.player.lantern.oil]).toEqual([true, false, 0, null]);
  });

  it('the companion of local co-op carries none, chooses none and works no hood; what they pick up goes to the host', () => {
    const g = bench({ petrol: 1 });
    joinCompanion(g);
    g.coop!.input = press('pour');
    steps(g, 3);
    g.coop!.input = press('oil');
    steps(g, 3);
    expect(lanternOf(g).next).toBeNull();
    expect(lanternOf(g).oil).toBeNull();
    expect(lanternOf(g).hooded).toBe(false);
    expect(takeLanternOil(g, 'river', LANTERN_OIL_CARRY)).toBe(true);
    expect(lanternOf(g).flasks.river).toBe(1);
  });
});
