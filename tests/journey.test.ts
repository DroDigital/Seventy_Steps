import { describe, expect, it } from 'vitest';
import { BOSS_STANDING } from '../src/data/bossStanding';
import { PARTS, REALM_RING } from '../src/data/journey';
import { LANGS } from '../src/data/lang';
import { PLACE_PEOPLE } from '../src/data/placePeople';
import { QUESTS } from '../src/data/quests';
import { SHUT_INS } from '../src/data/shutIns';
import { REGIONS, LANDLESS } from '../src/data/regions';
import { THREAT } from '../src/data/tuning';
import type { Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame } from '../src/systems/game';
import { gateGrade } from '../src/systems/gateWalk';
import { journeySystem, partIndex, parts } from '../src/systems/journey';
import { mainLead } from '../src/systems/lead';
import { startQuest } from '../src/systems/quests';
import { fogGrade, horrorGrade, horrorStanding, landGrade, realmDepth, standing } from '../src/systems/threat';
import { realmRows } from '../src/ui/journeyPage';
import { worldLayout } from '../src/world/placements';
import { RINGS } from './balanceModel';
import { goTo, record, run } from './worldHelpers';

const level = (g: Game, vigour: number, might: number): void => void Object.assign(g.player.levels, { vigour, might });
/** The world goes on long enough for what is owed to be said (systems/journey.ts `later`), with nothing else stepped. */
const soon = (g: Game): void => {
  g.frame += THREAT.after + 1;
  journeySystem(g);
};
const done = (g: Game, ...ids: string[]): void => ids.forEach((q) => g.overworld!.quests.set(q, QUESTS[q].stages.length));

