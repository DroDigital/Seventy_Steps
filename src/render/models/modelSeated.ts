/**
 * Those of a horror's own kind who sit about its fight and keep time with it (2026-12-24, Phase 20c: the eight behind the Ancient One). Which
 * horror, how far behind each is: data/keepingTime.ts; where they sit: their place's `seats` (world/enclosurePlace.ts). Each has a player of its
 * own (modelPlayer.ts), given what the fought one was given so long ago, so a blow, a chant and the change that sends it to sleep go round the
 * curve from one to the next. A wound, a stagger and its death are its own. They are pictures only: nothing of them is struck, and none is in the
 * simulation, which is read and not touched. No Three.js.
 */

import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import { bodyOf } from '../../data/bodies';
import { KEEPING_TIME, type KeepingTime } from '../../data/keepingTime';
import { getEntity } from '../../data/registry';
import type { EntityDef } from '../../data/schema';
import type { Seat } from '../../world/enclosure';
import { worldLayout } from '../../world/placements';
import type { CreatureModel } from './modelFormat';
import { loadedModel } from './modelLoad';
import { createModelPlayer, type ModelPlayer, type PlayInput } from './modelPlayer';
import { createChains, type ChainState, type Placement, type Pose } from './modelPose';
import { showsModel } from './modelSwitch';

/** Whether those seated for creature `id` are drawn as its model: the still figures of its place are then left out (render/propMeshes.ts). */
export function seatsItself(id: string): boolean {
  const recipe = id in KEEPING_TIME ? getEntity(id)?.model : undefined;
  return showsModel(recipe) && !!loadedModel(recipe.asset);
}

type Beat = Pick<PlayInput, 'kind' | 'move' | 'frame' | 'frames' | 'window' | 'stage'> & { at: number };

/** What the fought one did, kept as long as the last of those behind it needs it. */
export function createRhythm(keeps: number): { beat(b: Beat): void; at(time: number): Beat | undefined; clear(): void } {
  const beats: Beat[] = [];
  return {
    beat(b) {
      if (beats.length && b.at < beats[beats.length - 1].at) beats.length = 0; // (the clock was set back)
      beats.push(b);
      while (beats.length > 2 && beats[1].at < b.at - keeps) beats.shift();
    },
    at(time) {
      for (let i = beats.length - 1; i >= 0; i--) {
        const b = beats[i];
        if (b.at > time) continue;
        return { ...b, frame: Math.min(b.frames, b.frame + (beats[i + 1]?.move === b.move && beats[i + 1].frame > b.frame ? ((time - b.at) / (beats[i + 1].at - b.at)) * (beats[i + 1].frame - b.frame) : 0)) };
      }
      return undefined;
    },
    clear: () => void (beats.length = 0),
  };
}

const still = (at: number, stage: number): Beat => ({ at, kind: 'carried', move: null, frame: 0, frames: 1, stage });

export interface SeatedBody { def: EntityDef; model: CreatureModel; skin: string; pose: Pose; place: Placement; chains: ChainState; dt: number; time: number; n: number }

interface Circle { x: number; z: number; radius: number; of: string; keep: KeepingTime; seats: readonly Seat[]; players: ModelPlayer[]; chains: ChainState[]; drawnAt: number; leader?: Entity; heardAt: number; seed: number; rhythm: ReturnType<typeof createRhythm> }

export interface Seated {
  /** What the fought body `id`, creature `cid`, standing at (x, z), is given to play this frame. */
  follow(id: Entity, cid: string, x: number, z: number, input: PlayInput): void;
  /** Its act begins at `at`: theirs too, each in its turn. */
  act(id: Entity, name: string, at: number, stage: number): void;
  /** Hands `draw` each of them that is near enough to be seen, posed. */
  draw(time: number, eye: V3, over: (boss: string) => boolean, draw: (b: SeatedBody) => void): void;
}

export function createSeated(): Seated {
  let circles: Circle[] | undefined;
  const all = (): Circle[] => (circles ??= worldLayout().arenas.flatMap((a) => {
    const seats = (a.house?.seats ?? []).filter((s) => s.of in KEEPING_TIME);
    if (!seats.length) return [];
    const [of, keep] = [seats[0].of, KEEPING_TIME[seats[0].of]];
    return [{ x: a.x, z: a.z, radius: a.radius, of, keep, seats, players: [], chains: [], drawnAt: -Infinity, heardAt: -Infinity, seed: 0, rhythm: createRhythm((seats.length + 2) * keep.lag) }];
  }));
  return {
    follow(id, cid, x, z, input) {
      if (!(cid in KEEPING_TIME)) return;
      const c = all().find((o) => o.of === cid && Math.hypot(o.x - x, o.z - z) < o.radius + 6);
      if (!c) return;
      if (c.leader !== id) (c.rhythm.clear(), [c.leader, c.seed] = [id, input.seed]);
      c.heardAt = input.time;
      const alone = input.kind !== 'carried' && input.kind !== 'attack'; // (struck down, it is alone: they go on)
      const stage = input.kind === 'death' ? c.keep.asleep : input.stage;
      c.rhythm.beat(alone ? { ...still(input.time, 0), stage } : { at: input.time, kind: input.kind, move: input.move, frame: input.frame, frames: input.frames, window: input.window, stage });
    },
    act(id, name, at, stage) {
      for (const c of circles ?? []) if (c.leader === id) for (const p of c.players) p.act(name, at, stage);
    },
    draw(time, eye, over, draw) {
      for (const c of all()) {
        const def = getEntity(c.of);
        const model = seatsItself(c.of) ? loadedModel(def!.model!.asset) : undefined;
        if (!def?.model || !model || Math.hypot(eye.x - c.x, eye.z - c.z) > c.keep.near) continue;
        if (time - c.heardAt > (c.seats.length + 2) * c.keep.lag) c.leader = undefined; // (gone, or not here)
        const dt = Math.min(0.1, Math.max(0, time - c.drawnAt));
        c.drawnAt = time;
        const scale = bodyOf(def).height / model.height;
        c.seats.forEach((s, i) => {
          const player = (c.players[i] ??= createModelPlayer(model));
          const chains = (c.chains[i] ??= createChains(model, (i * 0.6180339887) % 1));
          const own = time - (i + 1) * c.keep.lag;
          const b = (c.leader !== undefined && c.rhythm.at(own)) || still(own, over(c.of) ? c.keep.asleep : 0);
          const pose = player.update({ time: own, dt, kind: b.kind, move: b.move, frame: b.frame, frames: b.frames, window: b.window, travelled: 0, turned: 0, seed: c.seed, stage: b.stage });
          draw({ def, model, skin: def.model!.skin ?? 'base', pose, place: { x: s.at.x, y: s.at.y, z: s.at.z, yaw: s.yaw, scale: scale * s.size }, chains, dt, time, n: i });
        });
      }
    },
  };
}
