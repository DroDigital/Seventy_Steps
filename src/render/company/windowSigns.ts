/**
 * Which window, and when (2027-01-02; docs/OUTSIDENESS.md 8.3, 8.5, 8.7): the street of candles, set in the windows before him as he walks and put out behind him; the lamp somebody lifts
 * as he goes by, and sets down; the door left open and the lamp turned up of one he has stood by; and the window of whoever prays or sings against the song in the sky. Render only.
 */

import type * as THREE from 'three';
import { hash2 } from '../../core/rng';
import { COMPANY_DEFS } from '../../data/companyStirs';
import { noiseNow } from '../../systems/againstSong';
import { visitNow } from '../../systems/company';
import { housesNear, signNow, SIGNS, streetNow } from '../../systems/companySigns';
import type { Game } from '../../systems/components';
import { hostId } from '../../systems/seats';
import type { Prop } from '../../world/props';
import { shutInSpot } from '../../world/shutInAt';
import { asked, crackOf, createWindowLights, glassesOf, glassOf, litGlass, type Glass } from './windowLights';

/** The street: how far before him a candle is set in a window and how far behind him it is put out, metres; and how long somebody takes over it, seconds. */
const CANDLES = { before: [16, 48], behind: 13, sets: 0.7, out: 0.5, after: 60, to: 8 } as const; // (`to`: at most so many in a house's front)
const smooth = (x: number): number => Math.max(0, Math.min(1, x)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, x)));

export interface WindowSigns {
  update(eye: THREE.Vector3, time: number, seen: boolean): void;
  /** How many candles stand in windows now (the tools). */
  readonly lit: () => number;
  /** Where the lamp, the door or the window is that is seen now (the tools). */
  readonly at: () => Glass | null;
}

export function createWindowSigns(scene: THREE.Scene, g: Game): WindowSigns {
  const lights = createWindowLights(scene);
  const candles = new Map<Glass, { first: boolean; own: number; power: number; set: boolean }>();
  const gone = new Set<Prop>(); // whose windows are in it
  let houses: Prop[] = [];
  let [looked, last, way] = [-Infinity, -1, 0];
  const was = { x: 0, z: 0 };
  let lamp: { n: number; w: Glass | null } | null = null;
  let door: { who: string; w: Glass; crack: Glass; step: Glass } | null = null;
  let shown: Glass | null = null;

  const streetOf = (me: { x: number; y: number; z: number }, region: string, time: number, dt: number): void => {
    const on = streetNow(g) !== null;
    if (!on && !candles.size) return;
    if (on && time - looked > 0.8) {
      looked = time;
      houses = housesNear(me, CANDLES.after).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
    }
    let fresh = 0;
    if (on) for (const p of houses) {
      if (gone.has(p) || (!asked(p) && ++fresh > 2)) continue;
      gone.add(p);
      glassesOf(p, region).slice(0, CANDLES.to).forEach((w, i) => candles.set(w, { first: i === 0, own: hash2(p.seed, i, 0x3d), power: 0, set: false }));
    }
    if (!on) gone.clear();
    for (const [w, c] of candles) {
      const [dx, dz] = [w.x - me.x, w.z - me.z];
      const front = dx * Math.sin(way) + dz * Math.cos(way);
      const d = Math.hypot(dx, dz);
      const reach = CANDLES.before[0] + (CANDLES.before[1] - CANDLES.before[0]) * c.own;
      const faces = -dx * Math.sin(w.yaw) - dz * Math.cos(w.yaw) > 1; // (he is before the house, and not behind it)
      if (!c.set && on && front > 1.5 && d < reach && faces) c.set = true;
      else if (c.set && (!on || front < -CANDLES.behind * (0.5 + 0.5 * c.own) || d > CANDLES.after)) c.set = false;
      c.power = Math.max(0, Math.min(1, c.power + (c.set ? dt / CANDLES.sets : -dt / CANDLES.out)));
      if (c.power > 0) lights.candle(w, w, smooth(c.power), 0.1 * (1 - smooth(c.power)) * Number(c.set), time, false, c.first);
      else if (!on) candles.delete(w);
    }
  };

  return {
    lit: () => [...candles.values()].filter((c) => c.power > 0.5).length,
    at: () => shown,
    update(eye, time, seen) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      shown = null;
      lights.begin(eye);
      const me = g.ecs.c.transform.get(hostId(g))?.pos;
      const region = g.overworld?.region;
      if (!me || !region || !seen) return lights.finish();
      const [vx, vz] = [me.x - was.x, me.z - was.z];
      Object.assign(was, { x: me.x, z: me.z });
      if (Math.hypot(vx, vz) > 0.01 && Math.hypot(vx, vz) < 1) {
        const to = Math.atan2(vx, vz);
        way += Math.atan2(Math.sin(to - way), Math.cos(to - way)) * Math.min(1, dt * 3);
      }
      streetOf(me, region, time, dt);
      const v = visitNow(g);
      if (v?.kind === 'lamp' && v.spot) {
        if (lamp?.n !== v.n) {
          const p = housesNear(v.spot, 1).find((h) => h.x === v.spot!.x && h.z === v.spot!.z);
          lamp = { n: v.n, w: p ? glassOf(p, region) : null };
        }
        const { does, lasts } = COMPANY_DEFS.lamp;
        const s = v.at / 60 - does;
        if (lamp.w) {
          shown = lamp.w;
          const up = smooth(s / 1.1) * (1 - smooth((s - lasts + 1.4) / 1.1)); // lifted, held a while, set down
          lights.candle('lamp', lamp.w, smooth((s + 0.9) / 0.6) * (1 - smooth((s - lasts) / 0.5)), 0.02 + 0.36 * up, time, true);
        }
      }
      const sign = signNow(g);
      if (sign && sign.kind !== 'looks') {
        const s = shutInSpot(sign.who);
        if (s && door?.who !== sign.who) door = { who: sign.who, w: litGlass(s), ...crackOf(s, region) };
        if (s && door) {
          const on = smooth(sign.t / 1.6) * (1 - smooth((sign.t - SIGNS.lasts[sign.kind] + 2) / 2));
          shown = sign.kind === 'door' ? door.crack : door.w;
          if (sign.kind === 'door') lights.ajar('door', door.crack, door.step, on);
          else lights.turnedUp('door', door.w, on);
        }
      }
      const noise = noiseNow(g);
      if (noise?.who && noise.made !== null) {
        const s = shutInSpot(noise.who);
        const t = (g.frame - noise.made) / 60;
        if (s && t < 14) {
          shown = litGlass(s);
          lights.turnedUp('noise', shown, smooth(t / 0.8) * (1 - smooth((t - 11) / 3)));
        }
      }
      lights.finish();
    },
  };
}
