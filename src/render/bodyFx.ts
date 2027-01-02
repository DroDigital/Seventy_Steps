/**
 * A horror's blows, drawn from its own body (docs/FX_FIDELITY.md; render only). Each limb the blow is struck
 * with is followed as it is drawn (models/bodyPoints.ts), for the blow's own sphere lies metres from the hand of a body eleven metres tall,
 * and what it throws is what the horror is made of (data/horrorFx.ts) and what it stands on:
 *   it draws its matter through the air behind it (render/bodyTrails.ts), and lifts a curtain off the flood, or dust, where it goes low;
 *   where it comes down, there and then, the water or the ground stands up about it (render/matterForms.ts);
 *   a blow that goes out all round the body heaves its ring up round it; a body that drives forward peels a bow wave off its breast;
 *   a wall of water is drawn out of the sea before it goes and thrown up by the fall that sends it; a voice draws its breath at the mouth.
 * Nothing here says where a blow will be: the body does (render/keptWarnings.ts has what it cannot say). What it casts is render/castFx.ts'.
 */

import type { V3 } from '../core/geom';
import type { Entity } from '../core/ecs';
import { BOW, CROWN, DROP, RING, SKIM, STRUCK, SURGE_FX, TRAIL, VOICE } from '../data/fxMatter';
import { GRIPS } from '../data/grips';
import { TRACKS } from '../data/horrorFx';
import type { MoveDef } from '../data/moves';
import { moveDef } from '../systems/actions';
import { isAbsent, type Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { heldBy } from '../systems/grapple';
import { shownFrame } from '../systems/heldBlows';
import { LANDS } from './audio/impact';
import { attackLook } from './attackLook';
import type { BodyTrails, TrailTone } from './bodyTrails';
import { flashLight } from './flashLights';
import { horrorOf } from './fromBody';
import { groundTone, matterTone, rand, spanOf, stuffOf, surfaceAt, waterTone, type MatterForms, type MatterTone, type Stuff } from './matterForms';
import { landReader } from './models/modelMarks';
import type { BodyPoints } from './models/bodyPoints';
import { moved, type LimbMotion } from './models/limbMotion';
import type { Particles } from './particles';
import { addRipple } from './seaRipples';
import { woundPoint } from './wound';

export interface BodyFx {
  update(alpha: number, time: number): void;
}

interface Blow { move: string; frame: number; limbs: Map<string, LimbMotion>; owed: Map<string, number>; done: Set<string>; x: number; z: number; time: number } // (`owed`: the share of a drop each limb has yet to let go)
/** Whose blow it is, as every part of it is drawn: how tall it stands, what it throws, and what its limbs' tracks are made of. */
interface Whose { id: Entity; height: number; stuff: Stuff; track: keyof typeof TRACKS }

const DEG = Math.PI / 180;
const FAR = 90; // metres beyond which none of it is drawn
const HITCH = 0.12; // seconds between two pictures past which a limb is taken up anew
const AGAIN = 0.35; // seconds, and...
const BESIDE = 0.12; // ...a share of the height, within which two things come down as one
const NEAR = 4; // metres of height up to which its tracks are seen close to the lens
const clamp1 = (v: number): number => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const lifted = (v: V3, by: number): V3 => ({ x: v.x, y: v.y + by, z: v.z });
/** How level the sheet lies (0..1) that a limb from `base` to `tip` draws, going `v`. */
const level = (tip: V3, base: V3, v: V3): number => {
  const [ex, ey, ez] = [tip.x - base.x, tip.y - base.y, tip.z - base.z];
  const [nx, ny, nz] = [ey * v.z - ez * v.y, ez * v.x - ex * v.z, ex * v.y - ey * v.x];
  return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1);
};

