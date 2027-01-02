// The tall man in the world (2027-01-02; systems/tallMan.ts, tallManSays.ts, world/tallManAt.ts; docs/OUTSIDENESS.md 5.4): that he has a place wherever a
// horror falls, on the hill and in every waking town, and stands in nobody's way there; that nobody sees him come or go; what he says and does at each of
// them; and that his whole road can be walked, from the first horror fallen to the throne, by talking with him.
import { describe, expect, it } from 'vitest';
import { distXZ, yawOf } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import { courtesyDeed } from '../src/data/deeds';
import { OUTSIDE } from '../src/data/outside';
import { courtesyKey, deedKey, HE_SPOKE, markedKey } from '../src/data/outsideKeys';
import { HIS_WORK } from '../src/data/questsTallMan';
import { refused } from '../src/data/asks/tallManSteps';
import { QUESTS } from '../src/data/quests';
import { mannerOf } from '../src/data/speech';
import { AT_THE_CORNER, COURTESIES, EVENING, FIRST_WORD, KINDNESSES, SENT_FOR, STRUCK, WHERE_HE_IS, WHO_ARE_YOU } from '../src/data/tallMan';
import { HIS_HILL, HIS_KINDNESS } from '../src/data/tallManTuning';
import { answer, openAsks, type Answer } from '../src/systems/answers';
import { WAKING_REALMS } from '../src/systems/claimLands';
import type { Game } from '../src/systems/components';
import { createGame, createWorldGame, stepGame } from '../src/systems/game';
import { joinCompanion, leaveCompanion } from '../src/systems/coop';
import { talk } from '../src/systems/npcs';
import { offered } from '../src/systems/offers';
import { claim, deed, outsideness, outsideStage, signed, undoStep } from '../src/systems/outsideness';
import { heraldOpen } from '../src/systems/outsideness';
import { unseen } from '../src/systems/placeFolk';
import { landsFallen, stepDue } from '../src/systems/steps';
import { setStage } from '../src/systems/outsideLever';
import { MUTTER } from '../src/data/peopleTuning';
import { HEARD, SIM } from '../src/data/tuning';
import { speakerDef } from '../src/data/speakers';
import { TALL_MAN_ECHOES } from '../src/data/tallManEchoes';
import { parseSave, snapshot } from '../src/systems/save';
import { hisHush, tallMan } from '../src/systems/tallMan';
import { hisParting } from '../src/systems/tallManSays';
import { worldLayout } from '../src/world/placements';
import { poiSitesOf } from '../src/world/poiSites';
import { bodyFits, cornerIn, fallSpots, hillBook, hillSpot, holds, waysOut, walksTo } from '../src/world/tallManAt';
import { createWorldCollision } from '../src/world/worldCollision';
import { goTo, record, run as steps, sendAway } from './worldHelpers';

/** Steps on, with nobody about who would hunt the investigator: this is about one man only. */
function run(g: Game, n: number): void {
  for (let i = 0; i < n; i++) {
    sendAway(g);
    steps(g, 1);
  }
}

const world = createWorldCollision();
const horrors = worldLayout().spawns.filter((s) => s.id.startsWith('boss:'));
const spawnOf = (id: string) => horrors.find((s) => s.id === `boss:${id}`)!;

