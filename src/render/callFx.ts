/**
 * What calls up another, drawn from the caller to the place the servant comes to (docs/FX_FIDELITY.md, "The other moments"; render only;
 * data/calledTuning.ts): the ground breaks in a line from under the hand that calls to where it opens, and what it is made of runs off the
 * servant as it comes up out of it (render/servantRise.ts moves the servant).
 * A horror's call is loud and in its own matters; any other's is of the ground alone.
 */

import type { V3 } from '../core/geom';
import type { Entity } from '../core/ecs';
import { CALL, CALLED, type Way } from '../data/calledTuning';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { attackLook } from './attackLook';
import { horrorOf } from './fromBody';
import { groundTone, matterTone, rand, stuffOf, surfaceAt, waterTone, type MatterForms, type MatterTone, type Stuff } from './matterForms';
import type { BodyPoints } from './models/bodyPoints';
import { comingSeconds, wayOf } from './servantRise';

export interface CallFx {
  update(time: number): void;
}

const FAR = 70; // metres beyond which none of it is drawn
const tau = Math.PI * 2;

interface Call { entity: Entity; way: Way; loud: boolean; stuff: Stuff; from: V3; to: V3; radius: number; height: number; at: number; laid: number; open: boolean }

export function createCallFx(g: Game, points: BodyPoints, forms: MatterForms): CallFx {
  const c = g.ecs.c;
  let calls: Call[] = [];

  /** What the surface at (x, z) is made of, asked from the height of who comes. */
  const placeAt = (x: number, z: number, from: number, { look }: Stuff): MatterTone => {
    const { y, wet } = surfaceAt(g, x, z, from);
    return wet ? waterTone(look) : groundTone(g, x, y, z).tone;
  };

  g.events.on('Summoned', ({ entity, by }) => {
    const [to, him, me] = [c.transform.get(entity)?.pos, c.transform.get(by)?.pos, c.transform.get(g.player.id)?.pos];
    if (!to || !him || !creatureOf(g, by) || (me && Math.hypot(to.x - me.x, to.z - me.z) > FAR)) return;
    const [who, look, loud] = [creatureOf(g, entity)?.id, attackLook(g, by), !!horrorOf(g, by)];
    const own = CALLED[who ?? '']?.of?.map((m) => matterTone(m, look.line));
    const move = c.actor.get(by)?.move;
    const { radius, height } = c.body.get(entity) ?? { radius: 0.5, height: 1.8 };
    const stuff = own ? { look, tones: own } : loud ? stuffOf(creatureOf(g, by)?.id, look) : { look, tones: [placeAt(to.x, to.z, to.y, { look, tones: [] })] };
    calls.push({ entity, way: wayOf(who), loud, stuff, from: (move ? points.source(by, move) : undefined) ?? him, to: { ...to }, radius: Math.max(0.35, radius), height, at: -1, laid: 0, open: false });
  });

  /** The ground breaks along the way from the caller to the place, as far as `k` (0..1) of it. */
  function runs(call: Call, k: number): void {
    const { from, to, stuff, loud } = call;
    const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / CALL.step));
    for (; call.laid < n * k; call.laid++) {
      const s = (call.laid + 0.5) / n;
      const [x, z] = [from.x + (to.x - from.x) * s + rand(-0.12, 0.12), from.z + (to.z - from.z) * s + rand(-0.12, 0.12)];
      const at = { x, y: surfaceAt(g, x, z, to.y).y + 0.02, z };
      const place = placeAt(x, z, to.y, stuff);
      const high = (0.2 + 0.3 * s) * (loud ? 1.25 : 0.8); // (it gathers as it goes)
      forms.stand(place, { at, from: 0.05, to: 0.34, up: high, life: 0.42 });
      if (loud) forms.stand(stuff.tones[call.laid % stuff.tones.length], { at, from: 0.04, to: 0.24, up: high * 1.3, life: 0.4 });
      for (let i = loud ? 4 : 2; i > 0; i--) forms.drop({ ...at, y: at.y + 0.06 }, { x: rand(-1, 1), y: rand(1.4, 3), z: rand(-1, 1) }, forms.bitOf(place, 2.4), place);
    }
  }

  /** ...and opens there, or the dark stands up, or the air is parted. */
  function opens(call: Call, time: number): void {
    const { to, stuff, radius: r, height: h, loud, way } = call;
    const at = { x: to.x, y: surfaceAt(g, to.x, to.z, to.y).y + 0.02, z: to.z };
    if (way === 'ground') forms.burst(at, r * 1.5 + 0.3, stuff, loud ? 0.85 : 0.45, time, loud);
    if (way === 'dark') {
      const seconds = comingSeconds(h);
      for (const k of [1, 0.72]) forms.stand(stuff.tones[0], { at, from: r * 1.9 * k, to: r * 1.25 * k, up: h * CALL.dark.up * k, life: seconds * 1.5, lean: -0.08, solid: 1 });
      forms.lie(stuff.tones[0], { at, from: r, to: r * 2.6, up: r, life: seconds * 2 });
    }
  }

  /** What runs off it as it comes: the ground it was under, the air it falls through. */
  function sheds(call: Call, k: number): void {
    const { entity, stuff, loud, way, to } = call;
    const n = CALL.sheds[loud ? 0 : 1] * (1 - k * 0.6);
    const { y } = surfaceAt(g, to.x, to.z, to.y);
    for (let i = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i > 0; i--) {
      const at = points.some(entity, Math.random());
      if (!at || at.y < y) continue;
      const tone = way === 'ground' && Math.random() < 0.6 ? placeAt(to.x, to.z, to.y, stuff) : stuff.tones[Math.floor(Math.random() * stuff.tones.length)];
      const a = rand(0, tau);
      forms.drop(at, { x: Math.sin(a) * rand(0.2, 1.1), y: way === 'above' ? rand(0.5, 1.5) : rand(-0.4, 0.8), z: Math.cos(a) * rand(0.2, 1.1) }, forms.bitOf(tone, call.height + 0.6), tone);
    }
  }

  return {
    update(time) {
      calls = calls.filter((call) => {
        if (call.at < 0) call.at = time;
        const since = time - call.at;
        const seconds = comingSeconds(call.height);
        if (!c.transform.has(call.entity) || since > CALL.runs + seconds) {
          if (call.way === 'above' && call.open) forms.stand(placeAt(call.to.x, call.to.z, call.to.y, call.stuff), { at: { ...call.to, y: call.to.y + 0.02 }, from: call.radius * 0.6, to: call.radius * 2.4, up: 0.35, life: 0.7, lean: 1.2 }); // the beat of its wings on the ground as it is down
          return false;
        }
        if (call.way === 'ground') runs(call, Math.min(1, since / CALL.runs));
        if (since < CALL.runs) return true;
        if (!call.open) opens(call, time);
        call.open = true;
        if (call.way !== 'dark') sheds(call, (since - CALL.runs) / seconds);
        return true;
      });
    },
  };
}
