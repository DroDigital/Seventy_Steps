/**
 * The growth on the investigator, for actorViews.ts (docs/OUTSIDENESS.md 7.1): what is there now (growthPlace.ts, growthComing.ts), drawn
 * (playerGrowth.ts), with the bend it has put in him (growthPosture.ts), his coat that no longer shuts (openCoat.ts) and the lantern, which they
 * hold in the end. `bend` is called once his pose is made, before it is eased; `follow` once his coat is hung; `end` when everybody is drawn.
 * Nothing is loaded, made or asked before the second step of the way; and where the file is not there, or `?models=off`, he is
 * what he was. What they are asked for: to keep time, a little behind his step; to draw back from light and from what his hand is at; to fold
 * before a wall; to lie on the ground he stands on, however it slopes; to be stone when he is; to lie loose when he is dead.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import { LIGHTS } from '../data/tuning';
import type { Game } from '../systems/components';
import { outsideStage } from '../systems/outsideness';
import { raycast, type Collider } from '../world/colliders';
import { HEARD_LIGHTS } from './audio/heardLights';
import type { Figure } from './figures';
import { COMING, growthNow, stepGrowth } from './growthComing';
import { foldAt, keepBeat, lengthFor, mindsLight, WALL, YOUNG, type Beat } from './growthPlace';
import { newStoop, stoop, type Stoop } from './growthPosture';
import { createOpenCoat, type OpenCoat } from './openCoat';
import type { Footing } from './playerFooting';
import { createGrowth, createState, NO_FLOOR, type Growth } from './playerGrowth';
import { STONE } from './stoneGaze';
import { GAIT } from './stridePhase';

/** How he is this frame. */
export interface GrownFrame {
  time: number;
  dt: number;
  halted: boolean; // a blow's stop, or stone: nothing of him moves
  move: string | null;
  guard: boolean;
  speed: number; // m/s, over the ground
  kneel: number;
  sunk: number; // metres he is down in the snow
}

/** The lantern, where they hold it: from the middle of his back, toward his left, up and ahead, metres; how long the limb takes to it, and to bring it up, seconds; and which limb it is. */
export const HELD = { at: [0.5, 0.2, 0.3], to: 0.7, up: 1.1, limb: 4, round: 0.03, sag: 0.02, share: 0.8, eager: 1.15 } as const;
/** Which of them come out of his left sleeve, and which hang under him when he rides. */
const [SLEEVE, UNDER] = [[0, 1], [3, 5]] as const;
/** One talk out of so many he does up his coat; how long it takes him, and by how much it is drawn to and they with it. */
export const DONE_UP = { of: 4, in: 0.9, out: 0.7, closed: 0.8, fold: 0.6 } as const;

const [a, b, to] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const STANDS = (c: Collider): boolean => !c.low && !c.fall;
const ease = (from: number, want: number, rate: number, dt: number): number => from + (want - from) * Math.min(1, rate * dt);
const smooth = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

export interface GrowthView {
  bend(f: Figure, footing: Footing | undefined, now: GrownFrame): void;
  follow(f: Figure, now: GrownFrame): void;
  end(): void;
  /** The limbs, once they are there: for whoever leads one (a blow of theirs), and for the measure of them. */
  readonly growth: Growth | null;
}

