/** Holds for the tests (docs/AFFLICTIONS.md §5): who makes each grab, a game in which it has just caught him, and the two of them as they are drawn. */

import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { emptyInput, type InputFrame } from '../src/core/input';
import { closesOn, GRIPS, limbOfHand } from '../src/data/grips';
import { ENTITIES } from '../src/data/registry';
import { SIM } from '../src/data/tuning';
import { createActorViews } from '../src/render/actorViews';
import { aloftLift } from '../src/render/aloft';
import { meeting } from '../src/render/heldMeeting';
import { palmOf } from '../src/render/models/gripHand';
import { layGrip, type GripState } from '../src/render/models/modelGrip';
import { parseModel } from '../src/render/models/modelFormat';
import { clipFrame } from '../src/render/models/modelPlayer';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';
import { startMove } from '../src/systems/actions';
import { hoverOf, type Game } from '../src/systems/components';
import { attacksOf, resolveCreature } from '../src/systems/creatures';
import { stepGame } from '../src/systems/game';
import type { HoldOut } from '../src/systems/grapple';
import { shownFrame } from '../src/systems/heldBlows';

import { bossGame } from './bossHelpers';

export const VARIANTS = [undefined, 'eldritch', 'boss'] as const;

/** Every grab with a creature that makes it. */
export const MAKERS = new Map<string, { id: string; variant?: 'eldritch' | 'boss' }>();
for (const base of ENTITIES) {
  for (const variant of VARIANTS) {
    const def = variant ? resolveCreature(base.id, variant) : base;
    if (def && def.tier !== 'ally') for (const a of attacksOf(def)) if (GRIPS[a] && !MAKERS.has(a)) MAKERS.set(a, { id: base.id, variant });
  }
}

export interface Held {
  g: Game;
  by: number;
  me: number;
  hits: number[];
  out: () => HoldOut | null;
}

/** The arena with the maker of `grab` before the investigator and its blow about to land; stepped until it has hold of him. */
export function caught(grab: string, more: (g: Game) => void = () => {}): Held {
  const { id, variant } = MAKERS.get(grab)!;
  const { g, boss: by } = bossGame(id, variant, 5);
  const { actor, transform, health, brain } = g.ecs.c;
  const me = g.player.id;
  const h = health.get(me)!;
  h.hp = h.max = 1e5;
  Object.assign(brain.get(by)!, { state: 'engage', target: me, cooldown: 1e6, aware: 1 });
  const seen = ENTITIES.find((e) => e.id === id)!.hidden?.maxSanity;
  if (seen !== undefined) g.mind.sanity = seen - 5;
  const aa = actor.get(by)!;
  const [bt, tr] = [transform.get(by)!, transform.get(me)!];
  bt.yaw = 0;
  tr.pos = { x: bt.pos.x, y: bt.pos.y, z: bt.pos.z + aa.moves[grab].hit!.reach * 0.95 };
  tr.prev = { ...tr.pos };
  more(g);
  startMove(aa, grab);
  const hits: number[] = [];
  let out: HoldOut | null = null;
  g.events.on('Hit', (e) => void (e.target === me && e.damage > 0 && !e.lingering && hits.push(e.damage)));
  g.events.on('LetGo', (e) => void (out = e.how));
  for (let i = 0; i < 260 && !g.player.held; i++) stepGame(g, emptyInput());
  if (!g.player.held) throw new Error(`${grab} does not take hold of him`);
  return { g, by, me, hits, out: () => out };
}

/** Steps on until he is out of it: `play` says what the hand does on each frame of the hold. */
export function through(s: Held, play: (t: number) => InputFrame = () => emptyInput(), look: () => void = () => {}): number {
  let n = 0;
  while (s.g.player.held && n < 600) {
    stepGame(s.g, play(n));
    look();
    n++;
  }
  return n;
}

/** The bytes of a creature's model. */
export function modelBytes(asset: string): ArrayBuffer | undefined {
  const path = `public/creatures/models/${asset}.s7m`;
  if (!existsSync(path)) return undefined;
  const b = readFileSync(path);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
}

