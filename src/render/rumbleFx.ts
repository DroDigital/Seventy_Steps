/**
 * The game felt in the hands (2026-11-03): the controller's rumble for what the eye and ear already
 * have. A blow of the investigator's lands as a buzz that thickens with its weight (the same weight the
 * impact's sound and sparks take: audio/impact.ts); a wound taken thuds by its share of their health; a
 * parry rings sharp, a wound by its place on them falls to the grip on that side, a guard thumps, a guard broken shakes; the revolver kicks; the ground struck near
 * rolls by its distance; a mount's wheel over a log thuds; a horror's roar, its phases and its fall are long rolls; near death the heart
 * (feel.ts) beats in the palms, and under what stirs in the night sky (claimScene.ts). Felt only while a pad is the device in hand and at the Vibration setting
 * (Settings › Accessibility); the recipes are `RUMBLE` (data/rumble.ts). No Three.js: the events only.
 */

import { deviceInUse } from '../core/device';
import { createRumbler, type Rumbler } from '../core/rumble';
import type { V3 } from '../core/geom';
import { RUMBLE, type PulseSpec } from '../data/rumble';
import { HURT, IMPACT, SIM } from '../data/tuning';
import type { Game, GameEvents } from '../systems/components';
import { blowWeight, landedBlow, LANDS } from './audio/impact';
import { HEART } from './feel';
import { landReader } from './models/modelMarks';
import { STRUCK_MATE, struckHimReader, type StruckHim } from './struckHim';

export interface RumbleFx {
  /** Mixes and sends this frame's rumble; `gain` is the Vibration setting, `held` stops it (a pause, a menu, the title); `heart`: how hard his heart beats under the thing in the night sky, 0..1 (claimScene.ts). */
  update(gain: number, held: boolean, heart?: number): void;
  readonly rumbler: Rumbler;
  /** Lets go of every event it listens to and stops the motors (a companion sent home: ui/coopSession.ts). */
  dispose(): void;
}

/** `a` and `b` mixed `k` of the way (0..1). */
export const between = (a: PulseSpec, b: PulseSpec, k: number): PulseSpec => {
  const m = (x: number, y: number): number => x + (y - x) * Math.max(0, Math.min(1, k));
  return { strong: m(a.strong, b.strong), weak: m(a.weak, b.weak), ms: m(a.ms, b.ms) };
};

/** How much of the ground's roll reaches someone `d` metres from where it is struck. */
export const groundShare = (d: number): number => (d <= RUMBLE.near ? 1 : d >= RUMBLE.far ? 0 : 1 - (d - RUMBLE.near) / (RUMBLE.far - RUMBLE.near));

