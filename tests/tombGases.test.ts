/**
 * The Voice in the Tomb's gases (2026-12-06, decided: "the gases that rushed from the aperture"): a bank of poisoned air that rises over
 * its maker (`over`) and is drawn grey (`look: 'miasma'`), where every other bank still rises out on its prey's side in its kind's colour.
 * Its weight in the fight is what it was: forty frames' warning, seven hurts of five, and time to walk out of it from the aperture.
 */
import { describe, expect, it } from 'vitest';
import { distXZ } from '../src/core/geom';
import { ATTACKS, compileAttack } from '../src/data/attacks';
import { st } from '../src/data/entities/kit';
import { ENTITIES } from '../src/data/registry';
import { ATTACK_IDS } from '../src/data/schema';
import { PLAYER } from '../src/data/tuning';
import { CLOUDS } from '../src/render/matterLook';
import { startMove } from '../src/systems/actions';
import { toCombatant } from '../src/systems/creatures';
import { place, scriptedGame, steps } from './helpers';

const GASES = toCombatant(ENTITIES.find((d) => d.id === 'voice_in_the_tomb')!).moves.tomb_gases;

function risen(id: 'tomb_gases' | 'toxic_cloud') {
  const { g, player, deepOne } = scriptedGame();
  place(g, deepOne, 0, 5, 0);
  place(g, player, 0, 8, Math.PI);
  const a = g.ecs.c.actor.get(deepOne)!;
  a.moves = { ...a.moves, [id]: compileAttack(id, st(500, 50, 20, 3, 1, 5), 1.9) };
  startMove(a, id);
  for (let i = 0; i < 200 && !g.ecs.c.hazard.size; i++) steps(g, 1);
  const [e, h] = [...g.ecs.c.hazard][0];
  return { h, off: distXZ(g.ecs.c.transform.get(e)!.pos, g.ecs.c.transform.get(deepOne)!.pos), body: g.ecs.c.body.get(deepOne)!.radius };
}

describe("the Voice in the Tomb's gases", () => {
  it('are a bank that rises over its maker and is drawn grey (with the Haunter\'s foetor, 2026-12-07, the Dunwich Horror\'s, 2026-12-13, the Whisperer\'s odour, 2026-12-14, the being of Ib\'s green mist, 2026-12-21, and the High Priest\'s stench, 2026-12-22): every other cloud is as it was', () => {
    const marked = ATTACK_IDS.filter((id) => ATTACKS[id].cloud?.over || ATTACKS[id].cloud?.look);
    expect([...marked].sort()).toEqual(['dunwich_foetor', 'haunter_foetor', 'ib_mist', 'priest_incense', 'tomb_gases', 'whisperer_odour']);
    expect([CLOUDS.toxic.mark, CLOUDS.toxic.mote]).toEqual([[0.66, 0.8, 0.2], [0.9, 1, 0.45]]);
    expect([CLOUDS.dream.mark, CLOUDS.dream.mote]).toEqual([[0.56, 0.38, 0.88], [0.92, 0.84, 1]]);
    for (const { billow, mark } of Object.values(CLOUDS)) for (const i of [0, 1, 2]) expect(billow[0][i] / mark[i]).toBeCloseTo(0.62, 1); // (2026-12-27: gas, not a lamp: its billows darker than the mark of its reach, and of its hue)
    for (const rgb of [...CLOUDS.miasma.billow, CLOUDS.miasma.mote]) expect(Math.max(...rgb) - Math.min(...rgb), 'grey: nothing added').toBeLessThan(0.04);
  });

  it('rise from where it is, and the kit\'s own bank still rises out on its prey\'s side', () => {
    const [gases, toxic] = [risen('tomb_gases'), risen('toxic_cloud')];
    expect(gases.off).toBeLessThan(0.35);
    expect(gases.h.look).toBe('miasma');
    expect(gases.h.cloud).toBe('toxic');
    expect(toxic.off).toBeCloseTo(toxic.body + toxic.h.radius * 0.6, 0);
    expect(toxic.h.look).toBeUndefined();
  });

  it('keep the weight of the blow they replaced, and can be walked out of from the aperture', () => {
    const c = GASES.cloud!;
    expect(c.frame).toBe(40);
    expect([c.over, c.look, c.kind]).toEqual([true, 'miasma', 'toxic']);
    expect(Math.floor(c.life / c.tick) * c.damage).toBe(35); // seven hurts of five (the hand it replaced: 36)
    const out = Math.ceil((c.radius / PLAYER.walkSpeed) * 60); // frames to walk from its very middle to its edge
    expect(out).toBeLessThanOrEqual(c.frame); // within the warning alone,
    expect(c.frame + c.tick - out).toBeGreaterThanOrEqual(30); // and half a second to spare before its first hurt
  });
});
