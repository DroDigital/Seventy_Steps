import { describe, expect, it } from 'vitest';
import { distXZ } from '../src/core/geom';
import { emptyInput, type InputFrame } from '../src/core/input';
import { FORMATIONS, LIMB_BLOWS, LIMBS } from '../src/data/limbBlows';
import { armedMoves, WEAPON_IDS, WEAPONS } from '../src/data/weapons';
import type { Game, GameEvents } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createGame, stepGame } from '../src/systems/game';
import { inLine, isCalled, isHeldDown, isKin, limbActs, rhythmRests } from '../src/systems/limbs';
import { setLock } from '../src/systems/lockOn';
import { isOpen } from '../src/systems/openings';
import { setStage } from '../src/systems/outsideLever';
import { outsideness, outsideStage, remeasure } from '../src/systems/outsideness';
import { createOverworld } from '../src/systems/overworld';
import { setSanity } from '../src/systems/sanity';
import type { Entity } from '../src/core/ecs';
import type { Stage } from '../src/data/asks/types';
import { deedKey } from '../src/data/outsideKeys';
import { press, steps } from './helpers';

interface Ring { g: Game; me: Entity; foe: Entity; hits: GameEvents['Hit'][]; refused: GameEvents['Refused'][]; gone: GameEvents['LimbGoes'][] }

/** The arena, with what has been told written into it, so that he can be at a stage there; and one creature `away` metres before him. */
function ring(stage: Stage, id = 'deep_one', away = 2.4, rest: 'stands' | 'wild' = 'stands'): Ring {
  const g = createGame({ bare: true, creature: id, luck: false });
  const told = createOverworld('arkham');
  g.overworld = told;
  setStage(g, stage);
  const c = g.ecs.c;
  const me = g.player.id;
  const foe = [...c.dread].find(([, d]) => d.id === id)![0];
  for (const e of [...c.combatant.keys(), ...c.brain.keys()]) if (e !== me && e !== foe) g.ecs.despawn(e);
  put(g, me, 0, 0, 0);
  put(g, foe, 0, away + c.body.get(foe)!.radius, Math.PI);
  if (rest === 'stands') Object.assign(c.brain.get(foe)!, { cooldown: 1e6, speed: 0 });
  const r: Ring = { g, me, foe, hits: [], refused: [], gone: [] };
  g.events.on('Hit', (e) => r.hits.push({ ...e }));
  g.events.on('Refused', (e) => r.refused.push(e));
  g.events.on('LimbGoes', (e) => r.gone.push(e));
  return r;
}

function put(g: Game, e: Entity, x: number, z: number, yaw: number): void {
  const t = g.ecs.c.transform.get(e)!;
  Object.assign(t.pos, { x, z });
  Object.assign(t.prev, { x, z });
  t.yaw = t.prevYaw = yaw;
}

const of = (r: Ring, limb: string) => r.hits.filter((h) => h.limb === limb);
const ask = (r: Ring, n = 90): void => {
  stepGame(r.g, press('limb'));
  stepGame(r.g, { ...emptyInput(), released: { ...emptyInput().released, limb: true } });
  steps(r.g, n);
};
const holding = (): InputFrame => ({ ...emptyInput(), held: { ...emptyInput().held, limb: true } });

