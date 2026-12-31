/**
 * The revolver heard (2026-12-28; docs/IMPACT.md §6): the hammer drawn on its frame, then at the shot the crack, the push and the slap of the
 * iron, the answer of the place he stands in (a moor, a wood, a street, a room, a cellar, a cave), and what the ball found, as late as it
 * flew and its sound came back; the bed and the music give way a moment (audio/engine.ts `duck`), the one-shots never. The reload is each
 * thing his hands do, on the frame they do it (data/gunSounds.ts), the empties on the ground he stands on, a cartridge for each he has.
 * Read-only on the simulation.
 */

import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import { GUN_MIX as MIX, GUN_RELOAD as RELOAD, GUN_TAIL, PLACE_OF_SPACE, flightOf, type GunPlace } from '../../data/gunSounds';
import type { SampleSetId } from '../../data/samples';
import { GUN } from '../../data/tuning';
import type { Game, GameEvents } from '../../systems/components';
import { hostId, isPilot, pilotOf } from '../../systems/seats';
import { chunkContent } from '../../world/chunks';
import { raycast } from '../../world/colliders';
import { kitIdOfRoom } from '../../world/dungeonKit';
import { groundAt } from '../../world/groundKind';
import { dungeonRoomAt } from '../../world/terrain';
import { chunkOf } from '../../world/worldMap';
import type { BlowLayer } from './blows';
import { reached } from './foley';
import type { ImpactEar } from './impactEar';
import { standAt } from './leafBed';
import { spaceIdOf } from './spacePlan';
import { surfaceAtPoint, surfaceOfGround, type StruckSurface } from './struckSurface';

export interface GunAudio {
  shot(e: GameEvents['Shot']): boolean;
  dry(e: GameEvents['DryFire']): boolean;
  /** Whether the reload is heard here, hand by hand, and not as the older cues. */
  readonly reloads: boolean;
  update(): void;
}

/** Houses within `reach` metres of (x, z). */
function housesBy(x: number, z: number, reach: number): number {
  let n = 0;
  const [cx, cz] = [chunkOf(x), chunkOf(z)];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of chunkContent(cx + i, cz + j).props) if (p.kind === 'house' && Math.hypot(p.x - x, p.z - z) < reach + p.w) n++;
  return n;
}

/** The place a shot at `at` rings in. */
export function gunPlace(g: Game, at: V3): GunPlace {
  if (!g.overworld) return 'open'; // (the arena: under the sky, as its space is)
  const room = dungeonRoomAt(at.x, at.z, at.y);
  if (room) return PLACE_OF_SPACE[spaceIdOf({ kit: kitIdOfRoom(room.layout, room.room), region: null })] ?? 'open';
  if (housesBy(at.x, at.z, MIX.street.within) >= MIX.street.houses) return 'street';
  const stand = standAt(at.x, at.z);
  return stand.broad + stand.conifer >= MIX.wood ? 'wood' : 'open';
}

const layer = (set: SampleSetId, gain: number, carry: BlowLayer['carry'], delay = 0, pitch = 1): BlowLayer => ({ set, gain, pitch, delay, carry });

/** The shot itself: the crack, the push, the slap of the iron. */
export const shotLayers = (): BlowLayer[] => [layer('gunCrack', MIX.crack, 'crack'), layer('gunBody', MIX.body, 'body'), layer('gunDry', MIX.slap.gain, 'crack', 0.001, MIX.slap.pitch)];

const FOUND: Readonly<Record<StruckSurface, SampleSetId>> = { wood: 'shotWood', stone: 'shotStone', earth: 'shotEarth', water: 'shotWater' };

/** What the ball found `metres` off, as it is heard: late by its flight; off stone, now and then, away over his head. */
export function ballLayers(on: StruckSurface, metres: number, rand: () => number): BlowLayer[] {
  const late = flightOf(metres);
  const out = [layer(FOUND[on], MIX.strike, 'body', late)];
  const r = MIX.ricochet;
  if (on === 'stone' && metres > r.near && rand() < r.chance) out.push(layer('ricochet', r.gain, 'body', late + r.delay, 0.92 + 0.16 * rand()));
  return out;
}

/** The empties of a cylinder of which `n` were fired, on the ground they fall on. */
export function brassLayers(on: StruckSurface, n: number, rand: () => number): BlowLayer[] {
  const b = RELOAD.brass;
  const set: SampleSetId = on === 'wood' ? 'brassWood' : on === 'stone' ? 'brassStone' : on === 'water' ? 'splashSmall' : 'brassEarth';
  const quiet = on === 'water' ? 0.35 : 1;
  const falls = Array.from({ length: n }, () => b.fall + b.spread * rand() ** 1.5).sort((x, y) => x - y);
  return falls.map((delay, i) => layer(set, b.gain * quiet * b.each ** i, 'crack', delay, on === 'water' ? 1.3 : 0.92 + 0.16 * rand()));
}