/** `own`: false for a companion's controller (local co-op, ui/coopSession.ts): it feels its own body's blows and wounds, not the host's heart, and always (its hand is on a pad). */
export function createRumbleFx(g: Game, now: () => number = () => performance.now(), rumbler: Rumbler = createRumbler(), who?: () => number): RumbleFx {
  const me = who ?? ((): number => g.coop?.host.id ?? g.player.id);
  const offs: (() => void)[] = [];
  const events = { on: <K extends keyof GameEvents>(type: K, handler: (e: GameEvents[K]) => void): void => void offs.push(g.events.on(type, handler)) };
  const felt = (): boolean => !!who || deviceInUse() === 'pad';
  const add = (spec: PulseSpec, scale = 1, delay = 0): void => void (felt() && rumbler.add(spec, now(), scale, delay));
  const ground = (at: V3, scale = 1): void => {
    const p = g.ecs.c.transform.get(me())?.pos;
    if (p) add(RUMBLE.ground, scale * groundShare(Math.hypot(at.x - p.x, at.z - p.z)));
  };

  events.on('Hit', (e) => {
    if (e.attacker === me() && !e.lingering) {
      const l = landedBlow(g, e);
      if (l && LANDS.includes(l.outcome)) add(between(RUMBLE.land[0], RUMBLE.land[1], (blowWeight(l) - 0.5) / (IMPACT.weight.most - 0.5)));
      else if (e.outcome === 'blocked' || e.outcome === 'parried') add(RUMBLE.guarded);
      return;
    }
    if (e.target !== me()) return;
    if (e.outcome === 'parried') return add(RUMBLE.parry);
    if (e.outcome === 'dodged') return add(RUMBLE.dodged);
    if (e.outcome === 'guardBreak') return add(RUMBLE.guardBreak);
    if (e.outcome === 'blocked') return add(RUMBLE.block);
    if (e.damage <= 0) return;
    if (e.lingering) return add(RUMBLE.lingering);
    const max = g.ecs.c.health.get(me())?.max ?? 100;
    add(between(RUMBLE.hurt[0], RUMBLE.hurt[1], e.damage / (max / 3)), RUMBLE.struck.thud);
  });
  events.on('Shot', (e) => void (e.shooter === me() && add(RUMBLE.shot)));
  events.on('DryFire', (e) => void (e.entity === me() && add(RUMBLE.dryFire)));
  events.on('Reloaded', (e) => void (e.entity === me() && add(RUMBLE.reloaded)));
  events.on('Healed', (e) => void (e.entity === me() && add(RUMBLE.healed)));
  events.on('Died', (e) => void (e.entity === me() && add(RUMBLE.died)));
  events.on('LevelUp', () => add(RUMBLE.levelUp));
  events.on('BossEngaged', () => add(RUMBLE.engaged));
  events.on('BossPhase', () => add(RUMBLE.phase));
  events.on('Vanquished', (e) => void (!e.aside && add(RUMBLE.vanquished)));
  events.on('GateOpened', () => add(RUMBLE.gate));
  events.on('ArchOpened', () => add(RUMBLE.gate));
  events.on('MountJolt', (e) => add(RUMBLE.jolt, 0.35 + 0.65 * e.force)); // (whoever is aboard feels it: the companion rides with the investigator)
  events.on('Quaked', (e) => ground(e.at));
  events.on('Erupted', (e) => ground(e.at, 0.8));
  events.on('StrikeLanded', (e) => ground(e.at));
  events.on('WardLanded', (e) => void (!e.mute && !e.hush && ground(e.at, 0.7)));
  events.on('FloorTremor', (e) => ground(e.at, Math.min(1, e.strength)));
  const omen = (shake: number): void => add({ strong: Math.min(1, shake * RUMBLE.omen.per), weak: 0, ms: RUMBLE.omen.ms });
  events.on('WayOmen', (e) => omen(e.shake));
  events.on('Foreboding', (e) => omen(e.shake));

  /** Where a blow met him (docs/IMPACT.md §4): the grip on that side has the most of it. */
  const read = who ? struckHimReader(0.2, STRUCK_MATE) : struckHimReader();
  const struck = (s: StruckHim): void => {
    const tr = g.ecs.c.transform.get(me());
    if (!tr || s.guarded) return;
    const right = Math.max(-1, Math.min(1, ((s.at.x - tr.pos.x) * -Math.cos(tr.yaw) + (s.at.z - tr.pos.z) * Math.sin(tr.yaw)) / 0.2));
    const place = s.zone === 'armR' || s.zone === 'armL' ? 'arm' : s.zone === 'legR' || s.zone === 'legL' ? 'leg' : s.zone;
    for (const p of RUMBLE.struck[place]) {
      const [left, rest] = [1 - p.side * Math.max(0, right), 1 - p.side * Math.max(0, -right)];
      add({ ...p, strong: p.strong * left, weak: p.weak * rest }, 0.35 + 0.65 * Math.min(1, s.weight), p.after);
    }
  };

  const landed = landReader(Infinity); // (read every frame, whatever clock its marks keep)

  let beats = HEART.beats;
  return {
    rumbler,
    dispose() {
      for (const off of offs.splice(0)) off();
      rumbler.stop(now());
    },
    update(gain, held, heart = 0) {
      const t = now();
      if (heart > 0) add({ strong: RUMBLE.sky.most * heart ** RUMBLE.sky.bend, weak: 0, ms: RUMBLE.sky.ms, fade: 0 }); // (held from one frame to the next, and gone with the one in which it stops)
      for (const s of read(g.frame / SIM.hz)) struck(s);
      for (const l of landed(0)) if (l.hard * l.height >= RUMBLE.landing) ground(l, Math.min(1, 0.35 + l.hard) * Math.min(1, l.height / 8)); // a great body's weight come down (2026-12-24)
      if (HEART.beats !== beats) { // a stroke of the heart near death, and its softer second
        beats = HEART.beats;
        const h = RUMBLE.heart;
        const spec = { strong: h.strong[0] + (h.strong[1] - h.strong[0]) * HEART.need, weak: h.weak, ms: h.ms };
        if (HEART.need > 0 && !who) (add(spec), add(spec, 0.6, HURT.dub * 1000));
      }
      if (held || !felt()) return rumbler.stop(t);
      rumbler.update(t, gain);
    },
  };
}