/** A game in which the thing in the sky has been seen. */
const begun = (): Game => {
  const g = createWorldGame({});
  claim(g);
  return g;
};
/** The investigator stands in the middle of where a horror is fought, and it lies there. */
function fall(g: Game, id: string): void {
  const s = spawnOf(id);
  for (const x of horrors) if (x !== s && x.arena && distXZ(x.arena, s.arena!) < 2) g.overworld!.slain.add(x.id); // (whoever was with it)
  g.overworld!.slain.add(s.id);
  const best = fallSpots(world, s.id)[0]!;
  const k = 4.2 / distXZ(best, s.arena!);
  goTo(g, s.arena!.x - (best.x - s.arena!.x) * k, s.arena!.z - (best.z - s.arena!.z) * k, 0); // (a few steps off the middle, which may be a pit)
  run(g, 2);
}
/** Turns him about where he stands, until the tall man is there; gives how long that took, or null. */
function comes(g: Game, steps = 600): number | null {
  for (let i = 0; i < steps; i++) {
    run(g, 1);
    if (tallMan(g)) return i;
  }
  return null;
}
const at = (g: Game) => g.ecs.c.transform.get(tallMan(g)!.e)!.pos;
/** Goes up to him and speaks with him; gives what he says. */
function speak(g: Game): readonly string[] {
  const p = at(g);
  const me = g.ecs.c.transform.get(g.player.id)!;
  const a = yawOf(me.pos.x - p.x, me.pos.z - p.z);
  me.pos = { x: p.x + Math.sin(a) * 1.5, y: me.pos.y, z: p.z + Math.cos(a) * 1.5 };
  const said = record(g, 'Talked');
  talk(g, tallMan(g)!.who);
  return said[0]!.lines;
}
const says = (g: Game, who: string, id: string): Answer => {
  const row = openAsks(g, who).rows.find((r) => r.id === id);
  if (!row) throw new Error(`${who}: no row ${id} among ${openAsks(g, who).rows.map((r) => r.id).join(', ')}`);
  return answer(g, who, row);
};
/** Answers what he asks, until he asks `what`, or nothing more. */
function hears(g: Game, who: string, what = ''): string | undefined {
  for (let i = 0; i < 6; i++) {
    const q = openAsks(g, who).question;
    if (!q || q.id === what) return q?.id;
    answer(g, who, openAsks(g, who).rows.find((r) => r.kind === 'reply')!);
  }
  return undefined;
}
/** The talk is over, and the investigator goes, and looks the other way. */
function looksAway(g: Game, steps = 60): void {
  g.player.listening = null;
  const p = at(g);
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const a = yawOf(me.x - p.x, me.z - p.z);
  goTo(g, p.x + Math.sin(a) * 7, p.z + Math.cos(a) * 7, a);
  run(g, steps);
}

