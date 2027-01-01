/**
 * The weight of the investigator's blows, seen (playtest round 20; render only). Where a blow lands
 * on what has no blood to show it (a wraith, a light; or any of them, with the Gore setting off:
 * 2026-12-28) a flare bursts at the wound and streaks of sparks are flung on along the swing, more and
 * faster the harder the blow (audio/impact.ts weighs it); a heavy one flings clots of ichor, and a
 * killing blow or a riposte sends a ring of light out from the wound. The camera is punched a little
 * toward the blow and shaken, easing back within a fifth of a second (the Screen shake setting
 * scales it, as it does the wounds taken: hurtFx.ts). The hitstop is the simulation's (combat.ts). 2026-12-27: a critical strike has
 * the ring too, in gold; and silver in what silver hurts throws white sparks, so it is seen to bite (2026-12-28: these two also where the blood
 * shows the blow, which cannot say them; and the wound silver burns smokes).
 */

import type * as THREE from 'three';
import { IMPACT } from '../data/tuning';
import type { Game } from '../systems/components';
import { blowWeight, landedBlow, LANDS } from './audio/impact';
import { bleedsNow } from './blood';
import { matterOf } from './creatureMatter';
import { FEEL } from './feel';
import { BASE, mixRgb, type Rgb } from './palette';
import type { Particles } from './particles';
import { woundPoint } from './wound';

export interface ImpactFx {
  /** Punches and shakes the camera for the blow just landed; `time` is render seconds. */
  update(camera: THREE.Camera, time: number): void;
}

const SPARK: Rgb = mixRgb(BASE.bone, [1, 0.85, 0.6], 0.6);
const FLARE: Rgb = [1, 0.97, 0.9];
const KEEN: Rgb = [1, 0.8, 0.36]; // a critical strike's ring
const SILVER: Rgb = [0.78, 0.9, 1]; // the sparks silver throws where it hurts...
const SMOKE: Rgb = [0.74, 0.75, 0.77]; // ...and what goes up from the wound
const ICHOR: Rgb = mixRgb(BASE.seaGrey, BASE.charcoal, 0.5);
const STREAK = [0.11, 0.08, 0.055] as const; // a spark: a run of discs along its flight, each smaller behind
const rand = (a: number, b: number): number => a + (b - a) * Math.random();

