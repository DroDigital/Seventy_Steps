/**
 * The court of Azathoth plays its part (2026-12-24, Phase 20d; docs/creature_models/azathoth.md): its dancers, their lights, the great flutes and
 * the drums are the still pieces of his place (world/places/azathoth.ts, each marked `plays`), and where he is drawn as his model they are lifted
 * out of the merged court (render/propMeshes.ts leaves them) and each stands on its own, moved as courtTime.ts has it. Pictures only: what they
 * stand on and what is walked into is the place's, and the simulation is read and not touched.
 */

import * as THREE from 'three';
import { SIM } from '../data/tuning';
import { getEntity } from '../data/registry';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { actBegins } from '../systems/fightPhase';
import { worldLayout } from '../world/placements';
import { propDrop } from '../world/propDrop';
import { regionAt } from '../world/worldMap';
import type { Prop } from '../world/props';
import { COURT_CLOCK, COURT_TEMPO, beatsBy, courtPose, tempoAt, type CourtBeat, type CourtPart } from './courtTime';
import { loadedModel } from './models/modelLoad';
import { showsModel } from './models/modelSwitch';
import { casting } from './moonShadow';
import { standingPieces } from './propMeshes';
import { tellSeen } from './seenPlays';

const NEAR = 150; // metres from the lens past which they are not drawn: his own dark is thicker than that
const KEPT = 4; // seconds a blow of his is remembered: the last stamp of the dance is over by then

/** Whether what plays for creature `id` is moved as it plays: the still pieces of its place are then left out (render/propMeshes.ts). */
export function courtPlaysFor(id: string): boolean {
  const recipe = getEntity(id)?.model;
  return showsModel(recipe) && !!loadedModel(recipe.asset);
}

interface Piece { part: CourtPart; n: number; at: THREE.Vector3; yaw: number; to: THREE.Vector2; root: THREE.Group; tall: number }
interface Court { of: string; x: number; z: number; pieces: Piece[]; root: THREE.Group; swing: number; moves: { move: string; began: number }[]; last: string | null; lastFrame: number; slainAt: number; seen: boolean }

export interface CourtPlays { update(time: number, eye: { x: number; z: number }): void }