describe('where he stands', { timeout: 120_000 }, () => {
  it('has places wherever a horror falls, on more than one side, and every one holds and is in nobody\'s way', () => {
    for (const s of horrors) {
      const mid = s.arena!;
      const spots = fallSpots(world, s.id);
      expect(spots.length, s.id).toBeGreaterThan(5);
      const sides = new Set(spots.map((p) => Math.floor(((yawOf(p.x - mid.x, p.z - mid.z) + Math.PI) / (Math.PI * 2)) * 4)));
      expect(sides.size, `${s.id}: on how many sides`).toBeGreaterThan(1);
      const ways = waysOut(s.id);
      expect(ways.length, `${s.id}: a way out`).toBeGreaterThan(0);
      for (const p of spots) {
        expect(holds(world, p), `${s.id}: ground`).toBe(true);
        for (const w of ways) expect(distXZ(w.at, p), `${s.id}: a door`).toBeGreaterThan(3.3);
        for (const t of worldLayout().tomes) expect(distXZ(t.at, p), `${s.id}: ${t.name}`).toBeGreaterThan(2.5);
        for (const x of [...worldLayout().signs, ...worldLayout().gates]) expect(distXZ(x, p), `${s.id}: a sign or a gate`).toBeGreaterThan(4.9);
        expect(distXZ(mid, p)).toBeLessThan(13);
      }
    }
  });

  it('has a place by the white stone on the hill, within an arm\'s length of the book', () => {
    const [p, book] = [hillSpot(world)!, hillBook()!];
    expect(distXZ(p, book)).toBeLessThan(2.6);
    expect(bodyFits(world, p, 0.45)).toBe(true);
    expect(HIS_HILL.poi).toBe('arkham_meadow_hill');
  });

  it('has an inner corner in every waking town, into which one can step and out of which one can go', () => {
    for (const land of WAKING_REALMS) {
      const c = cornerIn(world, land)!;
      expect(c, land).not.toBeNull();
      const out = (m: number) => ({ x: c.x + Math.sin(c.yaw) * m, z: c.z + Math.cos(c.yaw) * m });
      expect(bodyFits(world, out(0.8), 0.4), land).toBe(true);
      expect(walksTo(world, out(5), out(0.8)), land).toBe(true);
    }
  });

  it('is nowhere before the thing in the sky has been seen, and nowhere where nothing has fallen', () => {
    const g = createWorldGame({});
    fall(g, 'black_man');
    expect(comes(g, 300)).toBeNull();
    const h = begun();
    goTo(h, spawnOf('black_man').arena!.x + 20, spawnOf('black_man').arena!.z);
    expect(comes(h, 120)).toBeNull();
  });

  it.each(horrors.map((s) => [s.entity, s.region]))('comes unseen to where %s has fallen', (id, land) => {
    const g = begun();
    for (const who of ['merluzzo', 'zamacona', 'johansen', 'carter']) g.overworld!.met.add(who);
    fall(g, id);
    if (!COURTESIES[land]) return void expect(comes(g, 60), land).toBeNull(); // (beside the throne he is the Court's own)
    const took = comes(g);
    expect(took, `${id}: he comes`).not.toBeNull();
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    const c = g.camera;
    const off = Math.abs(Math.atan2(Math.sin(yawOf(at(g).x - c.pos.x, at(g).z - c.pos.z) - c.yaw), Math.cos(yawOf(at(g).x - c.pos.x, at(g).z - c.pos.z) - c.yaw)));
    expect(off > 0.95 || unseen(g, at(g), 1.95), 'nobody sees him come').toBe(true);
    expect(distXZ(at(g), me)).toBeGreaterThan(3.3);
    expect(g.ecs.c.npc.get(tallMan(g)!.e)).toBe('tall_man_here');
  });
});

