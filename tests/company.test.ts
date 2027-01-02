import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { BUTTONS, emptyInput } from '../src/core/input';
import { ACTIONS } from '../src/core/bindings';
import { COMPANY, COMPANY_DEFS, COMPANY_KINDS, companyKey, keepsAt, type CompanyKind } from '../src/data/companyStirs';
import { KITTEN } from '../src/data/kitten';
import { STIR_DEFS, STIR_KINDS, STIRS, type Worth } from '../src/data/limbStirs';
import type { HitDef } from '../src/data/moves';
import { NPCS } from '../src/data/npcs';
import { REGIONS } from '../src/data/regions';
import { SHUT_INS } from '../src/data/shutIns';
import { STANDING, type Standing } from '../src/data/standing';
import { WEAPON_IDS, WEAPONS } from '../src/data/weapons';
import { comes, comesIf, companyHeard, companyMean, companySystem, grownTo, hangsOnHim, visitNow } from '../src/systems/company';
import { againstSong, registerAgainst } from '../src/systems/againstSong';
import { SECOND_LINE } from '../src/systems/claimSung';
import { companySigns, looksAfter, registerCompanySigns, signNow, signOf, SIGNS, STREET, streetNow } from '../src/systems/companySigns';
import { createGame, stepGame } from '../src/systems/game';
import type { GameEvents } from '../src/systems/gameEvents';
import { setStage } from '../src/systems/outsideLever';
import { inTheirMidst, midstNow, midstWaits, registerMidst } from '../src/systems/midst';
import { createOverworld } from '../src/systems/overworld';
import { leaveParcel, parcelNow, takeParcel } from '../src/systems/parcel';
import { setSanity } from '../src/systems/sanity';
import { setStanding } from '../src/systems/standingLever';
import { stirringFrom } from '../src/systems/stirClock';
import { bareAt, bareNear } from '../src/world/bareGround';
import { shutInSpot } from '../src/world/shutInAt';

const HZ = 60;

/** Him on a step of the other road, in Arkham; a foe that does nothing `left` degrees to his left and so many metres off, or none (`away` 0). */
function scene(at: Standing, { away = 0, left = 90, state = 'engage', id = 'deep_one', seed = 5 } = {}) {
  const g = createGame({ bare: true, creature: id, luck: false, seed } as Parameters<typeof createGame>[0]);
  const c = g.ecs.c;
  const me = g.player.id;
  const foe = [...c.dread].find(([, d]) => d.id === id)![0];
  g.overworld = createOverworld('arkham');
  setStanding(g, at);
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
    put(foe, Math.sin(a) * away, Math.cos(a) * away, state === 'engage' ? a + Math.PI : a);
    Object.assign(c.brain.get(foe)!, { cooldown: 1e9, speed: 0, state, target: state === 'engage' ? me : null });
    c.health.get(foe)!.hp = c.health.get(foe)!.max = 4000;
  }
  const hits: GameEvents['Hit'][] = [];
  const said: string[] = [];
  g.events.on('Hit', (e) => void hits.push(e));
  g.events.on('CareSeen', ({ words }) => void said.push(words));
  const step = (n = 1, input = emptyInput()): void => {
    for (let i = 0; i < n; i++) {
      for (const e of [...c.brain.keys()]) if (e !== foe) g.ecs.despawn(e);
      stepGame(g, input);
    }
  };
  step();
  return { g, me, foe, hits, said, step };
}

/** Somewhere on a road by Arkham, where a thing a hand high is seen; and somewhere in the long grass. */
const [ROAD, GRASS] = [true, false].map((bare) => {
  for (let i = 0; i < 4000; i++) {
    const [x, z] = [-240 + (i % 60) * 4, 120 + Math.floor(i / 60) * 4];
    if (bare ? bareAt(x, z) : !bareNear(x, z, COMPANY.bare + 4)) return { x, z };
  }
  throw new Error('no such place');
}) as [{ x: number; z: number }, { x: number; z: number }];

