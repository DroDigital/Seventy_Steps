import { describe, expect, it } from 'vitest';
import { GUN_MIX, GUN_RELOAD, GUN_TAIL, flightOf } from '../src/data/gunSounds';
import { PLAYER_MOVES } from '../src/data/moves';
import { PLAYER_CLIPS } from '../src/data/player/playerClips';
import { SAMPLE_SETS } from '../src/data/samples';
import type { BlowLayer } from '../src/render/audio/blows';
import { ballLayers, brassLayers, createGunAudio, gunPlace, shotLayers } from '../src/render/audio/gunAudio';
import type { ImpactEar } from '../src/render/audio/impactEar';
import { startMove } from '../src/systems/actions';
import { joinCompanion } from '../src/systems/coop';
import { createWorldGame } from '../src/systems/game';
import { asSeat } from '../src/systems/seats';
import { worldLayout } from '../src/world/placements';
import { place, scriptedGame, steps } from './helpers';

const sets = (l: readonly BlowLayer[]): string[] => l.map((x) => x.set);

function armed() {
  const { g, player, dummy, deepOne } = scriptedGame();
  for (const id of [dummy, deepOne]) place(g, id, 20, -20, 0);
  const log: { frame: number; move: string | null; at: number; layers: BlowLayer[] }[] = [];
  const ducks: number[] = [];
  const a = g.ecs.c.actor.get(player)!;
  const ear: ImpactEar = { lay: (l) => { log.push({ frame: g.frame, move: a.move, at: a.frame, layers: [...l] }); return true; }, ready: () => true, metres: () => 5, side: () => 0 };
  const gun = createGunAudio({ g, ear, duck: (x) => void ducks.push(x) });
  g.events.on('Shot', (e) => void gun.shot(e));
  const run = (n: number): void => {
    for (let i = 0; i < n; i++) {
      steps(g, 1);
      gun.update();
    }
  };
  return { g, a, gun, log, ducks, run, of: (set: string) => log.filter((x) => sets(x.layers).includes(set)) };
}