describe('the first meeting', () => {
  it('he speaks first, to one\'s back; he thanks, offers, is told one thing, does it at once, says where he is, and is gone', () => {
    const g = begun();
    const said = record(g, 'Said');
    const done = record(g, 'Kindness');
    fall(g, 'dr_munoz');
    g.ecs.c.health.get(g.player.id)!.hp = 20;
    expect(comes(g)).not.toBeNull();
    const [p, mid] = [at(g), spawnOf('dr_munoz').arena!];
    goTo(g, (p.x + mid.x) / 2, (p.z + mid.z) / 2, yawOf(mid.x - p.x, mid.z - p.z)); // his back to him
    run(g, 400);
    expect(said.map((s) => s.text)).toEqual(['Good evening. I did not like to interrupt.']);
    const lines = speak(g);
    expect(lines).toEqual([COURTESIES.hub!.thanks, KINDNESSES.wounds[0]]); // (his first word is not said twice)
    expect(openAsks(g, 'tall_man_here').question?.asks).toEqual([COURTESIES.hub!.wants]);
    expect(says(g, 'tall_man_here', 'who').lines).toEqual([WHO_ARE_YOU[0]]);
    expect(openAsks(g, 'tall_man_here').rows.map((r) => r.id)).toEqual(['told', 'rather_not', 'leave']); // (who he is, once at a meeting)
    expect(says(g, 'tall_man_here', 'told').lines).toEqual([COURTESIES.hub!.said, WHERE_HE_IS]);
    const health = g.ecs.c.health.get(g.player.id)!;
    expect(health.hp).toBe(health.max);
    expect(done).toMatchObject([{ what: 'wounds', land: 'hub' }]);
    expect(g.overworld!.told.has(deedKey(courtesyDeed('hub'))) && g.overworld!.told.has(courtesyKey('hub'))).toBe(true);
    expect(openAsks(g, 'tall_man_here').rows).toEqual([]);
    looksAway(g);
    expect(tallMan(g)).toBeNull();
    expect(comes(g, 400)).toBeNull(); // and does not come again for what has been settled
  });

  it('whoever goes without an answer is told where he is, and finds him there again', () => {
    const g = begun();
    fall(g, 'dr_munoz');
    comes(g);
    speak(g);
    expect(hisParting(g, 'tall_man_here')).toEqual([WHERE_HE_IS]);
    expect(hisParting(g, 'tall_man_here')).toEqual([]); // once
    looksAway(g);
    expect(tallMan(g)).not.toBeNull();
    const again = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    fall(again, 'dr_munoz');
    expect(comes(again)).not.toBeNull();
    expect(speak(again)[0]).toBe(COURTESIES.hub!.thanks);
  });

  it('nobody who looks straight at him sees him go: he walks off himself', () => {
    const g = begun();
    fall(g, 'black_man');
    for (const w of waysOut('boss:black_man')) { // (he came in by the gate, and it stands open behind him)
      goTo(g, w.at.x - w.out.x * 3, w.at.z - w.out.z * 3);
      run(g, 240);
    }
    fall(g, 'black_man');
    comes(g);
    speak(g);
    says(g, 'tall_man_here', 'told');
    g.player.listening = null;
    const from = { ...at(g) };
    let far = 0;
    for (let i = 0; i < 6000 && tallMan(g); i++) {
      const [p, me] = [at(g), g.ecs.c.transform.get(g.player.id)!.pos];
      g.camera.yaw = g.camera.prevYaw = yawOf(p.x - me.x, p.z - me.z);
      far = Math.max(far, distXZ(p, from));
      run(g, 1);
    }
    expect(far).toBeGreaterThan(2);
    expect(tallMan(g)).toBeNull();
  });

  it('he says nothing in the mountains, and that is no first meeting', () => {
    const g = begun();
    fall(g, 'shoggoth');
    comes(g);
    run(g, 300);
    const lines = speak(g);
    expect(lines.map(mannerOf)).toEqual(['seen']);
    expect(openAsks(g, 'tall_man_here').rows.map((r) => r.id)).toEqual(['told', 'rather_not', 'leave']);
    expect(says(g, 'tall_man_here', 'told').lines.map(mannerOf)).toEqual(['seen']);
    expect(g.overworld!.told.has(HE_SPOKE)).toBe(false);
  });
});

describe('what he offers', () => {
  const offer = (change: (g: Game) => void): { g: Game; line: string } => {
    const g = begun();
    fall(g, 'dr_munoz');
    change(g);
    comes(g);
    return { g, line: speak(g).at(-1)! };
  };
  it('is what is wanting, and is done at once', () => {
    const doses = offer((g) => void (g.player.reagent = 0));
    expect(doses.line).toBe(KINDNESSES.doses[0]);
    says(doses.g, 'tall_man_here', 'told');
    expect(doses.g.player.reagent).toBe(doses.g.player.reagentMax);

    const place = offer(() => undefined);
    expect(place.line).toBe(KINDNESSES.place[0]);
    says(place.g, 'tall_man_here', 'told');
    expect(poiSitesOf('hub').filter((s) => place.g.overworld!.told.has(markedKey(s.def.id)))).toHaveLength(1);

    const more = offer((g) => poiSitesOf('hub').forEach((s) => g.overworld!.told.add(`poi:${s.def.id}`)));
    expect(more.line).toBe(KINDNESSES.more[0]);
    says(more.g, 'tall_man_here', 'told');
    expect(more.g.player.echoes).toBe(HIS_KINDNESS.echoes);
  });

  it('turned down costs nothing, is not asked again, and leaves the horror\'s Echoes a tenth heavier', () => {
    const { g } = offer(() => undefined);
    const paid = record(g, 'Echoes');
    const before = outsideness(g);
    says(g, 'tall_man_here', 'rather_not');
    expect(paid).toHaveLength(1);
    expect(paid[0]!.amount).toBeGreaterThan(10);
    expect(outsideness(g)).toBeLessThanOrEqual(before);
    looksAway(g);
    expect(tallMan(g)).toBeNull();
    fall(g, 'charles_le_sorcier');
    expect(comes(g, 300)).toBeNull();
    expect(offered(g).some((o) => o.kind === 'courtesy')).toBe(false);
  });
});

