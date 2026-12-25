/**
 * A shot as it is loosed, as it flies and as it lands (docs/FX_FIDELITY.md, "The projectiles"; render only). Every bolt left in a star of
 * light, trailed discs and landed in a star and a spray of round specks, whatever it was. Now each does what a thing made as it is does
 * (data/shotTuning.ts `SHOT_MATTER`): water streams off a gout of the sea and it breaks in a crown; stone sheds dust and goes to pieces;
 * a page leaves its writing on the air. It leaves by the hand or the mouth that looses it (models/bodyPoints.ts). A horror's is loud and lights
 * what it crosses; an ordinary enemy's is the same matter, small and short. The thing itself is render/boltViews.ts'.
 */

import type { Camera } from 'three';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { FX } from '../data/fxReworked';
import { FLASH_LIGHTS } from '../data/fxTuning';
import { MATTER_SPECS, type Matter } from '../data/matterKinds';
import type { ShotForm } from '../data/shotForms';
import { SHOT_FX, SHOT_MATTER, type ShotMatter } from '../data/shotTuning';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { attackLook, isQuiet, isThemed, rgbOf } from './attackLook';
import type { BodyTrails } from './bodyTrails';
import { flashLight } from './flashLights';
import { glow, whiteOf } from './fxKit';
import { matterTone, plainTone, rand, type MatterForms, type MatterTone, type Stuff } from './matterForms';
import type { BodyPoints } from './models/bodyPoints';
import type { Rgb } from './palette';
import { shotLook } from './shotLook';

export interface ShotFx {
  update(alpha: number, time: number, eye: V3): void;
}

/** A bolt in the air: what it is, whose, the share of a piece it has yet to let go of, and the metres it has flown. */
interface Shot { form: ShotForm; stuff: Stuff; loud: boolean; owed: number; flown: number; at?: V3 }

const GATHERS: ReadonlySet<Matter> = new Set(['water', 'venom', 'ichor', 'star', 'frost', 'glyph']); // whose wake draws in to a thread as it goes: every other's opens
const FAR = 90; // metres beyond which none of it is drawn

const tones = new Map<string, readonly MatterTone[]>();
/** The matters of a shot of `form`, in the light `line` where they have no colours of their own. */
export function shotTones(form: ShotForm, line: Rgb): readonly MatterTone[] {
  const key = `${form}:${line.join()}`;
  let t = tones.get(key);
  if (!t) {
    const s: ShotMatter = SHOT_MATTER[form];
    const one = (of: Matter, hue: ShotMatter['hue'], chip: ShotMatter['chip']): MatterTone => {
      const tone = hue ? plainTone(of, rgbOf(hue[0]), rgbOf(hue[1])) : matterTone(of, line);
      return chip ? { ...tone, spec: { ...tone.spec, bits: { ...MATTER_SPECS[of].bits, chip, mote: undefined } } } : tone;
    };
    tones.set(key, (t = s.of.map((of, i) => one(of, i ? s.hue2 : s.hue, i ? s.chip2 : s.chip))));
  }
  return t;
}