describe('the limbs on the investigator, in a fight (docs/OUTSIDENESS.md 7.3)', () => {
  it('throws them with moves that every weapon has, and that land when the limb does', () => {
    for (const w of WEAPON_IDS) for (const [move, kind] of [['lash', 'hand'], ['beckon', 'beckon'], ['raise', 'shadows'], ['score', 'rhythm']] as const) expect(armedMoves(w)[move]!.limb, `${w} ${move}`).toBe(LIMB_BLOWS[kind].lands[0]![0]);
    for (const d of Object.values(LIMB_BLOWS)) expect(d.back).toBeGreaterThan(d.lands.at(-1)![1]);
  });

  it('before the Mark there is none, and at the Mark none that does as it is asked: each says so', () => {
    for (const [stage, why] of [[0, 'none'], [2, 'none'], [3, 'wild']] as const) {
      const r = ring(stage);
      ask(r, 30);
      expect(r.refused.map((e) => e.why), `stage ${stage}`).toEqual([why]);
      expect(r.g.ecs.c.actor.get(r.me)!.move).toBeNull();
      expect(r.hits).toEqual([]);
    }
  });

  it('at the Mark one strikes by itself what his heavy blow has struck, for 0.4 of it, once in ten seconds, and does not hold him up', () => {
    const r = ring(3);
    const plain = ring(2);
    const ends = [r, plain].map((x) => {
      setLock(x.g, x.foe);
      x.g.ecs.c.health.get(x.foe)!.hp = x.g.ecs.c.health.get(x.foe)!.max = 1000;
      stepGame(x.g, press('heavy'));
      let n = 0;
      while (x.g.ecs.c.actor.get(x.me)!.move?.startsWith('heavy')) {
        steps(x.g, 1);
        n++;
      }
      return n;
    });
    expect(ends[0]).toBe(ends[1]);
    const [his] = r.hits.filter((h) => !h.limb);
    expect(of(r, 'own')).toHaveLength(1);
    expect(of(r, 'own')[0]!.damage).toBeCloseTo(his!.damage * 0.4, -0.4);
    expect(plain.hits).toHaveLength(1);
    expect(r.g.mind.sanity).toBe(plain.g.mind.sanity); // (it asks nothing)
    steps(r.g, 60);
    stepGame(r.g, press('heavy'));
    steps(r.g, 120);
    expect(of(r, 'own')).toHaveLength(1);
    steps(r.g, LIMBS.again);
    put(r.g, r.me, 0, 0, 0);
    put(r.g, r.foe, 0, 2, Math.PI);
    stepGame(r.g, press('heavy'));
    steps(r.g, 90);
    expect(of(r, 'own')).toHaveLength(2);
  });

  it('A Hand That Is Not a Hand: across everything before him within its reach, two of the mind, and what it breaks the weapon finds', () => {
    const r = ring(4, 'deep_one', 3.0);
    const c = r.g.ecs.c;
    const other = spawnCreature(r.g, 'deep_one', { x: 1.6, z: 2.6, yaw: 0 })!;
    Object.assign(c.brain.get(other)!, { cooldown: 1e6, speed: 0 });
    for (const e of [r.foe, other]) c.health.get(e)!.hp = c.health.get(e)!.max = 1000;
    setLock(r.g, r.foe);
    const before = r.g.mind.sanity;
    ask(r, 30);
    expect(of(r, 'hand').map((h) => h.target).sort()).toEqual([r.foe, other].sort());
    expect(before - r.g.mind.sanity).toBeCloseTo(2, 1);
    const heavy = WEAPONS.cane.moves.heavy1.hit!.damage;
    expect(of(r, 'hand')[0]!.damage).toBe(Math.round(heavy * 1.1));
    expect(of(r, 'hand').every((h) => !h.keen)).toBe(true);
    expect(of(r, 'hand')[0]!.outcome).toBe('stagger');
    expect(isOpen(r.g, r.foe)).toBe(true);
    put(r.g, r.me, c.transform.get(r.foe)!.pos.x, c.transform.get(r.foe)!.pos.z - 1.6, 0);
    steps(r.g, 10);
    stepGame(r.g, press('light'));
    steps(r.g, 24);
    const mine = r.hits.find((h) => !h.limb)!;
    expect(mine.keen, 'the weapon finds its mark').toBe(true);
    expect(isOpen(r.g, r.foe)).toBe(false);
  });

  it('goes back into him where he is struck before it has landed', () => {
    const r = ring(4, 'deep_one', 2);
    stepGame(r.g, press('limb'));
    steps(r.g, 8);
    expect(limbActs(r.g)).toHaveLength(1);
    Object.assign(r.g.ecs.c.actor.get(r.me)!, { move: 'stagger', frame: 0 });
    steps(r.g, 30);
    expect(r.hits).toEqual([]);
    expect(limbActs(r.g)).toHaveLength(0);
  });

  it('is paid for in blood where the mind has none left, and never with the last of it', () => {
    const r = ring(4);
    const h = r.g.ecs.c.health.get(r.me)!;
    setSanity(r.g, 0);
    ask(r, 1);
    expect(h.max - h.hp).toBeCloseTo(Math.ceil(2 * LIMBS.short * h.max), 0);
    steps(r.g, 90);
    h.hp = 2;
    setSanity(r.g, 0);
    ask(r, 1);
    expect(h.hp).toBeCloseTo(1, 1);
    expect(r.gone.every((e) => e.paid)).toBe(true);
  });

  it('beckons a lesser foe he has locked on, which comes, does not strike, and arrives open', () => {
    const r = ring(4, 'deep_one', 9, 'wild');
    r.g.ecs.c.brain.get(r.foe)!.cooldown = 60; // (nothing of its own is in the air yet)
    setLock(r.g, r.foe);
    ask(r, 22);
    expect(isCalled(r.g, r.foe)).toBe(true);
    let n = 0;
    while (isCalled(r.g, r.foe) && n++ < 400) steps(r.g, 1);
    const at = r.g.ecs.c.transform;
    expect(distXZ(at.get(r.foe)!.pos, at.get(r.me)!.pos)).toBeLessThan(2.8);
    expect(isOpen(r.g, r.foe)).toBe(true);
    expect(r.g.ecs.c.actor.get(r.foe)!.move).toBe('stagger');
    expect(r.hits).toEqual([]);
  });

  it('comes out of the dark on a great foe once there are three of them, and holds it down; of its own kind it will not', () => {
    const r = ring(4, 'mi_go', 8);
    setLock(r.g, r.foe);
    const { told } = r.g.overworld!;
    const was = [...told].filter((k) => k.startsWith(deedKey('')));
    for (const k of was) {
      if (outsideness(r.g) < 40) break;
      told.delete(k);
      remeasure(r.g);
    }
    expect(outsideStage(r.g)).toBe(4);
    ask(r, 20);
    expect(r.refused.map((e) => e.why)).toEqual(['far']); // (two are not enough)
    for (const k of was) told.add(k);
    remeasure(r.g);
    ask(r, 40);
    expect(of(r, 'shadows')).toHaveLength(1);
    expect(isHeldDown(r.g, r.foe)).toBe(true);
    const kin = ring(5, 'star_spawn', 8);
    setLock(kin.g, kin.foe);
    expect(isKin(kin.g, kin.foe)).toBe(true);
    ask(kin, 40);
    expect(kin.refused.map((e) => e.why)).toEqual(['kin']);
  });

  it('drinks a twelfth of what they take, and never past half his health', () => {
    const r = ring(4);
    const h = r.g.ecs.c.health.get(r.me)!;
    r.g.ecs.c.health.get(r.foe)!.hp = 1000;
    h.hp = 20;
    ask(r, 30);
    expect(h.hp).toBeCloseTo(20 + of(r, 'hand')[0]!.damage / 12, 3);
    h.hp = Math.ceil(h.max * 0.5);
    steps(r.g, 60);
    const was = h.hp;
    ask(r, 30);
    expect(h.hp).toBe(was);
  });

  it('keeps the Walpurgis-Rhythm at the last stage, held: three strokes all round him, and not again for a while', () => {
    const r = ring(5, 'deep_one', 2);
    const behind = spawnCreature(r.g, 'deep_one', { x: 0, z: -2.6, yaw: 0 })!;
    Object.assign(r.g.ecs.c.brain.get(behind)!, { cooldown: 1e6, speed: 0 });
    for (const e of [r.foe, behind]) r.g.ecs.c.health.get(e)!.hp = r.g.ecs.c.health.get(e)!.max = 1000;
    const keep = (): void => {
      stepGame(r.g, press('limb'));
      for (let i = 0; i < LIMBS.hold + 4; i++) stepGame(r.g, holding());
      steps(r.g, 120);
    };
    const before = r.g.mind.sanity;
    keep();
    expect(of(r, 'rhythm').length).toBeGreaterThanOrEqual(5); // (the last stroke may find one of them driven off)
    expect(new Set(of(r, 'rhythm').map((h) => h.target))).toEqual(new Set([r.foe, behind]));
    expect(before - r.g.mind.sanity).toBeGreaterThan(5);
    expect(rhythmRests(r.g)).toBeGreaterThan(30);
    keep();
    expect(r.refused.at(-1)!.why).toBe('rest');
    expect(of(r, 'hand')).toHaveLength(0);
    ask(r, 60); // (and a press alone is still the hand)
    expect(r.gone.at(-1)!.kind).toBe('hand');
  });

  it('silver is against it: neither asked nor unasked while there is a round of it in the revolver', () => {
    const r = ring(5);
    Object.assign(r.g.player, { silvered: true, ammo: 3 });
    ask(r, 30);
    expect(r.refused.map((e) => e.why)).toEqual(['silver']);
    stepGame(r.g, press('heavy'));
    steps(r.g, 90);
    expect(r.hits.length).toBeGreaterThan(0);
    expect(r.hits.every((h) => !h.limb)).toBe(true);
  });

  it('never makes a critical strike into what stands open, and leaves it open for the weapon', () => {
    const r = ring(4);
    const a = r.g.ecs.c.actor.get(r.foe)!;
    r.g.ecs.c.health.get(r.foe)!.hp = 1000;
    Object.assign(a, { move: 'parried', frame: 0 });
    ask(r, 30);
    expect(of(r, 'hand')[0]!.outcome).toBe('hit');
    expect(a.move).toBe('parried');
  });

  it('a band that has not seen him walks away in a line, to the southeast, at the last stage and no other', () => {
    for (const stage of [4, 5] as const) {
      const r = ring(stage, 'ghoul', 14);
      const more = [2, 4, 6].map((x) => spawnCreature(r.g, 'ghoul', { x, z: 15, yaw: 0 })!);
      const band = [r.foe, ...more];
      for (const e of band) {
        const br = r.g.ecs.c.brain.get(e)!;
        Object.assign(br, { cooldown: 0, speed: 2, def: { ...br.def, params: { ...br.def.params, aggro: 6 } } }); // (the arena is small, and they would have seen him)
      }
      const from = band.map((e) => ({ ...r.g.ecs.c.transform.get(e)!.pos }));
      for (let i = 0; i < FORMATIONS.every * 2 + 400; i++) {
        for (const e of [...r.g.ecs.c.brain.keys()]) if (!band.includes(e)) r.g.ecs.despawn(e); // (nobody else comes)
        steps(r.g, 1);
      }
      if (stage === 4) {
        expect(inLine(r.g)).toEqual([]);
        continue;
      }
      expect([...inLine(r.g)].sort()).toEqual([...band].sort());
      const head = inLine(r.g)[0]!;
      const now = r.g.ecs.c.transform.get(head)!.pos;
      const was = from[band.indexOf(head)]!;
      expect(now.x - was.x).toBeLessThan(-1);
      expect(now.z - was.z).toBeLessThan(-1);
      expect(r.hits).toEqual([]);
    }
  });
});
