/**
 * What an ordinary caster does, drawn quietly (round 90, render only; data/foeTuning.ts `FOE_FX`): a few motes drawn in over its wind-up
 * (`GATHER` frames before the frame it looses what it winds toward, `windup.ts`), a mark at each end of a beam, two swirls for a teleport, an
 * eye and a few motes for a gaze, a few motes thrown up by a roar's front and its breath out of its mouth, a grain of grit thrown up by the
 * front of its heel's wave. No scar, no flash. A bolt is render/shotFx.ts', what it calls up render/callFx.ts'.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { FOE_BODY } from '../data/foeTrails';
import { FOE_FX } from '../data/fxTuning';
import type { MoveDef } from '../data/moves';
import type { Actor } from '../systems/components';
import { partsOf } from './blowKit';
import type { FoeCtx, Track } from './foeCtx';
import { ELEMENTS } from './fxKit';
import type { PointOf } from './gazes';
import { GATHER, releaseFrame } from './windup';

const tau = Math.PI * 2;
const unit = (v: { x: number; z: number }): { x: number; z: number } => {
  const l = Math.hypot(v.x, v.z) || 1;
  return { x: v.x / l, z: v.z / l };
};

export interface Casts {
  /** A beam from `from` to `to`. */
  shot(e: { shooter: Entity; from: V3; to: V3 }): void;
  teleported(e: { entity: Entity; from: V3; to: V3 }): void;
  gazed(e: { by: Entity }): void;
  /** A marked spot bursts: one mark on the ground and a few specks thrown up. */
  erupted(e: { at: V3; radius: number; by: Entity }): void;
  /** While a caster winds up, builds a gaze or roars: what is due this frame of its move. */
  winding(id: Entity, a: Actor, def: MoveDef, st: Track): void;
  /** Each frame: what the fronts of their waves throw up. */
  fronts(alpha: number): void;
}

/**
 * Where a body drawn as its model has the point its beams leave by (`mouth`: data/beamStyles.ts `BEAM_FROM`), its eyes, and the hand or
 * mouth that looses what its move looses (`source`: render/models/modelStrikers.ts); any other's leave its axis.
 */
export interface CastPoints { mouth?: PointOf; eyes?: PointOf; source?: PointOf }

