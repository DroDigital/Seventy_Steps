import { describe, expect, it } from 'vitest';
import { getEntity } from '../src/data/registry';
import { COLOUR, DUNWICH, REALITY } from '../src/data/tuning';
import { startMove } from '../src/systems/actions';
import { strike } from '../src/systems/combat';
import { fightAction } from '../src/systems/fightActions';
import { inSight } from '../src/systems/insight';
import { candidates } from '../src/systems/lockOn';
import { lampsOf } from '../src/systems/reality';
import { SIGNATURES } from '../src/systems/signatures';
import { fill } from '../src/ui/glyphs';
import { bossGame, calm, engage } from './bossHelpers';
import { press, steps } from './helpers';
import { deathblow, kill, record, run, slay } from './worldHelpers';

const lockable = (g: Parameters<typeof candidates>[0], id: number): boolean => candidates(g).some((c) => c.id === id);

describe('signature mechanics (spec §3E)', () => {
  it('the Colour Out of Space heals by draining the world of colour, until the world has none left', () => {
    expect(getEntity('colour_out_of_space')!.sprite!.outside).toBe(true); // drawn in a hue outside the palette
    expect(COLOUR.heal).toBe(24); // (30 until 2027-01-02: a blade takes a fifth less of it since, docs/REBALANCE.md)
    const b = bossGame('colour_out_of_space');
    const { g, boss } = b;
    engage(b);
    calm(b);
    const h = g.ecs.c.health.get(boss)!;
    h.hp = h.max * 0.6;
    const hp = h.hp;
    steps(g, 60);
    expect(h.hp - hp).toBeCloseTo(COLOUR.heal, 0);
    expect(g.reality.saturation).toBeCloseTo(1 - COLOUR.drain, 3);
    g.reality.saturation = 0;
    const drained = h.hp;
    steps(g, 60);
    expect(h.hp).toBe(drained);
    kill(g, boss);
    expect(g.reality.saturation).toBe(1);
  });

  it('the Colour’s drain is undone when the fight begins anew', () => {
    const b = bossGame('colour_out_of_space');
    engage(b);
    calm(b);
    b.g.ecs.c.health.get(b.boss)!.hp *= 0.5;
    steps(b.g, 120);
    expect(b.g.reality.saturation).toBeLessThan(1);
    slay(b.g, b.boss);
    run(b.g, 200);
    expect(b.g.reality.saturation).toBe(1);
  });

  it('the Dunwich Horror is unseen until the Powder of Ibn Ghazi shows it, three doses', () => {
    const b = bossGame('dunwich_horror', undefined, 12);
    const { g, boss } = b;
    expect(lockable(g, boss)).toBe(false);
    expect(inSight(g, boss)).toBe(false);
    engage(b);
    calm(b);
    const shown = record(g, 'Revealed');
    expect(fightAction(g)?.label).toBe(`scatter the Powder of Ibn Ghazi (${DUNWICH.powder})`);
    steps(g, 1, press('interact'));
    expect(shown).toEqual([{ entity: boss, doses: DUNWICH.powder - 1 }]);
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBe('scatter');
    expect(lockable(g, boss)).toBe(true);
    steps(g, DUNWICH.reveal);
    expect(lockable(g, boss)).toBe(false);
    for (let i = 1; i < DUNWICH.powder; i++) {
      steps(g, 40);
      steps(g, 1, press('interact'));
      steps(g, 40);
      steps(g, 1, press('interact')); // pressed again while it shows: no dose is wasted (round 12)
      expect(shown).toHaveLength(i + 1);
      steps(g, DUNWICH.reveal - DUNWICH.redust);
    }
    expect(shown).toHaveLength(DUNWICH.powder);
    expect(fightAction(g)).toBeNull(); // the sprayer is empty
  });

  it('the Dunwich incantation remains an optional finish, chanted to its end', () => {
    const b = bossGame('dunwich_horror', undefined, 12);
    const { g, boss, fight } = b;
    engage(b);
    calm(b);
    const h = g.ecs.c.health.get(boss)!;
    h.hp = h.max * 0.1;
    steps(g, 1);
    expect(fight.phase).toBe(fight.script.phases.length - 1);
    const wounded = h.hp;
    expect(fightAction(g)?.label).toBe('chant the incantation');
    steps(g, 1, press('interact'));
    steps(g, 60);
    startMove(g.ecs.c.actor.get(g.player.id)!, 'stagger'); // broken off
    steps(g, 200);
    expect(h.hp).toBe(wounded);
    const deaths = record(g, 'Died');
    steps(g, 1, press('interact'));
    steps(g, g.ecs.c.actor.get(g.player.id)!.moves.chant.frames);
    expect(deaths).toEqual([expect.objectContaining({ entity: boss, killer: g.player.id })]);
    expect(g.ecs.c.unseen.has(boss)).toBe(false); // seen as it dies
  });

  it('the incantation is not broken off by a blow: nothing lands on the chanter while it lasts (round 68)', () => {
    const b = bossGame('dunwich_horror', undefined, 12);
    const { g, boss } = b;
    engage(b);
    calm(b);
    const h = g.ecs.c.health.get(boss)!;
    h.hp = h.max * 0.1;
    steps(g, 1);
    const me = g.ecs.c.health.get(g.player.id)!;
    steps(g, 1, press('interact'));
    steps(g, 60);
    const before = me.hp;
    strike(g, boss, g.player.id, deathblow); // the Horror's worst, mid-chant
    expect(me.hp).toBe(before);
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBe('chant');
    const deaths = record(g, 'Died');
    steps(g, g.ecs.c.actor.get(g.player.id)!.moves.chant.frames);
    expect(deaths).toEqual([expect.objectContaining({ entity: boss, killer: g.player.id })]);
  });

  it('the screen says what the Dunwich Horror and Cthulhu ask of the investigator (round 68)', () => {
    const d = bossGame('dunwich_horror', undefined, 12);
    engage(d);
    calm(d);
    const sig = SIGNATURES.dunwich_horror;
    expect(sig.status?.(d.g, d.boss, d.fight)).toBe(`Unseen · Powder ${DUNWICH.powder}`);
    steps(d.g, 1, press('interact'));
    expect(sig.status?.(d.g, d.boss, d.fight)).toMatch(new RegExp(`^Seen for \\d+ s · Powder ${DUNWICH.powder - 1}$`));
    expect(sig.note?.(d.g, d.boss, d.fight, 0)).toBeNull();
    const h = d.g.ecs.c.health.get(d.boss)!;
    h.hp = h.max * 0.1;
    steps(d.g, 1);
    expect(sig.status?.(d.g, d.boss, d.fight)).toBe('Chant the incantation, or strike it down');
    expect(sig.note?.(d.g, d.boss, d.fight, d.fight.script.phases.length - 1)).toBe('Chant the incantation, or strike it down');
    const c = bossGame('cthulhu');
    engage(c);
    expect(SIGNATURES.cthulhu.status?.(c.g, c.boss, c.fight)).toBe('Wound it until the Alert comes');
    expect(SIGNATURES.cthulhu.note?.(c.g, c.boss, c.fight, 0)).toBeNull(); // no Alert yet
    const ship = c.g.ecs.spawn();
    c.g.ecs.c.prop.set(ship, { kind: 'ship', owner: c.boss, lit: false, colliders: [] });
    c.fight.props.push(ship);
    const helm = SIGNATURES.cthulhu.status?.(c.g, c.boss, c.fight) ?? '';
    expect(helm).toBe('The Alert has come · {interact} to take the helm');
    expect(fill(helm, true)).toBe('The Alert has come · E to take the helm');
    expect(SIGNATURES.cthulhu.note?.(c.g, c.boss, c.fight, 2)).toBe('The Alert has come · Take her helm');
    c.fight.sig.burst = 5;
    expect(SIGNATURES.cthulhu.status?.(c.g, c.boss, c.fight)).toBe('It reforms · R’lyeh sinks');
  });

  it('the screen says that only lamplight wounds the Haunter of the Dark (round 68)', () => {
    const b = bossGame('haunter_of_the_dark');
    const { g, boss, fight } = b;
    engage(b);
    const lamp = lampsOf(g, fight)[0];
    const [at, lampAt] = [g.ecs.c.transform.get(boss)!, g.ecs.c.transform.get(lamp)!.pos];
    at.pos = { ...lampAt, x: lampAt.x + 100 }; // far from every lamp
    expect(SIGNATURES.haunter_of_the_dark.status?.(g, boss, fight)).toBe('Only lamplight wounds it · Lure it to a lamp');
    at.pos = { ...lampAt };
    expect(SIGNATURES.haunter_of_the_dark.status?.(g, boss, fight)).toBe('The lamplight wounds it');
  });

  it('the Haunter of the Dark fights among lamps it must snuff, which the investigator defends', () => {
    const b = bossGame('haunter_of_the_dark');
    const { g, fight } = b;
    engage(b);
    const lamps = lampsOf(g, fight);
    expect(lamps).toHaveLength(REALITY.lamps);
    expect(lamps.every((l) => g.ecs.c.prop.get(l)!.lit)).toBe(true);
    expect(g.reality.hooks.has('light_dependency')).toBe(true);
    const changes = record(g, 'LampChanged');
    for (let i = 0; i < 60 * 120 && !changes.length; i++) steps(g, 1); // (2026-12-04: two minutes, from 30 s; it breathes after every third blow now, and its snuff is one blow in five: the first came after its fifteenth) it dives, grabs, and snuffs the light
    expect(changes[0]?.lit).toBe(false);
  });
});