/** The two of a hold as they are drawn, a step of the game at a time: he posed and tied to it, its clip laid and its hands brought to him (actorViews.ts, models/modelViews.ts). */
export function drawn(s: Held) {
  const { g, by, me } = s;
  const { transform, actor, body, brain } = g.ecs.c;
  for (const id of g.ecs.c.model.keys()) if (id !== me) g.ecs.c.model.delete(id); // (its body is drawn here)
  const asset = body.get(by)!.hurt!;
  const model = parseModel(modelBytes(asset)!);
  const n = model.bones.length;
  const [pose, scratch, mats] = [createPose(n), createScratch(n), new Float32Array(n * 12)];
  const grips: GripState = new Map();
  const views = createActorViews(new THREE.Scene(), g);
  let time = 1;
  const draw = (): void => {
    views.update(0, (time += 1 / SIM.hz));
    const a = actor.get(by)!;
    const [tr, hold] = [transform.get(by)!, g.player.held];
    const def = a.moves[a.move ?? ''];
    const clip = model.clips.get(a.move ?? '') ?? model.clips.get('idle')!;
    const scale = body.get(by)!.height / model.height;
    sampleClip(clip, def ? clipFrame(clip, Math.min(def.frames, shownFrame(a, 1)), def.frames, def.hit?.window) : 0, pose);
    boneMatrices(model, pose, { x: tr.pos.x, y: tr.pos.y + hoverOf(brain.get(by)) + aloftLift(a, 1), z: tr.pos.z, yaw: body.get(by)!.post ?? tr.yaw, scale }, scratch, mats, 0);
    layGrip(model, grips, hold?.by === by ? hold.move : null, hold?.by === by ? meeting(me) : null, scratch, mats, scale, 1 / SIM.hz);
  };
  draw();
  const figure = new Map(views.figures()).get(me)!;
  return { model, scratch, mats, grips, figure, draw };
}

/** A hand of its body on him, as it is drawn: metres from where it is to lie, and for one that has a palm how far that looks from him, how far the wrist is bent and the forearm's own turn (degrees). */
export interface Laid {
  name: string;
  gap: number;
  off: number | null;
  bend: number;
  elbow: THREE.Vector3; // where its forearm begins
  hand: THREE.Quaternion; // how the hand stands
}

/** Every hand of `s` that closes on him, as `d` last drew them. */
export function handsOn(s: Held, d: ReturnType<typeof drawn>): Laid[] {
  const held = s.g.player.held!;
  const grip = GRIPS[held.move];
  const m = meeting(s.me);
  const q = (b: number): THREE.Quaternion => new THREE.Quaternion().fromArray(d.scratch.wq, b * 4);
  const degrees = (a: number): number => THREE.MathUtils.radToDeg(a);
  return grip.hands.flatMap((name, i): Laid[] => {
    const point = closesOn(grip, i);
    if (!point) return [];
    const a = d.model.anchors.find((x) => x.name === name)!;
    const up: number[] = [];
    for (let b = a.bone; b >= 0; b = d.model.bones[b].parent) up.push(b);
    const [from] = limbOfHand(grip, i);
    const palm = from > 0 ? palmOf(d.model, up[from - 1], name) : null;
    const end = { x: 0, y: 0, z: 0 };
    pointOn(d.mats, 0, a.bone, palm?.at ?? a.at, end);
    const [on, out] = [m.on![point], m.out![point]];
    const gap = Math.hypot(end.x - on.x, end.y - on.y, end.z - on.z);
    const elbow = new THREE.Vector3().fromArray(d.scratch.wp, (palm?.fore ?? up[from]) * 3);
    if (!palm) return [{ name, gap, off: null, bend: 0, elbow, hand: q(up[Math.max(0, from - 1)]) }];
    const face = new THREE.Vector3(...palm.faces).applyQuaternion(q(palm.hand));
    const arm = new THREE.Vector3(...palm.arm);
    const bend = arm.clone().applyQuaternion(q(palm.fore)).angleTo(arm.clone().applyQuaternion(q(palm.hand)));
    return [{ name, gap, off: degrees(face.angleTo(new THREE.Vector3(-out.x, -out.y, -out.z))), bend: degrees(bend), elbow, hand: q(palm.hand) }];
  });
}