export function createCasts(c: FoeCtx, from: CastPoints = {}): Casts {
  const none: PointOf = () => undefined;
  const [mouth, eyes, source] = [from.mouth ?? none, from.eyes ?? none, from.source ?? none];
  const { g, kit } = c;
  const ecs = g.ecs.c;
  let pictures = 0;

  return {
    shot({ shooter, from, to }) {
      const s = c.style(shooter);
      if (!s || !c.near(from)) return;
      const B = FOE_FX.beam;
      const dir = unit({ x: to.x - from.x, z: to.z - from.z });
      const got = c.ask(shooter, 'mark', 2 * B.marks);
      const size = s.scale * B.size;
      if (got >= 1) kit.mark(s.blow, s.blow.mark, { at: mouth(shooter) ?? from, dir, size, parts: B.marks, who: s.who, floor: g.world.ground(from.x, from.z, from.y) });
      if (got >= 2) kit.mark(s.blow, s.blow.mark, { at: to, dir, size, parts: B.marks, who: s.who, floor: g.world.ground(to.x, to.z, to.y) });
      const n = c.ask(shooter, 'speck', B.specks);
      if (n) kit.specks(s.blow, to, n, { x: -dir.x, z: -dir.z });
    },

    teleported({ entity, from, to }) {
      const s = c.style(entity);
      if (!s || !c.near(to)) return;
      const T = FOE_FX.teleport;
      const got = c.ask(entity, 'mark', 2);
      const lift = (ecs.body.get(entity)?.aimHeight ?? 1.2) * 0.5;
      const dir = { x: 0, z: 1 };
      if (got >= 1) kit.mark(s.blow, 'swirl', { at: { x: from.x, y: from.y + lift, z: from.z }, dir, size: s.scale * T.size, parts: 1 });
      if (got >= 2) kit.mark(s.blow, 'swirl', { at: { x: to.x, y: to.y + lift, z: to.z }, dir, size: s.scale * T.size, parts: 1 });
      const n = c.ask(entity, 'mote', T.motes);
      for (let i = 0; i < n; i++) kit.riser(s.blow, { x: to.x + (kit.pen.rng() - 0.5) * s.radius * 2, y: to.y + 0.2, z: to.z + (kit.pen.rng() - 0.5) * s.radius * 2 }, 0.5 + kit.pen.rng(), 0.7, FOE_FX.gather.size);
    },

    erupted({ at, radius, by }) {
      const s = c.style(by);
      if (!s || !c.near(at)) return;
      const L = FOE_FX.erupts;
      const floor = g.world.ground(at.x, at.z, at.y);
      const parts = c.ask(by, 'mark', Math.min(L.marks, partsOf(s.blow.mark)));
      if (parts) kit.mark(s.blow, s.blow.mark, { at: { x: at.x, y: floor, z: at.z }, dir: { x: 0, z: 1 }, size: s.scale * L.size * (1 + radius), parts, who: s.who, floor });
      const n = c.ask(by, 'speck', L.specks);
      if (n) kit.specks(s.blow, { x: at.x, y: floor + 0.2, z: at.z }, n, { x: 0, z: 0 });
    },

    gazed({ by }) {
      const s = c.style(by);
      const eye = eyes(by) ?? c.bodyAt(by, 0.95);
      const to = c.bodyAt(g.player.id, 0.8);
      if (!s || !eye || !to || !c.near(eye)) return;
      const G = FOE_FX.gaze;
      const dir = unit({ x: to.x - eye.x, z: to.z - eye.z });
      if (c.ask(by, 'mark', 1)) kit.mark(s.blow, 'eye', { at: eye, dir, size: s.scale * G.eye, parts: 1 });
      const n = c.ask(by, 'mote', G.motes);
      for (let i = 0; i < n; i++) {
        const k = (i + 1) / (n + 1);
        const at = { x: eye.x + (to.x - eye.x) * k, y: eye.y + (to.y - eye.y) * k, z: eye.z + (to.z - eye.z) * k };
        kit.mote(s.blow, at, { x: at.x + dir.x * 0.8, y: at.y, z: at.z + dir.z * 0.8 }, 0.5, FOE_FX.gather.size);
      }
    },

    winding(id, a, def, st) {
      const s = c.style(id);
      const lips = source(id);
      const body = s && ((def.shot && mouth(id)) || lips || c.bodyAt(id, 0.8));
      if (!s || !body) return;
      const f = a.frame;
      const rel = releaseFrame(def);
      if (rel !== undefined && f < rel && f >= rel - GATHER) { // a few motes drawn in, spread over the wind-up
        const G = FOE_FX.gather;
        const idx = Math.min(G.motes - 1, Math.floor(((f - (rel - GATHER) + 1) / GATHER) * G.motes));
        if (idx > st.mote) {
          st.mote = idx;
          if (c.ask(id, 'mote', 1)) {
            const r = Math.min(G.range[1], Math.max(G.range[0], s.radius * 1.2));
            const ang = kit.pen.rng() * tau;
            const high = (kit.pen.rng() - 0.3) * r * 0.5;
            const life = G.life[0] + (G.life[1] - G.life[0]) * kit.pen.rng();
            kit.mote(s.blow, { x: body.x + Math.cos(ang) * r, y: body.y + high, z: body.z + Math.sin(ang) * r }, body, life, G.size);
          }
        }
      }
      const ef = def.effect;
      if (ef?.kind === 'gaze' && f >= ef.window[0] && f < ef.window[1] && g.reality.gaze > 0) { // a gaze while it builds: a mote now and then along the look
        const idx = Math.floor((f - ef.window[0]) / FOE_FX.gaze.every);
        const head = c.bodyAt(g.player.id, 1);
        const eye = eyes(id) ?? c.bodyAt(id, 0.95);
        if (idx > st.gaze && head && eye) {
          st.gaze = idx;
          if (c.ask(id, 'mote', 1)) {
            const k = 0.3 + 0.6 * kit.pen.rng();
            const at = { x: eye.x + (head.x - eye.x) * k, y: eye.y + (head.y - eye.y) * k, z: eye.z + (head.z - eye.z) * k };
            kit.mote(s.blow, at, { x: at.x + (head.x - eye.x) * 0.15, y: at.y + (head.y - eye.y) * 0.15, z: at.z + (head.z - eye.z) * 0.15 }, 0.45, 0.05 + 0.06 * g.reality.gaze);
          }
        }
      }
      const sa = def.sanity;
      if (sa && !sa.sight && f >= sa.window[0] && f < sa.window[1]) { // a roar's front, thrown up in a few motes as it passes
        const P = FOE_FX.pulse;
        const t = (f - sa.window[0]) / (sa.window[1] - sa.window[0]);
        const idx = Math.min(P.motes - 1, Math.floor(t * P.motes));
        if (idx > st.pulse) {
          st.pulse = idx;
          if (c.ask(id, 'mote', 1)) {
            const ang = kit.pen.rng() * tau;
            const r = s.radius + t * sa.range;
            const p = ecs.transform.get(id)?.pos ?? body;
            const x = p.x + Math.cos(ang) * r;
            const z = p.z + Math.sin(ang) * r;
            kit.riser(s.blow, { x, y: g.world.ground(x, z, p.y) + 0.15, z }, P.rise[0] + (P.rise[1] - P.rise[0]) * kit.pen.rng(), 0.5 + 0.2 * kit.pen.rng(), P.size);
          }
          if (lips && c.ask(id, 'mote', 1)) { // and its breath, out of the mouth that gives it
            const B = FOE_BODY.breath;
            const yaw = (ecs.transform.get(id)?.yaw ?? 0) + (kit.pen.rng() - 0.5) * 0.7;
            const far = B.reach * (0.7 + 0.6 * kit.pen.rng());
            kit.mote(s.blow, lips, { x: lips.x + Math.sin(yaw) * far, y: lips.y + (kit.pen.rng() - 0.3) * 0.4, z: lips.z + Math.cos(yaw) * far }, B.life, B.size);
          }
        }
      }
    },

    fronts(alpha) {
      const F = FOE_FX.front;
      if (pictures++ % F.every) return;
      for (const [e, w] of ecs.wave) {
        const s = w.lane ? undefined : c.style(w.owner); // (a ridge of earth is its own: ridgeView.ts)
        const p = s && ecs.transform.get(e)?.pos;
        if (!p) continue;
        const a = Math.random() * tau;
        const [r, out] = [w.r + w.speed * alpha, { x: Math.cos(a), z: Math.sin(a) }];
        const at = { x: p.x + out.x * r, z: p.z + out.z * r };
        const y = g.world.ground(at.x, at.z, p.y); // on the ground it runs over, not at the height of where it began
        if (!c.near({ ...at, y }, F.seen)) continue;
        const chunk = ELEMENTS[s.look.motif].chunk;
        const [vy, turn] = [F.up[0] + (F.up[1] - F.up[0]) * Math.random(), 8 * (2 * Math.random() - 1)];
        c.fx.spawn({ x: at.x, y: y + 0.2, z: at.z, vx: out.x * F.out, vy, vz: out.z * F.out, life: F.life, size: F.size + w.width * 0.1, grow: chunk === 'shard' ? 1 : 2, color: s.look.line, shape: chunk, gravity: 6, alpha: 0.7, drag: 2, spin: turn });
      }
    },
  };
}
