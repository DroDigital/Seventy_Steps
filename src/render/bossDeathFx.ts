/**
 * What a horror's own death lets loose in the world as it goes (2026-11-23; data/bossDeaths.ts): its cues, played by how far through
 * its death move it is, so a slowed fall and the effects lab keep them where they belong and a stream gives the same handful however
 * fast the death plays. Matter (data/bossDeathMatter.ts) as the world's particles, sized and sped by the body; rings, scars and prints
 * on the ground; a light; a bolt out of the sky; a blast's wave; a sound. Render only, read-only on the simulation: it plays with the
 * cutscenes off as with them on. One drawn from its body lets go of all of it from its own bones and in pieces (2026-12-25; data/fallMatter.ts),
 * and what it does to the ground as it goes down is render/bossFallFx.ts'.
 */

import type * as THREE from 'three';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { deathMoveAt, deathOf, moveOfDeath, type DeathCue, type Where } from '../data/bossDeaths';
import { MATTER, type Matter, type MatterId } from '../data/bossDeathMatter';
import { dissolved } from '../data/creatureFx';
import { PIECES, SEA, WRITTEN } from '../data/fallMatter';
import type { SampleSetId } from '../data/samples';
import type { StingerId } from '../data/sounds';
import type { Game } from '../systems/components';
import { MODEL_PREFIX } from '../systems/creatures';
import { lookOf } from './attackLook';
import type { Beams } from './beams';
import { addWave } from './blastWaves';
import { bodyFlames, burnBody, quench, type BodyFlame } from './bodyFire';
import { fallOf } from './bossFallFx';
import { flashLight } from './flashLights';
import { blaze } from './foeFire';
import { hasBody } from './fromBody';
import type { FxChips } from './fxChips';
import type { GroundFx } from './groundFx';
import { boltPath } from './lightningPath';
import { plainTone, waterTone, type MatterForms } from './matterForms';
import type { BodyPoints } from './models/bodyPoints';
import { MODEL_STEPS } from './models/modelSteps';
import { mixRgb, type Rgb } from './palette';
import type { Particles } from './particles';
import type { PoolFire } from './poolFire';

export interface DeathParts {
  particles: Particles;
  ground: GroundFx;
  pools: Pick<PoolFire, 'heap'>;
  /** What lets go of it from the body itself, where that is drawn as its model (docs/FX_FIDELITY.md, "The other moments"). */
  body: { points: BodyPoints; forms: MatterForms; chips: FxChips };
  beams: Beams;
  /** The sky's flash and its thunder, for a bolt (worldLife.ts). */
  lightning?: { strikeNow(far: number): void };
  audio: { sample(set: SampleSetId, o?: { gain?: number; pitch?: number }): void; stinger(sound: StingerId, o?: { gain?: number; pitch?: number }): void };
  /** Where a creature's painted body stands above its feet, and how broad it is drawn (creatureViews.ts). */
  figure(id: Entity): { bottom: number; top: number } | undefined;
  painted: ReadonlyMap<Entity, number>;
}

export interface BossDeathFx {
  update(time: number, camera: THREE.Camera): void;
}

const WHITE: Rgb = [1, 1, 1];
const FIRE: Rgb = [1, 0.55, 0.18];
const fireOf = (id: Entity): string => `death:${id}`; // its light's key
const rand = (a: number, b: number): number => a + (b - a) * Math.random();
const span = (r: readonly [number, number]): number => rand(r[0], r[1]);

/** A body as its cues are laid about it this frame. */
interface Body {
  at: V3; // its feet, where its death has moved them
  floor: number; // the ground under it
  height: number;
  breadth: number;
  k: number; // how much greater than a man's (1)
  right: { x: number; z: number }; // the view's, level
  who: string; // its roster id, for the look of its marks
  id: Entity;
  own: boolean; // drawn from its body: what it lets go of is let go from its bones, and in pieces
}