export function createImpactFx(g: Game, fx: Particles): ImpactFx {
  const c = g.ecs.c;
  let [weight, at, pending] = [0, -Infinity, false];
  let dir = { x: 0, z: 1 };

  /** What a blow of weight `w` (0.5..most) throws, of `[least, most]`. */
  const scaled = ([lo, hi]: readonly [number, number], w: number): number => Math.round(lo + ((hi - lo) * (w - 0.5)) / (IMPACT.weight.most - 0.5));

  function sparksOf(p: { x: number; y: number; z: number }, d: { x: number; z: number }, w: number, n: number, color: Rgb): void {
    const yaw = Math.atan2(d.x, d.z);
    for (let i = 0; i < n; i++) {
      const [a, tilt, speed, life] = [yaw + rand(-2.2, 2.2), rand(-0.2, 0.8), rand(3.5, 8) * (0.7 + 0.3 * w), rand(0.16, 0.34)]; // all about the wound: the camera sees them fly
      const [vx, vy, vz] = [Math.sin(a) * Math.cos(tilt) * speed, Math.sin(tilt) * speed, Math.cos(a) * Math.cos(tilt) * speed];
      STREAK.forEach((size, k) => fx.spawn({
        x: p.x - (vx / speed) * 0.05 * k, y: p.y - (vy / speed) * 0.05 * k, z: p.z - (vz / speed) * 0.05 * k,
        vx, vy, vz, life, size, color: k === 0 ? FLARE : color, glow: true, gravity: 8, drag: 1.2,
      }));
    }
  }

  /** A ring of light standing off the wound, facing the blow. */
  function ringOf(p: { x: number; y: number; z: number }, d: { x: number; z: number }, color: Rgb): void {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const [u, v] = [Math.cos(a) * 5, Math.sin(a) * 5];
      fx.spawn({ ...p, vx: -d.z * u, vy: v, vz: d.x * u, life: 0.26, size: 0.11, color, glow: true, alpha: 0.85, drag: 7 });
    }
  }

  /** What burns under silver smokes a moment. */
  function smokeOf(p: { x: number; y: number; z: number }, d: { x: number; z: number }): void {
    for (let i = 0; i < IMPACT.smoke; i++) {
      fx.spawn({
        x: p.x + rand(-0.05, 0.05), y: p.y + rand(-0.04, 0.06), z: p.z + rand(-0.05, 0.05), vx: d.x * rand(0, 0.6) + rand(-0.2, 0.2), vy: rand(0.5, 1.2), vz: d.z * rand(0, 0.6) + rand(-0.2, 0.2),
        life: rand(0.6, 1.2), size: rand(0.09, 0.15), grow: 3.2, color: SMOKE, alpha: 0.42, shape: 'puff', thick: Math.random() * 0.999, rot: rand(0, Math.PI * 2), spin: rand(-0.8, 0.8), drag: 1.3,
      });
    }
  }

  function burst(p: { x: number; y: number; z: number }, d: { x: number; z: number }, w: number, ring: Rgb | null, matter: Rgb = ICHOR, sparks: Rgb = SPARK): void {
    fx.spawn({ ...p, life: 0.12, size: 0.3 + 0.45 * w, grow: 0.3, color: FLARE, glow: true, alpha: 0.95 });
    fx.spawn({ ...p, life: 0.16, size: 0.5 + 0.6 * w, grow: 0.5, color: sparks, glow: true, alpha: 0.4 });
    sparksOf(p, d, w, scaled(IMPACT.sparks, w), sparks);
    for (let i = 0; i < scaled(IMPACT.chunks, w); i++) {
      fx.spawn({
        ...p, vx: d.x * rand(1, 4) + rand(-1.5, 1.5), vy: rand(1, 4.5), vz: d.z * rand(1, 4) + rand(-1.5, 1.5),
        life: rand(0.5, 0.9), size: rand(0.1, 0.2), grow: 0.7, color: i % 3 === 0 ? mixRgb(matter, BASE.charcoal, 0.45) : matter, gravity: 9, drag: 0.8, // (round 83: of what the body is made, the clots darker among it)
      });
    }
    if (ring) ringOf(p, d, ring);
  }

  g.events.on('Hit', (e) => {
    const landed = landedBlow(g, e);
    if (!landed || !LANDS.includes(landed.outcome)) return;
    const wound = c.transform.has(e.attacker) ? woundPoint(g, e.target, e.attacker, 0.25) : undefined;
    if (!wound) return;
    const d = { x: wound.dx, z: wound.dz };
    const w = blowWeight(landed);
    const ring = e.keen ? KEEN : landed.outcome === 'kill' || landed.outcome === 'riposte' ? FLARE : null;
    if (!bleedsNow(g, e.target)) burst(wound.at, d, w, ring, matterOf(g, e.target), e.silver ? SILVER : SPARK);
    else { // what bleeds shows the blow by its blood (blood.ts); only what the blood cannot say has a sign beside it: that it was a critical one, and that silver bit
      if (e.keen) ringOf(wound.at, d, KEEN);
      if (e.silver) sparksOf(wound.at, d, w, scaled(IMPACT.sparks, w), SILVER);
    }
    if (e.silver) smokeOf(wound.at, d);
    [weight, dir, pending] = [Math.max(weight * 0.5, w), d, true];
  });

  return {
    update(camera, time) {
      if (pending) [at, pending] = [time, false];
      const t = (time - at) / IMPACT.kick.seconds;
      if (t < 0 || t >= 1 || FEEL.shake <= 0) return;
      const k = weight * (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85) ** 2 * FEEL.shake; // a quick punch in, easing back
      const j = IMPACT.kick.shake * k;
      camera.position.x += dir.x * IMPACT.kick.push * k + (Math.random() - 0.5) * j;
      camera.position.y += (Math.random() - 0.5) * j;
      camera.position.z += dir.z * IMPACT.kick.push * k + (Math.random() - 0.5) * j;
    },
  };
}