export function createShotFx(g: Game, trails: BodyTrails, forms: MatterForms, points: BodyPoints): ShotFx {
  const c = g.ecs.c;
  const shots = new Map<Entity, Shot>();
  let clock = 0; // the render second
  let left = { owner: -1, frame: -1, n: 0 }; // a volley's bolts leave together, and the first makes the most of it

  const near = (p: V3): boolean => {
    const me = c.transform.get(g.player.id)?.pos;
    return !me || Math.hypot(p.x - me.x, p.z - me.z) < FAR;
  };
  /** The Alert's gun and the investigator's flasks have effects of their own (boats/alertFx.ts, flasks.ts). */
  const ours = (owner: Entity, fire: boolean): boolean => !FX.old && !fire && owner !== g.player.id;

  function shotOf(owner: Entity, lob: boolean, conjured: boolean, nth: number): Shot {
    const who = creatureOf(g, owner)?.id;
    const look = attackLook(g, owner);
    const of = shotLook(who, lob, c.actor.get(owner)?.move ?? null, nth);
    const line = conjured ? look.mind : of.color;
    return { form: of.form, stuff: { look: { ...look, line }, tones: shotTones(of.form, line) }, loud: isThemed(who) && !isQuiet(g, owner), owed: 0, flown: 0 };
  }

  g.events.on('BoltLoosed', ({ bolt, owner, at, vel, fire, conjured }) => {
    if (!ours(owner, fire)) return;
    const b = bolt === undefined ? undefined : c.bolt.get(bolt);
    const shot = shotOf(owner, !!b?.lob, conjured, bolt ?? 0);
    if (bolt !== undefined) shots.set(bolt, shot);
    if (!near(at)) return;
    left = left.owner === owner && left.frame === g.frame ? { ...left, n: left.n + 1 } : { owner, frame: g.frame, n: 0 };
    const L = shot.loud ? SHOT_FX.loud : SHOT_FX.quiet;
    const move = c.actor.get(owner)?.move;
    const hand = (left.n === 0 && move && points.source(owner, move)) || at;
    const speed = Math.hypot(vel.x, vel.y, vel.z) || 1;
    const [dx, dy, dz] = [vel.x / speed, vel.y / speed, vel.z / speed];
    const radius = b?.radius ?? 0.3;
    for (let i = Math.max(1, Math.round(L.leaves / (1 + left.n))); i > 0; i--) { // what comes away with it
      const tone = shot.stuff.tones[i % 3 === 2 ? shot.stuff.tones.length - 1 : 0];
      const v = speed * rand(0.12, 0.5);
      forms.drop(hand, { x: dx * v + rand(-1.4, 1.4), y: dy * v + rand(-0.3, 1.9), z: dz * v + rand(-1.4, 1.4) }, forms.bitOf(tone, 1.9 + radius * 2), tone);
    }
    if (!shot.loud || left.n) return;
    forms.stand(shot.stuff.tones[0], { at: { ...hand, y: hand.y - 0.18 }, from: 0.06, to: 0.5 + radius * 0.6, up: 0.4 + radius * 0.5, life: 0.34, lean: 1.5 });
    if (c.combatant.get(owner)?.faction !== 'player') flashLight(hand, whiteOf(shot.stuff.look.line), 0.6, 4.5, 0.14);
  });

  g.events.on('BoltLanded', ({ bolt, owner, faction, at, vel, on, radius, lob, fire, conjured }) => {
    if (!ours(owner, fire)) return;
    const shot = (bolt !== undefined && shots.get(bolt)) || shotOf(owner, lob, conjured, bolt ?? 0);
    if (bolt !== undefined && !(c.bolt.has(bolt) && on === 'wall')) shots.delete(bolt); // (one that glances flies on)
    if (!near(at)) return;
    const { stuff, loud } = shot;
    const L = loud ? SHOT_FX.loud : SHOT_FX.quiet;
    if (on === 'spent') { // it comes apart in the air
      for (let i = 0; i < L.leaves; i++) forms.drop(at, { x: vel.x * 0.2 + rand(-1, 1), y: rand(-0.5, 1), z: vel.z * 0.2 + rand(-1, 1) }, forms.bitOf(stuff.tones[0], 2), stuff.tones[0]);
      return;
    }
    const size = conjured ? radius * 0.6 : radius;
    forms.splash(at, vel, size, stuff, on, L.lands, clock);
    if (!loud) {
      if (faction === 'enemy') glow(at, size * 1.2, stuff.look, 0.3); // (round 87: a foe's shot lights what it lands on, a little)
      return;
    }
    if (faction === 'enemy') flashLight({ x: at.x, y: at.y + 0.4, z: at.z }, whiteOf(stuff.look.line), Math.min(FLASH_LIGHTS.burst.most, FLASH_LIGHTS.burst.strength + size), 4 + size * 5, 0.2);
    if (on === 'ground') forms.leave(at, 0.5 + size * 1.5, { ...stuff, tones: stuff.tones.slice(0, 1) }, 3);
  });

  return {
    update(alpha, time, eye) {
      clock = time;
      for (const id of shots.keys()) if (!c.bolt.has(id)) shots.delete(id);
      if (FX.old) return;
      const keep = Math.min(1, SHOT_FX.many / Math.max(1, c.bolt.size));
      for (const [id, b] of c.bolt) {
        if (b.owner === g.player.id || (b.pool?.fire && b.faction === 'player')) continue;
        const tr = c.transform.get(id);
        if (!tr) continue;
        const at = { x: tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, y: tr.prev.y + (tr.pos.y - tr.prev.y) * alpha, z: tr.prev.z + (tr.pos.z - tr.prev.z) * alpha };
        if (!near(at)) continue;
        let shot = shots.get(id);
        if (!shot) shots.set(id, (shot = shotOf(b.owner, b.lob, b.conjured, id))); // (one that was in the air already)
        const L = shot.loud ? SHOT_FX.loud : SHOT_FX.quiet;
        const of = SHOT_MATTER[shot.form];
        const speed = Math.hypot(b.vel.x, b.vel.y, b.vel.z);
        const tone = shot.stuff.tones[0];
        if (speed > 0.5) { // its wake lies across its way, its face to the eye
          const way = { x: b.vel.x / speed, y: b.vel.y / speed, z: b.vel.z / speed };
          const to = { x: eye.x - at.x, y: eye.y - at.y, z: eye.z - at.z };
          const side = { x: way.y * to.z - way.z * to.y, y: way.z * to.x - way.x * to.z, z: way.x * to.y - way.y * to.x };
          const l = Math.hypot(side.x, side.y, side.z);
          const w = b.radius * of.wide * L.wide * Math.sqrt(Math.min(1, shot.flown / (0.7 + b.radius * 3))); // (from a point where it was loosed)
          if (l > 0.05) {
            const [sx, sy, sz] = [side.x / l, side.y / l, side.z / l];
            const back = b.radius * 0.35; // (it begins behind the middle of the thing)
            const k = tone.spec.track.carry;
            const spreads = (GATHERS.has(tone.of) ? -0.8 : 0.55) * (w / (of.life * L.life)); // m/s it widens at, either way, or draws in to a thread
            const goes = (s: number): V3 => ({ x: b.vel.x * k * 0.5 + sx * spreads * s, y: b.vel.y * k * 0.5 + sy * spreads * s, z: b.vel.z * k * 0.5 + sz * spreads * s });
            const on = (s: number): V3 => ({ x: at.x - way.x * back + sx * w * s, y: at.y - way.y * back + sy * w * s, z: at.z - way.z * back + sz * w * s });
            trails.lay(`shot:${id}`, { tip: on(1), base: on(-1), tipGoes: goes(1), baseGoes: goes(-1), tipFalls: tone.spec.track.falls * 0.35, baseFalls: tone.spec.track.falls * 0.35, life: of.life * L.life, whole: shot.loud ? 1 : 0.8, floor: at.y - 60 }, { ...tone, wake: true, near: true }, SHOT_FX.step, 1.5, time);
          }
        }
        const last = shot.at;
        shot.at = at;
        const gone = last ? Math.hypot(at.x - last.x, at.y - last.y, at.z - last.z) : 0;
        shot.flown += gone;
        for (shot.owed += (L.shed * keep * gone) / Math.max(speed, 1); shot.owed >= 1; shot.owed--) {
          const bit = shot.stuff.tones[Math.random() < 0.3 ? shot.stuff.tones.length - 1 : 0];
          forms.drop({ x: at.x + rand(-0.5, 0.5) * b.radius, y: at.y + rand(-0.5, 0.5) * b.radius, z: at.z + rand(-0.5, 0.5) * b.radius }, { x: b.vel.x * 0.25 + rand(-0.7, 0.7), y: b.vel.y * 0.25 + rand(-0.3, 0.8), z: b.vel.z * 0.25 + rand(-0.7, 0.7) }, forms.bitOf(bit, 1.5 + b.radius * 2), bit);
        }
        if (b.faction === 'enemy' && Math.max(...shot.stuff.tones.map((t) => t.glow)) >= SHOT_FX.light) { // (round 83: a foe's bolt of light or fire lights the ground it crosses)
          const B = FLASH_LIGHTS.bolt;
          flashLight(at, whiteOf(shot.stuff.look.line), Math.min(B.most, B.strength + b.radius * B.per) * (shot.loud ? 1 : 0.6), Math.min(B.rangeMost, B.range + b.radius * B.rangePer), B.seconds, id);
        }
      }
    },
  };
}

/** The eye the wakes are turned to. */
export const eyeOf = (camera: Camera): V3 => ({ x: camera.position.x, y: camera.position.y, z: camera.position.z });
