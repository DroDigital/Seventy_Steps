/**
 * A horror's blows, drawn from its own body (docs/FX_FIDELITY.md; render only). In place of render/meleeFx.ts for those brought over
 * (render/fromBody.ts): there the effect stood at the blow's own sphere, which for a body eleven metres tall lay metres from the hand that
 * struck, and the hand itself left nothing. Here each limb the blow is struck with is followed as it is drawn (models/bodyPoints.ts):
 *   it draws a sheet of water through the air behind it (render/bodyTrails.ts), and lifts a curtain off the flood where it goes low;
 *   where it comes down, there and then, the water stands up about it (render/waterForms.ts);
 *   a blow that goes out all round the body heaves its ring up round it; a body that drives forward peels a bow wave off its breast;
 *   a wall of water is drawn out of the sea before it goes and thrown up by the fall that sends it; a voice draws its breath at the mouth.
 * Nothing here says where a blow will be: the body does (render/keptWarnings.ts has what it cannot say).
 */

import type { V3 } from '../core/geom';
import type { Entity } from '../core/ecs';
import { BOW, CROWN, DROP, FX_WATER, RING, SKIM, STRUCK, SURGE_FX, TRAIL, VOICE } from '../data/fxMatter';
import type { MoveDef } from '../data/moves';
import { moveDef } from '../systems/actions';
import { isAbsent, type Game } from '../systems/components';
import { LANDS } from './audio/impact';
import { attackLook, type AttackLook } from './attackLook';
import type { BodyTrails } from './bodyTrails';
import { flashLight } from './flashLights';
import { fromBody } from './fromBody';
import type { FxSheets } from './fxSheets';
import { landReader } from './models/modelMarks';
import type { BodyPoints } from './models/bodyPoints';
import type { Particles } from './particles';
import { addRipple } from './seaRipples';
import { rand, surfaceAt, waterTone, type WaterForms } from './waterForms';
import { woundPoint } from './wound';

export interface BodyFx {
  update(alpha: number, time: number): void;
}

interface Followed { tip: V3; base: V3; goes: V3; baseGoes: V3; time: number; gap: number; owed: number } // (`gap`: how far over the surface it was; `owed`: the share of a drop it has yet to let go)
interface Blow { move: string; frame: number; limbs: Map<string, Followed>; done: Set<string>; x: number; z: number; time: number }