/** Seconds of play at which one begins, over so many minutes of standing under the sky. */
function begins(at: Standing, minutes: number, sane = 100, seed = 5): { when: number; kind: CompanyKind }[] {
  const { g, me } = scene(at, { seed });
  Object.assign(g.ecs.c.transform.get(me)!.pos, ROAD);
  const out: { when: number; kind: CompanyKind }[] = [];
  let was: unknown = null;
  for (let i = 0; i < minutes * 60 * HZ; i++) {
    if (i % 600 === 0) setSanity(g, sane);
    g.frame++;
    companySystem(g); // (the rule alone: nothing else of the game has a say in it)
    const now = visitNow(g);
    if (now && now !== was) out.push({ when: i / HZ, kind: now.kind });
    was = now;
  }
  return out;
}

const shares = (defs: readonly { worth: Worth; often: number }[]): Record<Worth, number> => {
  const all = defs.reduce((n, d) => n + d.often, 0);
  const of = (w: Worth): number => defs.filter((d) => d.worth === w).reduce((n, d) => n + d.often, 0) / all;
  return { none: of('none'), help: of('help'), nuisance: of('nuisance') };
};

describe('what comes to him of itself on the road of those he stood by (docs/OUTSIDENESS.md 8.5)', () => {
  it('is nobody’s to ask for: there is no button and no move for it', () => {
    expect([...ACTIONS, ...BUTTONS].filter((a) => /cat|kitten|company/.test(a))).toEqual([]);
    for (const w of WEAPON_IDS) expect(Object.keys(WEAPONS[w].moves).filter((m) => /cat|kitten|company/.test(m)), w).toEqual([]);
  });

  it('never comes before the second step, and draws nothing from the game’s chance on any', () => {
    for (const at of [0, 1] as const) expect(begins(at, 20), `step ${at}`).toEqual([]);
    const [neither, far] = [scene(0), scene(5)];
    comes(far.g, 'walk');
    neither.step(900);
    far.step(900);
    expect(neither.g.rng()).toBe(far.g.rng()); // (the fights of whoever is on this road are dealt like anybody's)
    expect(neither.g.overworld!.stirring).toBeUndefined();
  });

  it('comes every few minutes, oftener with each step and with a sounder mind, never twice within a minute and never the same twice running', () => {
    const mean = (at: Standing, sane: number): number => {
      const all: number[] = [];
      for (const seed of [1, 2, 3]) {
        const list = begins(at, 130, sane, seed);
        list.slice(1).forEach((b, i) => {
          all.push(b.when - list[i]!.when);
          expect(b.kind, 'the same twice running').not.toBe(list[i]!.kind);
        });
      }
      expect(Math.min(...all), `step ${at}, ${sane}`).toBeGreaterThanOrEqual(STIRS.least);
      expect(Math.max(...all) / Math.min(...all), 'nobody can count on it').toBeGreaterThan(1.3);
      return all.reduce((a, b) => a + b) / all.length / 60;
    };
    const five = mean(5, 100);
    expect(five).toBeGreaterThan(2.4);
    expect(five).toBeLessThan(5);
    expect(mean(5, 5)).toBeGreaterThan(five * 1.25);
    expect(mean(3, 100)).toBeGreaterThan(five * 1.15);
  }, 120_000);

  it('has the means the author was told, and the limbs’ own turned round', () => {
    expect([2, 3, 4, 5].map((s) => [companyMean(s as 2, 100), companyMean(s as 2, 0)])).toEqual([[7, 11], [5, 8], [4, 6.5], [3.5, 5.5]]);
  });

  it('gives no more, taken together, than the limbs of the other road do: weight for weight', () => {
    const [ours, theirs] = [shares(COMPANY_KINDS.map((k) => COMPANY_DEFS[k])), shares(STIR_KINDS.map((k) => STIR_DEFS[k]))];
    for (const w of ['none', 'help', 'nuisance'] as const) expect(Math.abs(ours[w] - theirs[w]), w).toBeLessThan(0.02);
  });

  it('ends when a name is lost or the other road is taken, and the clock with it', () => {
    for (const lose of [(g: ReturnType<typeof scene>['g']) => setStanding(g, 1), (g: ReturnType<typeof scene>['g']) => setStage(g, 5)]) {
      const { g, step } = scene(4);
      const v = comes(g, 'walk');
      step(30);
      expect(visitNow(g)).toBe(v);
      lose(g);
      step(2);
      expect(visitNow(g)).toBeNull();
      expect(v.over, 'it goes, as an animal goes: the picture is told').toBe(true);
    }
    const { g, step } = scene(3);
    step(3);
    expect(g.overworld!.stirring).toBeDefined();
    setStanding(g, 1);
    step(2);
    expect(g.overworld!.stirring).toBeUndefined();
  });

  it('keeps the clock in the save, whichever road’s it is, and an old save has none', () => {
    expect(stirringFrom(undefined)).toBeUndefined();
    expect(stirringFrom({ since: 3, gone: 0.2, due: 1.1, last: 'wash' })).toEqual({ since: 3, gone: 0.2, due: 1.1, last: 'wash' });
    expect(stirringFrom({ since: 3, gone: 0.2, due: 1.1, last: 'a dragon' })!.last).toBeNull();
  });

  it('grows with the steps, and is there from the second', () => {
    for (const [step, grown] of [[0, 0], [1, 0], [2, 1], [3, 2], [4, 3], [5, 4]] as const) expect(grownTo(scene(step).g), `step ${step}`).toBe(grown);
    const sizes = [1, 2, 3, 4].map((k) => KITTEN[k as 1].size);
    expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
    expect(STANDING.names[2]).toBeGreaterThan(STANDING.names[1]);
  });
});