describe('2026-11-28: the journey has a shape, and says what a realm or a horror asks', () => {
  describe('the rings and the depths', () => {
    it("every realm with land is in a ring, and the rings are the balance model's", () => {
      RINGS.forEach((ring, k) => ring.forEach((r) => expect(REALM_RING[r], r).toBe(k)));
      for (const r of REGIONS) if (!LANDLESS.has(r.id)) expect(REALM_RING[r.id], r.id).toBeDefined();
      for (const r of Object.keys(REALM_RING)) expect(REGIONS.some((x) => x.id === r), r).toBe(true);
    });

    it('a realm asks what the weakest horror holding its seal is met at, and the realms deepen ring by ring', () => {
      const sum = (id: string): number => BOSS_STANDING[id][0] + BOSS_STANDING[id][1];
      expect(realmDepth('providence')).toBe(Math.min(sum('joseph_curwen'), sum('haunter_of_the_dark')));
      expect(realmDepth('hub')).toBe(sum('dr_munoz')); // no seal: the weakest that haunts it
      expect(realmDepth('mountains')).toBe(sum('hypnos')); // its horror is a boss form with no standing: its ring's first
      expect(realmDepth('slumber_stairs')).toBeNull(); // no horror, no ring: nothing is said of it
      const deepest = (k: number): number => Math.max(...Object.keys(REALM_RING).filter((r) => REALM_RING[r] === k).map((r) => realmDepth(r)!));
      const shallowest = (k: number): number => Math.min(...Object.keys(REALM_RING).filter((r) => REALM_RING[r] === k).map((r) => realmDepth(r)!));
      for (let k = 1; k < RINGS.length; k++) expect(shallowest(k), `ring ${k}`).toBeGreaterThan(deepest(k - 1) - 1);
      expect(horrorStanding('shoggoth')).toBe(sum('hypnos'));
    });
  });

  describe('how it stands to the investigator', () => {
    it('a new investigator is within their strength where the main line sends them, and not beyond it', () => {
      const g = createWorldGame();
      expect(standing(g)).toBe(0);
      expect(landGrade(g, 'hub')).toBe('within');
      expect(landGrade(g, 'arkham')).toBe('within'); // Gilman is there: the first errand is not into a realm that warns them off
      expect(landGrade(g, 'providence')).toBe('hard');
      for (const r of ['dunwich', 'innsmouth', 'vermont', 'kn_yan', 'rlyeh', 'yuggoth', 'dreamlands']) expect(landGrade(g, r), r).toBe('beyond');
      expect(horrorGrade(g, 'dr_munoz')).toBe('within');
      expect(horrorGrade(g, 'keziah_mason')).toBe('beyond');
    });

    it('levels bought bring a horror and a realm within reach, by the bands', () => {
      const g = createWorldGame();
      const keziah = BOSS_STANDING.keziah_mason[0] + BOSS_STANDING.keziah_mason[1];
      level(g, keziah - THREAT.horror.beyond, 0);
      expect(horrorGrade(g, 'keziah_mason')).toBe('hard');
      level(g, keziah - THREAT.horror.hard, 0);
      expect(horrorGrade(g, 'keziah_mason')).toBe('within');
      level(g, 7, 6); // as Keziah is met
      expect(landGrade(g, 'providence')).toBe('within');
      expect(landGrade(g, 'vermont')).toBe('hard');
      expect(landGrade(g, 'yuggoth')).toBe('beyond');
    });

    it("a realm whose seal is broken is no longer read, and a fog reads the gravest horror still behind it", () => {
      const g = createWorldGame();
      g.overworld!.slain.add('boss:whisperer');
      expect(landGrade(g, 'vermont')).toBeNull();
      expect(fogGrade(g, ['boss:brown_jenkin', 'boss:keziah_mason'])).toBe('beyond');
      g.overworld!.slain.add('boss:keziah_mason');
      expect(fogGrade(g, ['boss:brown_jenkin', 'boss:keziah_mason'])).toBe(horrorGrade(g, 'brown_jenkin'));
      g.overworld!.slain.add('boss:brown_jenkin');
      expect(fogGrade(g, ['boss:brown_jenkin', 'boss:keziah_mason'])).toBeNull();
    });

    it('a gate reads the realm beyond it', () => {
      const g = createWorldGame();
      expect(gateGrade(g, 'dunwich_mound')).toBe('beyond'); // to K'n-yan
      level(g, 16, 15);
      expect(gateGrade(g, 'dunwich_mound')).toBe('within');
      expect(gateGrade(g, 'knyan_gate')).toBe('within'); // back to Dunwich
    });
  });

  describe('what is said to one out of their depth', () => {
    it('coming into a realm beyond them says what to turn to instead, once (that it is beyond them stands on its card)', () => {
      const g = createWorldGame();
      const notices = record(g, 'Notice');
      g.events.emit('RegionEntered', { region: 'arkham', name: 'Arkham' });
      soon(g);
      expect(notices).toHaveLength(0);
      g.events.emit('RegionEntered', { region: 'innsmouth', name: 'Innsmouth' });
      g.events.emit('RegionEntered', { region: 'innsmouth', name: 'Innsmouth' });
      expect(notices).toHaveLength(0); // not under the veil a gate lays: once they stand in the realm
      soon(g);
      expect(notices.map((n) => n.text)).toEqual(['Nearer your strength: someone behind a lit door, to the south-west.']);
      expect(g.overworld!.told.has('deep:innsmouth')).toBe(true);
    });

    it('where nothing nearer their strength can be named, it is the journal that is', () => {
      const g = createWorldGame();
      for (const s of [...SHUT_INS, ...PLACE_PEOPLE]) g.overworld!.met.add(s.id); // (and those who wait at the places: each is somebody with something to ask, until they have been met)
      for (const r of REGIONS) if (r.id !== 'innsmouth') for (const b of r.bosses) g.overworld!.slain.add(`boss:${b}`);
      const notices = record(g, 'Notice');
      g.events.emit('RegionEntered', { region: 'innsmouth', name: 'Innsmouth' });
      soon(g);
      expect(notices.map((n) => n.text)).toEqual(['Open Journey in the Journal to find a realm closer to your standing.']);
    });

    it('rising after a fall to a horror beyond them names it: at the first fall, and every few after', () => {
      const g = createWorldGame();
      const at = g.ecs.c.transform.get(g.player.id)!.pos;
      const boss = spawnCreature(g, 'keziah_mason', { x: at.x + 6, z: at.z, yaw: 0 })!;
      g.ecs.c.fight.get(boss)!.engaged = true;
      const notices = record(g, 'Notice');
      const fall = (): void => {
        g.ecs.c.fight.get(boss)!.engaged = true; // (a rising resets the fight)
        g.events.emit('Died', { entity: g.player.id, killer: boss, at: { x: at.x, y: 0, z: at.z } });
        g.events.emit('Respawned', { entity: g.player.id });
        soon(g);
      };
      const said = (): number => notices.filter((n) => n.text === 'Keziah Mason is beyond your current strength.').length;
      fall();
      expect(said()).toBe(1);
      expect(notices.at(-1)!.text).toMatch(/^Nearer your strength: /); // and what to turn to instead, in a notice after it
      for (let i = 1; i < THREAT.again; i++) fall();
      expect(said()).toBe(1);
      fall();
      expect(said()).toBe(2);
      level(g, 7, 6); // now as she is met: nothing more is said
      fall();
      expect(said()).toBe(2);
    });
  });

  it('what is said on rising is said after the rising, not within it (a HUD still showing the fall drops what it is told)', () => {
    const g = createWorldGame();
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    const boss = spawnCreature(g, 'keziah_mason', { x: at.x + 6, z: at.z, yaw: 0 })!;
    g.ecs.c.fight.get(boss)!.engaged = true;
    let dying = false; // as the HUD keeps it: its listeners come after the game's own
    const shown: string[] = [];
    g.events.on('Died', () => void (dying = true));
    g.events.on('Respawned', () => void (dying = false));
    g.events.on('Notice', (e) => void (dying || shown.push(e.text)));
    g.events.emit('Died', { entity: g.player.id, killer: boss, at: { x: at.x, y: 0, z: at.z } });
    g.events.emit('Respawned', { entity: g.player.id });
    expect(shown).toHaveLength(0);
    soon(g);
    expect(shown).toContain('Keziah Mason is beyond your current strength.');
  });

  describe('the parts', () => {
    it('every part begins at a stage of a main quest, in the order the line runs, and has its words in every language', () => {
      const main = Object.keys(QUESTS).filter((id) => QUESTS[id].main);
      let last = -1;
      for (const p of PARTS) {
        const q = QUESTS[p.quest];
        expect(q?.main, p.id).toBe(true);
        expect(p.stage, p.id).toBeLessThan(q.stages.length);
        const at = main.indexOf(p.quest) * 100 + p.stage;
        expect(at, p.id).toBeGreaterThan(last);
        last = at;
        for (const lang of LANGS) for (const k of [`part.${p.id}`, `part.${p.id}.line`] as const) expect(lang.table[k], `${lang.id} ${k}`).toBeTruthy();
      }
      for (const lang of LANGS) for (const k of ['threat.within', 'threat.hard', 'threat.beyond', 'threat.land.hard', 'threat.land.beyond'] as const) expect(lang.table[k], `${lang.id} ${k}`).toBeTruthy();
    });

    it('the main line walks through the parts, each told once as it begins', () => {
      const g = createWorldGame();
      const begun = record(g, 'PartBegun');
      run(g, 31);
      expect(partIndex(g)).toBe(0);
      expect(begun.map((e) => e.id)).toEqual(['sleepers']);
      done(g, 'sleepers');
      startQuest(g, 'witch_house');
      run(g, 31);
      expect(parts(g).map((p) => p.state)).toEqual(['done', 'now', 'ahead', 'ahead', 'ahead', 'ahead']);
      done(g, 'witch_house');
      startQuest(g, 'descent');
      run(g, 31);
      done(g, 'descent');
      startQuest(g, 'kadath');
      run(g, 31);
      expect(partIndex(g)).toBe(3);
      g.overworld!.quests.set('kadath', 1);
      run(g, 31);
      done(g, 'kadath');
      run(g, 31);
      expect(begun.map((e) => e.id)).toEqual(['sleepers', 'witch', 'stair', 'seals', 'kadath', 'key']);
      expect(begun.map((e) => e.n)).toEqual([1, 2, 3, 4, 5, 6]);
      run(g, 61);
      expect(begun).toHaveLength(6); // never twice
      done(g, 'silver_key');
      expect(partIndex(g)).toBe(PARTS.length);
    });

    it('a save from before the parts is told only the part it is in', () => {
      const g = createWorldGame();
      done(g, 'sleepers', 'witch_house', 'descent');
      startQuest(g, 'kadath');
      const begun = record(g, 'PartBegun');
      run(g, 31);
      expect(begun.map((e) => e.id)).toEqual(['seals']);
    });
  });

  describe('the seals lead to what the investigator can meet', () => {
    const sealsGame = (): Game => {
      const g = createWorldGame();
      done(g, 'sleepers', 'witch_house', 'descent');
      g.overworld!.slain.add('boss:keziah_mason');
      startQuest(g, 'kadath');
      return g;
    };
    const arena = (boss: string) => {
      const s = worldLayout().spawns.find((x) => x.id === `boss:${boss}`)!;
      return { x: s.arena?.x ?? s.at.x, z: s.arena?.z ?? s.at.z };
    };

    it('with none within their strength, the one that asks least, wherever they stand, and the line names it', () => {
      const g = sealsGame();
      const innsmouth = worldLayout().signs.find((s) => s.region === 'innsmouth')!;
      goTo(g, innsmouth.x + 2, innsmouth.z + 2);
      const lead = mainLead(g)!;
      expect(lead.at).toEqual(arena('haunter_of_the_dark')); // Providence's, met at 15: not Dagon and Hydra, a few hundred metres off
      expect(lead.text).toContain('Nearest your strength: The Haunter of the Dark, in Providence & Kingsport.');
    });

    it('with several within their strength, the nearest of them', () => {
      const g = sealsGame();
      level(g, 14, 13);
      const innsmouth = worldLayout().signs.find((s) => s.region === 'innsmouth')!;
      goTo(g, innsmouth.x + 2, innsmouth.z + 2);
      const near = ['father_dagon', 'mother_hydra'].map(arena);
      expect(near).toContainEqual(mainLead(g)!.at);
    });
  });

  describe("the journal's page", () => {
    it('lists the realms shallowest first, opening a ring past the deepest walked', () => {
      const g = createWorldGame();
      g.overworld!.region = 'hub';
      expect(realmRows(g).map((r) => r.id)).toEqual(['hub', 'arkham']);
      g.overworld!.told.add('seen:arkham');
      const rows = realmRows(g);
      expect(rows.map((r) => r.id)).toEqual(['hub', 'arkham', 'providence', 'innsmouth', 'dunwich', 'vermont']);
      expect(rows.map((r) => r.depth)).toEqual([...rows.map((r) => r.depth)].sort((a, b) => a - b));
      expect(rows.find((r) => r.id === 'hub')!.here).toBe(true);
      g.overworld!.told.add('seen:yuggoth'); // a realm walked is listed, however deep
      expect(realmRows(g).some((r) => r.id === 'court_centre')).toBe(true);
    });
  });
});