/** He is met for the first time at the university; then the hill. */
function toTheHill(g: Game): void {
  const s = hillSpot(world)!;
  goTo(g, s.x + 32, s.z + 32, 0);
  run(g, 30);
  goTo(g, s.x - Math.sin(s.yaw) * 3, s.z - Math.cos(s.yaw) * 3, s.yaw);
  comes(g, 300);
}
/** Another meeting: he has gone somewhere, and come back. */
const parted = (g: Game): void => g.events.emit('Travelled', { via: 'sign', to: 'hub_quad', name: '' });

describe('on the hill', () => {
  const met = (): Game => {
    const g = begun();
    fall(g, 'dr_munoz');
    comes(g);
    speak(g);
    says(g, 'tall_man_here', 'told');
    looksAway(g);
    parted(g);
    return g;
  };

  it('is there from the first word on, and says a word on the evening, by turns, never the same twice running', () => {
    const g = met();
    const heard: string[] = [];
    for (let i = 0; i < EVENING.length + 1; i++) {
      toTheHill(g);
      expect(tallMan(g)?.who).toBe('tall_man');
      heard.push(...speak(g));
      g.player.listening = null;
      parted(g);
    }
    const evenings = heard.filter((l) => EVENING.includes(l));
    expect(evenings.slice(0, EVENING.length)).toEqual(EVENING);
    evenings.forEach((l, i) => i && expect(l).not.toBe(evenings[i - 1]));
  });

  it('asks for nothing to do but what can be done', () => {
    const g = met();
    toTheHill(g);
    speak(g);
    hears(g, 'tall_man');
    const work = openAsks(g, 'tall_man').rows.find((r) => r.say === 'Is there something I can do?');
    if (!HIS_WORK.errands) expect(work?.id).toBe('work_none');
    expect(HIS_WORK.errands).toBe('the_chalk_has_run' in QUESTS); // (whoever builds the errands says so)
  });

  it('asks for a step once, and a no is the end of it, until the investigator speaks of it himself', () => {
    const g = met();
    setStage(g, 2);
    while (stepDue(g) !== 1) deed(g, Object.keys(COURTESIES).map(courtesyDeed).find((d) => !g.overworld!.told.has(deedKey(d)))!);
    parted(g);
    toTheHill(g);
    speak(g);
    expect(hears(g, 'tall_man', 'oath')).toBe('oath');
    says(g, 'tall_man', 'not_yet');
    expect(openAsks(g, 'tall_man').rows.some((r) => r.id === 'about_the_page')).toBe(false); // not in the same breath
    parted(g);
    talk(g, 'tall_man');
    expect(openAsks(g, 'tall_man').question?.id).not.toBe('oath');
    hears(g, 'tall_man');
    expect(says(g, 'tall_man', 'about_the_page').lines).toEqual(['[pleasantly] Have you?']);
    expect(openAsks(g, 'tall_man').question?.id).toBe('oath');
    talk(g, 'tall_man'); // he went without an answer: it is shut again
    expect(openAsks(g, 'tall_man').question?.id).not.toBe('oath');
    says(g, 'tall_man', 'about_the_page');
    says(g, 'tall_man', 'sign');
    expect(signed(g, 1)).toBe(true);
    expect(g.overworld!.told.has(refused(1))).toBe(false);
    undoStep(g);
    parted(g);
    talk(g, 'tall_man');
    if (stepDue(g) === 1) expect(hears(g, 'tall_man', 'oath')).toBe('oath'); // undone, it can be asked for once more
  });
});