export function createGrowthView(scene: THREE.Scene, g: Game): GrowthView {
  let growth: Growth | null = null;
  let asked = false;
  let drawn = false;
  let coat: { of: Figure; open: OpenCoat } | null = null;
  const state = createState();
  const beat: Beat = { time: 0, much: 0 };
  const stoops = new WeakMap<Figure, Stoop>();
  let [wall, far] = [0, 9];
  let [light, hand, saddle] = [0, 0, 0];
  let held = 0; // 0 to 1 the limb goes to the lantern, 1 to 2 it brings it up
  let [talk, talks, shut] = [null as number | null, 0, 0];
  let doing = false;
  const back = new Float32Array(8);

  const wanted = (): boolean => outsideStage(g) >= 2 || growthNow(g).limbs.some((l) => l.out > 0);

  /** Whether his left hand is at something: what they draw back from. */
  function handAt(f: Figure, now: GrownFrame): number {
    if (f.held?.props.some((p) => p !== 'sheath')) return 1;
    if (now.move === 'throw' || now.move === 'kindle' || now.move === 'reload' || now.move === 'parry') return 1;
    return now.guard || now.move ? 0.45 : shut > 0.1 ? 0.8 : 0;
  }

  /** The wall by him: on his left, or behind him, whichever is nearer. */
  function lookForWall(f: Figure): void {
    const { x, y, z } = f.root.position;
    const yaw = f.root.rotation.y;
    let [best, wx, wz]: [number, number, number] = [WALL.from, 0, 0];
    for (const [side, reach] of [[Math.PI / 2, WALL.from], [Math.PI, WALL.from * 0.8], [Math.PI / 2 + 0.7, WALL.from]] as const) {
      const [dx, dz] = [Math.sin(yaw + side), Math.cos(yaw + side)];
      const at = reach * raycast(g.world, { x, y: y + 0.95, z }, { x: x + dx * reach, y: y + 0.95, z: z + dz * reach }, STANDS);
      if (at < reach - 1e-3 && at < best) [best, wx, wz] = [at, dx, dz];
    }
    far = best;
    wall = wx || wz ? 1 : 0;
    if (!wall) return void state.wall.fill(0);
    state.wall[0] = -wx;
    state.wall[1] = 0;
    state.wall[2] = -wz;
    state.wall[3] = -(wx * (x + wx * best) + wz * (z + wz * best)) + 0.02;
  }

  /** The lights that are not his own: how much they mind them, and the way from them. */
  function lookForLight(f: Figure): number {
    let most = 0;
    a.set(0, 0, 0);
    for (const l of HEARD_LIGHTS) {
      const minds = mindsLight(l.d, LIGHTS.kinds[l.kind].range) * l.v;
      if (minds <= 0) continue;
      most = Math.max(most, minds);
      a.x += (f.root.position.x - l.x) * (minds / Math.max(0.3, l.d));
      a.z += (f.root.position.z - l.z) * (minds / Math.max(0.3, l.d));
    }
    if (most > 0) a.normalize().multiplyScalar(0.6 * most);
    return most;
  }

  function lookForFloor(f: Figure, now: GrownFrame): void {
    const { x, z } = f.root.position;
    const y = f.root.position.y + now.sunk;
    const under = g.world.ground(x, z);
    if (g.player.falling) return void ([state.floor, state.slope] = [NO_FLOOR, [0, 0]]);
    if (g.player.mount.active) return void ([state.floor, state.slope] = [under, [0, 0]]);
    state.floor = y;
    if (Math.abs(under - y) > 0.12) return void (state.slope = [0, 0]); // (a floor laid over the land)
    const reach = 0.45;
    const [e, w, n, s] = [g.world.ground(x + reach, z), g.world.ground(x - reach, z), g.world.ground(x, z + reach), g.world.ground(x, z - reach)];
    const steep = (p: number, q: number): number => Math.max(-0.8, Math.min(0.8, (p - q) / (2 * reach)));
    state.slope = [steep(e, w), steep(n, s)];
  }

  /** The back of what he rides, under him. */
  function lookForSaddle(f: Figure): void {
    saddle = g.player.mount.active ? 1 : 0;
    state.saddle = saddle ? back : null;
    if (!saddle) return;
    const yaw = f.root.rotation.y;
    f.body.getWorldPosition(b);
    [back[0], back[1], back[2], back[3]] = [b.x + Math.sin(yaw) * 0.6, b.y - 0.42, b.z + Math.cos(yaw) * 0.6, 0.34];
    [back[4], back[5], back[6], back[7]] = [b.x - Math.sin(yaw) * 0.8, b.y - 0.42, b.z - Math.cos(yaw) * 0.8, 0.34];
  }

  /** In one talk out of four he does up his coat, and they lie close. */
  function talking(now: GrownFrame): void {
    const { listening } = g.player;
    if (listening !== talk) {
      talk = listening as number | null;
      if (talk !== null) doing = hash2(talk, ++talks, 71) * DONE_UP.of < 1 && outsideStage(g) >= 3;
    }
    const want = doing && talk !== null && !g.cutscene ? 1 : 0;
    shut = Math.min(1, Math.max(0, shut + (want ? now.dt / DONE_UP.in : -now.dt / DONE_UP.out)));
  }

  /** The lantern in the limb that has it; or on its hook, as it hung. */
  function carry(f: Figure, now: GrownFrame, there: boolean): void {
    const { lantern } = f;
    const own = growth!.asks[HELD.limb];
    if (!lantern) return;
    const can = there && !lantern.userData.stands && !g.player.mount.active && now.move !== 'death' && lantern.visible;
    held = Math.min(2, Math.max(0, held + (can ? now.dt / (held < 1 ? HELD.to : HELD.up) : -now.dt * 3)));
    own.hold = smooth(held);
    if (held <= 0) return;
    const belt = (lantern.userData.belt ??= lantern.position.clone()) as THREE.Vector3; // (as mountSeats.ts keeps it)
    const up = smooth(held - 1);
    const yaw = f.root.rotation.y;
    const [left, over, ahead] = HELD.at;
    const sway = state.beat * 0.05;
    f.torso.getWorldPosition(to);
    const [x, y, z] = [left + sway * Math.sin(state.time - 0.5), over + sway * 0.6 * Math.sin(2 * state.time - 0.8), ahead - 0.12 * state.haste];
    to.x += x * Math.cos(yaw) + z * Math.sin(yaw);
    to.y = Math.max(to.y + y, state.floor + 0.42);
    to.z += -x * Math.sin(yaw) + z * Math.cos(yaw);
    f.torso.updateWorldMatrix(true, false);
    b.copy(belt).applyMatrix4(f.torso.matrixWorld);
    own.aim.copy(b).lerp(to, up);
    own.round = HELD.round;
    own.by.set(0, 1, 0);
    own.reach = HELD.eager;
  }

  /** ...and once the limb is where it is, the lantern is in it. */
  function hang(f: Figure): void {
    const { lantern } = f;
    if (!lantern || held < 1) return;
    const belt = lantern.userData.belt as THREE.Vector3;
    growth!.at(HELD.limb, HELD.share, a);
    a.y -= HELD.sag;
    lantern.position.copy(belt).lerp(f.torso.worldToLocal(a), smooth((held - 1) * 4));
    lantern.updateWorldMatrix(false, true);
  }

  return {
    get growth() { return growth; },
    bend(f, footing, now) {
      const n = growthNow(g);
      if (!growth || (n.bent <= 0 && n.open <= 0 && n.first < 0 && shut <= 0)) return;
      let s = stoops.get(f);
      if (!s) stoops.set(f, (s = newStoop()));
      const afoot = !g.player.mount.active && !g.player.falling;
      const loose = afoot && !now.move && !now.guard && now.kneel < 0.02 && !g.cutscene && STONE.fixed <= 0;
      const u = n.first < 0 ? 0 : n.first - COMING.withdrawn;
      stoop(f, footing, s, {
        bent: n.bent * (g.player.falling ? 0 : 1), open: n.open, look: u > 0 ? smooth(u / 0.7) * smooth((COMING.look - u) / 0.8) : 0, shut, loose, afoot,
        bare: !f.held?.props.length && !f.held?.idle?.L, speed: now.speed, phase: GAIT.phase, time: now.time, dt: now.dt,
      });
    },
    follow(f, now) {
      const n = stepGrowth(g, now.halted ? 0 : now.dt);
      if (!wanted()) return;
      if (!asked) {
        asked = true;
        void createGrowth(scene).then((made) => (growth = made));
      }
      if (!growth) return;
      drawn = true;
      const dt = now.halted ? 0 : Math.min(0.1, now.dt);
      const { shows } = growth;
      talking(now);
      f.root.updateMatrixWorld(true);
      if (dt > 0) {
        lookForWall(f);
        lookForFloor(f, now);
        const minds = lookForLight(f);
        light = ease(light, minds, 2.5, dt);
        state.shun.lerp(a, Math.min(1, 2.5 * dt));
      }
      lookForSaddle(f);
      hand = ease(hand, handAt(f, now), 7, dt);
      const dash = now.move === 'roll' || !!g.player.falling;
      state.haste = ease(state.haste, dash ? 1 : smooth((now.speed - 1.6) / 3.4), 5, dt);
      state.tense = ease(state.tense, 0.5 * light, 4, dt);
      state.limp = now.move === 'death' ? ease(state.limp, 1, 2.2, dt) : 0;
      state.stone = STONE.body;
      keepBeat(beat, GAIT.phase, GAIT.hz, now.move ? 0 : now.speed, n.open > 0.5, dt);
      [state.beat, state.time] = [beat.much, beat.time];
      const fold = Math.max(foldAt(wall ? far : 9), DONE_UP.fold * shut);
      n.limbs.forEach((l, i) => {
        const show = shows[i];
        [show.on, show.ahead, show.out, show.fell] = [l.flesh, !l.flesh && l.out > 0, l.out, l.fell];
        const sleeve = SLEEVE.includes(i as 0);
        show.hand = sleeve ? hand : 0;
        const own = i === 0 && outsideStage(g) < 4 ? YOUNG : 1;
        const under = saddle && UNDER.includes(i as 3) ? 0.5 : 1;
        show.long = own * under * lengthFor(state.haste, state.tense, light, fold, show.hand);
      });
      carry(f, now, n.open > 0.6 && n.limbs[HELD.limb].flesh && n.limbs[HELD.limb].out > 0.98 && n.limbs[HELD.limb].fell < 0);
      if (held > 0) shows[HELD.limb].long = Math.max(shows[HELD.limb].long, 0.8);
      const open = Math.max(0, n.open * (1 - DONE_UP.closed * smooth(shut)));
      if (open > 0 || coat) {
        if (coat?.of !== f && f.skin) coat = { of: f, open: createOpenCoat(f.skin) };
        coat?.open.set(Math.round(open * 100) / 100);
      }
      growth.follow(f, state, dt);
      hang(f);
    },
    end() {
      if (!drawn) growth?.hide();
      drawn = false;
    },
  };
}