describe('the leap at somebody’s face', () => {
  const leap = (left: number, away = 2.2) => {
    const s = scene(3, { away, left });
    const v = comes(s.g, 'leap', { target: s.foe });
    v.errs = false;
    s.step(Math.round(COMPANY_DEFS.leap.does * HZ) + 2);
    return { ...s, v };
  };

  it('is a limb’s blow to the number: a fifth of a light one, never critical, nothing off a stance', () => {
    const { hits, g, foe, v } = leap(90);
    expect(v.hit).toBe(true);
    expect(hits).toHaveLength(1);
    const light = (WEAPONS[g.player.weapon].moves.light1 as { hit: HitDef }).hit.damage;
    expect(hits[0]!.limb).toBe(true);
    expect(hits[0]!.outcome).toBe('hit');
    expect(hits[0]!.damage).toBeLessThan(light * 0.5);
    expect(hits[0]!.damage).toBeGreaterThan(0);
    expect(g.ecs.c.actor.get(foe)!.move).toBeNull();
  });

  it('sometimes finds nothing, and goes only for what is close on his left or behind him in a fight', () => {
    const s = scene(3, { away: 2.2, left: 90 });
    const v = comes(s.g, 'leap', { target: s.foe });
    v.errs = true;
    s.step(90);
    expect(s.hits).toEqual([]);
    expect(comesIf(scene(3, { away: 2.2, left: 100 }).g, 'leap')).not.toBeNull();
    expect(comesIf(scene(3, { away: 2.2, left: 0 }).g, 'leap')).toBeNull();
    expect(comesIf(scene(3, { away: 9, left: 100 }).g, 'leap')).toBeNull();
  });
});