export function createBossDeathFx(g: Game, parts: DeathParts): BossDeathFx {
  const c = g.ecs.c;
  const live = new Map<Entity, { last: number; carry: number[]; flames?: BodyFlame[] }>();
  const gone = (id: Entity): void => {
    if (live.get(id)?.flames) quench(fireOf(id));
    live.delete(id);
  };
  const groundAt = (x: number, z: number, y: number): number => g.world.ground(x, z, y);

  /** A joint of it to let something go from, by its height on the body: any, or one low down or high up. */
  const boneOf = (b: Body, where: Where): V3 | undefined => {
    let best: V3 | undefined;
    for (let i = where === 'body' ? 1 : 5; i > 0; i--) {
      const at = parts.body.points.some(b.id, Math.random());
      if (at && (!best || (where === 'head' ? at.y > best.y : at.y < best.y))) best = at;
    }
    return best;
  };

  const emit = (id: MatterId, n: number, where: Where, b: Body): void => {
    const m: Matter = MATTER[id];
    const pace = Math.sqrt(b.k);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const [dx, dz] = [Math.cos(a), Math.sin(a)];
      const r = Math.sqrt(Math.random()) * (m.spread ?? 0.5) * b.breadth;
      const up = where === 'feet' ? rand(0, 0.25) : where === 'head' ? rand(0.75, 1) : where === 'ground' ? 0 : rand(0.1, 0.95);
      const bone = b.own && where !== 'ground' ? boneOf(b, where) : undefined;
      const [x, z] = bone ? [bone.x, bone.z] : [b.at.x + dx * r, b.at.z + dz * r];
      const out = (m.out ?? 0) * pace * rand(0.5, 1);
      const swirl = (m.swirl ?? 0) * pace;
      const wind = (m.wind ?? 0) * rand(0.7, 1.2);
      const y = where === 'ground' ? groundAt(x, z, b.at.y) + 0.06 : bone ? Math.max(bone.y, b.floor + 0.06) : b.at.y + up * b.height;
      const go = { x: dx * out - dz * swirl + b.right.x * wind, y: span(m.rise) * pace, z: dz * out + dx * swirl + b.right.z * wind };
      const size = span(m.size) * Math.pow(b.k, 0.6);
      const color = m.color[Math.floor(Math.random() * m.color.length)];
      const piece = b.own ? PIECES[id] : undefined;
      if (piece) {
        parts.body.chips.throw({
          shape: piece.chip, at: { x, y, z }, go, size: size * (piece.size ?? 1), life: span(m.life), falls: m.gravity ?? 0, drag: m.drag ?? 0, floor: groundAt(x, z, b.at.y), body: color, glow: m.glow ? 0.6 : 0, shine: piece.shine,
        });
        continue;
      }
      if (b.own && SEA.has(id)) {
        parts.body.forms.drop({ x, y, z }, go, size * 0.8, waterTone(lookOf(b.who)));
        continue;
      }
      parts.particles.spawn({
        x, z, y, vx: go.x, vy: go.y, vz: go.z,
        life: span(m.life), size, grow: m.grow ?? 0.4, color, colorEnd: m.end,
        alpha: m.alpha ?? 0.9, glow: m.glow, gravity: m.gravity, drag: m.drag, shape: b.own && WRITTEN.has(id) ? 'sign' : m.shape, thick: Math.random(), spin: m.spin ? rand(-m.spin, m.spin) : undefined, rot: rand(0, Math.PI * 2),
        hold: m.hold, floor: m.floor ? groundAt(x, z, b.at.y) : undefined,
      });
    }
  };

  const fire = (cue: DeathCue, b: Body, time: number): void => {
    const feet = { x: b.at.x, y: b.floor, z: b.at.z };
    const mid = { x: b.at.x, y: b.at.y + b.height * 0.5, z: b.at.z };
    const wide = Math.sqrt(b.k);
    if ('burst' in cue) emit(cue.burst, Math.round(cue.n * Math.min(2, wide)), cue.where ?? 'body', b);
    else if ('blaze' in cue) blaze(feet, cue.blaze * wide, FIRE);
    else if ('heap' in cue) parts.pools.heap(feet, cue.heap * wide, cue.seconds);
    else if ('ring' in cue) {
      if (!fallOf(g, b.id)) parts.ground.shock(feet, 0.4 * wide, cue.to * wide, cue.ring, b.who, cue.life ?? 0.9);
    } else if ('scar' in cue && b.own) parts.body.forms.leave(feet, cue.r * wide * 0.7, { look: lookOf(b.who), tones: [plainTone(cue.of ?? 'dust', cue.scar, mixRgb(cue.scar, WHITE, 0.18))] }, cue.life ?? 20);
    else if ('scar' in cue) parts.ground.scar(feet, cue.r * wide, cue.scar, b.who, cue.life);
    else if ('light' in cue) flashLight(mid, cue.light, cue.strength, cue.range * wide, cue.seconds);
    else if ('blast' in cue) addWave(feet, cue.blast, time);
    else if ('bolt' in cue) {
      const top = { x: feet.x + rand(-4, 4), y: feet.y + 85, z: feet.z + rand(-4, 4) };
      parts.beams.bolt(boltPath(top, mid, Math.random, { segments: 16, sway: 6, forks: 3 }), 0.45, 0.55, cue.bolt, WHITE);
      flashLight(mid, cue.bolt, 3, 24, 0.6);
      parts.lightning?.strikeNow(0);
    } else if ('prints' in cue) {
      for (let i = 0; i < cue.prints; i++) {
        const a = (i / cue.prints) * Math.PI * 2 + rand(-0.3, 0.3);
        const [x, z] = [feet.x + Math.cos(a) * cue.r * wide, feet.z + Math.sin(a) * cue.r * wide];
        parts.ground.scar({ x, y: groundAt(x, z, b.at.y), z }, 0.32 * wide, [0.12, 0.12, 0.12], b.who, 24);
      }
    } else if ('set' in cue) parts.audio.sample(cue.set, { gain: cue.gain, pitch: cue.pitch });
    else if ('sting' in cue) parts.audio.stinger(cue.sting, { gain: cue.gain, pitch: cue.pitch });
  };

  return {
    update(time, camera) {
      const view = { x: camera.matrixWorld.elements[0], z: camera.matrixWorld.elements[2] };
      const level = Math.hypot(view.x, view.z) || 1;
      const right = { x: view.x / level, z: view.z / level };
      for (const [id, a] of c.actor) {
        const key = a.move === 'death' ? c.model.get(id)?.slice(MODEL_PREFIX.length) : undefined;
        const death = key ? deathOf(key) : undefined;
        const tr = c.transform.get(id);
        if (!death || !tr) {
          gone(id);
          continue;
        }
        const t = Math.min(1, a.frame / Math.max(1, a.moves.death?.frames ?? 80));
        let state = live.get(id);
        if (!state || t < state.last) live.set(id, (state = { last: -1, carry: [] })); // (a death begun again, in the effects lab)
        const fig = parts.figure(id);
        const height = fig ? Math.max(0.5, fig.top - fig.bottom) : c.body.get(id)?.height ?? 2;
        const breadth = parts.painted.get(id) ?? height * 0.5;
        const m = deathMoveAt(moveOfDeath(death, MODEL_STEPS.own.has(id)), t, time);
        const from = c.transform.get(g.player.id)?.pos ?? tr.pos;
        const d = Math.hypot(tr.pos.x - from.x, tr.pos.z - from.z) || 1;
        const at = { x: tr.pos.x + ((tr.pos.x - from.x) / d) * m.away * breadth, y: tr.pos.y + (fig?.bottom ?? 0) + m.lift * height, z: tr.pos.z + ((tr.pos.z - from.z) / d) * m.away * breadth };
        const body: Body = { at, floor: groundAt(at.x, at.z, at.y), height: height * m.sy, breadth: breadth * m.sx, k: Math.min(3, Math.max(0.7, height / 2.2)), right, who: key!.split('#')[0], id, own: hasBody(id) };
        death.cues.forEach((cue, i) => {
          if ('burning' in cue) { // (in every picture, also one drawn before the death has gone a frame further: a cue is once, and a stream by the frames gone, but a flame is said for each)
            const share = (t - cue.at) / (cue.until - cue.at);
            if (share > 0 && share < 1) burnBody(fireOf(id), (state!.flames ??= bodyFlames((id * 0.618034) % 1)), body.at, body.height * cue.burning, body.breadth, right, share, 1 - dissolved(t));
            else if (state!.flames) quench(fireOf(id));
          } else if ('until' in cue) { // a stream: its handful over its span, by how much of the span this frame covers
            const lo = Math.max(cue.at, state!.last);
            const hi = Math.min(cue.until, t);
            if (hi <= lo) return;
            const want = (cue.n * Math.min(2, Math.sqrt(body.k)) * (hi - lo)) / (cue.until - cue.at) + (state!.carry[i] ?? 0);
            const n = Math.floor(want);
            state!.carry[i] = want - n;
            emit(cue.stream, n, cue.where ?? 'body', body);
          } else if (cue.at > state!.last && cue.at <= t) fire(cue, body, time);
        });
        state.last = t;
      }
      for (const id of live.keys()) if (!c.actor.has(id)) gone(id);
    },
  };
}
