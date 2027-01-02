/**
 * How far along the Tall Man's path one is (systems/outsideness.ts; docs/OUTSIDENESS.md 3): what raises it and what does not, what can be turned,
 * that it is the same after a save, that of it nothing goes into the next journey but the old book, and that it is on the disk at once.
 */

import { afterEach, describe, expect, it, vi, onTestFinished } from 'vitest';
import { HIS_WORK } from '../src/data/questsTallMan';
import { CARE_IDS } from '../src/data/careFolk/types';
import { DEEDS, isChalk, lostDeed, NAMES } from '../src/data/deeds';
import { OUTSIDE, WEIGHT } from '../src/data/outside';
import { bargainKey, CLAIM, CONFIDED, courtesyKey, deedKey, LOOKED_AWAY, stepStruck, stepTaken, turnedKey } from '../src/data/outsideKeys';
import { REGIONS } from '../src/data/regions';
import { SHUT_INS } from '../src/data/shutIns';
import type { Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { carryOf, NG_KNELT, oldBook, parseCarry } from '../src/systems/cycles';
import { createDeveloperCommands } from '../src/systems/developerCommands';
import { endGame } from '../src/systems/endings';
import { createWorldGame } from '../src/systems/game';
import { claim, claimed, deed, heraldOpen, isDone, isTurned, outsideness, outsideStage, remeasure, signed, standBy, stoodBy, taint, takeStep, turn, undoStep, type Step } from '../src/systems/outsideness';
import { setStage, sleepwalk, stageOf, stepNow, walksAsleep } from '../src/systems/outsideLever';
import { setSanity } from '../src/systems/sanity';
import { parseSave, snapshot, type SaveStore } from '../src/systems/save';
import { worldLayout } from '../src/world/placements';
import { startAutosave } from '../src/ui/autosave';
import { press, steps } from './helpers';
import { kill, record, run, slay } from './worldHelpers';

const begun = (): Game => {
  const g = createWorldGame();
  claim(g);
  return g;
};
const loaded = (g: Game): Game => createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
const ids = Object.keys(DEEDS).filter((id) => id !== NAMES);

describe('what the stage rises by', () => {
  it('is nothing before the thing in the sky has been seen, whatever was said to anybody; then it counts from there', () => {
    const g = createWorldGame();
    expect([outsideStage(g), claimed(g)]).toEqual([0, false]);
    deed(g, 'cold_doctor');
    deed(g, 'at_rest');
    expect([outsideness(g), outsideStage(g)]).toEqual([13, 0]);
    const seen = record(g, 'Claimed');
    expect(claim(g, true)).toBe(true);
    expect(claim(g)).toBe(false);
    expect(seen).toEqual([{ away: true }]);
    expect(g.overworld!.told.has(LOOKED_AWAY)).toBe(true);
    expect(outsideStage(g)).toBe(2);
  });

  it('is a deed, by its weight; the shadow comes of itself, and nothing beyond it without a step', () => {
    const g = begun();
    const done = record(g, 'Deed');
    expect(outsideStage(g)).toBe(1);
    expect(deed(g, 'a_rat')).toBe(true);
    expect([outsideness(g), outsideStage(g)]).toEqual([WEIGHT.silence, 1]);
    expect(deed(g, 'left_gilman')).toBe(true);
    expect([outsideness(g), outsideStage(g)]).toEqual([WEIGHT.silence + WEIGHT.wrong, 2]);
    expect(done).toEqual([{ id: 'a_rat', weight: 3, stage: 1, before: 1 }, { id: 'left_gilman', weight: 5, stage: 2, before: 1 }]);
    expect(deed(g, 'a_rat'), 'once').toBe(false);
    expect(deed(g, 'no_such_deed')).toBe(false);
    expect(deed(g, 'toString')).toBe(false);
    expect(deed(g, NAMES), 'the names are read, and not done').toBe(false);
    for (const id of ids) deed(g, id);
    expect(outsideness(g), 'a full page (2027-01-02: it has an end now; until then all of them together weighed some three hundred)').toBe(OUTSIDE.page);
    expect(outsideStage(g), 'no heap of wrongs passes for a signature').toBe(2);
    expect(heraldOpen(g)).toBe(false);
  });

  it('is a step, each in its order, and the last opens the ending where the page was full', () => {
    const g = begun();
    const signings = record(g, 'Signed');
    expect(takeStep(g, 2)).toBe(false);
    expect(takeStep(g, 3)).toBe(false);
    expect(takeStep(g, 1)).toBe(true);
    expect(takeStep(g, 1)).toBe(false);
    expect(takeStep(g, 3)).toBe(false);
    expect([outsideStage(g), outsideness(g)]).toEqual([3, 6]);
    expect(takeStep(g, 2)).toBe(true);
    expect([outsideStage(g), outsideness(g)]).toEqual([4, 16]);
    expect(takeStep(g, 3)).toBe(true);
    expect([outsideStage(g), outsideness(g)]).toEqual([5, 31]);
    expect(signings.map((s) => [s.n, s.before, s.stage])).toEqual([[1, 1, 3], [2, 3, 4], [3, 4, 5]]);
    expect(heraldOpen(g), 'taken by hand, with an empty book').toBe(false);
    expect(OUTSIDE.asks[2] + OUTSIDE.weighs[2], 'the threshold is the last page, full, and the last step').toBe(OUTSIDE.herald);
  });

  it('and is never a kill, a death, a failing mind, a dose, or standing by somebody; but for the seven who can be in his care', () => {
    const g = begun();
    deed(g, 'a_rat');
    const told = record(g, 'Deed');
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    for (const [n, id] of ['rat_swarm', 'ghoul', 'deep_one'].entries()) kill(g, spawnCreature(g, id, { x: at.x + 3 + n, z: at.z, yaw: 0 })!);
    setSanity(g, 2);
    run(g, 30);
    [g.player.reagent, g.player.laudanum] = [3, 2];
    g.ecs.c.health.get(g.player.id)!.hp = 40;
    steps(g, 1, press('item'));
    steps(g, 200);
    steps(g, 1, press('heal'));
    steps(g, 200);
    expect([g.player.reagent, g.player.laudanum], 'both were taken').toEqual([2, 1]);
    expect(standBy(g, 'gilman')).toBe(true);
    expect(standBy(g, 'gilman')).toBe(false);
    expect(stoodBy(g)).toEqual(['gilman']);
    const foe = spawnCreature(g, 'ghoul', { x: at.x + 2, z: at.z, yaw: 0 })!;
    slay(g, foe);
    run(g, 60);
    for (const s of worldLayout().spawns.filter((x) => x.id.startsWith('boss:'))) g.overworld!.slain.add(s.id);
    run(g, 5);
    expect(told).toEqual([]);
    expect([outsideness(g), outsideStage(g)]).toEqual([3, 1]);
    // (2026-12-29, the author's word: "you have to make sure the NPC doesn't die, otherwise it contributes to your corruption". Those are named one
    // by one, by the list of the quests in which somebody is in his care, and there is no other deed that comes of a death: docs/IN_YOUR_CARE.md 3.1)
    expect(ids.filter((id) => id.startsWith('lost_')).sort()).toEqual(CARE_IDS.map(lostDeed).sort());
    for (const id of CARE_IDS) expect([DEEDS[lostDeed(id)]!.weight, lostDeed(id)]).toEqual([WEIGHT.wrong, `lost_${id}`]);
  });

  it('three signs wiped from doors count, whichever they are, and one drawn again takes off what it weighed', () => {
    const g = begun();
    const doors = ids.filter(isChalk);
    expect(doors.length).toBeGreaterThan(OUTSIDE.chalks);
    const told = record(g, 'Deed');
    for (const id of doors) deed(g, id);
    expect(outsideness(g)).toBe(OUTSIDE.chalks * WEIGHT.chalk);
    expect(told.map((d) => d.weight)).toEqual(doors.map((_, i) => (i < OUTSIDE.chalks ? WEIGHT.chalk : 0)));
    turn(g, doors[0]!);
    // (2027-01-02: what is put right takes off what it weighed. Until then a fourth, which had weighed nothing, began to weigh in its stead, and nothing was felt.)
    expect(outsideness(g)).toBe(2 * WEIGHT.chalk);
    for (const id of doors.slice(3)) turn(g, id);
    expect(outsideness(g), 'what weighed nothing takes nothing off').toBe(2 * WEIGHT.chalk);
  });
});

describe('the deeds as they are written', () => {
  const signings = OUTSIDE.weighs.reduce((a, b) => a + b, 0);
  const sum = (them: readonly string[]): number => them.reduce((n, id) => n + DEEDS[id]!.weight, 0);
  const stones = ids.filter((id) => id.startsWith('stone_'));

  it('what is always open, whoever one was: steps 31, errands 31, stones 30', () => {
    const errands = sum(['at_rest', 'instrument']) + OUTSIDE.chalks * WEIGHT.chalk;
    expect([signings, errands, sum(stones)]).toEqual([31, 31, 30]);
    expect(signings + errands + sum(stones)).toBe(92);
    expect(92).toBeGreaterThan(OUTSIDE.herald);
  });

  it('a courtesy in each land where a horror falls (at the Court he stands beside the throne instead), and in no other', () => {
    const lands = new Set(worldLayout().spawns.filter((s) => s.id.startsWith('boss:')).map((s) => s.region));
    expect(ids.filter((id) => id.startsWith('courtesy_')).map((id) => id.slice(9)).sort()).toEqual([...lands].filter((l) => l !== 'court_centre').sort());
  });

  it('a sign on a door for people shut in, by their name and their land; none for a house with a child in its words or its tale', () => {
    for (const id of ids.filter(isChalk)) {
      const who = SHUT_INS.find((s) => id === `chalk_${s.id}`)!;
      expect(who, id).toBeDefined();
      expect(DEEDS[id]).toMatchObject({ about: who.id, realm: who.region, weight: WEIGHT.chalk });
    }
    for (const who of ['herrero', 'mazurewicz', 'ammi', 'manton', 'merluzzo', 'nephew', 'malone', 'derby', 'widow', 'mamie', 'atal']) expect(DEEDS[`chalk_${who}`], who).toBeUndefined();
  });

  it('each has a land there is, a weight of its kind, and one short sentence or two in the investigator\'s hand', () => {
    const lines = new Set<string>();
    for (const id of ids) {
      const d = DEEDS[id]!;
      if (d.realm) expect(REGIONS.some((r) => r.id === d.realm), id).toBe(true);
      expect(Object.values(WEIGHT) as number[], id).toContain(d.weight);
      expect(d.line, id).toMatch(/^I .*\.$/);
      expect(d.line, id).not.toMatch(/;|—|--|\b(sorry|had to|because)\b/i);
      expect(d.line.length, id).toBeLessThan(110);
      expect(lines.has(d.line), `${id}: said twice`).toBe(false);
      lines.add(d.line);
    }
  });
});

describe('turning', () => {
  it('leaves the line and takes the weight; not twice, not what was not done, and not at the last stage', () => {
    const g = begun();
    deed(g, 'cold_doctor');
    deed(g, 'a_rat');
    const turned = record(g, 'Turned');
    expect(turn(g, 'left_gilman')).toBe(false);
    expect(turn(g, 'cold_doctor')).toBe(true);
    expect(turn(g, 'cold_doctor')).toBe(false);
    expect([isDone(g, 'cold_doctor'), isTurned(g, 'cold_doctor')]).toEqual([true, true]);
    expect([outsideness(g), outsideStage(g)]).toEqual([3, 1]);
    expect(deed(g, 'cold_doctor'), 'what was turned is not done again').toBe(false);
    expect(turned).toEqual([{ id: 'cold_doctor', stage: 1, before: 2 }]);
    for (const n of [1, 2, 3] as const) takeStep(g, n);
    expect(turn(g, 'a_rat'), 'at the last stage as well (2026-12-29: what is put right and well done counts there, and it is how that stage is left)').toBe(true);
    expect(undoStep(g), 'but the last step is not undone by saying so').toBeNull();
    expect(outsideStage(g)).toBe(5);
  });

  it('undoes the last step taken, and that one can be taken again', () => {
    const g = begun();
    const undone = record(g, 'Unsigned');
    expect(undoStep(g)).toBeNull();
    takeStep(g, 1);
    takeStep(g, 2);
    expect(undoStep(g)).toBe(2);
    expect([outsideStage(g), signed(g, 1), signed(g, 2), g.overworld!.told.has(stepStruck(2))]).toEqual([3, true, false, true]);
    expect(undoStep(g)).toBe(1);
    expect(outsideStage(g)).toBe(1);
    expect(takeStep(g, 1)).toBe(true);
    expect(g.overworld!.told.has(stepStruck(1))).toBe(false);
    expect(undone.map((u) => [u.n, u.before, u.stage])).toEqual([[2, 4, 3], [1, 3, 1]]);
  });

  it('nothing is written, turned, taken or undone once an ending has been told', () => {
    const g = begun();
    deed(g, 'a_rat');
    takeStep(g, 1);
    endGame(g, 'seal');
    expect([deed(g, 'cold_doctor'), turn(g, 'a_rat'), takeStep(g, 2), undoStep(g)]).toEqual([false, false, false, null]);
    expect([outsideness(g), outsideStage(g)]).toEqual([9, 3]);
  });
});

describe('the measure', () => {
  it('is the same after a save and a load, steps undone and deeds turned among it', () => {
    const g = begun();
    for (const id of ['cold_doctor', 'kept_leaf', 'at_rest', 'stone_nug']) deed(g, id);
    turn(g, 'kept_leaf');
    takeStep(g, 1);
    takeStep(g, 2);
    undoStep(g);
    standBy(g, 'zadok');
    const again = loaded(g);
    expect([outsideness(again), outsideStage(again)]).toEqual([outsideness(g), outsideStage(g)]);
    expect([outsideness(g), outsideStage(g)]).toEqual([25, 3]);
    expect([isTurned(again, 'kept_leaf'), signed(again, 2), claimed(again), stoodBy(again)]).toEqual([true, false, true, ['zadok']]);
  });

  it('is worked out when something of it has changed, and not again for being asked', () => {
    const g = begun();
    deed(g, 'cold_doctor');
    const told = g.overworld!.told;
    outsideness(g);
    const looked = vi.spyOn(told, 'has');
    for (let i = 0; i < 100; i++) [outsideness(g), outsideStage(g), taint(g, 'heard'), heraldOpen(g)].forEach(() => undefined);
    expect(looked).not.toHaveBeenCalled();
    looked.mockRestore();
    told.add('something else that was told');
    expect(outsideness(g)).toBe(5);
    told.delete('something else that was told');
    told.delete(deedKey('cold_doctor'));
    told.add(deedKey('at_rest'));
    told.add('and one more');
    remeasure(g); // (as many as before, and others: whoever takes something out by hand says so)
    expect(outsideness(g)).toBe(8);
  });

  it('gives and takes by the row of its stage', () => {
    const g = createWorldGame();
    expect([taint(g, 'rest'), taint(g, 'limbs')]).toEqual([1, 0]);
    setStage(g, 4);
    expect([taint(g, 'rest'), taint(g, 'limbs'), taint(g, 'beasts')]).toEqual([0.9, 2, true]);
    g.overworld!.told.add(CONFIDED);
    expect([taint(g, 'rest'), taint(g, 'limbs')], 'whoever has told somebody the truth rests as before').toEqual([1, 2]);
    setStage(g, 1);
    expect(taint(g, 'rest'), 'the lever begins from nothing').toBe(0.9);
  });
});

describe('the next journey (New Game+)', () => {
  const knelt = (): Game => {
    const g = begun();
    for (const id of ['cold_doctor', 'a_rat', 'at_rest']) deed(g, id);
    turn(g, 'a_rat');
    takeStep(g, 1);
    standBy(g, 'gilman');
    endGame(g, 'herald');
    return g;
  };

  it('begins clean, but knows that the last one ended with the knee bent, and what stood in its book', () => {
    const last = knelt();
    const carry = parseCarry(JSON.parse(JSON.stringify(carryOf(last))))!;
    expect(carry.knelt).toEqual({ lines: ['cold_doctor', 'a_rat', 'at_rest'], struck: ['a_rat'] });
    const g = createWorldGame({ carry });
    expect([outsideness(g), outsideStage(g), claimed(g), signed(g, 1), stoodBy(g)]).toEqual([0, 0, false, false, []]);
    expect(oldBook(g)).toEqual({ lines: ['cold_doctor', 'a_rat', 'at_rest'], struck: ['a_rat'] });
    expect(oldBook(loaded(g)), 'and it is kept in the save').toEqual(oldBook(g));
    expect(deed(g, 'cold_doctor'), 'what the other did can be done again').toBe(true);
    expect(oldBook(last), 'the last journey had none before it').toBeNull();
  });

  it('knows it of the journey just before it only, and of no other ending', () => {
    const g = createWorldGame({ carry: parseCarry(carryOf(knelt()))! });
    claim(g);
    deed(g, 'cold_doctor');
    endGame(g, 'seal');
    expect(carryOf(g).knelt).toBeUndefined();
    expect(oldBook(createWorldGame({ carry: parseCarry(carryOf(g))! }))).toBeNull();
    const none = begun();
    expect(carryOf(none).knelt, 'no ending at all').toBeUndefined();
  });

  it('reads an old carry, and takes from a broken one only lines there are', () => {
    const plain = JSON.parse(JSON.stringify(carryOf(createWorldGame())));
    expect(parseCarry(plain)!.knelt).toBeUndefined();
    expect(createWorldGame({ carry: parseCarry(plain)! }).overworld!.told.has(NG_KNELT)).toBe(false);
    expect(parseCarry({ ...plain, knelt: 'yes' })!.knelt).toBeUndefined();
    expect(parseCarry({ ...plain, knelt: {} })!.knelt).toEqual({ lines: [], struck: [] });
    expect(parseCarry({ ...plain, knelt: { lines: ['a_rat', 'a_rat', 7, 'toString', 'made_up'], struck: ['a_rat', 'at_rest'] } })!.knelt).toEqual({ lines: ['a_rat'], struck: ['a_rat'] });
  });
});

describe('on the disk at once', () => {
  afterEach(() => vi.unstubAllGlobals());

  const saving = (): { g: Game; written: () => number } => {
    vi.stubGlobal('addEventListener', vi.fn());
    vi.stubGlobal('setInterval', vi.fn());
    vi.stubGlobal('document', { addEventListener: vi.fn(), visibilityState: 'visible' });
    const items = new Map<string, string>();
    let n = 0;
    const store: SaveStore = { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => void (items.set(k, v), /backup|slot$/.test(k) || n++), removeItem: (k) => void items.delete(k) };
    const g = createWorldGame();
    startAutosave(g, store);
    return { g, written: () => n };
  };
  const settled = (): Promise<void> => new Promise((done) => setTimeout(done, 0));

  it('writes one save after an answer, a deed, a step or the claim, however many of them come together', async () => {
    const { g, written } = saving();
    claim(g);
    deed(g, 'cold_doctor');
    standBy(g, 'gilman');
    turn(g, 'cold_doctor');
    takeStep(g, 1);
    undoStep(g);
    g.events.emit('Answered', { who: 'gilman', id: 'watched.stay', kind: 'reply' });
    expect(written(), 'not in the middle of it').toBe(0);
    await settled();
    expect(written()).toBe(1);
    g.events.emit('Laid', { thing: 'last_letter', spot: 'dan', at: { x: 0, y: 0, z: 0 } });
    await settled();
    expect(written()).toBe(2);
  });

  it('and none for what is only asked', async () => {
    const { g, written } = saving();
    g.events.emit('Answered', { who: 'gilman', id: 'who_is_he', kind: 'ask' });
    await settled();
    expect(written()).toBe(0);
  });
});

describe("the developer's levers", () => {
  const lever = (g: Game) => createDeveloperCommands(g, { setFlight: () => undefined, flightEnabled: () => false });

  it('puts one at any stage by deeds and steps, and never by a number: what is read is what play could have come to', () => {
    const g = createWorldGame();
    for (const stage of [0, 1, 2, 3, 4, 5, 2, 5, 0, 4] as const) {
      setStage(g, stage);
      expect(outsideStage(g), `to ${stage}`).toBe(stage);
      const taken = ([1, 2, 3] as Step[]).filter((n) => signed(g, n));
      expect(taken).toEqual([1, 2, 3].slice(0, Math.max(0, stage - 2)));
      if (stage >= 3) expect(outsideness(g)).toBeGreaterThanOrEqual(OUTSIDE.asks[stage - 3]! + OUTSIDE.weighs[stage - 3]!);
      expect(heraldOpen(g)).toBe(stage === 5);
      for (const id of ids.filter((x) => isDone(g, x))) {
        if (id.startsWith('courtesy_')) expect(g.overworld!.told.has(courtesyKey(id.slice(9))), id).toBe(true);
        if (id.startsWith('stone_')) expect(g.overworld!.told.has(bargainKey(id.slice(6))), id).toBe(true);
      }
      expect(outsideStage(loaded(g))).toBe(stage);
    }
    setStage(g, 0);
    expect([...g.overworld!.told].filter((k) => /^(claim|deed:|turned:|step:|struck:|courtesy:|bargain:)/.test(k))).toEqual([]);
  });

  it('says nothing of it when it writes a stage; a step, a deed and the claim go the way the game does them', () => {
    const g = createWorldGame();
    const heard = [record(g, 'Claimed'), record(g, 'Deed'), record(g, 'Signed')];
    setStage(g, 5);
    expect(heard.map((h) => h.length)).toEqual([0, 0, 0]);
    setStage(g, 0);
    expect(stepNow(g, 2)).toBe(true);
    expect(heard.map((h) => h.length)).toEqual([0, 0, 1]);
    expect(heard[2]).toEqual([{ n: 2, stage: 4, before: 3 }]);
    expect(stepNow(g, 2), 'and once more, from the page before it').toBe(true);
    expect(outsideStage(g)).toBe(4);
  });

  it('answers in the console', () => {
    const was = { ...HIS_WORK };
    Object.assign(HIS_WORK, { errands: true, stones: true }); // (as if all that he has to give could be done already: 2027-01-02)
    onTestFinished(() => void Object.assign(HIS_WORK, was));
    const g = createWorldGame();
    const c = lever(g);
    expect(c.execute('claim')).toContain('Stage 1 (claim)');
    expect(claimed(g)).toBe(true);
    expect(c.execute('offers'), 'before the levers below have done what weighs most and is done to nobody: the stones are the first of it').toContain('stone_');
    expect(c.execute('outside 3')).toContain('Stage 3 (mark)');
    expect(c.execute('outside')).toContain('Stage 3 (mark)');
    expect(c.execute('outside 6')).toContain('Usage');
    expect(c.execute('step 2')).toContain('Stage 4 (name)');
    expect(c.execute('step 0')).toContain('Usage');
    expect(c.execute('step')).toContain('Usage');
    expect(c.execute('deed kept_leaf')).toContain('So it is.');
    expect(c.execute('deed kept_leaf')).toContain('cannot');
    expect(c.execute('turn kept_leaf')).toContain('So it is.');
    expect(isTurned(g, 'kept_leaf')).toBe(true);
    expect(c.execute('deed names')).toContain('Usage');
    expect(c.execute('offers')).toContain('at_rest (errand');
    expect(c.execute('sleepwalk')).toContain('influence');
    expect([walksAsleep(g), walksAsleep(g)]).toEqual([true, false]);
    for (const { command } of c.commands.filter((x) => /^(claim|outside|step|offers|sleepwalk)/.test(x.command))) expect(c.execute(command), command).not.toMatch(/Usage|Unknown/);
    endGame(g, 'seal');
    expect(c.execute('outside 1')).toContain('An ending has been told');
    expect(createDeveloperCommands(createWorldGame({ demo: true }), { setFlight: () => undefined, flightEnabled: () => false }).commands.map((x) => x.command)).not.toContain('outside 4');
    c.dispose();
  });

  it('reads an address, and nothing else for a stage', () => {
    expect(['0', '3', '5', '6', '-1', '2.5', 'five', '', null].map(stageOf)).toEqual([0, 3, 5, null, null, null, null, null, null]);
    const g = createWorldGame({ demo: true });
    setStage(g, 5);
    expect(outsideStage(g), 'the demo ends at the Mark').toBe(3);
    sleepwalk(g);
    expect(walksAsleep(g)).toBe(true);
  });

  it('holds the keys to what the game itself writes', () => {
    const g = createWorldGame();
    setStage(g, 5);
    expect([1, 2, 3].every((n) => g.overworld!.told.has(stepTaken(n)))).toBe(true);
    expect(g.overworld!.told.has(CLAIM)).toBe(true);
    expect([...g.overworld!.told].some((k) => k.startsWith(turnedKey('')))).toBe(false);
  });
});