describe('the rest of it', () => {
  it('comes for a walk where it is seen, and not in the long grass', () => {
    for (const [at, comes] of [[ROAD, true], [GRASS, false]] as const) {
      const { g, me } = scene(3);
      Object.assign(g.ecs.c.transform.get(me)!.pos, at);
      expect(!!comesIf(g, 'walk')).toBe(comes);
    }
  });

  it('knows when a fight is no place for it', () => {
    const { g, step } = scene(3, { away: 5, left: 20 });
    const v = comes(g, 'walk');
    step(30);
    expect(v.over).toBe(true);
    expect(visitNow(g)).toBeNull();
  });

  it('puts its back up at what has not seen him, and not at what has', () => {
    expect(comesIf(scene(2, { away: 9, left: 10, state: 'idle' }).g, 'stare')).not.toBeNull();
    expect(comesIf(scene(2, { away: 9, left: 10, state: 'engage' }).g, 'stare')).toBeNull();
    expect(comesIf(scene(2, { away: COMPANY.unseen[1] + 4, left: 10, state: 'idle' }).g, 'stare')).toBeNull();
  });

  it('writes a line once in a life', () => {
    const { g, said, step } = scene(3);
    comes(g, 'rat', { thing: 'rat' });
    step(13 * HZ);
    comes(g, 'rat', { thing: 'rat' });
    step(13 * HZ);
    expect(said).toHaveLength(1);
    expect(g.overworld!.told.has(companyKey('rat'))).toBe(true);
  });

  it('is a dog that is heard as far as a jar on the floor, and nothing else is heard', () => {
    const { g, step } = scene(4);
    const loud = (kind: CompanyKind, n: number): number => {
      comes(g, kind, { spot: { x: 5, y: 0, z: 0 } });
      let most = 0;
      for (let i = 0; i < n; i++) {
        step();
        most = Math.max(most, companyHeard(g));
      }
      return most;
    };
    expect(loud('dog', 300)).toBe(COMPANY.heard);
    for (const k of ['walk', 'wash', 'rat', 'moths', 'lamp'] as const) expect(loud(k, 200), k).toBe(0);
  });

  it('has nothing alive where nothing is alive, no cat in Innsmouth, and says so once', () => {
    for (const r of ['pnakotus', 'kn_yan', 'rlyeh', 'yuggoth', 'beyond']) expect(keepsAt(r), r).toBe('nothing');
    expect(keepsAt('innsmouth')).toBe('missing');
    expect(keepsAt('mountains')).toBe('penguin');
    for (const r of REGIONS) expect(keepsAt(r.id), r.id).toBeTruthy();
  });

  it('holds still while the thing in the night sky comes and is there, sits under it with him, and goes on with him afterwards (4.3); and none comes into the middle of a song', () => {
    const { g, step } = scene(3);
    const v = comes(g, 'walk');
    step(60);
    const at = v.at;
    g.overworld!.claiming = {} as NonNullable<typeof g.overworld>['claiming'];
    for (let i = 0; i < 40 * HZ; i++) {
      if (i === 12 * HZ) g.cutscene = true; // (the silence is over, and the scene begins)
      companySystem(g);
    }
    expect(visitNow(g)).toBe(v);
    expect([v.at, v.over]).toEqual([at, false]);
    delete g.overworld!.claiming;
    g.cutscene = false;
    companySystem(g);
    expect(v.at).toBe(at + 1);
    for (const kind of ['moths', 'dog', 'lamp'] as const) { // (what is not its own goes on, and is over when the scene begins)
      const o = comes(g, kind, { spot: { x: 5, y: 0, z: 0 } });
      g.overworld!.claiming = {} as NonNullable<typeof g.overworld>['claiming'];
      companySystem(g);
      expect(o.at, kind).toBe(1);
      g.cutscene = true;
      companySystem(g);
      expect(visitNow(g), kind).toBeNull();
      g.cutscene = false;
    }
    delete g.overworld!.claiming;
    Object.assign(g.ecs.c.transform.get(g.player.id)!.pos, ROAD);
    const due = (): boolean => {
      g.overworld!.stirring = stirringFrom({ since: 1e6, gone: 1e6, due: 1, last: null })!;
      for (let i = 0; i < 3 * HZ; i++) {
        g.frame++;
        companySystem(g);
        if (visitNow(g)) return true;
      }
      return false;
    };
    g.overworld!.singing = { what: 'seal', n: 1, t: 1, drowned: null };
    expect(due()).toBe(false);
    delete g.overworld!.singing;
    expect(due()).toBe(true);
  });

  it('stirs what he carries of somebody’s, if he carries any', () => {
    const { g } = scene(3);
    expect(comesIf(g, 'strap')).toBeNull();
    hangsOnHim(() => ['bell']);
    try {
      let found = 0;
      for (let i = 0; i < 20; i++) {
        g.frame++;
        if (comesIf(g, 'strap')) found++;
      }
      expect(found).toBeGreaterThan(3);
    } finally {
      hangsOnHim(() => []);
    }
  });
});

