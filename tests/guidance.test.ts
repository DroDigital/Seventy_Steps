import { describe, expect, it } from 'vitest';
import { LANGS } from '../src/data/lang';
import { QUESTS } from '../src/data/quests';
import { getRegion, REGIONS } from '../src/data/regions';
import { SHUT_INS } from '../src/data/shutIns';
import { GUIDE, SIM, THREAT } from '../src/data/tuning';
import { gatePlace } from '../src/systems/checkpoints';
import type { Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame } from '../src/systems/game';
import { GATE_WALK, gateStepSystem } from '../src/systems/gateWalk';
import { fittingRealm, fitWords, guidanceSystem, landAhead, landLine, nearer, turnTo, windOf, WINDS } from '../src/systems/guidance';
import { journeySystem } from '../src/systems/journey';
import { currentLead, goalPlace, questPlace } from '../src/systems/lead';
import { speakerPlace } from '../src/systems/npcs';
import { asked, startQuest } from '../src/systems/quests';
import { horrorGrade, landGrade } from '../src/systems/threat';
import { screenX, screenY } from '../src/ui/mapView';
import { inDungeon } from '../src/world/terrain';
import { regionRect, yawOfDir } from '../src/world/worldMap';
import { goTo, record, run } from './worldHelpers';

const rectOf = (id: string) => regionRect(getRegion(id)!);
const place = (g: Game, x: number, z: number, yaw: number): void => {
  goTo(g, x, z);
  const tr = g.ecs.c.transform.get(g.player.id)!;
  tr.yaw = tr.prevYaw = yaw;
};
/** One look at the land ahead, whenever the next is due. */
const look = (g: Game): void => {
  g.frame += GUIDE.every - (g.frame % GUIDE.every);
  guidanceSystem(g);
};
/** Headed the same way for two seconds of looks: long enough to be going there. */
const goOn = (g: Game): void => {
  for (let f = 0; f < 2 * SIM.hz; f += GUIDE.every) look(g);
};
const soon = (g: Game): void => {
  g.frame += THREAT.after + 1;
  journeySystem(g);
};
/** A step into `gate`'s veil from in front of it. */
const stepIn = (g: Game, id: string): void => {
  const gate = gatePlace(id)!;
  const yaw = yawOfDir(gate.face);
  const at = (ahead: number) => ({ x: gate.x + Math.sin(yaw) * ahead, z: gate.z + Math.cos(yaw) * ahead });
  const [a, b] = [at(GATE_WALK.touch + 0.6), at(GATE_WALK.touch - 0.2)];
  goTo(g, b.x, b.z);
  const tr = g.ecs.c.transform.get(g.player.id)!;
  [tr.prev.x, tr.prev.z] = [a.x, a.z];
  gateStepSystem(g);
};