describe('at the corner', () => {
  it('is behind whoever steps in, once the Oath is taken, and gone when one looks round after a word', () => {
    for (const oath of [false, true]) {
      const g = begun();
      setStage(g, oath ? 3 : 1);
      g.overworld!.told.add(HE_SPOKE);
      const c = cornerIn(world, 'dunwich')!;
      const into = (m: number): void => goTo(g, c.x + Math.sin(c.yaw) * m, c.z + Math.cos(c.yaw) * m, c.yaw + Math.PI);
      into(20);
      run(g, 30);
      into(1);
      const took = comes(g, 300);
      if (!oath) {
        expect(took).toBeNull();
        continue;
      }
      expect(took).not.toBeNull();
      expect(distXZ(at(g), g.ecs.c.transform.get(g.player.id)!.pos)).toBeLessThan(7);
      expect(tallMan(g)!.who).toBe('tall_man_corner');
      talk(g, 'tall_man_corner');
      run(g, 30);
      g.player.listening = null;
      goTo(g, c.x + Math.sin(c.yaw) * 12, c.z + Math.cos(c.yaw) * 12, c.yaw);
      run(g, 30);
      expect(tallMan(g)).toBeNull();
      into(1);
      expect(comes(g, 200)).toBeNull(); // not again until one has been away
      into(20);
      run(g, 30);
      into(1);
      expect(comes(g, 300)).not.toBeNull();
      expect(AT_THE_CORNER).toHaveLength(3);
    }
  });
});

describe('what comes back of what he was told', () => {
  const told = (rested: boolean): { g: Game; heard: string[] } => {
    const g = begun();
    g.overworld!.met.add('peaslee');
    fall(g, 'dr_munoz');
    comes(g);
    speak(g);
    says(g, 'tall_man_here', 'told');
    looksAway(g);
    if (rested) g.events.emit('Rested', { sign: 'x', name: 'x' });
    const heard = record(g, 'Overheard');
    const him = [...g.ecs.c.npc].find(([, id]) => id === 'peaslee')![0];
    const p = g.ecs.c.transform.get(him)!.pos;
    goTo(g, p.x + 2, p.z, 0);
    g.overworld!.heardAt = -Infinity;
    steps(g, MUTTER.afterPlace * SIM.hz + HEARD.look * 4); // (the place has its own line first)
    return { g, heard: heard.map((h) => h.text) };
  };
  it('is heard once, and not before the next rest', () => {
    const line = TALL_MAN_ECHOES.hub!.line;
    expect(told(false).heard).not.toContain(line);
    expect(told(true).heard.filter((l) => l === line)).toHaveLength(1);
  });
  it('has somebody to say it in every land, and a second where the first may be past muttering', () => {
    for (const [land, e] of Object.entries(TALL_MAN_ECHOES)) for (const x of [e, e.or]) if (x) expect(speakerDef(x.who), `${land}: ${x.who}`).toBeDefined();
  });
});

describe('struck', () => {
  it('he says one thing and goes, and is there at the next meeting', () => {
    const g = begun();
    const said = record(g, 'Said');
    fall(g, 'dr_munoz');
    comes(g);
    run(g, 400);
    const p = at(g);
    g.events.emit('Shot', { shooter: g.player.id, from: { x: p.x - 3, y: p.y + 1.3, z: p.z }, to: { x: p.x + 3, y: p.y + 1.3, z: p.z } } as never);
    run(g, 1);
    expect(said.at(-1)!.text).toBe(STRUCK[0]!.replace('[mildly] ', ''));
    looksAway(g);
    expect(tallMan(g)).toBeNull();
    expect(comes(g, 300)).toBeNull();
    parted(g);
    expect(comes(g)).not.toBeNull();
  });
});