describe('the noises against the song in the sky', () => {
  /** A couplet begun for him, as claimSung.ts begins one, and how it ends. */
  const sung = (at: Standing, what: 'seal' | 'step' = 'seal') => {
    const s = scene(at);
    registerAgainst(s.g); // (a world's own: game.ts)
    const cut: (string | null)[] = [];
    s.g.events.on('SungCut', ({ by }) => void cut.push(by));
    s.g.overworld!.singing = { what, n: 1, t: 0, drowned: null };
    s.g.events.emit('Sung', { what, n: 1, lines: [], seconds: 14 });
    let when: number | null = null;
    for (let i = 0; i < 15 * HZ && s.g.overworld!.singing; i++) {
      const { singing } = s.g.overworld!;
      singing!.t += 1 / HZ;
      againstSong(s.g);
      if (cut.length && when === null) when = singing!.t;
    }
    return { ...s, cut, when };
  };

  it('comes through the second line, by somebody who is nearer with each step', () => {
    for (const [step, by] of [[2, ['kitten']], [3, ['prayer', 'kitten']], [4, ['hymn', 'kitten']], [5, ['hymn', 'kitten']]] as const) {
      const { cut, when } = sung(step);
      expect(cut, `step ${step}`).toHaveLength(1);
      expect(by as readonly (string | null)[]).toContain(cut[0]);
      expect(when!).toBeGreaterThan(SECOND_LINE[0]);
      expect(when!).toBeLessThan(SECOND_LINE[1]);
    }
  });

  it('at the second step is made by the one that was beside him: it gets up and goes as the song begins, and comes again with the noise', () => {
    const { g, step } = scene(2);
    registerAgainst(g);
    const first = comes(g, 'walk');
    step(20);
    expect(visitNow(g)).toBe(first);
    g.overworld!.singing = { what: 'seal', n: 1, t: 0, drowned: null };
    g.events.emit('Sung', { what: 'seal', n: 1, lines: [], seconds: 14 });
    let [gone, back]: [number | null, number | null] = [null, null];
    for (let i = 0; i < 15 * HZ && back === null; i++) {
      if (g.overworld!.singing) g.overworld!.singing.t += 1 / HZ;
      companySystem(g);
      againstSong(g);
      if (gone === null && !visitNow(g)) gone = i / HZ;
      if (gone !== null && visitNow(g)) back = i / HZ;
    }
    expect(first.over).toBe(true);
    expect(gone).toBeLessThan(0.1);
    expect(back!).toBeGreaterThan(SECOND_LINE[0]);
    expect(back!).toBeLessThan(SECOND_LINE[1]);
  });

  it('is made by nobody for who is on no road, nor against a step of the other', () => {
    expect(sung(0).cut).toEqual([]);
    expect(sung(1).cut).toEqual([]);
    expect(sung(4, 'step').cut).toEqual([]);
  });
});

describe('in their midst, at the last step', () => {
  const at = (step: Standing, x = 0) => {
    const s = scene(step);
    registerMidst(s.g);
    s.g.ecs.c.transform.get(s.me)!.pos.x = x;
    return s;
  };
  const rest = (s: ReturnType<typeof at>): void => {
    s.g.events.emit('Rested', { sign: '', name: '' });
    s.g.player.kneeling = { x: 0, z: 2 };
    midstWaits(s.g);
    expect(midstNow(s.g)?.n ?? 0, 'not while he is on his knee').toBe(0);
    s.g.player.kneeling = null;
    midstWaits(s.g);
  };

  it('is the long one once in a life, and the short one after that', () => {
    const s = at(5);
    inTheirMidst(s.g);
    expect(midstNow(s.g)).toMatchObject({ n: 1, first: true, fell: true, trace: null });
    inTheirMidst(s.g);
    expect(midstNow(s.g)).toMatchObject({ n: 2, first: false });
  });

  it('finds whoever does not fall at the next rest but one, and nobody below that step', () => {
    const s = at(5);
    rest(s);
    expect(midstNow(s.g)).toBeNull();
    s.g.player.kneeling = null;
    s.g.events.emit('Rested', { sign: '', name: '' });
    midstWaits(s.g);
    expect(midstNow(s.g)).toMatchObject({ first: true, fell: false });
    const below = at(4);
    for (let i = 0; i < 4; i++) rest(below);
    expect(midstNow(below.g)).toBeNull();
  });

  it('does not come again at a rest once it has been seen', () => {
    const s = at(5);
    inTheirMidst(s.g);
    for (let i = 0; i < 4; i++) s.g.events.emit('Rested', { sign: '', name: '' });
    midstWaits(s.g);
    expect(midstNow(s.g)!.n).toBe(1);
  });
});