describe('2026-12-27: which way to go, and which not yet', () => {
  it('the winds are the map\'s as it is drawn: what lies to the west is drawn on the left', () => {
    const view = { cx: 0, cz: 0, scale: 1, w: 0, h: 0 };
    for (let i = 0; i < WINDS.length; i++) {
      const a = (i * Math.PI) / 4; // clockwise from the top of the map
      const to = { x: -Math.sin(a) * 100, z: Math.cos(a) * 100 };
      expect(screenX(view, to.x)).toBeCloseTo(Math.sin(a) * 100);
      expect(screenY(view, to.z)).toBeCloseTo(-Math.cos(a) * 100);
      expect(windOf({ x: 0, z: 0 }, to)).toBe(WINDS[i]);
    }
    for (const lang of LANGS) for (const w of WINDS) expect(lang.table[`wind.${w}`], `${lang.id} ${w}`).toBeTruthy();
  });

  it('the realm to go to is the one that asks least of those with something left: a lit door not yet knocked at, or a seal that holds', () => {
    const g = createWorldGame();
    expect(fittingRealm(g)).toBe('hub'); // someone is awake there
    const land = rectOf('dunwich');
    place(g, (land.x0 + land.x1) / 2, (land.z0 + land.z1) / 2, 0);
    expect(fitWords(g, 'dunwich')).toBe('Nearer your strength: Miskatonic University, to the south-west. Someone is awake there, behind a lit door.');
    for (const s of SHUT_INS) g.overworld!.met.add(s.id);
    expect(fittingRealm(g)).toBe('arkham');
    expect(fitWords(g, 'dunwich')).toBe('Nearer your strength: Arkham & the Blasted Heath, to the south.');
    expect(fitWords(g, 'arkham')).toBe(''); // nothing asks less
    g.overworld!.slain.add('boss:keziah_mason');
    expect(fittingRealm(g)).toBe('providence');
    g.overworld!.slain.add('boss:joseph_curwen');
    const next = fittingRealm(g)!;
    expect(['innsmouth', 'dunwich', 'vermont']).toContain(next);
    for (const r of REGIONS) for (const b of r.bosses) g.overworld!.slain.add(`boss:${b}`);
    expect(fittingRealm(g)).toBeNull();
    for (const [id, q] of Object.entries(QUESTS)) g.overworld!.quests.set(id, q.stages.length); // (and nobody out of doors has anything left to ask: 2026-12-28)
    expect(fitWords(g, 'vermont')).toBe('');
  });

  it('something to do is named before a land: a favour begun whose next step is within their strength, then a lit door where they stand', () => {
    const g = createWorldGame();
    const hub = rectOf('hub');
    place(g, (hub.x0 + hub.x1) / 2, (hub.z0 + hub.z1) / 2, 0);
    const ow = g.overworld!;
    expect(nearer(g)).toMatchObject({ kind: 'door', id: 'herrero' }); // the first by what its horror asks
    ow.met.add('herrero');
    expect(nearer(g)).toMatchObject({ kind: 'door', id: 'comte' });
    startQuest(g, 'cold_room');
    expect(nearer(g)).toMatchObject({ kind: 'favour', id: 'cold_room' });
    expect(fitWords(g)).toMatch(/^Nearer your strength: The Cold Room, to the [a-z-]+\.$/);
    expect(turnTo(g)).toMatchObject({ name: 'The Cold Room', at: questPlace(g, 'cold_room') });
    startQuest(g, 'the_window'); // Vermont is beyond them, whoever has asked
    expect(nearer(g)).toMatchObject({ kind: 'favour', id: 'cold_room' });
    startQuest(g, 'ward_two'); // Arkham is not; but the first is nearer what they have
    expect(nearer(g)).toMatchObject({ kind: 'favour', id: 'cold_room' });
    ow.tracked = 'ward_two'; // ...unless they have chosen it themselves
    expect(nearer(g)).toMatchObject({ kind: 'favour', id: 'ward_two' });
    expect(nearer(g, 'arkham')).toMatchObject({ kind: 'favour', id: 'cold_room' }); // and never one in the land they are warned of
    ow.tracked = null;
    Object.assign(g.player.levels, { vigour: 10, might: 9 }); // grown past the first of them, they are sent on
    expect(nearer(g)).not.toMatchObject({ id: 'cold_room' });
  });

  it('a favour that has come to its horror is named only once that horror is within their strength', () => {
    const g = createWorldGame();
    const ow = g.overworld!;
    startQuest(g, 'thirty_two');
    const last = QUESTS.thirty_two.stages.findIndex((s) => s.goal.kind === 'slay');
    ow.quests.set('thirty_two', last);
    expect(horrorGrade(g, 'charles_le_sorcier')).toBe('hard');
    expect(nearer(g)).not.toMatchObject({ id: 'thirty_two' });
    Object.assign(g.player.levels, { vigour: 1, might: 1 });
    expect(horrorGrade(g, 'charles_le_sorcier')).toBe('within');
    expect(nearer(g)).toMatchObject({ kind: 'favour', id: 'thirty_two' });
  });

  it('a favour that pays in nothing they could grow by is not one to turn to, nor is the land they already stand in', () => {
    const g = createWorldGame();
    for (const s of SHUT_INS) g.overworld!.met.add(s.id);
    expect(g.overworld!.quests.has('borrowed_reins')).toBe(true);
    for (const [id, q] of Object.entries(QUESTS)) if (id !== 'borrowed_reins') g.overworld!.quests.set(id, q.stages.length); // (nor has anybody out of doors anything to ask: 2026-12-28)
    expect(nearer(g)).toMatchObject({ kind: 'realm', id: 'arkham' });
    const land = rectOf('arkham');
    place(g, (land.x0 + land.x1) / 2, (land.z0 + land.z1) / 2, 0);
    expect(turnTo(g)).toBeNull();
    expect(fitWords(g)).toBe('');
    expect(fitWords(g, 'dunwich')).toBe('Nearer your strength: Arkham & the Blasted Heath, where you stand.');
  });

  it('headed for a border with a realm past their strength, they are told of it before it; turned away, or grown strong, they are not', () => {
    const g = createWorldGame();
    const hub = rectOf('hub');
    const mid = (hub.x0 + hub.x1) / 2;
    place(g, mid, hub.z1 - 40, 0); // facing north, to Vermont
    expect(landGrade(g, 'vermont')).toBe('beyond');
    expect(landAhead(g)).toEqual({ region: 'vermont', grade: 'beyond' });
    place(g, mid, hub.z1 - 40, Math.PI); // facing back
    expect(landAhead(g)).toBeNull();
    place(g, mid, hub.z1 - GUIDE.near - 10, 0); // too far off
    expect(landAhead(g)).toBeNull();
    place(g, hub.x0 + 40, (hub.z0 + hub.z1) / 2, -Math.PI / 2); // to Arkham, which is where they should go
    expect(landAhead(g)).toBeNull();
    place(g, hub.x1 - 40, (hub.z0 + hub.z1) / 2, Math.PI / 2); // to Providence, hard for them
    expect(landAhead(g)).toEqual({ region: 'providence', grade: 'hard' });
    Object.assign(g.player.levels, { vigour: 15, might: 14 });
    expect(landAhead(g)).toBeNull();
  });

  it('a notice says it, and a second what to turn to instead; once in a while and not at every look, and no third time', () => {
    const g = createWorldGame();
    const hub = rectOf('hub');
    place(g, (hub.x0 + hub.x1) / 2, hub.z1 - 40, 0);
    const notices = record(g, 'Notice');
    const both = ['Vermont Hills lies ahead. Its horrors are beyond you yet.', 'Nearer your strength: someone behind a lit door, to the south.'];
    goOn(g);
    goOn(g);
    expect(notices.map((n) => n.text)).toEqual(both);
    g.frame += GUIDE.again * SIM.hz;
    look(g);
    expect(notices.map((n) => n.text)).toEqual([...both, ...both]);
    g.frame += GUIDE.again * SIM.hz;
    look(g);
    expect(notices).toHaveLength(4); // they have been told, and go on: the HUD's line is enough
    expect(landAhead(g)).toEqual({ region: 'vermont', grade: 'beyond' });
  });

  it('a swerve toward a border is no heading, and says nothing; the line, once up, stands a moment past the turn away, but not into a fight or over the border', () => {
    const g = createWorldGame();
    const hub = rectOf('hub');
    const mid = (hub.x0 + hub.x1) / 2;
    const notices = record(g, 'Notice');
    for (let i = 0; i < 6; i++) { // round one tree after another, a quarter of a second toward it each time
      place(g, mid, hub.z1 - 40, 0);
      look(g);
      look(g);
      place(g, mid, hub.z1 - 40, Math.PI / 2);
      look(g);
    }
    expect(notices).toEqual([]);
    expect(landLine(g)).toBeNull();
    place(g, mid, hub.z1 - 40, 0);
    goOn(g);
    expect(notices).toHaveLength(2);
    expect(landLine(g)).toEqual({ region: 'vermont', grade: 'beyond' });
    place(g, mid, hub.z1 - 40, Math.PI);
    look(g);
    expect(landAhead(g)).toBeNull();
    expect(landLine(g)).not.toBeNull();
    g.player.knock = { npc: 'herrero', frame: g.frame, free: true, rapped: false };
    expect(landLine(g)).toBeNull(); // at once
    g.player.knock = null;
    place(g, mid, hub.z1 + 5, 0);
    expect(landLine(g)).toBeNull(); // they are in it
    place(g, mid, hub.z1 - 40, Math.PI);
    goOn(g);
    goOn(g);
    expect(landLine(g)).toBeNull(); // and gone, once they have gone from it
  });

  it('turned about by a creature that hunts them they are told of no border: they are fighting; run for it with one behind them, and they are (2026-12-29)', () => {
    const g = createWorldGame();
    const hub = rectOf('hub');
    const mid = (hub.x0 + hub.x1) / 2;
    const notices = record(g, 'Notice');
    const foe = spawnCreature(g, 'reanimated_corpse', { x: mid + 2, z: hub.z1 - 40, yaw: 0 })!;
    Object.assign(g.ecs.c.brain.get(foe)!, { state: 'engage', target: g.player.id });
    /** Two seconds of looks, `on` metres nearer the border at each, the creature with them. */
    const fight = (on: number): void => {
      for (let i = 0; i < (2 * SIM.hz) / GUIDE.every; i++) {
        place(g, mid, hub.z1 - 40 + on * i, 0);
        Object.assign(g.ecs.c.transform.get(foe)!.pos, { x: mid + 2, z: hub.z1 - 40 + on * i });
        look(g);
      }
    };
    fight(0);
    fight(0.3); // (pressed back by blows)
    expect(landAhead(g)?.region).toBe('vermont');
    expect(notices).toEqual([]);
    expect(landLine(g)).toBeNull();
    fight(1.5);
    expect(notices).toHaveLength(2);
    expect(landLine(g)?.region).toBe('vermont');
  });

  it('walked along for a minute, weaving, a border\'s line does not flicker', () => {
    const g = createWorldGame();
    const hub = rectOf('hub');
    let [flips, turns, brief] = [0, 0, 0]; // turns: the same, had the line been up only while the border is faced
    for (let walk = 0; walk < 4; walk++) {
      let [x, yaw, seed] = [hub.x0 + 60, Math.PI / 2, 7 + walk];
      let [was, faced, up] = ['', '', 0];
      for (let f = 0; f < 60 * SIM.hz; f += GUIDE.every) {
        if (f % SIM.hz === 0) {
          seed = (seed * 16807) % 2147483647; // each second another heading, up to fifty degrees toward the border or from it, as round trees
          yaw = Math.PI / 2 + ((seed / 2147483647) * 2 - 1) * 0.9;
        }
        x += (Math.sin(yaw) * 4.6 * GUIDE.every) / SIM.hz;
        place(g, x, hub.z1 - 30, yaw);
        look(g);
        const [facing, now] = [landAhead(g)?.region ?? '', landLine(g)?.region ?? ''];
        up += GUIDE.every;
        if (facing !== faced) turns++;
        faced = facing;
        if (now === was) continue;
        flips++;
        if (was && up < SIM.hz) brief++;
        [was, up] = [now, 0];
      }
    }
    expect(brief).toBe(0); // never up for less than a second
    expect(turns).toBeGreaterThan(80);
    expect(flips).toBeLessThan(turns * 0.6);
  });

  it('in a horror\'s rooms no border is ahead, near as one runs: neither the line nor a notice stands over the fight', () => {
    for (const [boss, levels] of [['dr_munoz', {}], ['voice_in_the_tomb', { vigour: 5, might: 4 }]] as const) {
      const g = createWorldGame();
      Object.assign(g.player.levels, levels);
      const at = goalPlace({ kind: 'slay', boss })!;
      expect(inDungeon(at.x, at.z), boss).toBe(true);
      for (let i = 0; i < 16; i++) {
        place(g, at.x, at.z, (i * Math.PI) / 8);
        expect(landAhead(g), `${boss}, heading ${i}`).toBeNull();
      }
      const notices = record(g, 'Notice');
      run(g, 60);
      expect(notices.filter((n) => n.text.includes('lies ahead')), boss).toEqual([]);
    }
  });

  it('nor in a horror\'s fight in the open, nor at a door they are knocking at', () => {
    const g = createWorldGame();
    const hub = rectOf('hub');
    place(g, (hub.x0 + hub.x1) / 2, hub.z1 - 40, 0);
    expect(landAhead(g)).not.toBeNull();
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    const boss = spawnCreature(g, 'keziah_mason', { x: at.x + 6, z: at.z, yaw: 0 })!;
    g.ecs.c.fight.get(boss)!.engaged = true;
    expect(landAhead(g)).toBeNull();
    g.ecs.c.fight.get(boss)!.engaged = false;
    g.player.knock = { npc: 'herrero', frame: g.frame, free: true, rapped: false };
    expect(landAhead(g)).toBeNull();
  });

  it('on the way to what they follow, on this side of a border, no warning is said; past it and still going, it is', () => {
    const g = createWorldGame();
    const notices = record(g, 'Notice');
    /** Walks straight from `from` to where the map leads, and `past` metres on. */
    const walk = (from: { x: number; z: number }, past = 0): { x: number; z: number } => {
      const to = currentLead(g)!.at!;
      const [far, yaw] = [Math.hypot(to.x - from.x, to.z - from.z), Math.atan2(to.x - from.x, to.z - from.z)];
      for (let d = 0; d <= far + past; d++) {
        place(g, from.x + Math.sin(yaw) * d, from.z + Math.cos(yaw) * d, yaw);
        if (d <= far) expect(landAhead(g), `${Math.round(far - d)} m before it`).toBeNull();
        look(g);
      }
      return to;
    };
    asked(g, 'cold_room', 'herrero'); // the first errand of the game: its bottle lies forty metres short of Providence
    const bottle = walk(speakerPlace('herrero')!);
    g.overworld!.quests.set('cold_room', QUESTS.cold_room.stages.length - 1);
    walk(bottle); // and to the doctor's rooms, a little farther along
    expect(notices).toEqual([]);
    g.overworld!.quests.set('cold_room', 1);
    walk(speakerPlace('herrero')!, 30);
    expect(notices[0]?.text).toBe('Providence & Kingsport lies ahead. Its horrors are hard at your strength.');
  });

  it('where what they followed has just been done they have yet to turn round: no border is warned of till they have left the spot', () => {
    const g = createWorldGame();
    asked(g, 'cold_room', 'herrero');
    const at = questPlace(g, 'cold_room')!; // the bottle at the theatre, a few steps from the border of Providence
    const notices = record(g, 'Notice');
    place(g, at.x + 5, at.z, Math.PI / 2);
    goOn(g);
    g.overworld!.quests.set('cold_room', 2); // it is taken up: the way is back now, and they still face the border
    goOn(g);
    goOn(g);
    expect(landAhead(g)?.region).toBe('providence');
    expect(notices).toEqual([]);
    expect(landLine(g)).toBeNull();
    for (let i = 5; i < 25; i++) { // going on toward it, they are told
      place(g, at.x + i, at.z, Math.PI / 2);
      look(g);
    }
    expect(notices).toHaveLength(2);
    expect(landLine(g)?.region).toBe('providence');
  });

  it('a gate into a realm beyond them holds them at its veil and says so, and lets them through when they press on', () => {
    const g = createWorldGame();
    const [notices, entering] = [record(g, 'Notice'), record(g, 'GateEntering')];
    stepIn(g, 'hub_australia');
    expect(entering).toHaveLength(0);
    expect(notices).toHaveLength(2);
    expect(notices[0].text).toBe('This gate leads to Pnakotus, and its horrors are beyond you yet. Press on into it to go through.');
    expect(notices[1].text).toMatch(/^Nearer your strength: someone behind a lit door/);
    const tr = g.ecs.c.transform.get(g.player.id)!;
    expect([tr.pos.x, tr.pos.z]).toEqual([tr.prev.x, tr.prev.z]); // the step was taken back
    stepIn(g, 'hub_australia'); // still held
    expect(entering).toHaveLength(0);
    g.frame += GUIDE.hold;
    stepIn(g, 'hub_australia');
    expect(entering).toHaveLength(1);
    expect(notices).toHaveLength(2);
    const h = createWorldGame(); // left alone, it warns again
    const again = record(h, 'Notice');
    stepIn(h, 'hub_australia');
    h.frame += GUIDE.gate * SIM.hz + 1;
    stepIn(h, 'hub_australia');
    expect(again).toHaveLength(4);
  });

  it('whoever has been in a realm beyond them is not held at its gate again: they know, and may have left their Echoes there', () => {
    const g = createWorldGame();
    g.events.emit('RegionEntered', { region: 'pnakotus', name: 'Pnakotus' }); // (the arrival tells them once, and the save keeps it)
    const [notices, entering] = [record(g, 'Notice'), record(g, 'GateEntering')];
    stepIn(g, 'hub_australia');
    expect(entering).toHaveLength(1);
    expect(notices).toEqual([]);
    const h = createWorldGame(); // it is that realm they know, and no other
    h.overworld!.told.add('deep:mountains');
    const held = record(h, 'GateEntering');
    stepIn(h, 'hub_australia');
    expect(held).toHaveLength(0);
  });

  it('a gate to a realm within their strength, or only hard for them, opens at the first step', () => {
    const g = createWorldGame();
    Object.assign(g.player.levels, { vigour: 15, might: 14 });
    const entering = record(g, 'GateEntering');
    stepIn(g, 'hub_australia');
    expect(entering).toHaveLength(1);
  });

  it('a fall to an ordinary foe in a realm that asks more than they have ends with the way to a better one: the first, and every few after', () => {
    const g = createWorldGame();
    const land = rectOf('dunwich');
    place(g, (land.x0 + land.x1) / 2, (land.z0 + land.z1) / 2, 0);
    const at = { ...g.ecs.c.transform.get(g.player.id)!.pos };
    const notices = record(g, 'Notice');
    const fall = (x = at.x, z = at.z): void => {
      g.events.emit('Died', { entity: g.player.id, killer: g.player.id, at: { x, y: 0, z } });
      g.events.emit('Respawned', { entity: g.player.id });
      soon(g);
    };
    const said = (): number => notices.filter((n) => n.text === 'The horrors of Dunwich & the Round Hills ask more than you have yet.').length;
    fall();
    expect(said()).toBe(1);
    expect(notices.at(-1)!.text).toMatch(/^Nearer your strength: Miskatonic University/);
    for (let i = 1; i < THREAT.again; i++) fall();
    expect(said()).toBe(1);
    fall();
    expect(said()).toBe(2);
    const before = notices.length;
    const hub = rectOf('hub');
    fall((hub.x0 + hub.x1) / 2, (hub.z0 + hub.z1) / 2); // where they belong: nothing is said
    expect(notices).toHaveLength(before);
  });
});