const DEG = Math.PI / 180;
const FAR = 90; // metres beyond which none of it is drawn
const HITCH = 0.12; // seconds between two pictures past which a limb is taken up anew
const AGAIN = 0.35; // seconds, and...
const BESIDE = 0.12; // ...a share of the height, within which two things come down as one
const clamp1 = (v: number): number => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function createBodyFx(g: Game, fx: Particles, points: BodyPoints, trails: BodyTrails, sheets: FxSheets, water: WaterForms): BodyFx {
  const c = g.ecs.c;
  const blows = new Map<Entity, Blow>();
  const landed = landReader();
  let fell: { x: number; z: number; time: number }[] = [];

  /** Something of a body `height` tall comes down at (x, z): one crown, however many of its parts say so. */
  function comesDown(x: number, z: number, height: number, hard: number, look: AttackLook, time: number): void {
    fell = fell.filter((f) => time - f.time < AGAIN);
    if (fell.some((f) => Math.hypot(f.x - x, f.z - z) < BESIDE * height)) return;
    fell.push({ x, z, time });
    water.crown(x, z, height, hard, look, time);
  }

  /** A limb as it is now: its sheet, its curtain, its drops, and whether it has come down. */
  function follow(id: Entity, name: string, tip: V3, base: V3, height: number, blow: Blow, def: MoveDef, frame: number, look: AttackLook, time: number): void {
    const was = blow.limbs.get(name);
    const under = surfaceAt(g, tip.x, tip.z);
    const gap = tip.y - under.y;
    const dt = was ? time - was.time : 0;
    if (!was || dt > HITCH) {
      blow.limbs.set(name, { tip, base, goes: { x: 0, y: 0, z: 0 }, baseGoes: { x: 0, y: 0, z: 0 }, time, gap, owed: 0 });
      return;
    }
    if (dt < 1e-4) return;
    const speedOf = (a: V3, b: V3, old: V3): V3 => ({ x: lerp(old.x, (b.x - a.x) / dt, 0.65), y: lerp(old.y, (b.y - a.y) / dt, 0.65), z: lerp(old.z, (b.z - a.z) / dt, 0.65) });
    const goes = speedOf(was.tip, tip, was.goes);
    const baseGoes = speedOf(was.base, base, was.baseGoes);
    const speed = Math.hypot(goes.x, goes.y, goes.z);
    const k = clamp1((speed - TRAIL.least) / (TRAIL.full - TRAIL.least));
    const tone = waterTone(look);
    const [w0, w1] = def.hit!.window;
    let owed = was.owed;
    if (k > 0 && frame >= w0 - TRAIL.before && frame <= w1 + TRAIL.after) {
      const kept = (v: V3): V3 => ({ x: v.x * TRAIL.carry, y: v.y * TRAIL.carry, z: v.z * TRAIL.carry });
      trails.lay(`${id}:${name}`, {
        tip, base, tipGoes: kept(goes), baseGoes: kept(baseGoes), tipFalls: TRAIL.fall, baseFalls: TRAIL.fall * 0.7,
        life: lerp(TRAIL.life[0], TRAIL.life[1], k), whole: 0.35 + 0.65 * k, floor: under.y,
      }, tone, TRAIL.step * height, TRAIL.drag, time);
      const low = 1 - gap / (SKIM.low * height);
      const over = clamp1((Math.hypot(goes.x, goes.z) - SKIM.least) / (TRAIL.full - SKIM.least)) * clamp1(1.4 - 0.9 * Math.abs(goes.y) / speed); // (how it goes over the water, not into it: that is its crown)
      if (under.wet && low > 0 && over > 0) { // the curtain it lifts: thrown up from where it passes, falling back along its way
        const up = SKIM.up * height * over * Math.min(1, 0.4 + low) * rand(0.6, 1.1);
        const at = { x: tip.x, y: under.y, z: tip.z };
        trails.lay(`${id}:${name}:skim`, {
          tip: { ...at, y: at.y + 0.05 }, base: at, tipGoes: { x: goes.x * SKIM.along, y: (4 * up) / SKIM.life, z: goes.z * SKIM.along }, baseGoes: { x: goes.x * SKIM.along * 0.4, y: 0, z: goes.z * SKIM.along * 0.4 },
          tipFalls: (8 * up) / SKIM.life ** 2, baseFalls: 0, life: SKIM.life, whole: 0.4 + 0.6 * over, floor: under.y,
        }, tone, TRAIL.step * height, 0, time);
      }
      for (owed += TRAIL.drops * k * dt; owed >= 1; owed--) {
        const u = Math.random();
        const on = { x: lerp(base.x, tip.x, u), y: lerp(base.y, tip.y, u), z: lerp(base.z, tip.z, u) };
        water.drop(on, { x: goes.x * 0.45 + rand(-1.5, 1.5), y: goes.y * 0.35 + rand(0, 2.5), z: goes.z * 0.45 + rand(-1.5, 1.5) }, rand(...DROP) * height * 0.8, tone, under.y);
      }
    }
    const touch = CROWN.touch * height;
    const down = (was.gap - gap) / dt;
    const its = frame >= w0 - CROWN.within[0] && frame <= w1 + CROWN.within[1];
    if (gap <= touch && was.gap > touch && down > (its ? CROWN.slow : CROWN.drop)) comesDown(tip.x, tip.z, height, clamp1(0.35 + speed / 26), look, time);
    blow.limbs.set(name, { tip, base, goes, baseGoes, time, gap, owed });
  }

  /** A body driving forward through the water: the wave at its breast. */
  function bow(id: Entity, at: V3, yaw: number, speed: number, height: number, blow: Blow, frame: number, look: AttackLook, time: number): void {
    const [s, co] = [Math.sin(yaw), Math.cos(yaw)];
    const k = clamp1((speed - BOW.least) / 9);
    if (k <= 0) return;
    const up = BOW.up * height * (0.4 + 0.6 * k);
    const v = BOW.shove;
    const n = Math.floor(frame / v.every);
    const ahead = { x: at.x + s * speed * v.lead, z: at.z + co * speed * v.lead };
    const before = surfaceAt(g, ahead.x, ahead.z);
    if (before.wet && !blow.done.has(`shove${n}`)) { // what he shoves up before him
      blow.done.add(`shove${n}`);
      sheets.throw({ at: { ...ahead, y: before.y }, from: v.from * height, to: v.to * height * rand(0.9, 1.1), up: v.up * height * (0.5 + 0.5 * k) * rand(0.75, 1.15), life: v.life, lean: v.lean, yaw: yaw + rand(-0.15, 0.15), arc: v.arc * DEG, ...waterTone(look) });
    }
    for (const side of [1, -1]) {
      const [x, z] = [at.x + (s * BOW.ahead + co * BOW.side * side) * height, at.z + (co * BOW.ahead - s * BOW.side * side) * height];
      const under = surfaceAt(g, x, z);
      if (!under.wet) continue;
      const out = BOW.out * side;
      trails.lay(`${id}:bow${side}`, {
        tip: { x, y: under.y + 0.05, z }, base: { x, y: under.y, z }, tipGoes: { x: co * out + s * speed * 0.35, y: (4 * up) / BOW.life, z: -s * out + co * speed * 0.35 }, baseGoes: { x: co * out * 0.45, y: 0, z: -s * out * 0.45 },
        tipFalls: (8 * up) / BOW.life ** 2, baseFalls: 0, life: BOW.life, whole: 0.5 + 0.5 * k, floor: under.y,
      }, waterTone(look), TRAIL.step * height, 0, time);
      if (Math.random() < 0.7) water.drop({ x, y: under.y + rand(0.1, 0.6) * up, z }, { x: co * out * rand(0.8, 2) + s * speed * 0.4, y: rand(2, 6), z: -s * out * rand(0.8, 2) + co * speed * 0.4 }, rand(...DROP) * height, waterTone(look), under.y);
    }
  }

  /** Once in a blow, on the first picture at or past frame `at` of it. */
  const once = (blow: Blow, what: string, frame: number, at: number): boolean => {
    if (frame < at || blow.done.has(what)) return false;
    blow.done.add(what);
    return frame < at + 12; // (a picture come late, after a hitch, does not begin it)
  };

  function show(id: Entity, def: MoveDef, blow: Blow, frame: number, time: number, alpha: number): void {
    const height = points.height(id);
    const tr = c.transform.get(id);
    if (!height || !tr) return;
    const look = attackLook(g, id);
    const at = { x: lerp(tr.prev.x, tr.pos.x, alpha), y: tr.pos.y, z: lerp(tr.prev.z, tr.pos.z, alpha) };
    const yaw = tr.yaw;
    const dt = time - blow.time;
    const speed = dt > 1e-4 && dt < HITCH ? Math.hypot(at.x - blow.x, at.z - blow.z) / dt : 0;
    [blow.x, blow.z, blow.time] = [at.x, at.z, time];
    const h = def.hit;
    if (h) {
      if (frame >= h.window[0] - TRAIL.before - 6) for (const l of points.limbs(id, blow.move, def)) follow(id, l.name, l.tip, l.base, height, blow, def, frame, look, time);
      if (h.reach < 0.05 && once(blow, 'ring', frame, h.window[0])) water.ring(at.x, at.z, h.radius * RING.from, h.radius * 1.15, height, 1, look, time);
      if (h.push && once(blow, 'push', frame, (h.window[0] + h.window[1]) / 2 - 4)) { // the flood itself sent on from the hand's sweep
        const [a, b] = [yaw - h.arc[0] * DEG, yaw - h.arc[1] * DEG];
        const { y, wet } = surfaceAt(g, at.x + Math.sin(yaw) * h.reach, at.z + Math.cos(yaw) * h.reach);
        const far = h.reach + h.radius;
        const tone = waterTone(look);
        if (wet) sheets.throw({ at: { x: at.x, y, z: at.z }, from: far * 0.55, to: far * 1.35, up: 0.16 * height, life: 0.95, lean: 0.9, yaw: (a + b) / 2, arc: Math.abs(a - b) / 2 + 0.2, ...tone });
        if (wet) sheets.throw({ at: { x: at.x, y, z: at.z }, from: far * 0.8, to: far * 1.7, up: 0.12 * height, life: 1.3, flat: true, yaw: (a + b) / 2, arc: Math.abs(a - b) / 2 + 0.2, ...tone });
      }
      const mo = def.motion;
      if (mo && mo.dir === 'facing' && frame >= mo.window[0] && frame < mo.window[1]) bow(id, at, yaw, speed, height, blow, frame, look, time);
    }
    if (def.wave?.lane && !def.wave.lane.look) surge(id, def.wave.frame, at, yaw, blow, frame, height, look, time);
    if (def.sanity && !def.sanity.sight) voice(id, def.sanity, at, yaw, blow, frame, height, look, time);
  }

  /** The sea drawn back to it, and thrown up by its fall: the wall it sends is render/surgeView.ts'. */
  function surge(id: Entity, lets: number, at: V3, yaw: number, blow: Blow, frame: number, height: number, look: AttackLook, time: number): void {
    const { y, wet } = surfaceAt(g, at.x, at.z);
    const tone = waterTone(look);
    const [d, w] = [SURGE_FX.draw, SURGE_FX.wall];
    if (wet && frame >= lets - d.before && frame < lets - d.stop) {
      const n = Math.floor((frame - lets + d.before) / d.every);
      if (!blow.done.has(`draw${n}`)) {
        blow.done.add(`draw${n}`);
        sheets.throw({ at: { ...at, y }, from: d.from * height * rand(0.9, 1.1), to: d.to * height, up: d.wide * height, life: d.life, flat: true, even: true, solid: 0.75, ...tone });
      }
    }
    if (!once(blow, 'falls', frame, lets)) return;
    const chest = points.source(id, blow.move) ?? at;
    if (wet) {
      const arc = w.arc * DEG;
      sheets.throw({ at: { ...at, y }, from: w.from * height, to: w.to * height, up: w.up * height, life: w.life, lean: w.lean, yaw, arc, ...tone });
      sheets.throw({ at: { ...at, y }, from: w.from * height * 0.8, to: w.to * height * 0.75, up: w.up * height * 0.7, life: w.life, lean: w.lean * 0.6, yaw, arc: arc * 1.25, after: 0.06, ...tone });
    }
    comesDown(chest.x, chest.z, height * 1.3, 1, look, time);
    const v = Math.sqrt(2 * 9.8 * w.up * height);
    for (let i = 0; i < SURGE_FX.drops; i++) {
      const a = yaw + rand(-1, 1) * w.arc * DEG * 1.2;
      const r = rand(w.from, w.to) * height;
      water.drop({ x: at.x + Math.sin(a) * r, y: y + 0.2, z: at.z + Math.cos(a) * r }, { x: Math.sin(a) * v * rand(0.2, 0.7), y: v * rand(0.5, 1.2), z: Math.cos(a) * v * rand(0.2, 0.7) }, rand(...DROP) * height * 1.1, tone, y);
    }
  }

  /** The breath drawn in at the mouth and blown out as it is given, the flood that leaps under it, and the fronts of it that run out. */
  function voice(id: Entity, sa: NonNullable<MoveDef['sanity']>, at: V3, yaw: number, blow: Blow, frame: number, height: number, look: AttackLook, time: number): void {
    const mouth = points.source(id, blow.move);
    if (!mouth) return;
    const [w0, w1] = sa.window;
    const tone = waterTone(look);
    const { y, wet } = surfaceAt(g, at.x, at.z);
    const body = c.body.get(id)?.radius ?? 1;
    const [sh, f] = [VOICE.shiver, VOICE.front];
    if (wet && frame >= w0 - VOICE.breath && frame < w1) for (let i = 0; i < (frame < w0 ? sh.in : sh.out); i++) {
      const [a, r] = [rand(0, Math.PI * 2), lerp(body, Math.min(sa.range, sh.to * height), Math.sqrt(Math.random()))];
      water.drop({ x: at.x + Math.sin(a) * r, y: y + 0.05, z: at.z + Math.cos(a) * r }, { x: rand(-0.4, 0.4), y: rand(...sh.up) * (frame < w0 ? 0.6 : 1), z: rand(-0.4, 0.4) }, rand(...DROP) * height * 0.7, tone, y);
    }
    const me = c.transform.get(g.player.id)?.pos ?? { x: at.x + Math.sin(yaw), y: at.y, z: at.z + Math.cos(yaw) };
    const d = Math.hypot(me.x - mouth.x, me.y + 1 - mouth.y, me.z - mouth.z) || 1;
    const aim = { x: (me.x - mouth.x) / d, y: (me.y + 1 - mouth.y) / d, z: (me.z - mouth.z) / d };
    if (frame >= w0 - VOICE.breath && frame < w0 - 2) { // the wet air goes in
      for (let i = 0; i < 3; i++) {
        const [r, life] = [VOICE.reach * height * rand(0.5, 1), rand(0.3, 0.45)];
        const off = { x: aim.x + rand(-0.6, 0.6), y: aim.y * 0.4 + rand(-0.5, 0.5), z: aim.z + rand(-0.6, 0.6) };
        const n = Math.hypot(off.x, off.y, off.z) || 1;
        fx.spawn({ x: mouth.x + (off.x / n) * r, y: mouth.y + (off.y / n) * r, z: mouth.z + (off.z / n) * r, vx: (-off.x / n) * (r / life), vy: (-off.y / n) * (r / life), vz: (-off.z / n) * (r / life), life, size: rand(...DROP) * height * 0.8, grow: 0.3, color: tone.foam, alpha: 0.9, hold: 0.5 });
      }
    } else if (frame >= w0 && frame < w1) { // and out
      for (let i = 0; i < VOICE.spray; i++) {
        const v = VOICE.speed * rand(0.5, 1.15);
        const spread = 0.26;
        const mist = i % 2 === 0;
        fx.spawn({
          x: mouth.x + rand(-0.2, 0.2), y: mouth.y + rand(-0.15, 0.15), z: mouth.z + rand(-0.2, 0.2), vx: (aim.x + rand(-spread, spread)) * v, vy: (aim.y + rand(-spread, spread)) * v, vz: (aim.z + rand(-spread, spread)) * v,
          life: rand(0.5, 0.9), size: mist ? rand(0.035, 0.06) * height : rand(...DROP) * height, grow: mist ? 2.2 : 0.6, color: mist ? FX_WATER.mist : i % 4 === 1 ? look.mind : tone.foam, alpha: mist ? 0.42 : 1, shape: mist ? 'puff' : undefined, thick: Math.random(), drag: 1.1, gravity: mist ? 0.6 : 5,
        });
      }
    }
    if (once(blow, 'voice', frame, w0)) flashLight(mouth, look.mind, 0.9, 0.8 * height, (w1 - w0) / 60);
    const n = Math.floor((frame - w0) / f.every);
    if (!wet || frame < w0 || frame >= w1 || !once(blow, `front${n}`, frame, w0 + n * f.every)) return;
    const to = Math.min(body + sa.range, f.to * height);
    sheets.throw({ at: { ...at, y }, from: body, to, up: f.up * height, life: f.life, lean: f.lean, even: true, fingers: 0.7, ...tone });
    sheets.throw({ at: { ...at, y }, from: body * 0.8, to, up: 0.16 * height, life: f.life * 1.5, flat: true, even: true, solid: 0.8, ...tone });
    addRipple(at.x, at.z, time, 1);
  }

  g.events.on('Hit', (e) => { // the hand goes through whoever it meets, and the water on it with it
    if (e.lingering || !fromBody(g, e.attacker) || !LANDS.includes(e.outcome)) return;
    const wound = woundPoint(g, e.target, e.attacker, 0.25);
    if (!wound) return;
    const look = attackLook(g, e.attacker);
    const tone = waterTone(look);
    for (let i = 0; i < STRUCK.drops; i++) water.drop(wound.at, { x: wound.dx * rand(1, 6) + rand(-2.5, 2.5), y: rand(1, 5), z: wound.dz * rand(1, 6) + rand(-2.5, 2.5) }, rand(0.05, 0.12), tone);
    sheets.throw({ at: { ...wound.at, y: wound.at.y - STRUCK.up * 0.5 }, from: 0.12, to: STRUCK.wide, up: STRUCK.up, life: STRUCK.life, lean: 0.8, yaw: Math.atan2(wound.dx, wound.dz), arc: 1.4, ...tone });
    flashLight(wound.at, look.line, 0.5, 3.5, 0.16);
  });

  return {
    update(alpha, time) {
      const me = c.transform.get(g.player.id)?.pos;
      const near = (p: V3): boolean => !me || Math.hypot(p.x - me.x, p.z - me.z) < FAR;
      for (const l of landed(time)) if (fromBody(g, l.id) && near(l)) comesDown(l.x, l.z, l.height, Math.min(1, l.hard * 1.6), attackLook(g, l.id), time); // its weight come down, in any clip (the shake and the grass are render/landings.ts')
      for (const id of blows.keys()) if (!c.actor.get(id)?.move) blows.delete(id);
      for (const [id, a] of c.actor) {
        const def = moveDef(a);
        const tr = c.transform.get(id);
        if (!def || !a.move || !tr || id === g.player.id || !fromBody(g, id) || isAbsent(g, id) || c.dead.has(id) || !near(tr.pos)) continue;
        const frame = Math.min(def.frames, a.frame + alpha);
        let blow = blows.get(id);
        if (!blow || blow.move !== a.move || frame < blow.frame - 2) blows.set(id, (blow = { move: a.move, frame, limbs: new Map(), done: new Set(), x: tr.pos.x, z: tr.pos.z, time }));
        blow.frame = frame;
        show(id, def, blow, frame, time, alpha);
      }
      trails.update(time);
      sheets.update(time);
    },
  };
}
