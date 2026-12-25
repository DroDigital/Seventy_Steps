/**
 * What a colossus does to the ground and the air about it (round 26: scale was seen, never felt): the nearer
 * one stands, the more the world trembles, and from time to time a low rumble is heard under everything; each
 * blow of its own that lands on the ground (2026-12-24: where its model's clips mark its weight, render/landings.ts; here, for one drawn as its picture) is a jolt in the camera, a ring of dust thrown up and a boom, and a
 * rain of grit from above when it is close; a quake (its racing ring) is harder. Everything scales by how near
 * the investigator is, so a fight at its foot shakes and one seen from afar only rumbles. Render only: it reads
 * the simulation and moves the camera a little (the Screen shake setting scales it, feel.ts).
 */

import type * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { ZONES } from '../data/bossTuning';
import type { V3 } from '../core/geom';
import { moveDef } from '../systems/actions';
import { isAbsent, type Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { isThemed } from './attackLook';
import type { GameAudio } from './audio/gameAudio';
import { FEEL } from './feel';
import { MODEL_STEPS } from './models/modelSteps';
import type { Particles } from './particles';

/** How present a colossus is to someone `edge` metres from its body: 1 at its foot, 0 at 1.5 of its heights away. */
export const presenceOf = (edge: number, height: number): number => Math.min(1, Math.max(0, 1 - Math.max(0, edge) / (height * 1.5)));

/** The jolt `since` seconds after a blow, `strength` metres to begin with: a few hard shudders, dying away. */
export const jolt = (strength: number, since: number): number => (since < 0 || since > 1 ? 0 : strength * (1 - since) ** 2 * Math.cos(since * 38));

const HUM = 0.03; // metres of constant trembling at a colossus's foot
const DUST = [0.42, 0.4, 0.36] as const;
const GRIT = [0.3, 0.29, 0.27] as const;

export interface Presence {
  /** Each drawn frame: trembles the camera, and lets loose what a landing blow throws up. */
  update(camera: THREE.Camera, time: number): void;
  /** The camera's jolt from a blow of `strength` metres at `p`, felt within `reach` metres and less the farther (round 83: a colossus's footfall). */
  felt(p: V3, strength: number, reach: number): void;
}

export function createPresence(g: Game, particles: Particles, audio: GameAudio): Presence {
  let [lastFrame, rumbleAt, jolted, at, clock] = [-1, 0, 0, -Infinity, 0];
  /** What is left of the jolt in hand: its strength under the way it dies away (`jolt`, without its shudders). A new one is felt if it is more than this, not more than the strongest ever (round 83: a footfall after a phase's quake was muted for good). */
  const left = (): number => (clock - at < 0 || clock - at > 1 ? 0 : jolted * (1 - (clock - at)) ** 2);
  const colossi = (): Entity[] => {
    const out: Entity[] = [];
    for (const [e, b] of g.ecs.c.body) if (b.height >= ZONES.height && !isAbsent(g, e) && (g.ecs.c.health.get(e)?.hp ?? 0) > 0 && g.ecs.c.actor.has(e)) out.push(e);
    return out;
  };
  const edgeOf = (e: Entity): number => {
    const [p, me] = [g.ecs.c.transform.get(e)!.pos, g.ecs.c.transform.get(g.player.id)!.pos];
    return Math.hypot(p.x - me.x, p.z - me.z) - g.ecs.c.body.get(e)!.radius;
  };
  /** A landing blow's jolt, dust and boom, by how near it is. */
  function land(e: Entity, time: number, strength: number): void {
    const [p, b] = [g.ecs.c.transform.get(e)!.pos, g.ecs.c.body.get(e)!];
    const k = presenceOf(edgeOf(e), b.height);
    if (k <= 0.02) return;
    if (strength * k > left()) [jolted, at] = [strength * k, time];
    const n = Math.round(6 + 16 * k);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = b.radius * (0.7 + 0.5 * Math.random());
      particles.spawn({ x: p.x + Math.sin(a) * r, y: p.y + 0.2, z: p.z + Math.cos(a) * r, vx: Math.sin(a) * 1.6, vy: 0.6 + Math.random() * 1.4, vz: Math.cos(a) * 1.6, life: 1.6 + Math.random(), size: 0.7 + Math.random() * 1.4, grow: 2.4, color: DUST, alpha: 0.5, gravity: -0.1, drag: 1.1 });
    }
    audio.sample('boom', { gain: 0.35 + 0.65 * k, pitch: 0.55 + 0.15 * Math.random() });
  }
  /** The camera's jolt from a blow of `strength` metres at `p`, felt within `reach` metres and less the farther (round 51: a burst, a slam, a phase change, a gaze). */
  function felt(p: V3, strength: number, reach: number): void {
    const me = g.ecs.c.transform.get(g.player.id)?.pos;
    const k = me ? Math.max(0, 1 - Math.hypot(p.x - me.x, p.z - me.z) / reach) : 0;
    if (strength * k > left()) [jolted, at] = [strength * k, clock];
  }
  g.events.on('Erupted', ({ at: p, radius }) => felt(p, 0.09 + 0.02 * radius, 16 + 3 * radius));
  g.events.on('BossPhase', ({ entity, phase }) => void (phase > 0 && g.ecs.c.transform.has(entity) && felt(g.ecs.c.transform.get(entity)!.pos, 0.28, 70)));
  g.events.on('Swung', ({ entity, at: p }) => {
    const h = moveDef(g.ecs.c.actor.get(entity)!)?.hit;
    if (h && entity !== g.player.id && isThemed(creatureOf(g, entity)?.id) && (h.reach < 0.05 || Math.abs(h.arc[0] - h.arc[1]) < 1)) felt(p, 0.07 + 0.02 * h.radius, 12 + 2 * h.radius); // a slam or a ring: the ground answers
  });
  g.events.on('StrikeLanded', ({ at: p }) => felt(p, 0.24, 55)); // a bolt on the ground shakes it
  g.events.on('FloorTremor', ({ at: p, strength }) => felt(p, strength, 15));
  g.events.on('GazeBurst', () => void ([jolted, at] = [Math.max(left(), 0.1), clock])); // the look strikes the head
  g.events.on('Foreboding', ({ shake }) => void ([jolted, at] = [Math.max(left(), shake), clock])); // the ground answers, far off
  g.events.on('WayOmen', ({ shake }) => void (shake > 0 && ([jolted, at] = [Math.max(left(), shake), clock]))); // and under a trail's omens (round 62)
  g.events.on('Quaked', ({ by }) => void (g.ecs.c.transform.has(by) && land(by, clock, 0.3)));
  return {
    felt,
    update(camera, time) {
      clock = time;
      if (!g.overworld && !g.ecs.c.fight.size) return;
      const list = colossi();
      let near = 0;
      for (const e of list) near = Math.max(near, presenceOf(edgeOf(e), g.ecs.c.body.get(e)!.height));
      if (g.frame !== lastFrame) {
        lastFrame = g.frame;
        for (const e of list) {
          const a = g.ecs.c.actor.get(e)!;
          const hit = moveDef(a)?.hit;
          if (hit && a.frame === hit.window[0] && !MODEL_STEPS.own.has(e)) land(e, time, 0.12); // the blow comes down (a model's clip says where, if it does at all: a sweep strikes no ground)
        }
      }
      if (near > 0.05 && time >= rumbleAt) { // a low rumble under everything, sooner the nearer
        rumbleAt = time + 7 - 4.5 * near + 3 * Math.random();
        audio.sample('rumble', { gain: 0.1 + 0.55 * near, pitch: 0.7 + 0.2 * Math.random() });
      }
      if (near > 0.5 && Math.random() < 0.05 * near) { // grit shaken from above
        const p = camera.position;
        particles.spawn({ x: p.x + (Math.random() - 0.5) * 12, y: p.y + 4 + Math.random() * 3, z: p.z + (Math.random() - 0.5) * 12, vy: -1, life: 1.6, size: 0.12, grow: 1, color: GRIT, alpha: 0.8, gravity: 6, drag: 0.2 });
      }
      const shake = (HUM * near * near * (0.6 + 0.4 * Math.sin(time * 37)) + jolt(jolted, time - at)) * FEEL.shake;
      if (Math.abs(shake) > 1e-4) {
        camera.position.x += shake * Math.sin(time * 71);
        camera.position.y += shake * Math.cos(time * 53);
      }
    },
  };
}
