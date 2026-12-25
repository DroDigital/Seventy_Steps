/**
 * What a horror does that is no blow of its limbs, drawn from its own body and in its own matters (docs/FX_FIDELITY.md, "Every horror";
 * render only; data/horrorFx.ts): what it draws in to the hand, the mouth or the eyes that will loose it; the end of a beam; marked ground
 * that seethes and bursts; the front that runs out from a heel; a vortex; a door it goes by; what it calls up; a look. In place of
 * render/attackFx.ts, which made each of them a star of light and a spray of round specks, and still does for a horror drawn as its picture
 * (render/fromBody.ts). A shot is render/shotFx.ts', a blow and a voice render/bodyFx.ts'.
 */

import type { V3 } from '../core/geom';
import type { Entity } from '../core/ecs';
import { CAST } from '../data/fxMatter';
import type { Matter } from '../data/matterKinds';
import type { MarkLook, MoveDef } from '../data/moves';
import { moveDef } from '../systems/actions';
import { isAbsent, type Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { beamLine, blowOrigin } from '../systems/strikes';
import { attackLook, beamLook } from './attackLook';
import { flashLight } from './flashLights';
import { fromBody } from './fromBody';
import { gazeAt, landsOf, type PointOf } from './gazes';
import { groundTone, matterTone, plainTone, rand, spanOf, stuffOf, surfaceAt, waterTone, type MatterForms, type MatterTone, type Stuff } from './matterForms';
import { CLOUDS, FALLEN, matterLook } from './matterLook';
import type { BodyPoints } from './models/bodyPoints';
import type { Particles } from './particles';
import { petrifies } from './stoneGaze';
import { GATHER, releaseFrame } from './windup';

export interface CastFx {
  update(alpha: number, time: number): void;
}

const FAR = 90; // metres beyond which none of it is drawn
const tau = Math.PI * 2;
const MARKS_WHOLE = 5; // marks of one caster's at once, past which each is drawn thinner
/** What ground with a look of its own is made of, whoever strikes it (render/matterLook.ts has its colours). */
const MARKED: Readonly<Record<MarkLook, readonly Matter[] | null>> = {
  tentacle: null, arms: null, // (the horror's own)
  rift: ['shadow', 'star'], star: ['star', 'dust'], flame: ['flame'], bolt: ['star', 'dust'],
  rubble: ['dust'], stone: ['dust'], pedestal: ['dust'], cats: ['dust'], javelin: ['dust'],
};

/** What a cloud breaks out in, by its kind (render/matterFx.ts keeps its billows). */
const CLOUDED = { toxic: ['venom', 'spore'], dream: ['shadow', 'star'], miasma: ['ash', 'spore'], mist: ['spore'] } as const satisfies Record<keyof typeof CLOUDS, readonly Matter[]>;
const DROPS = { from: 26, high: 5.2, down: 9 } as const; // what falls on its mark: frames before it is there, metres up, m/s

export function createCastFx(g: Game, fx: Particles, points: BodyPoints, forms: MatterForms, eyes: PointOf = () => undefined): CastFx {
  const c = g.ecs.c;
  const own = (id: Entity): boolean => !!fromBody(g, id);
  const whoIs = (id: Entity): string | undefined => creatureOf(g, id)?.id;
  const stuffFor = (id: Entity): Stuff => stuffOf(whoIs(id), attackLook(g, id));
  let clock = 0; // the render second
  const now = (): number => clock;
  const near = (p: V3, range = FAR): boolean => {
    const me = c.transform.get(g.player.id)?.pos;
    return !me || Math.hypot(p.x - me.x, p.z - me.z) < range;
  };
  const bodyAt = (id: Entity, k = 0.8): V3 | undefined => {
    const p = c.transform.get(id)?.pos;
    return p && { x: p.x, y: p.y + (c.body.get(id)?.aimHeight ?? 1.2) * k, z: p.z };
  };
  /** Where what `id` looses in `move` leaves it. */
  const hand = (id: Entity, move: string | null | undefined): V3 | undefined => (move ? points.source(id, move) : undefined) ?? bodyAt(id, 0.85);
  /** What a beam of its throws where it ends: light, unless it is made of something that burns or shines already, and what it strikes. */
  function beamStuff(id: Entity): Stuff {
    const look = beamLook(g, id);
    const lit = stuffFor(id).tones.filter((t) => t.glow >= 0.25 && t.of !== 'sound');
    return { look, tones: [matterTone(lit[0]?.of ?? 'star', look.line)] };
  }
  /** ...and what ground that it marked bursts in. */
  function markStuff(id: Entity, kind: MarkLook | undefined): Stuff {
    const of = kind && MARKED[kind];
    if (!of) return stuffFor(id);
    const look = matterLook(attackLook(g, id), kind);
    return { look, tones: of.map((m) => (m === 'dust' ? plainTone(m, look.ring, look.core) : matterTone(m, look.line))) };
  }
  /** Where a beam ends: it breaks there. */
  function beamEnds(id: Entity, from: V3, to: V3, loud: number, time: number): void {
    const len = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) || 1;
    const low = to.y - surfaceAt(g, to.x, to.z).y < 1;
    forms.splash(to, { x: (to.x - from.x) / len, y: (to.y - from.y) / len, z: (to.z - from.z) / len }, CAST.beam.size, beamStuff(id), low ? 'ground' : 'wall', loud, time);
  }

  g.events.on('Shot', ({ shooter, from, to }) => {
    if (!own(shooter) || !near(from)) return;
    const stuff = beamStuff(shooter);
    const at = hand(shooter, c.actor.get(shooter)?.move) ?? from;
    const len = Math.hypot(to.x - at.x, to.y - at.y, to.z - at.z) || 1;
    const way = { x: (to.x - at.x) / len, y: (to.y - at.y) / len, z: (to.z - at.z) / len };
    for (let i = 0; i < 7; i++) forms.drop(at, { x: way.x * rand(2, 9) + rand(-1.5, 1.5), y: way.y * rand(2, 9) + rand(-0.8, 1.6), z: way.z * rand(2, 9) + rand(-1.5, 1.5) }, forms.bitOf(stuff.tones[0], 3), stuff.tones[0]);
    beamEnds(shooter, from, to, 1, now());
    flashLight(at, stuff.look.line, 0.7, 5, 0.16);
  });
  const crowd = (by: Entity): number => { // a court's worth of marks bursting one after another is drawn thinner, each (round 107)
    let n = 1;
    for (const mk of c.mark.values()) if (mk.owner === by) n++;
    return Math.max(0.4, Math.min(1, MARKS_WHOLE / n));
  };
  g.events.on('Erupted', ({ at, radius, by, look: kind }) => {
    if (!own(by) || !near(at)) return;
    const stuff = markStuff(by, kind);
    forms.burst(at, radius, stuff, crowd(by), now(), !(kind && FALLEN[kind]));
    forms.leave(at, radius * 0.9, { ...stuff, tones: stuff.tones.filter((t) => t.of !== 'dust' && t.of !== 'sound').slice(0, 1) });
  });
  g.events.on('Clouded', ({ at, by, kind, look: as }) => { // a bank of it breaks out where it was let go
    if (!own(by) || !near(at)) return;
    const { billow, mote } = CLOUDS[as ?? kind];
    const look = { ...attackLook(g, by), line: mote };
    forms.burst(at, 2.6, { look, tones: CLOUDED[as ?? kind].map((m) => plainTone(m, billow[1], m === 'star' || m === 'spore' ? mote : billow[0])) }, 0.7, now(), kind === 'dream');
  });
  g.events.on('Quaked', ({ at, by, lane }) => {
    if (!own(by) || lane || !near(at)) return;
    const r = (c.body.get(by)?.radius ?? 1) + 0.8;
    forms.ring(at.x, at.z, r * 0.4, r * 1.7, points.height(by) ?? 3, 1, stuffFor(by), now());
  });
  g.events.on('Teleported', ({ entity, from, to }) => { // the place it leaves closes on where it stood, and it is there, elsewhere, all at once
    if (!own(entity)) return;
    const stuff = stuffFor(entity);
    const span = spanOf(points.height(entity) ?? 2);
    const r = (c.body.get(entity)?.radius ?? 0.6) + 0.4;
    const tone = stuff.tones[0];
    const foot = (p: V3): V3 => ({ x: p.x, y: surfaceAt(g, p.x, p.z).y + 0.02, z: p.z });
    if (near(from)) {
      forms.stand(tone, { at: foot(from), from: r * 1.7, to: (r * 0.25) / tone.spec.wall.out, up: span * 0.85, life: 0.42 / tone.spec.wall.life, lean: -0.1, fingers: 0.8 });
      forms.lie(stuff.tones[stuff.tones.length - 1], { at: foot(from), from: r * 3.2, to: r * 0.4, up: r, life: 0.5, even: true });
      for (let i = 0; i < 14; i++) forms.gather({ x: from.x, y: from.y + span * rand(0.2, 0.8), z: from.z }, r * 2.4, 0, stuff);
    }
    if (!near(to)) return;
    const at = foot(to);
    forms.stand(tone, { at, from: r * 0.4, to: r * 1.5, up: span * 0.8, life: 0.6, lean: 0.3 });
    forms.lie(tone, { at, from: r, to: r * 3.4, up: r * 1.2, life: 0.9 });
    for (let i = 0; i < 18; i++) {
      const a = rand(0, tau);
      const t = stuff.tones[i % stuff.tones.length];
      forms.drop({ x: at.x + Math.sin(a) * r * 0.6, y: at.y + rand(0.1, 0.7) * span, z: at.z + Math.cos(a) * r * 0.6 }, { x: Math.sin(a) * rand(1, 5), y: rand(0, 3), z: Math.cos(a) * rand(1, 5) }, forms.bitOf(t, span), t);
    }
    flashLight({ x: at.x, y: at.y + span * 0.5, z: at.z }, stuff.look.mind, 0.9, span * 1.6, 0.25);
  });
  g.events.on('Summoned', ({ entity, by }) => {
    const p = c.transform.get(entity)?.pos;
    if (!p || !own(by) || !near(p)) return;
    const r = (c.body.get(entity)?.radius ?? 0.6) + 0.5;
    forms.burst(p, r * 1.2, stuffFor(by), 0.7, now());
  });
  g.events.on('Darkened', ({ by }) => { // darkness poured from the caller, over the whole of the place
    const p = bodyAt(by);
    if (!p || !own(by)) return;
    const { look } = stuffFor(by);
    const dark = matterTone('shadow', look.mind);
    const span = spanOf(points.height(by) ?? 2);
    const at = { x: p.x, y: surfaceAt(g, p.x, p.z).y + 0.02, z: p.z };
    for (let i = 0; i < 3; i++) forms.stand(dark, { at, from: span * (0.2 + 0.25 * i), to: span * (1 + 1.1 * i), up: span * (0.9 - 0.18 * i), life: 1.1 + 0.35 * i, after: 0.1 * i });
    forms.lie(dark, { at, from: span * 0.4, to: span * 4.2, up: span * 1.6, life: 1.7 });
    for (let i = 0; i < 26; i++) {
      const [a, s] = [rand(0, tau), rand(2, 6)];
      fx.spawn({ x: p.x, y: p.y + rand(-0.5, 1), z: p.z, vx: Math.cos(a) * s, vy: rand(-0.5, 1.5), vz: Math.sin(a) * s, life: rand(1, 1.8), size: rand(0.9, 1.8), grow: 2.2, color: dark.body, colorEnd: [0, 0, 0], shape: 'puff', thick: Math.random(), alpha: 0.8, drag: 1.4, hold: 0.3 });
    }
  });
  g.events.on('GazeBurst', ({ by }) => { // the look comes home
    const to = bodyAt(g.player.id);
    const from = eyes(by) ?? bodyAt(by, 0.95);
    if (!to || !own(by) || petrifies(g, by)) return; // (a petrifying one breaks on them as stone: render/stoneGaze.ts)
    const { look } = stuffFor(by);
    const seen = matterTone('gaze', look.mind);
    const at = { x: to.x, y: surfaceAt(g, to.x, to.z).y + 0.05, z: to.z };
    forms.stand(seen, { at, from: 1.5, to: 0.75, up: 1.7, life: 0.75, lean: -0.1 });
    forms.lie(seen, { at, from: 0.6, to: 2.2, up: 1.6, life: 0.9 });
    flashLight(to, look.mind, 0.9, 5, 0.25);
    if (from) for (let i = 0; i < 12; i++) { // the look itself, crossing the room
      const k = (i + rand(0, 1)) / 12;
      fx.spawn({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, z: from.z + (to.z - from.z) * k, vx: (to.x - from.x) * 2, vy: (to.y - from.y) * 2, vz: (to.z - from.z) * 2, life: 0.22, size: 0.1, color: look.mind, colorEnd: look.core, glow: true, shape: 'streak', stretch: 0.05, hold: 0.4 });
    }
  });

  /** A look while it builds: it streams from the eye to the investigator's head, thicker as the mind gives. */
  function gazing(id: Entity): void {
    const eye = eyes(id) ?? bodyAt(id, 0.95);
    const head = bodyAt(g.player.id, 1);
    const k = g.reality.gaze;
    if (!eye || !head || k <= 0 || petrifies(g, id)) return; // (a petrifying look is a light of its own: render/stoneGaze.ts)
    const look = attackLook(g, id);
    const [dx, dy, dz] = [head.x - eye.x, head.y - eye.y, head.z - eye.z];
    const len = Math.hypot(dx, dy, dz) || 1;
    for (let i = 0; i < 1 + Math.round(k * 4); i++) {
      const t = Math.random();
      const off = 0.05 + 0.35 * (1 - k) * t; // (it closes on its mark)
      fx.spawn({ x: eye.x + dx * t + rand(-off, off), y: eye.y + dy * t + rand(-off, off), z: eye.z + dz * t + rand(-off, off), vx: (dx / len) * 16, vy: (dy / len) * 16, vz: (dz / len) * 16, life: 0.2, size: 0.06 + 0.1 * k, color: look.mind, colorEnd: look.core, glow: true, shape: 'streak', stretch: 0.08, hold: 0.3 });
    }
    flashLight(head, look.mind, 0.6 * k, 3, 0.08, id);
  }

  let tick = 0;
  const beat = new Map<Entity, number>(); // when each front, vortex and beam's end last threw something
  const due = (id: Entity, every: number, time: number): boolean => {
    if (time - (beat.get(id) ?? -1) < every) return false;
    beat.set(id, time);
    return true;
  };

  /** A mark on the ground, waiting: what lies in it is lifted, the more the nearer it is to bursting. */
  function seethes(owner: Entity, at: V3, radius: number, k: number, kind: MarkLook | undefined, thin: number): void {
    const S = CAST.seethe;
    const { tones } = markStuff(owner, kind);
    const { y, wet } = surfaceAt(g, at.x, at.z);
    const place = wet ? waterTone(attackLook(g, owner)) : groundTone(g, at.x, y, at.z).tone;
    for (let n = (S.least + (S.most - S.least) * k * k) * Math.min(1.5, 0.5 + radius * 0.3) * thin; n > Math.random(); n--) {
      const tone: MatterTone = Math.random() < 0.45 ? place : tones[Math.floor(Math.random() * tones.length)];
      const [a, d] = [rand(0, tau), Math.sqrt(Math.random()) * radius];
      const [x, z] = [at.x + Math.sin(a) * d, at.z + Math.cos(a) * d];
      forms.drop({ x, y: Math.max(at.y, y) + 0.06, z }, { x: rand(-0.3, 0.3), y: rand(...S.up) * (0.6 + k), z: rand(-0.3, 0.3) }, forms.bitOf(tone, 2.6) * (0.7 + 0.5 * k), tone);
    }
  }

  /** What falls on a mark is let go over it: lumps of it, and they lie there. */
  const falling = new Set<Entity>();
  function comesDown(e: Entity, at: V3, radius: number, owner: Entity, kind: MarkLook): void {
    falling.add(e);
    const [tone] = markStuff(owner, kind).tones;
    const [least, most] = FALLEN[kind]!;
    for (let i = 0; i < 7 + radius * 5; i++) {
      const [a, r] = [rand(0, tau), Math.sqrt(Math.random()) * radius * 0.8];
      forms.drop({ x: at.x + Math.sin(a) * r, y: at.y + DROPS.high * rand(0.85, 1.35), z: at.z + Math.cos(a) * r }, { x: rand(-0.4, 0.4), y: -DROPS.down * rand(0.8, 1.1), z: rand(-0.4, 0.4) }, rand(least, most) * 0.8, tone, at.y);
    }
  }

  /** What a caster does in the blow it is in, this frame. */
  function casting(id: Entity, move: string, def: MoveDef, frame: number, time: number): void {
    const stuff = stuffFor(id);
    const height = points.height(id) ?? 2;
    const rel = releaseFrame(def);
    if (rel !== undefined && frame < rel && frame >= rel - GATHER && tick % 2 === 0 && !(def.effect?.kind === 'gaze' && petrifies(g, id))) {
      const G = CAST.gather;
      const look = def.sweep && gazeAt(g, id, eyes); // (a look's light gathers at the eyes it leaves by, no wider than the face)
      const at = look || (def.effect?.kind === 'gaze' && eyes(id)) || hand(id, move);
      if (at) forms.gather(at, look ? 0.5 : Math.min(G.range[1], Math.max(G.range[0], height * G.per)), 1 - (rel - frame) / GATHER, def.shot || def.sweep ? beamStuff(id) : stuff, id);
    }
    const ef = def.effect;
    if (ef?.kind === 'gaze' && frame >= ef.window[0] && frame < ef.window[1]) gazing(id);
    const pl = def.pull;
    if (pl && frame >= pl.window[0] - 20 && frame < pl.window[1]) { // the ground and the air drawn in to it
      const P = CAST.pull;
      const p = blowOrigin(g, id, pl.heart);
      const { y, wet } = surfaceAt(g, p.x, p.z);
      const place = wet ? waterTone(stuff.look) : groundTone(g, p.x, y, p.z).tone;
      if (due(id, P.every, time)) {
        const from = pl.range * rand(0.75, 1);
        const on = { yaw: rand(0, tau), arc: rand(...P.arc) };
        forms.lie(place, { ...on, at: { x: p.x, y, z: p.z }, from: from / (place.spec.flat?.out ?? 1), to: 0.6, up: 1.4 + pl.range * 0.08, life: P.life, even: true });
        forms.lie(stuff.tones[0], { ...on, yaw: on.yaw + 0.7, at: { x: p.x, y: y + 0.03, z: p.z }, from: from * 0.8, to: 0.4, up: 0.9 + pl.range * 0.05, life: P.life, even: true });
      }
      for (let i = 0; i < P.bits; i++) {
        const tone = i === 0 ? place : stuff.tones[i % stuff.tones.length];
        const [a, r] = [rand(0, tau), pl.range * rand(0.35, 1)];
        const v = 1.5 + r * 1.25;
        const [s, co] = [Math.sin(a), Math.cos(a)];
        fx.spawn({ x: p.x + s * r, y: y + rand(0.1, 1.8), z: p.z + co * r, vx: -s * v + co * 3.4, vz: -co * v - s * 3.4, vy: rand(-0.2, 0.8), life: 0.65, size: forms.bitOf(tone, 3), grow: 0.6, color: tone.of === 'shadow' ? tone.body : tone.foam, colorEnd: tone.body, glow: tone.glow >= 0.3, shape: 'streak', stretch: 0.05, hold: 0.4 });
      }
    }
    const sw = def.sweep;
    if (sw && frame >= sw.window[0] && frame < sw.window[1]) {
      const ends = due(id, CAST.beam.every, time);
      for (let arm = 0; arm < (sw.arms ?? 1); arm++) {
        const { to, from } = beamLine(g, id, sw, frame, arm);
        const tone = beamStuff(id).tones[0];
        forms.drop({ x: to.x, y: to.y + 0.1, z: to.z }, { x: rand(-3, 3), y: rand(1.5, 5), z: rand(-3, 3) }, forms.bitOf(tone, 3), tone);
        if (ends) beamEnds(id, from, to, 0.45, time);
        if (arm === 0 && !landsOf(g, id)) flashLight(from, beamLook(g, id).line, 0.5, 3 + sw.width * 2, 0.08, id);
      }
    }
  }

  return {
    update(alpha, time) {
      clock = time;
      tick++;
      const marks = new Map<Entity, number>();
      for (const mk of c.mark.values()) marks.set(mk.owner, (marks.get(mk.owner) ?? 0) + 1);
      for (const e of falling) if (!c.mark.has(e)) falling.delete(e);
      for (const [e, mk] of c.mark) {
        const p = c.transform.get(e)?.pos;
        if (p && own(mk.owner) && near(p) && mk.look && FALLEN[mk.look] && mk.delay <= DROPS.from && !falling.has(e)) comesDown(e, p, mk.radius, mk.owner, mk.look);
        if (p && own(mk.owner) && near(p)) seethes(mk.owner, p, mk.radius, 1 - mk.delay / mk.total, mk.look, Math.min(1, MARKS_WHOLE / marks.get(mk.owner)!));
      }
      for (const [e, w] of c.wave) { // a front of it running out, thrown up anew all the way, each wall going on as fast as the front does
        const p = c.transform.get(e)?.pos;
        const V = CAST.wave;
        if (!p || w.lane || !own(w.owner) || !due(e, V.every, time)) continue;
        const { y, wet } = surfaceAt(g, p.x, p.z);
        const stuff = stuffFor(w.owner);
        const r = w.r + w.speed * alpha;
        const to = Math.min(w.reach, r + w.speed * 60 * V.ahead);
        const place = wet ? waterTone(stuff.look) : groundTone(g, p.x, y, p.z).tone;
        const up = V.up[0] + w.width * V.up[1];
        const back = Math.max(0.1, r - w.width);
        forms.front(place, { x: p.x, y, z: p.z }, back, Math.max(0.2, to - w.width * 0.5), up, V.ahead);
        const mine = stuff.tones.find((t) => t.of !== place.of);
        if (mine) forms.front(mine, { x: p.x, y, z: p.z }, r, to, up * 0.8, V.ahead * 0.9);
      }
      if (beat.size > 64) for (const id of beat.keys()) if (!c.wave.has(id) && !c.actor.has(id)) beat.delete(id);
      for (const [id, a] of c.actor) {
        const def = moveDef(a);
        if (!def || !a.move || !own(id) || isAbsent(g, id) || c.dead.has(id)) continue;
        const p = c.transform.get(id)?.pos;
        if (p && near(p)) casting(id, a.move, def, a.frame + alpha, time);
      }
    },
  };
}