export function createCourtPlays(scene: THREE.Scene, g: Game): CourtPlays {
  let courts: Court[] | undefined;
  let before = NaN;
  const find = (): Court[] => (courts ??= worldLayout().arenas.flatMap((a) => {
    const played = (a.house?.props ?? []).filter((p) => p.set?.plays);
    if (!played.length) return [];
    return [{ of: played[0].set!.plays!.of, x: a.x, z: a.z, pieces: [], root: new THREE.Group(), swing: 0, moves: [], last: null, lastFrame: 0, slainAt: NaN, seen: false }];
  }));
  const build = (c: Court): void => {
    const arena = worldLayout().arenas.find((a) => a.x === c.x && a.z === c.z)!;
    const region = regionAt(c.x, c.z);
    if (!region) return;
    for (const p of arena.house!.props as Prop[]) {
      const plays = p.set?.plays;
      if (!plays) continue;
      const root = new THREE.Group();
      let top = 0;
      for (const { geo, material, casts } of standingPieces(p, region)) {
        const mesh = new THREE.Mesh(geo, material);
        if (casts) casting(mesh);
        geo.computeBoundingBox();
        top = Math.max(top, geo.boundingBox!.max.y);
        root.add(mesh);
      }
      root.rotation.order = 'YXZ';
      const to = new THREE.Vector2(c.x - p.x, c.z - p.z).normalize();
      c.pieces.push({ part: plays.part, n: plays.n, at: new THREE.Vector3(p.x, p.y - propDrop(p), p.z), yaw: Math.atan2(to.x, to.y), to, root, tall: top });
      c.root.add(root);
    }
    scene.add(c.root);
  };
  /** The slow beat goes round the drums, and every third is struck the harder. */
  const strike = (c: Court, beat: number): void => {
    const drums = c.pieces.filter((p) => p.part === 'drum');
    const p = drums[beat % Math.max(1, drums.length)];
    if (p) tellSeen('drum', { x: p.at.x, y: p.at.y + p.tall, z: p.at.z }, beat % 3 === 0 ? 1 : 0.62);
  };
  /** The fight about it, if there is one: what he does, and how far the change he is in has gone. */
  const beat = (c: Court, time: number, dt: number): CourtBeat => {
    let [phase, acting, over] = [0, -1, -1];
    for (const [id, f] of g.ecs.c.fight) {
      if (creatureOf(g, id)?.id !== c.of || Math.hypot(f.arena.x - c.x, f.arena.z - c.z) > 1) continue;
      phase = f.phase;
      if (phase > 0 && f.phasedAt !== undefined) acting = (f.frames - actBegins(f)) / SIM.hz;
      const a = g.ecs.c.actor.get(id);
      if (g.ecs.c.dead.has(id)) { if (Number.isNaN(c.slainAt)) c.slainAt = time; } else c.slainAt = NaN;
      if (a && (a.move !== c.last || a.frame < c.lastFrame)) if (a.move) c.moves.push({ move: a.move, began: time - a.frame / SIM.hz });
      [c.last, c.lastFrame] = [a?.move ?? null, a?.frame ?? 0];
    }
    if (g.overworld?.slain.has(`boss:${c.of}`)) over = Number.isNaN(c.slainAt) ? 60 : time - c.slainAt;
    else if (!Number.isNaN(c.slainAt)) over = time - c.slainAt;
    while (c.moves.length && time - c.moves[0].began > KEPT) c.moves.shift();
    c.swing = COURT_CLOCK.swing;
    const struck = beatsBy(c.swing);
    c.swing += dt * tempoAt({ phase, acting, over });
    [COURT_CLOCK.swing, COURT_CLOCK.told] = [c.swing, true];
    if (beatsBy(c.swing) > struck) strike(c, beatsBy(c.swing));
    return { swing: c.swing, phase: Math.min(phase, COURT_TEMPO.length - 1), acting, over, moves: c.moves.map((m) => ({ move: m.move, at: time - m.began })) };
  };
  return {
    update(time, eye) {
      const dt = Math.min(0.1, Math.max(0, time - before)) || 0;
      before = time;
      if (!g.overworld) return;
      for (const c of find()) {
        const shown = Math.hypot(eye.x - c.x, eye.z - c.z) < NEAR && courtPlaysFor(c.of);
        if (shown && !c.pieces.length) build(c);
        c.root.visible = shown;
        if (!shown) continue;
        const b = beat(c, time, dt);
        const heads = new Map<number, Piece>();
        for (const p of c.pieces) if (p.part === 'dancer') heads.set(p.n, p);
        for (const p of c.pieces) {
          const q = courtPose(p.part, p.n, b);
          if (p.part === 'light') { // over its dancer's head, wherever that is now
            const d = heads.get(p.n);
            const high = d ? p.at.y - d.at.y : 0;
            const out = Math.sin(q.lean) * high + q.inward;
            const across = Math.sin(q.side) * high;
            p.root.position.set(p.at.x + p.to.x * out + p.to.y * across, p.at.y + q.up + (q.tall - 1) * high, p.at.z + p.to.y * out - p.to.x * across);
            p.root.scale.setScalar(Math.max(q.lit, 0.001));
            p.root.visible = q.lit > 0.02;
            continue;
          }
          p.root.position.set(p.at.x + p.to.x * q.inward, p.at.y + q.up, p.at.z + p.to.y * q.inward);
          turn(p.root, p.yaw, q.lean, -q.side, q.turn);
          p.root.scale.set(q.wide, q.tall, q.wide);
        }
      }
    },
  };
}

const [Q, R, UP, AX] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0), new THREE.Vector3()];
/** A piece leant toward the middle of the court and aside from it, and turned on its own foot (its picture already stands at its place's yaw). */
function turn(o: THREE.Object3D, yaw: number, lean: number, side: number, round: number): void {
  Q.setFromAxisAngle(AX.set(Math.cos(yaw), 0, -Math.sin(yaw)), lean);
  R.setFromAxisAngle(AX.set(Math.sin(yaw), 0, Math.cos(yaw)), side);
  Q.multiply(R).multiply(R.setFromAxisAngle(UP, round));
  o.quaternion.copy(Q);
}