describe('the revolver (docs/IMPACT.md §6: render/audio/gunAudio.ts)', () => {
  it('a shot is a hammer drawn, then a crack, a push, the slap of the iron and a tail; and the bed gives way under it', () => {
    const r = armed();
    r.g.player.ammo = 6;
    startMove(r.a, 'shoot');
    r.run(30);
    expect(r.of('gunCock')).toHaveLength(1);
    expect(r.of('gunCock')[0]!.at).toBeLessThan(PLAYER_MOVES.shoot.shot!.frame);
    expect(r.of('gunCrack')).toHaveLength(1);
    expect(sets(shotLayers())).toEqual(['gunCrack', 'gunBody', 'gunDry']);
    expect(r.log.some((x) => x.layers.some((l) => Object.values(GUN_TAIL).some((t) => t.set === l.set)))).toBe(true);
    expect(r.ducks).toHaveLength(1);
  });

  it('a companion’s shot is heard from where they stand and softer, though the seat is theirs as it goes off; the investigator’s own is all round', () => {
    const { g, player } = scriptedGame();
    joinCompanion(g);
    const heard: { tail: boolean; at: boolean; gain: number }[] = [];
    const ear: ImpactEar = {
      lay: (l, at, o) => {
        heard.push({ tail: l.some((x) => Object.values(GUN_TAIL).some((t) => t.set === x.set)), at: at !== null, gain: o?.gain ?? 1 });
        return true;
      },
      ready: () => true,
      metres: () => 5,
      side: () => 0,
    };
    const gun = createGunAudio({ g, ear, duck: () => {} });
    const shot = (shooter: number): { tail: boolean; at: boolean; gain: number } => {
      heard.length = 0;
      const { x, y, z } = g.ecs.c.transform.get(shooter)!.pos;
      asSeat(g, shooter, () => gun.shot({ shooter, target: null, from: { x, y: y + 1.4, z }, to: { x, y: y + 1.4, z: z + 20 } }));
      return heard.find((h) => h.tail)!;
    };
    expect(shot(player)).toEqual({ tail: true, at: false, gain: 1 });
    expect(shot(g.coop!.seat.id)).toEqual({ tail: true, at: true, gain: GUN_MIX.mate });
  });

  it('the reload is heard thing by thing on the frames his hands do it: out, the rod, six rounds, home', () => {
    const r = armed();
    [r.g.player.ammo, r.g.player.rounds] = [0, 12];
    startMove(r.a, 'reload');
    r.run(PLAYER_MOVES.reload.frames + 2);
    expect(r.of('gunOut').map((x) => x.at)).toEqual([GUN_RELOAD.out.frame]);
    expect(r.of('gunEject')).toHaveLength(1);
    expect(r.of('gunRound')).toHaveLength(6);
    expect(r.of('gunShut').map((x) => x.at)).toEqual([GUN_RELOAD.shut.frame]);
    const [, home, each] = PLAYER_CLIPS['cane.reload']!.rounds!; // (the drawn hand's own frames: data/player/playerClips.ts)
    r.of('gunRound').forEach((x, i) => expect(Math.abs(x.at - (home + each * i)), `round ${i + 1}`).toBeLessThanOrEqual(1));
    expect(GUN_RELOAD.shut.frame).toBe(PLAYER_MOVES.reload.item);
    expect(r.of('brassStone')[0]!.layers).toHaveLength(6); // (the arena is stone; six were fired)
  });

  it('only what is loaded is heard: three rounds spent, three home; one spare, one', () => {
    for (const [ammo, rounds, home, empties] of [[3, 12, 3, 3], [2, 1, 1, 4]] as const) {
      const r = armed();
      [r.g.player.ammo, r.g.player.rounds] = [ammo, rounds];
      startMove(r.a, 'reload');
      r.run(PLAYER_MOVES.reload.frames + 2);
      expect(r.of('gunRound')).toHaveLength(home);
      expect(r.of('brassStone')[0]!.layers).toHaveLength(empties);
    }
  });

  it('a reload cut short is silent from there', () => {
    const r = armed();
    [r.g.player.ammo, r.g.player.rounds] = [0, 12];
    startMove(r.a, 'reload');
    r.run(30);
    const n = r.log.length;
    startMove(r.a, 'stagger');
    r.run(60);
    expect(r.log).toHaveLength(n);
  });

  it('the ball is heard as late as it flew and its sound came back, on what it found; stone sends it whining off now and then', () => {
    for (const on of ['wood', 'stone', 'earth', 'water'] as const) {
      const [l] = ballLayers(on, 20, () => 0.99);
      expect(l!.delay).toBeCloseTo(flightOf(20));
      expect(SAMPLE_SETS[l!.set].files.length).toBeGreaterThanOrEqual(4);
    }
    expect(flightOf(20)).toBeGreaterThan(0.1);
    expect(sets(ballLayers('stone', 20, () => 0))).toContain('ricochet');
    expect(sets(ballLayers('stone', 20, () => 0.99))).not.toContain('ricochet');
    expect(sets(ballLayers('stone', 2, () => 0))).not.toContain('ricochet');
    expect(sets(ballLayers('wood', 20, () => 0))).not.toContain('ricochet');
  });

  it('the empties fall on the ground he stands on, one after another, each quieter', () => {
    expect(sets(brassLayers('wood', 2, () => 0.5))).toEqual(['brassWood', 'brassWood']);
    expect(sets(brassLayers('earth', 1, () => 0.5))).toEqual(['brassEarth']);
    let n = 0;
    const l = brassLayers('stone', 6, () => (n = (n + 0.37) % 1));
    for (let i = 1; i < l.length; i++) {
      expect(l[i]!.delay).toBeGreaterThanOrEqual(l[i - 1]!.delay);
      expect(l[i]!.gain).toBeLessThan(l[i - 1]!.gain);
    }
    expect(l[0]!.delay).toBeGreaterThan(0.3); // (they have a metre to fall)
  });

  it('it rings as the place does: every one of the six is somewhere in the world, and a house is a room, a mine a cave', { timeout: 120000 }, () => {
    const g = createWorldGame();
    const world = worldLayout();
    const at = (x: number, z: number): string => gunPlace(g, { x, y: g.world.ground(x, z), z });
    const seen = new Set<string>();
    for (const d of world.dungeons) for (const room of d.layout.rooms) seen.add(at(room.x, room.z));
    for (const s of world.signs) for (const [dx, dz] of [[0, 0], [30, 0], [0, 45], [-60, 10], [10, -80], [90, 60]]) seen.add(at(s.x + dx!, s.z + dz!));
    expect([...seen].sort()).toEqual(['cave', 'cellar', 'open', 'room', 'street', 'wood']);
    const witch = world.dungeons.find((d) => d.layout.def.id === 'witch_house')!.layout.rooms[0]!;
    expect(at(witch.x, witch.z)).toBe('room');
    expect(GUN_MIX.street.houses).toBeGreaterThan(1);
  });
});