describe('his road, by talking with him', () => {
  it('from the first horror fallen to the throne: every step asked for by him, sent for once, and never two at one meeting', () => {
    const g = begun();
    for (const who of ['merluzzo', 'zamacona', 'johansen', 'carter']) g.overworld!.met.add(who);
    const steps: number[] = [];
    const heard: string[] = [];
    g.events.on('Signed', ({ n }) => steps.push(n));
    const order = [...new Map(horrors.filter((s) => COURTESIES[s.region]).map((s) => [s.region, s.entity])).values()];
    const upTheHill = (): void => {
      parted(g);
      toTheHill(g);
      heard.push(...speak(g));
      const before = steps.length;
      for (let k = 0; k < 6; k++) {
        const open = openAsks(g, 'tall_man').question;
        if (!open) break;
        const row = openAsks(g, 'tall_man').rows.find((r) => r.kind === 'reply')!;
        heard.push(...answer(g, 'tall_man', row).lines);
      }
      expect(steps.length - before).toBeLessThan(2);
      g.player.listening = null;
      parted(g);
    };
    for (const id of order) {
      const due = stepDue(g);
      fall(g, id);
      const body = g.ecs.spawn();
      g.ecs.c.transform.set(body, { pos: { ...g.ecs.c.transform.get(g.player.id)!.pos }, prev: { x: 0, y: 0, z: 0 }, yaw: 0, prevYaw: 0 });
      g.ecs.c.origin.set(body, `boss:${id}`);
      g.events.emit('Vanquished', { entity: body, name: id });
      expect(comes(g), id).not.toBeNull();
      heard.push(...speak(g));
      heard.push(...says(g, 'tall_man_here', 'told').lines);
      looksAway(g);
      if (due || stepDue(g)) upTheHill();
    }
    for (let k = 0; k < 4 && stepDue(g); k++) upTheHill();
    expect(steps).toEqual([1, 2, 3]);
    expect(landsFallen(g).length).toBeGreaterThan(OUTSIDE.lands[2]!);
    expect(outsideStage(g)).toBe(5);
    expect(heard.filter((l) => l === FIRST_WORD || l === WHERE_HE_IS)).toHaveLength(2 - Number(!heard.includes(FIRST_WORD)));
    for (const line of Object.values(SENT_FOR)) expect(heard.filter((l) => l === line).length).toBeLessThan(2);
    expect(heraldOpen(g) || outsideness(g) < OUTSIDE.herald).toBe(true); // (what is lacking then is lacking in the sum alone, which his errands and his stones fill: their own tests)
  }, 60_000);
});

describe('two players, the arena and the demo', () => {
  it('he is one man for both of them, and a hand that the companion holds out moves nothing of the other\'s', () => {
    const g = begun();
    joinCompanion(g);
    fall(g, 'dr_munoz');
    expect(comes(g)).not.toBeNull();
    expect([...g.ecs.c.model].filter(([, m]) => m === 'npc:tall_man')).toHaveLength(1);
    speak(g);
    says(g, 'tall_man_here', 'told');
    expect(g.overworld!.told.has(courtesyKey('hub'))).toBe(true);
    looksAway(g);
    leaveCompanion(g);
    expect(tallMan(g)).toBeNull();
  });
  it('the arena and the bestiary have no world, and nobody is set down in them', () => {
    const g = createGame({ creature: 'wilbur_whateley' });
    for (let i = 0; i < 400; i++) stepGame(g, emptyInput());
    expect(tallMan(g)).toBeNull();
    expect(hisHush(g)).toBe(0);
  });
  it('in the demo he asks for the Oath at the most, and stands at no corner', () => {
    const g = createWorldGame({ demo: true } as never);
    claim(g);
    g.overworld!.told.add(HE_SPOKE);
    for (const land of ['hub', 'arkham']) deed(g, courtesyDeed(land));
    setStage(g, 1);
    const due = stepDue(g);
    expect(due === null || due === 1).toBe(true);
    for (const c of WAKING_REALMS) {
      const spot = cornerIn(g.world, c);
      if (!spot) continue;
      goTo(g, spot.x, spot.z, 0);
      run(g, 60);
      expect(tallMan(g)?.who ?? '', c).not.toBe('tall_man_corner');
    }
  });
});
