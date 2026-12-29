/**
 * Somebody who sits for a while where somebody else waits (2026-12-29; data/sitsAway.ts, systems/sitsAway.ts): Wingate Peaslee two rows before his mother, once the glove has gone to
 * him. One body, at one place at a time; never seen to go; on his own chair for whoever goes to look for him there; and with nothing said that he does not say.
 */
import { describe, expect, it } from 'vitest';

const { distXZ } = await import('../src/core/geom');
const { AWAY, SITS_AWAY } = await import('../src/data/sitsAway');
const { SIM } = await import('../src/data/tuning');
const { placePerson } = await import('../src/data/placePeople');
const { ACTS } = await import('../src/data/npcActs');
const { actFor } = await import('../src/systems/actFor');
const { createWorldGame } = await import('../src/systems/game');
const { actOf, npcLife } = await import('../src/systems/npcLife');
const { npcEntity } = await import('../src/systems/npcs');
const { interactable } = await import('../src/systems/checkpoints');
const { sitsAwaySystem } = await import('../src/systems/sitsAway');
const { spotOf } = await import('../src/world/placePeople');
const { personSpot } = await import('../src/world/personAt');
const { poiSite } = await import('../src/world/poiSites');

const WHO = 'peaslee';
const visit = SITS_AWAY[WHO]!;
const seat = spotOf(WHO, 0, { poi: visit.poi, spot: visit.spot, face: visit.face }, poiSite(visit.poi)!);
const home = ACTS[WHO]!.post!;

function game() {
  const g = createWorldGame();
  const me = g.ecs.c.transform.get(g.player.id)!;
  const go = (x: number, z: number): void => {
    me.pos = { x, y: g.world.ground(x, z), z };
    me.prev = { ...me.pos };
    g.camera.pos = { x, y: me.pos.y + 2, z: z + 4 };
  };
  const look = (): void => {
    sitsAwaySystem(g);
    npcLife(g, 1 / SIM.hz);
  };
  const he = npcEntity(g, WHO)!;
  const at = () => g.ecs.c.transform.get(he)!.pos;
  const told = g.overworld!.told;
  return { g, go, look, at, he, told, wait: (s: number) => (g.frame += s * SIM.hz) };
}

describe('Wingate Peaslee, once he has said that he will go over', () => {
  it('sits two rows before his mother, a little to one side, and not very near', () => {
    const hers = personSpot('alice')!;
    const [s, c] = [Math.sin(hers.yaw), Math.cos(hers.yaw)];
    const [dx, dz] = [seat.x - hers.x, seat.z - hers.z];
    const [ahead, aside] = [dx * s + dz * c, Math.abs(dx * c - dz * s)];
    expect(ahead).toBeGreaterThan(1.7);
    expect(ahead).toBeLessThan(2.6);
    expect(aside).toBeGreaterThan(1.5); // (she sees the rostrum past him)
    expect(Math.cos(seat.yaw - hers.yaw)).toBeGreaterThan(0.95); // his back is to her
    expect(placePerson('alice')!.at.every((a) => a.poi === visit.poi)).toBe(true);
  });

  it('is found there after a while, and at home by whoever goes home: one body, at one place', () => {
    const { g, go, look, at, told, wait, he } = game();
    go(home.x + 3, home.z);
    look();
    expect(distXZ(at(), home)).toBeLessThan(0.3);
    told.add(visit.told);
    look();
    go(seat.x + 45, seat.z);
    look();
    expect(distXZ(at(), home), 'he has only just said it').toBeLessThan(0.3);
    wait(AWAY.walk);
    look();
    expect(distXZ(at(), seat)).toBeLessThan(0.3);
    expect(actOf(g, he)).toBe('read');
    expect(actFor(WHO, g)!.post!.fixture).toBe('folding');
    expect([...g.ecs.c.model].filter(([, m]) => m === `npc:${WHO}`)).toHaveLength(1);
    go(seat.x + 1, seat.z);
    look();
    expect(interactable(g)?.kind === 'npc' && interactable(g)?.id === WHO, 'nobody speaks with him there').toBe(false);
    go(home.x + 3, home.z); // by a sign: a leap
    look();
    expect(distXZ(at(), home)).toBeLessThan(0.3);
    expect(actFor(WHO, g)!.post!.fixture).toBe('chair');
  });

  it('is not seen to come or to go', () => {
    const { go, look, at, told, wait } = game();
    go(seat.x + 5, seat.z);
    look();
    told.add(visit.told);
    look();
    wait(AWAY.walk);
    look();
    expect(distXZ(at(), home), 'the chair is before one\'s eyes').toBeLessThan(0.3);
    go(seat.x + 50, seat.z);
    look();
    expect(distXZ(at(), seat)).toBeLessThan(0.3);
    for (let d = 44; d > 3; d -= 6) {
      go(seat.x + d, seat.z);
      look();
    }
    told.add(visit.untold); // she has been told, and he sits there still
    look();
    expect(distXZ(at(), seat)).toBeLessThan(0.3);
    expect(told.has(visit.been), 'nobody says that he has been while he sits there').toBe(false);
    for (let d = 9; d < 50; d += 6) {
      go(seat.x + d, seat.z);
      look();
    }
    expect(distXZ(at(), home)).toBeLessThan(0.3);
    go(seat.x + 5, seat.z);
    look();
    expect(distXZ(at(), home), 'and he has been, as she says').toBeLessThan(0.3);
    expect(told.has(visit.been)).toBe(true);
  });

  it('is there at once in a game that was saved after he had gone', () => {
    const { go, look, at, told } = game();
    told.add(visit.told);
    go(seat.x + 5, seat.z);
    look();
    expect(distXZ(at(), seat)).toBeLessThan(0.3);
  });
});
