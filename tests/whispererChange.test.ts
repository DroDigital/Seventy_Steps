/**
 * The Whisperer's change of phase (2026-12-19, asked for: "he should completely transform into the monster that the references show
 * and start flying"; docs/creature_models/whisperer.md, "Rework 3"): the man in the chair is his first phase alone; under half his
 * health he becomes the Mi-Go (his eldritch variant, shown by that phase and never by a failing mind), which is held in its own first
 * move while it unfolds out of the gown, leaves the post and flies; a fight given up puts the man back in his chair.
 */

import { describe, expect, it } from 'vitest';
import { getEntity, variantOf } from '../src/data/registry';
import { OWN_SPECS } from '../src/data/bossMoves';
import { hoverOf } from '../src/systems/components';
import { toCombatant } from '../src/systems/creatures';
import { setSanity } from '../src/systems/sanity';
import { bossGame, calm, engage } from './bossHelpers';
import { steps } from './helpers';

const MAN = 'creature:whisperer';
const THING = 'creature:whisperer#eldritch';

describe("the Whisperer's change of phase", () => {
  it('a failing mind alone never shows the Mi-Go: it is his second phase', () => {
    const b = bossGame('whisperer');
    setSanity(b.g, 10);
    steps(b.g, 2);
    expect(b.g.ecs.c.model.get(b.boss)).toBe(MAN);
    engage(b);
    steps(b.g, 2);
    expect(b.g.ecs.c.model.get(b.boss)).toBe(MAN);
    expect(b.g.ecs.c.body.get(b.boss)!.post).toBeDefined();
  });

  it('under half his health he becomes the Mi-Go, held in its unfolding, off its post and on the wing', () => {
    const b = bossGame('whisperer');
    const { g, boss, fight } = b;
    const c = g.ecs.c;
    engage(b);
    calm(b);
    const home = { ...c.transform.get(boss)!.pos };
    const post = c.body.get(boss)!.post!;
    c.health.get(boss)!.hp *= 0.45;
    steps(g, 1);
    expect(fight.phase).toBe(1);
    expect(c.model.get(boss)).toBe(THING);
    const a = c.actor.get(boss)!;
    expect(a.move).toBe('whisperer_unfold');
    expect(a.moves.whisperer_unfold).toMatchObject({ frames: 200, iframes: [0, 150] });
    expect(c.body.get(boss)!.post, 'it has left the chair').toBeUndefined();
    expect(c.transform.get(boss)!.yaw).toBeCloseTo(post, 6);
    expect(hoverOf(c.brain.get(boss))).toBeCloseTo(0.4, 6);
    const blows = c.brain.get(boss)!.def.attacks.map((x) => x.move);
    expect(blows).toEqual(expect.arrayContaining(['whisperer_shear', 'whisperer_seize', 'whisperer_stoop']));
    expect(blows).not.toContain('whisperer_cylinders');
    steps(g, 120);
    expect(a.move, 'still unfolding').toBe('whisperer_unfold');
    expect(g.reality.darkness, 'the light does not fail while it unfolds: the change is seen').toBe(0);
    const still = c.transform.get(boss)!.pos;
    expect(Math.hypot(still.x - home.x, still.z - home.z), 'in the chair until it rises').toBeLessThan(0.05);
    steps(g, 90);
    expect(a.move, 'the unfolding is over').not.toBe('whisperer_unfold');
    const out = c.transform.get(boss)!.pos;
    expect(Math.hypot(out.x - home.x, out.z - home.z), 'it has come forward out of the chair').toBeGreaterThan(1.5);
    expect(g.reality.darkness, 'then its darkness falls').toBeGreaterThan(0.3);
  });

  it('a fight given up puts the man back in his chair, and he changes again when it is taken up', () => {
    const b = bossGame('whisperer');
    const { g, boss, fight } = b;
    const c = g.ecs.c;
    engage(b);
    calm(b);
    const home = { ...c.transform.get(boss)!.pos };
    const post = c.body.get(boss)!.post!;
    c.health.get(boss)!.hp *= 0.45;
    steps(g, 230);
    expect(c.model.get(boss)).toBe(THING);
    const investigator = c.health.get(g.player.id)!;
    investigator.hp = 0;
    c.brain.get(boss)!.state = 'return';
    steps(g, 1);
    expect(fight.engaged).toBe(false);
    expect(c.model.get(boss)).toBe(MAN);
    expect(c.body.get(boss)!.post).toBeCloseTo(post, 6);
    const back = c.transform.get(boss)!.pos;
    expect(Math.hypot(back.x - home.x, back.z - home.z)).toBeLessThan(1e-6);
    expect(c.brain.get(boss)!.def.attacks.map((x) => x.move)).toContain('whisperer_cylinders');
    investigator.hp = investigator.max;
    engage(b);
    expect(fight.phase).toBe(1);
    expect(c.model.get(boss)).toBe(THING);
    expect(c.actor.get(boss)!.move).toBe('whisperer_unfold');
  });

  it("the two bodies' scripts change at the same health, and each blow is its own body's", () => {
    const man = getEntity('whisperer')!;
    const thing = variantOf(getEntity("whisperer")!, "eldritch")!;
    expect(man.variantByPhase).toBe(true);
    expect(thing.bossScript!.phases.map((p) => p.hpBelow)).toEqual(man.bossScript!.phases.map((p) => p.hpBelow));
    expect(man.bossScript!.phases[1].eldritch).toBe(true);
    expect(thing.bossScript!.phases[1].opening?.move).toBe('whisperer_unfold');
    const chair = new Set(man.bossScript!.phases.flatMap((p) => p.attacks.map((x) => x.id)));
    for (const id of ['whisperer_needle', 'whisperer_scan', 'whisperer_cylinders', 'whisperer_odour']) expect(chair.has(id as never), id).toBe(true);
    const wing = new Set(thing.bossScript!.phases.flatMap((p) => p.attacks.map((x) => x.id)));
    for (const id of ['whisperer_needle', 'whisperer_scan', 'whisperer_cylinders', 'whisperer_odour']) expect(wing.has(id as never), `${id} needs the chair and its table`).toBe(false);
    expect(Object.keys(toCombatant(man).moves)).not.toContain('whisperer_shear');
    expect(thing.behavior.params?.mobile).not.toBe(false);
  });

  it('the Mi-Go stays within a blade: it hangs low, and each of its blows comes down to where the investigator stands', () => {
    const thing = variantOf(getEntity("whisperer")!, "eldritch")!;
    expect(thing.behavior.params?.hover).toBeLessThanOrEqual(0.5);
    for (const id of ['whisperer_shear', 'whisperer_seize', 'whisperer_stoop']) expect(OWN_SPECS[id]!.height, id).toBeLessThanOrEqual(1.0);
  });
});