describe('the small signs of somebody he stood by', () => {
  const WHO = [...NPCS, ...SHUT_INS].map(({ id }) => id);

  it('are one thing to a kind of person, and the same one always', () => {
    for (const who of WHO) {
      expect(signOf(who)).toBe(signOf(who));
      if (!shutInSpot(who)) expect(signOf(who), who).toBe('looks');
    }
    const shut = WHO.filter((who) => shutInSpot(who)).map(signOf);
    expect(new Set(shut)).toEqual(new Set(['door', 'lamp']));
  });

  it('wait until he has walked off, last a while and are over', () => {
    const s = scene(1);
    registerCompanySigns(s.g);
    const who = WHO.find((w) => !shutInSpot(w))!;
    const e = s.g.ecs.spawn();
    s.g.ecs.c.npc.set(e, who);
    s.g.ecs.c.transform.set(e, structuredClone(s.g.ecs.c.transform.get(s.me)!));
    const on = (n: number): void => {
      for (let i = 0; i < n; i++) {
        s.g.frame++;
        companySigns(s.g);
      }
    };
    s.g.events.emit('StoodBy', { who });
    on(30);
    expect(signNow(s.g), 'while he stands before them').toBeNull();
    s.g.ecs.c.transform.get(s.me)!.pos.z = SIGNS.off + 1;
    on(12);
    expect(signNow(s.g)).toMatchObject({ who, kind: 'looks' });
    expect(looksAfter(s.g, e)).toBeCloseTo(0);
    on(SIGNS.lasts.looks * HZ + 5);
    expect(signNow(s.g)).toBeNull();
    expect(looksAfter(s.g, e)).toBeNull();
  });
});

describe('what is put by for him at a sign', () => {
  it('leans at the standing stone on the side on which he is, until it is taken', () => {
    const { g, me } = scene(4);
    for (const z of [3, -3]) {
      Object.assign(g.ecs.c.transform.get(me)!.pos, { x: 0, z });
      leaveParcel(g, { x: 0, y: 1, z: 0, face: 'n' });
      const { at } = parcelNow(g)!;
      expect(Math.sign(at.z)).toBe(Math.sign(z));
      expect(at.y).toBeGreaterThan(1);
    }
    takeParcel(g);
    expect(parcelNow(g)).toBeNull();
  });
});

describe('the street of candles', () => {
  /** He walks so many metres west from a street of Arkham; whether it was there, and for how many metres. */
  const walk = (step: Standing, from = { x: -10, z: 294 }) => {
    const { g, me } = scene(step);
    const pos = g.ecs.c.transform.get(me)!.pos;
    Object.assign(pos, from, { y: g.world.ground(from.x, from.z) });
    Object.assign(g.ecs.c.mover.get(me)!, { vx: -4, vz: 0 });
    let metres = 0;
    for (let i = 0; i < 20 * HZ; i++) {
      g.frame++;
      pos.x -= 4 / HZ;
      companySigns(g);
      if (streetNow(g) !== null) metres += 4 / HZ;
    }
    return { g, metres };
  };

  it('is there from the third step, where enough houses turn their fronts to him, and once in a life', () => {
    expect(walk(2).metres).toBe(0);
    expect(walk(3, { x: -240, z: 120 }).metres, 'out on the heath').toBe(0);
    const { g, metres } = walk(3);
    expect(metres).toBeGreaterThan(STREET.walks);
    expect(g.overworld!.told.has(STREET.key)).toBe(true);
  });
});