export function createBodyFx(g: Game, fx: Particles, points: BodyPoints, trails: BodyTrails, forms: MatterForms): BodyFx {
  const c = g.ecs.c;
  const blows = new Map<Entity, Blow>();
  const landed = landReader();
  let fell: { x: number; z: number; time: number }[] = [];

  /** What `id`, a horror, throws now. */
  const stuffFor = (id: Entity): Stuff => stuffOf(creatureOf(g, id)?.id, attackLook(g, id));
  /** What stands up where it is: the water, or, on dry ground, what it is made of. */
  const main = (s: Stuff, wet: boolean): MatterTone => (wet ? waterTone(s.look) : s.tones[0]);
  const tracks = new Map<string, readonly TrailTone[]>();
  /** What a limb of it draws behind it: each of its matters, in the lines its hand draws them. */
  function trackOf(w: Whose): readonly TrailTone[] {
    const [near, T] = [w.height < NEAR, TRACKS[w.track]];
    const key = `${w.track}:${near}:${w.stuff.look.line.join()}:${w.stuff.tones.map((t) => t.of).join()}`;
    let of = tracks.get(key);
    if (!of) tracks.set(key, (of = w.stuff.tones.slice(0, T.alone ? 1 : 2).map((t, i) => ({ ...t, near, ...(T.clean && !i && { grain: { lines: T.lines, clean: T.clean, glow: t.glow, small: false } }) }))));
    return of;
  }

  /** Something of a body `height` tall comes down at (x, z): one crown, however many of its parts say so. */
  function comesDown(x: number, z: number, height: number, hard: number, stuff: Stuff, time: number): void {
    fell = fell.filter((f) => time - f.time < AGAIN);
    if (fell.some((f) => Math.hypot(f.x - x, f.z - z) < BESIDE * spanOf(height))) return;
    fell.push({ x, z, time });
    forms.crown(x, z, height, hard, stuff, time);
  }

  /** A limb as it is now: its sheet, its curtain, its drops, and whether it has come down. */
  function follow(w: Whose, name: string, tip: V3, base: V3, blow: Blow, def: MoveDef, frame: number, time: number): void {
    const { id, height, stuff } = w;
    const was = blow.limbs.get(name);
    const under = surfaceAt(g, tip.x, tip.z, tip.y);
    const gap = tip.y - under.y;
    const { now, dt } = moved(was, tip, base, gap, time);
    blow.limbs.set(name, now);
    if (!was || !dt) return;
    const { goes, baseGoes, speed } = now;
    const tall = clamp1((height - TRAIL.tall[0]) / (TRAIL.tall[1] - TRAIL.tall[0]));
    const [least, full] = [lerp(...TRAIL.least, tall), lerp(...TRAIL.full, tall)];
    const k = height < NEAR && Object.hasOwn(GRIPS, blow.move) ? 0 : clamp1((speed - least) / (full - least)); // (hands no greater than his own that take hold of him cut nothing: no track, 2027-01-02)
    const T = TRACKS[w.track];
    const [w0, w1] = def.hit!.window;
    let owed = blow.owed.get(name) ?? 0;
    if (k > 0 && frame >= w0 - TRAIL.before && frame <= w1 + TRAIL.after) {
      const back = (v: number): V3 => ({ x: lerp(tip.x, base.x, v), y: lerp(tip.y, base.y, v), z: lerp(tip.z, base.z, v) });
      const broad = T.wide * lerp(...TRAIL.broad, tall);
      const open = level(tip, base, goes) * spanOf(height);
      trackOf(w).forEach((tone, i) => {
        const of = stuff.tones[i].spec.track;
        const kept = (v: V3): V3 => ({ x: v.x * of.carry, y: v.y * of.carry, z: v.z * of.carry });
        const S = TRAIL.second;
        const [apart, on] = tone.kind ? [open * TRAIL.open.from, open * TRAIL.open.goes] : [0, 0]; // (water: none)
        trails.lay(`${id}:${name}:${i}`, {
          tip: lifted(i ? back(S.in) : tip, apart), base: lifted(back(broad), -apart), tipGoes: lifted(kept(goes), on), baseGoes: lifted(kept(baseGoes), -on), tipFalls: of.falls, baseFalls: of.falls * 0.7,
          life: lerp(TRAIL.life[0], TRAIL.life[1], k) * of.lasts * T.life * (i ? S.life : 1), whole: (0.35 + 0.65 * k) * (i ? S.whole : 1), floor: under.y,
        }, tone, TRAIL.step * height, TRAIL.drag, time);
      });
      const low = 1 - gap / (SKIM.low * height);
      const over = clamp1((Math.hypot(goes.x, goes.z) - SKIM.least) / (TRAIL.full[1] - SKIM.least)) * clamp1(1.4 - 0.9 * Math.abs(goes.y) / speed); // (how it goes over the water, not into it: that is its crown)
      if (low > 0 && over > 0) { // the curtain it lifts: thrown up from where it passes, falling back along its way
        const up = SKIM.up * height * over * Math.min(1, 0.4 + low) * rand(0.6, 1.1) * (under.wet ? 1 : SKIM.dry);
        const at = { x: tip.x, y: under.y, z: tip.z };
        const tone = under.wet ? waterTone(stuff.look) : groundTone(g, tip.x, under.y, tip.z).tone;
        trails.lay(`${id}:${name}:skim`, {
          tip: { ...at, y: at.y + 0.05 }, base: at, tipGoes: { x: goes.x * SKIM.along, y: (4 * up) / SKIM.life, z: goes.z * SKIM.along }, baseGoes: { x: goes.x * SKIM.along * 0.4, y: 0, z: goes.z * SKIM.along * 0.4 },
          tipFalls: (8 * up) / SKIM.life ** 2, baseFalls: 0, life: SKIM.life, whole: 0.4 + 0.6 * over, floor: under.y,
        }, { ...tone, near: height < NEAR }, TRAIL.step * height, 0, time);
      }
      for (owed += TRAIL.drops * k * dt; owed >= 1; owed--) {
        const tone = stuff.tones[Math.random() < 0.3 ? stuff.tones.length - 1 : 0];
        forms.drop(back(Math.random()), { x: goes.x * 0.45 + rand(-1.5, 1.5), y: goes.y * 0.35 + rand(0, 2.5), z: goes.z * 0.45 + rand(-1.5, 1.5) }, forms.bitOf(tone, spanOf(height)) * 0.8, tone, under.y);
      }
    }
    const touch = CROWN.touch * height;
    const down = (was.gap - gap) / dt;
    const its = frame >= w0 - CROWN.within[0] && frame <= w1 + CROWN.within[1];
    if (gap <= touch && was.gap > touch && down > (its ? CROWN.slow : CROWN.drop)) comesDown(tip.x, tip.z, height, clamp1(0.35 + speed / lerp(16, 26, tall)), stuff, time);
    blow.owed.set(name, owed);
  }

  /** A body driving forward: the wave at its breast, or what the ground gives before it. */
  function bow(w: Whose, at: V3, yaw: number, speed: number, blow: Blow, frame: number, time: number): void {
    const { id, height, stuff } = w;
    const [s, co] = [Math.sin(yaw), Math.cos(yaw)];
    const k = clamp1((speed - BOW.least) / 9);
    if (k <= 0) return;
    const up = BOW.up * height * (0.4 + 0.6 * k);
    const v = BOW.shove;
    const n = Math.floor(frame / v.every);
    const ahead = { x: at.x + s * speed * v.lead, z: at.z + co * speed * v.lead };
    const before = surfaceAt(g, ahead.x, ahead.z, at.y);
    if (at.y - surfaceAt(g, at.x, at.z, at.y).y > 0.3 * height) return; // (it goes through the air)
    if (!blow.done.has(`shove${n}`)) { // what he shoves up before him
      blow.done.add(`shove${n}`);
      const tone = before.wet ? waterTone(stuff.look) : n % 2 ? stuff.tones[0] : groundTone(g, ahead.x, before.y, ahead.z).tone;
      forms.stand(tone, { at: { ...ahead, y: before.y }, from: v.from * height, to: v.to * height * rand(0.9, 1.1), up: v.up * height * (0.5 + 0.5 * k) * rand(0.75, 1.15), life: v.life, lean: v.lean, yaw: yaw + rand(-0.15, 0.15), arc: v.arc * DEG });
    }
    for (const side of [1, -1]) {
      const [x, z] = [at.x + (s * BOW.ahead + co * BOW.side * side) * height, at.z + (co * BOW.ahead - s * BOW.side * side) * height];
      const under = surfaceAt(g, x, z, at.y);
      const tone = under.wet ? waterTone(stuff.look) : groundTone(g, x, under.y, z).tone;
      const high = up * (under.wet ? 1 : SKIM.dry);
      const out = BOW.out * side * Math.min(1, 0.45 + height / 10);
      trails.lay(`${id}:bow${side}`, {
        tip: { x, y: under.y + 0.05, z }, base: { x, y: under.y, z }, tipGoes: { x: co * out + s * speed * 0.35, y: (4 * high) / BOW.life, z: -s * out + co * speed * 0.35 }, baseGoes: { x: co * out * 0.45, y: 0, z: -s * out * 0.45 },
        tipFalls: (8 * high) / BOW.life ** 2, baseFalls: 0, life: BOW.life, whole: 0.5 + 0.5 * k, floor: under.y,
      }, { ...tone, near: height < NEAR }, TRAIL.step * height, 0, time);
      if (Math.random() < (under.wet ? 0.7 : 0.35)) forms.drop({ x, y: under.y + rand(0.1, 0.6) * high, z }, { x: co * out * rand(0.8, 2) + s * speed * 0.4, y: rand(2, 6) * Math.min(1, 0.4 + height / 8), z: -s * out * rand(0.8, 2) + co * speed * 0.4 }, forms.bitOf(tone, spanOf(height)), tone, under.y);
    }
  }

  /** Once in a blow, on the first picture at or past frame `at` of it. */
  const once = (blow: Blow, what: string, frame: number, at: number): boolean => {
    if (frame < at || blow.done.has(what)) return false;
    blow.done.add(what);
    return frame < at + 12; // (a picture come late, after a hitch, does not begin it)
  };

  function show(id: Entity, def: MoveDef, track: keyof typeof TRACKS, blow: Blow, frame: number, time: number, alpha: number): void {
    const height = points.height(id);
    const tr = c.transform.get(id);
    if (!height || !tr) return;
    const w: Whose = { id, height, stuff: stuffFor(id), track };
    const at = { x: lerp(tr.prev.x, tr.pos.x, alpha), y: tr.pos.y, z: lerp(tr.prev.z, tr.pos.z, alpha) };
    const yaw = tr.yaw;
    const dt = time - blow.time;
    const speed = dt > 1e-4 && dt < HITCH ? Math.hypot(at.x - blow.x, at.z - blow.z) / dt : 0;
    [blow.x, blow.z, blow.time] = [at.x, at.z, time];
    const h = def.hit;
    if (h) {
      if (frame >= h.window[0] - TRAIL.before - 6 && !heldBy(g, id)) for (const l of points.limbs(id, blow.move, def)) follow(w, l.name, l.tip, l.base, blow, def, frame, time);
      if (h.reach < 0.05 && once(blow, 'ring', frame, h.window[0])) forms.ring(at.x, at.z, h.radius * RING.from, h.radius * 1.15, height, 1, w.stuff, time, at.y);
      if (h.push && once(blow, 'push', frame, (h.window[0] + h.window[1]) / 2 - 4)) { // the flood itself, or the air, sent on from the hand's sweep
        const [a, b] = [yaw - h.arc[0] * DEG, yaw - h.arc[1] * DEG];
        const { y, wet } = surfaceAt(g, at.x + Math.sin(yaw) * h.reach, at.z + Math.cos(yaw) * h.reach, at.y);
        const far = h.reach + h.radius;
        const span = spanOf(height);
        const [on, of] = [{ at: { x: at.x, y, z: at.z }, yaw: (a + b) / 2, arc: Math.abs(a - b) / 2 + 0.2 }, main(w.stuff, wet)];
        forms.stand(of, { ...on, from: far * 0.55, to: (far * 1.35) / Math.max(1, of.spec.wall.out), up: 0.16 * span, life: 0.95, lean: 0.9 });
        forms.lie(wet ? of : groundTone(g, at.x, y, at.z).tone, { ...on, from: far * 0.8, to: far * 1.7, up: 0.12 * span, life: 1.3 });
      }
      const mo = def.motion;
      if (mo && mo.dir === 'facing' && frame >= mo.window[0] && frame < mo.window[1]) bow(w, at, yaw, speed, blow, frame, time);
    }
    if (def.wave?.lane && !def.wave.lane.look) surge(w, def.wave.frame, at, yaw, blow, frame, time);
    if (def.sanity && !def.sanity.sight) voice(w, def.sanity, at, yaw, blow, frame, time);
  }

  /** The sea drawn back to it, and thrown up by its fall: the wall it sends is render/surgeView.ts'. */
  function surge({ id, height, stuff }: Whose, lets: number, at: V3, yaw: number, blow: Blow, frame: number, time: number): void {
    const { y, wet } = surfaceAt(g, at.x, at.z, at.y);
    const tone = main(stuff, wet);
    const [d, w] = [SURGE_FX.draw, SURGE_FX.wall];
    if (frame >= lets - d.before && frame < lets - d.stop) {
      const n = Math.floor((frame - lets + d.before) / d.every);
      if (!blow.done.has(`draw${n}`)) {
        blow.done.add(`draw${n}`);
        forms.lie(tone, { at: { ...at, y }, from: d.from * height * rand(0.9, 1.1), to: (d.to * height) / (tone.spec.flat?.out ?? 1), up: d.wide * height, life: d.life, even: true, solid: 0.75 });
      }
    }
    if (!once(blow, 'falls', frame, lets)) return;
    const chest = points.source(id, blow.move) ?? at;
    const arc = w.arc * DEG;
    forms.stand(tone, { at: { ...at, y }, from: w.from * height, to: w.to * height, up: w.up * height, life: w.life, lean: w.lean, yaw, arc });
    forms.stand(tone, { at: { ...at, y }, from: w.from * height * 0.8, to: w.to * height * 0.75, up: w.up * height * 0.7, life: w.life, lean: w.lean * 0.6, yaw, arc: arc * 1.25, after: 0.06 });
    comesDown(chest.x, chest.z, height * 1.3, 1, stuff, time);
    const v = Math.sqrt(2 * 9.8 * w.up * height);
    for (let i = 0; i < SURGE_FX.drops; i++) {
      const a = yaw + rand(-1, 1) * w.arc * DEG * 1.2;
      const r = rand(w.from, w.to) * height;
      forms.drop({ x: at.x + Math.sin(a) * r, y: y + 0.2, z: at.z + Math.cos(a) * r }, { x: Math.sin(a) * v * rand(0.2, 0.7), y: v * rand(0.5, 1.2), z: Math.cos(a) * v * rand(0.2, 0.7) }, forms.bitOf(tone, height) * 1.1, tone, y);
    }
  }

  /** The breath drawn in at the mouth and blown out as it is given, what leaps under it, and the fronts of it that run out: walls of water, or, on dry ground, ribs of the air itself. */
  function voice({ id, height, stuff }: Whose, sa: NonNullable<MoveDef['sanity']>, at: V3, yaw: number, blow: Blow, frame: number, time: number): void {
    const mouth = points.source(id, blow.move);
    if (!mouth) return;
    const { look } = stuff;
    const span = spanOf(height);
    const [w0, w1] = sa.window;
    const { y, wet } = surfaceAt(g, at.x, at.z, at.y);
    const body = c.body.get(id)?.radius ?? 1;
    const [sh, f] = [VOICE.shiver, VOICE.front];
    const leaps = wet ? waterTone(look) : groundTone(g, at.x, y, at.z).tone;
    if (frame >= w0 - VOICE.breath && frame < w1) for (let i = (frame < w0 ? sh.in : sh.out) * (wet ? 1 : sh.dry); i > Math.random(); i--) {
      const [a, r] = [rand(0, Math.PI * 2), lerp(body, Math.min(sa.range, sh.to * span), Math.sqrt(Math.random()))];
      const [x, z] = [at.x + Math.sin(a) * r, at.z + Math.cos(a) * r];
      const on = wet ? y : g.world.ground(x, z, at.y);
      forms.drop({ x, y: on + 0.05, z }, { x: rand(-0.4, 0.4), y: rand(...sh.up) * (frame < w0 ? 0.6 : 1), z: rand(-0.4, 0.4) }, forms.bitOf(leaps, span) * 0.7, leaps, on);
    }
    const me = c.transform.get(g.player.id)?.pos ?? { x: at.x + Math.sin(yaw), y: at.y, z: at.z + Math.cos(yaw) };
    const d = Math.hypot(me.x - mouth.x, me.y + 1 - mouth.y, me.z - mouth.z) || 1;
    const aim = { x: (me.x - mouth.x) / d, y: (me.y + 1 - mouth.y) / d, z: (me.z - mouth.z) / d };
    if (frame >= w0 - VOICE.breath && frame < w0 - 2) { // the air goes in, and what is in it
      for (let i = 0; i < 3; i++) {
        const [r, life] = [VOICE.reach * span * rand(0.5, 1), rand(0.3, 0.45)];
        const off = { x: aim.x + rand(-0.6, 0.6), y: aim.y * 0.4 + rand(-0.5, 0.5), z: aim.z + rand(-0.6, 0.6) };
        const n = Math.hypot(off.x, off.y, off.z) || 1;
        const tone = main(stuff, wet);
        fx.spawn({ x: mouth.x + (off.x / n) * r, y: mouth.y + (off.y / n) * r, z: mouth.z + (off.z / n) * r, vx: (-off.x / n) * (r / life), vy: (-off.y / n) * (r / life), vz: (-off.z / n) * (r / life), life, size: rand(...DROP) * span * 0.8, grow: 0.3, color: tone.of === 'shadow' ? tone.body : tone.foam, alpha: 0.9, hold: 0.5 });
      }
    } else if (frame >= w0 && frame < w1) forms.breath(mouth, aim, VOICE.spray, VOICE.speed * Math.min(1, 0.5 + height / 14), height, wet ? { look, tones: [waterTone(look), ...stuff.tones] } : stuff); // and out
    if (once(blow, 'voice', frame, w0)) flashLight(mouth, look.mind, 0.9, 0.8 * span, (w1 - w0) / 60);
    const n = Math.floor((frame - w0) / f.every);
    if (frame < w0 || frame >= w1 || !once(blow, `front${n}`, frame, w0 + n * f.every)) return;
    if (wet) {
      const tone = waterTone(look);
      const to = Math.min(body + sa.range, f.to * span);
      forms.stand(tone, { at: { ...at, y }, from: body, to, up: f.up * span, life: f.life, lean: f.lean, even: true, fingers: 0.7 });
      forms.lie(tone, { at: { ...at, y }, from: body * 0.8, to, up: 0.16 * span, life: f.life * 1.5, even: true, solid: 0.8 });
      addRipple(at.x, at.z, time, 1);
      return;
    }
    const to = Math.min(body + sa.range, Math.max(f.to * span, 14));
    const life = f.life * VOICE.rib.life;
    forms.front(matterTone('sound', look.mind), { ...at, y }, body, to, VOICE.rib.up * span, life);
    forms.lie(leaps, { at: { ...at, y }, from: body * 0.8, to: to * 0.7, up: 0.16 * span, life: life * 1.3, even: true, solid: 0.7 });
  }

  g.events.on('Hit', (e) => { // the hand goes through whoever it meets, and what is on it with it
    if (e.lingering || !horrorOf(g, e.attacker) || !LANDS.includes(e.outcome)) return;
    const wound = woundPoint(g, e.target, e.attacker, 0.25);
    if (!wound) return;
    const stuff = stuffFor(e.attacker);
    for (let i = 0; i < STRUCK.drops; i++) {
      const tone = stuff.tones[i % 3 === 2 ? stuff.tones.length - 1 : 0];
      forms.drop(wound.at, { x: wound.dx * rand(1, 6) + rand(-2.5, 2.5), y: rand(1, 5), z: wound.dz * rand(1, 6) + rand(-2.5, 2.5) }, tone.of === 'water' ? rand(0.05, 0.12) : forms.bitOf(tone, 5), tone);
    }
    forms.stand(stuff.tones[0], { at: { ...wound.at, y: wound.at.y - STRUCK.up * 0.5 }, from: 0.12, to: STRUCK.wide, up: STRUCK.up, life: STRUCK.life, lean: 0.8, yaw: Math.atan2(wound.dx, wound.dz), arc: 1.4 });
    flashLight(wound.at, stuff.look.line, 0.5, 3.5, 0.16);
  });

  return {
    update(alpha, time) {
      const me = c.transform.get(g.player.id)?.pos;
      const near = (p: V3): boolean => !me || Math.hypot(p.x - me.x, p.z - me.z) < FAR;
      for (const l of landed(time)) if (horrorOf(g, l.id) && near(l)) comesDown(l.x, l.z, l.height, Math.min(1, l.hard * 1.6), stuffFor(l.id), time); // its weight come down, in any clip (the shake and the grass are render/landings.ts')
      for (const id of blows.keys()) if (!c.actor.get(id)?.move) blows.delete(id);
      for (const [id, a] of c.actor) {
        const def = moveDef(a);
        const tr = c.transform.get(id);
        const of = def && horrorOf(g, id);
        if (!of || !a.move || !tr || id === g.player.id || isAbsent(g, id) || c.dead.has(id) || !near(tr.pos)) continue;
        const frame = Math.min(def.frames, shownFrame(a, alpha));
        let blow = blows.get(id);
        if (!blow || blow.move !== a.move || frame < blow.frame - 2) blows.set(id, (blow = { move: a.move, frame, limbs: new Map(), owed: new Map(), done: new Set(), x: tr.pos.x, z: tr.pos.z, time }));
        blow.frame = frame;
        show(id, def, of.track, blow, frame, time, alpha);
      }
    },
  };
}
