/**
 * An ordinary creature's blow, drawn from its own body (docs/FX_FIDELITY.md; render only; asked for 2026-12-25: "make the rework apply to all
 * enemies instead not only bosses"). It had been laid where the blow's numbers put it, turned about the body's middle, and hung in the air a
 * metre from the claw (render/foeStrike.ts, which still draws a body that is a picture). Here each limb that strikes is followed as it is
 * drawn (models/bodyPoints.ts, models/limbMotion.ts):
 *   it draws its track, in the grain of what it is (data/foeTrails.ts) and in the creature's own hues, and sheds a little of its matter;
 *   its mark, where that is no stroke, is laid at the limb as the blow closes, along the way it goes;
 *   where it comes down it throws up the ground it meets: a low roll of dust, or a small crown of water; nothing where it meets none.
 * It stays as quiet as round 90 made it: one track a limb, one mark, a few specks, thinned in a crowd (render/foeCrowd.ts); no glint
 * before a blow, for the body shows it coming.
 */

import type { V3 } from '../core/geom';
import type { Entity } from '../core/ecs';
import { FOE_BODY, foeTrail } from '../data/foeTrails';
import { FOE_FX } from '../data/fxTuning';
import { THROWN } from '../data/landings';
import type { MoveDef } from '../data/moves';
import { groundAt } from '../world/groundKind';
import { costOf } from './blowKit';
import { hexRgb } from './blowPen';
import type { BodyTrails, TrailTone } from './bodyTrails';
import type { FoeCtx, FoeStyle } from './foeCtx';
import { isStroke } from './foeStrike';
import { glow } from './fxKit';
import type { FxSheets } from './fxSheets';
import { strengthOf } from './meleeFx';
import type { BodyPoints } from './models/bodyPoints';
import { moved, type LimbMotion } from './models/limbMotion';
import { mixRgb, scaleRgb } from './palette';
import { addRipple } from './seaRipples';
import { surfaceAt, waterTone, type WaterForms } from './waterForms';

/** What a creature's body is drawn with, shared with the horrors' (render/bossFx.ts). */
export interface BodyKit { points: BodyPoints; trails: BodyTrails; sheets: FxSheets; water: WaterForms }

export interface FoeBody {
  /** The blow of body `id` as it is now: `move`, at `frame` of it. */
  show(id: Entity, move: string, def: MoveDef, frame: number, time: number): void;
  /** The way the limb that strikes for `id` goes now, a unit vector: undefined while it hardly moves. */
  wayOf(id: Entity): V3 | undefined;
  /** Lets go of every body that strikes no more. */
  keep(striking: (id: Entity) => boolean): void;
}

interface Blow { move: string; frame: number; limbs: Map<string, LimbMotion>; lead?: string; owed: number; stamped: boolean; ringed: boolean; fell: { x: number; z: number; time: number }[] }

const clamp1 = (v: number): number => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const times = (v: V3, k: number): V3 => ({ x: v.x * k, y: v.y * k, z: v.z * k });
const tones = new Map<string, TrailTone>();
/** The colours of a creature's track: its blow's bright hue along the edge, its middle one, a little toward its dark, behind. */
function toneOf(s: FoeStyle): TrailTone {
  const { hues, mark, tempo, matter } = s.blow;
  const key = `${hues.join()}:${mark}:${tempo}:${matter}`;
  let t = tones.get(key);
  if (!t) {
    const [start, mid, end] = hues.map(hexRgb);
    const of = foeTrail(s.blow);
    const dark = matter === 'ichor' ? mixRgb(mid, FOE_FX.matter.ichor.base, 0.65) : mixRgb(mid, end, 0.3);
    tones.set(key, (t = { body: dark, foam: mixRgb(start, mid, 0.35), grain: { lines: of.lines, clean: of.clean, glow: of.glow } }));
  }
  return t;
}