export function createGunAudio(d: { g: Game; ear: ImpactEar; duck: (amount: number) => void }): GunAudio {
  const { g, ear, duck } = d;
  const c = g.ecs.c;
  const seen = new Map<Entity, { move: string | null; frame: number; empties: number; rounds: number }>();
  const hands = (id: Entity): V3 | null => {
    const p = c.transform.get(id)?.pos;
    return p ? { x: p.x, y: p.y + 1.1, z: p.z } : null;
  };
  const mateOf = (id: Entity): number => (id === hostId(g) ? 1 : MIX.mate); // (a companion's shot goes off while the seat is theirs, and `player` is them: systems/seats.ts asSeat)

  /** One hand's frames: the hammer before a shot, and the reload. */
  function handled(id: Entity): void {
    const a = c.actor.get(id);
    const p = pilotOf(g, id);
    if (!a || !p) return;
    const was = seen.get(id);
    const again = !was || was.move !== a.move || was.frame > a.frame;
    const now = { move: a.move, frame: a.frame, empties: again ? GUN.chamber - p.ammo : was.empties, rounds: again ? Math.min(GUN.chamber - p.ammo, p.rounds) : was.rounds };
    seen.set(id, now);
    const prev = again ? null : was.frame;
    const at = hands(id);
    if (!at || (a.move !== 'shoot' && a.move !== 'reload')) return;
    const gain = mateOf(id);
    const on = (frame: number): boolean => reached(frame, a.frame, prev);
    if (a.move === 'shoot') {
      if (on(MIX.cock.frame) && a.frame < MIX.cock.frame + 6) ear.lay([layer('gunCock', MIX.cock.gain, 'crack')], at, { gain });
      return;
    }
    if (on(RELOAD.out.frame)) ear.lay([layer('gunOut', RELOAD.out.gain, 'crack')], at, { gain });
    if (on(RELOAD.eject.frame) && now.empties > 0) {
      const feet = c.transform.get(id)!.pos;
      ear.lay([layer('gunEject', RELOAD.eject.gain, 'crack')], at, { gain });
      ear.lay(brassLayers(surfaceOfGround(groundAt(g, feet.x, feet.y, feet.z)), now.empties, Math.random), { ...feet }, { gain });
    }
    for (let k = 0; k < now.rounds; k++) {
      const [lo, hi] = RELOAD.round.gain;
      if (on(Math.round(RELOAD.round.first + k * RELOAD.round.every))) ear.lay([layer('gunRound', lo + (hi - lo) * Math.random(), 'crack')], at, { gain });
    }
    if (on(RELOAD.shut.frame)) ear.lay([layer('gunShut', RELOAD.shut.gain, 'crack')], at, { gain });
  }

  return {
    get reloads() {
      return ear.ready('gunRound');
    },
    shot(e) {
      if (!isPilot(g, e.shooter) || !ear.ready('gunCrack')) return false;
      const mine = e.shooter === hostId(g);
      const gain = mateOf(e.shooter);
      const tail = GUN_TAIL[gunPlace(g, e.from)];
      ear.lay(shotLayers(), { ...e.from }, { gain });
      ear.lay([layer(tail.set, tail.gain, 'body')], mine ? null : { ...e.from }, { gain }); // (the place answers from all round him)
      duck(MIX.duck * gain);
      if (e.target !== null) return true; // (what it does to a body is the blow's: blowAudio.ts)
      const [dx, dy, dz] = [e.to.x - e.from.x, e.to.y - e.from.y, e.to.z - e.from.z];
      const metres = Math.hypot(dx, dy, dz);
      if (metres < 0.1) return true;
      const k = (metres + 0.4) / metres;
      const met = raycast(g.world, e.from, { x: e.from.x + dx * k, y: e.from.y + dy * k, z: e.from.z + dz * k }) < 1; // (else it is spent in the open air)
      if (met) ear.lay(ballLayers(surfaceAtPoint(g, e.to), metres, Math.random), { ...e.to }, { gain });
      return true;
    },
    dry(e) {
      const at = hands(e.entity);
      return !!at && ear.ready('gunDry') && ear.lay([layer('gunDry', 1, 'crack')], at);
    },
    update() {
      handled(g.player.id);
      if (g.coop) handled(g.coop.seat.id);
    },
  };
}