export function createFoeBody(c: FoeCtx, { points, trails, sheets, water }: BodyKit): FoeBody {
  const { g, kit } = c;
  const blows = new Map<Entity, Blow>();
  const [S, L] = [FOE_FX.strike, FOE_BODY.land];

  /** Something of it comes down at (x, z): the ground it meets, thrown up low about it. */
  function lands(id: Entity, s: FoeStyle, x: number, z: number, height: number, hard: number, blow: Blow, time: number): void {
    blow.fell = blow.fell.filter((f) => time - f.time < L.again);
    if (blow.fell.some((f) => Math.hypot(f.x - x, f.z - z) < L.beside * height)) return;
    blow.fell.push({ x, z, time });
    if (!c.ask(id, 'mark', 1)) return;
    const { y, wet } = surfaceAt(g, x, z);
    const at = { x, y: y + 0.02, z };
    const k = 0.5 + 0.5 * hard;
    if (wet) {
      const [C, tone] = [FOE_BODY.crown, waterTone(s.look)];
      sheets.throw({ at, from: C.from * height, to: C.to * height, up: C.up * height * k, life: C.life, lean: C.lean, ...tone });
      sheets.throw({ at, from: C.to * height * 0.4, to: C.foam * height, up: 0.12 * height, life: C.life * 2, flat: true, ...tone });
      addRipple(x, z, time, 0.3 + 0.4 * hard);
      for (let i = c.ask(id, 'speck', S.specks); i > 0; i--) water.drop({ x, y: y + 0.1, z }, { x: (Math.random() - 0.5) * 3, y: 2 + 2 * Math.random(), z: (Math.random() - 0.5) * 3 }, 0.05, tone, y);
      return;
    }
    const kind = groundAt(g, x, y, z);
    const of = kind === 'water' ? THROWN.mud : THROWN[kind];
    const F = FOE_BODY.skirt;
    sheets.throw({ at, from: F.from * height, to: F.to * height * k, up: F.up * height * k, life: F.life, lean: F.lean, solid: F.solid * Math.min(1, of.alpha + 0.4), fingers: 0.5, body: scaleRgb(of.dust, 0.85), foam: scaleRgb(of.dust, 1.2) });
    if (s.blow.mark === 'ripple') kit.mark(s.blow, 'ripple', { at, dir: { x: 0, z: 1 }, size: s.scale * S.sizeK, who: s.who, floor: y });
    const n = c.ask(id, 'speck', S.specks);
    if (n) kit.specks(s.blow, { x, y: y + 0.12, z }, n);
  }

  /** A limb of it as it is now. */
  function follow(id: Entity, s: FoeStyle, name: string, tip: V3, base: V3, height: number, blow: Blow, def: MoveDef, frame: number, share: number, time: number): void {
    const was = blow.limbs.get(name);
    const floor = surfaceAt(g, tip.x, tip.z).y;
    const { now, dt } = moved(was, tip, base, tip.y - floor, time);
    blow.limbs.set(name, now);
    if (!was || !dt) return;
    const [w0, w1] = def.hit!.window;
    const k = clamp1((now.speed - FOE_BODY.least) / (FOE_BODY.full - FOE_BODY.least));
    if (k > 0 && frame >= w0 - FOE_BODY.before && frame <= w1 + FOE_BODY.after) {
      const T = foeTrail(s.blow);
      const back = { x: tip.x + (base.x - tip.x) * T.wide, y: tip.y + (base.y - tip.y) * T.wide, z: tip.z + (base.z - tip.z) * T.wide };
      trails.lay(`${id}:${name}`, {
        tip, base: back, tipGoes: times(now.goes, T.carry), baseGoes: times(now.baseGoes, T.carry), tipFalls: T.falls, baseFalls: T.falls * 0.6,
        life: lerp(T.life[0], T.life[1], k), whole: lerp(FOE_BODY.whole[0], FOE_BODY.whole[1], k) * share, floor,
      }, toneOf(s), FOE_BODY.step * height, FOE_BODY.drag, time);
      if (share === 1) for (blow.owed += FOE_BODY.shed * k * dt; blow.owed >= 1; blow.owed--) if (c.ask(id, 'speck', 1)) kit.specks(s.blow, tip, 1, { x: now.goes.x / now.speed, z: now.goes.z / now.speed });
    }
    const touch = L.touch * height;
    if (now.gap <= touch && was.gap > touch && (was.gap - now.gap) / dt > L.slow && frame >= w0 - L.within[0] && frame <= w1 + L.within[1]) lands(id, s, tip.x, tip.z, height, clamp1(now.speed / 12), blow, time);
  }

  /** The mark of its blow, at the limb, along the way it goes; and the small light a foe's blow has (round 87), where what it strikes with gives any. */
  function stamp(id: Entity, s: FoeStyle, def: MoveDef, limb: LimbMotion): void {
    const { tip, goes, speed } = limb;
    const h = def.hit!;
    if (foeTrail(s.blow).glow >= FOE_BODY.lights) glow(tip, h.radius * 0.8 * (0.5 + 0.5 * strengthOf(false, s.radius)), s.look);
    if (s.blow.mark === 'ripple' || (isStroke(s.blow.mark) && speed >= FOE_BODY.slowMark)) return; // (a ripple lies where it comes down; a stroke is its track)
    const parts = c.ask(id, 'mark', Math.min(S.marks, costOf(s.blow, s.blow.mark)));
    const way = speed > 0.5 ? times(goes, 1 / speed) : { x: 0, y: 0, z: 1 };
    if (parts) kit.mark(s.blow, s.blow.mark, { at: tip, dir: way, rise: way.y, size: s.scale * S.sizeK, parts, who: s.who, floor: g.world.ground(tip.x, tip.z) });
  }

  return {
    show(id, move, def, frame, time) {
      const h = def.hit;
      const s = h && c.style(id);
      const height = points.height(id);
      if (!h || !s || !height) return;
      let blow = blows.get(id);
      if (!blow || blow.move !== move || frame < blow.frame - 2) blows.set(id, (blow = { move, frame, limbs: new Map(), owed: 0, stamped: false, ringed: false, fell: blow?.fell ?? [] }));
      blow.frame = frame;
      const [w0, w1] = h.window;
      const tier = c.crowd.tierOf(id);
      if (tier === 'none' || frame < w0 - FOE_BODY.before - 4 || frame > w1 + L.within[1]) return;
      const limbs = points.limbs(id, move, def);
      for (const l of tier === 'full' ? limbs : limbs.slice(0, 1)) follow(id, s, l.name, l.tip, l.base, height, blow, def, frame, tier === 'full' ? 1 : FOE_BODY.far, time);
      blow.lead = limbs[0]?.name;
      const sweeps = h.reach >= 0.05 && Math.abs(h.arc[0] - h.arc[1]) >= S.stampBelow;
      const at = sweeps ? (w0 + w1) / 2 : Math.min(w1, w0 + FOE_BODY.stamp);
      const lead = blow.lead === undefined ? undefined : blow.limbs.get(blow.lead);
      if (!blow.stamped && frame >= at && lead) {
        blow.stamped = true;
        if (frame < at + 12) stamp(id, s, def, lead); // (a picture come late, after a hitch, does not draw what is over)
      }
      const round = h.reach < 0.05 || (s.blow.mark === 'ripple' && Math.abs(h.arc[0] - h.arc[1]) >= 330);
      if (round && !blow.ringed && frame >= w0) { // a blow all round it: the ground rolls out from under it
        const wide = h.reach < 0.05 ? h.radius : h.reach + h.radius;
        blow.ringed = true;
        const p = g.ecs.c.transform.get(id)?.pos;
        if (frame >= w0 + 12 || !p || !c.ask(id, 'mark', 1)) return;
        const { y, wet } = surfaceAt(g, p.x, p.z);
        const kind = groundAt(g, p.x, y, p.z);
        const of = kind === 'water' ? THROWN.mud : THROWN[kind];
        const [R, ring] = [FOE_BODY.ring, { x: p.x, y: y + 0.02, z: p.z }];
        const tone = wet ? waterTone(s.look) : { body: scaleRgb(of.dust, 0.85), foam: scaleRgb(of.dust, 1.2) };
        sheets.throw({ at: ring, from: wide * R.from, to: wide * R.to, up: R.up * height, life: R.life, lean: 1.3, solid: wet ? 1 : 0.6, fingers: 0.6, ...tone });
        if (!wet) kit.mark(s.blow, 'ripple', { at: ring, dir: { x: 0, z: 1 }, size: (wide + 0.4) / S.slam.to, who: s.who, floor: y });
      }
    },
    wayOf(id) {
      const blow = blows.get(id);
      const lead = blow?.lead === undefined ? undefined : blow.limbs.get(blow.lead);
      return lead && lead.speed > FOE_BODY.least ? times(lead.goes, 1 / lead.speed) : undefined;
    },
    keep(striking) {
      for (const id of blows.keys()) if (!striking(id)) blows.delete(id);
    },
  };
}
