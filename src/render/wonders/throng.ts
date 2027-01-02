/**
 * The throng of Kingsport (2027-01-01; data/wondersTown.ts THRONG; docs/SKIES.md, Part II). The Festival: "the throng of cowled, cloaked figures that poured silently from every doorway and
 * formed monstrous processions up this street and that, past the creaking signs and antediluvian gables [...] gliding across open courts and churchyards where the bobbing lanthorns made
 * eldritch drunken constellations. Amid these hushed throngs I followed my voiceless guides [...] seeing never a face and hearing never a word. Up, up, up the eerie columns slithered".
 *
 * They go up three streets and out of nine doors (throngWays.ts) to the white church on the hill, and into it. Nobody can come up to them: the nearest put out their lanterns, and are
 * mist. They have no face, no eyes and no sound, they take no notice of anyone, they leave no mark on the ground, and where there is a fight there are none of them: so they are not
 * to be taken for anything that could be fought. Over the graves beside the church its "death-fires" stand. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { THRONG } from '../../data/wondersTown';
import { phaseOf } from '../../systems/clock';
import { PORCH_FRAG, PORCH_VERT } from '../shaders/throng';
import { worldUniforms } from '../worldMaterial';
import { FLECK, type Flecks } from './flecks';
import type { GlowLights } from './glowLights';
import { createBodies, type Build, type Stance } from './throngBodies';
import { along, arrivesAt, chance, fract, layTown, shareAt, smooth, STEP, wayOf, type Town } from './throngWays';
import { nearer } from './medusaLife';
import type { Wonder } from './wonder';

const T = THRONG;

/** One of them, for as long as it is on its way. */
interface Walker extends Build, Stance {
  k: number; // its number
  way: number;
  arrives: number; // when it is in the door
  aside: number;
  ox: number; // how far it has given way to the others, metres
  oz: number;
  room: number; // and how far it may
  away: number; // 0 there, 1 in the mist, for somebody is near
  burns: number; // its lantern, 0..1
  waits: number; // seconds before it comes again
}

export function createThrong(scene: THREE.Object3D, flecks: Flecks, lights: GlowLights): Wonder {
  const bodies = createBodies(scene);

  // the church's door, open while they go in (render/steepleShape.ts: its leaf is 1.2 by 2.3 metres)
  const porch = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.3).translate(0, 1.15, 0.17), new THREE.ShaderMaterial({
    uniforms: { uTime: worldUniforms.uTime, uLampTint: { value: new THREE.Vector3(...T.lamp.tint) }, uOpen: { value: 0 }, uLit: { value: 0 } }, vertexShader: PORCH_VERT, fragmentShader: PORCH_FRAG,
  }));
  porch.visible = false;
  scene.add(porch);
  const opening = porch.material.uniforms.uOpen as { value: number };
  const lit = porch.material.uniforms.uLit as { value: number };

  let town: Town | null | undefined; // (undefined: not worked out yet)
  let job: ReturnType<typeof layTown> | null = null;
  let streets = 0;
  let longest = 0;
  const about = new Map<number, Walker | null>(); // by its number (null: it does not come)
  const spot = { x: 0, y: 0, z: 0, yaw: 0 };
  const at: V3 = { x: 0, y: 0, z: 0 };
  const going: Walker[] = []; // those who are on their way now
  let churched = 0; // how lately one has gone in: the death-fires answer, and it is light in the porch

  const born = (k: number, arrives: number, share: number, here: Town): Walker | null => {
    const w = wayOf(k, streets, here.ways.length - streets, share);
    if (w < 0) return null;
    const c = (salt: number): number => chance(k, salt);
    const small = c(13) < T.small;
    return {
      k, way: w, arrives, aside: (k % 2 ? 1 : -1) * T.abreast * (0.45 + 0.75 * c(8)), tall: small ? T.tall[0] * (0.76 + 0.14 * c(9)) : T.tall[0] + (T.tall[1] - T.tall[0]) * c(9), stout: 0.9 + 0.24 * c(16),
      stoop: !small && c(10) < 0.34 ? 0.62 + 0.38 * c(11) : 0.4 * c(11), side: c(17) < 0.5 ? 1 : -1, high: c(18), cloth: Math.floor(c(14) * 60), lamp: c(15) < T.lamps, seed: c(12),
      x: 0, y: 0, z: 0, yaw: NaN, turning: 0, wave: 0, gone: 1, flame: 0, fore: 0, over: 0, ox: 0, oz: 0, room: 0, away: 0, burns: 1, waits: 0,
    };
  };
  const none = (): void => {
    about.clear();
    going.length = 0;
    bodies.hide();
    porch.visible = false;
  };

  /** Where two would go through one another (one comes out of a door into the rest, or two streets meet) they drift apart, and come back to their places after. */
  const giveWay = (dt: number): void => {
    const keeps = 1 - Math.exp(-dt * 0.7);
    for (const a of going) {
      let px = -a.ox * 0.55;
      let pz = -a.oz * 0.55;
      for (const b of going) {
        if (a === b) continue;
        let dx = a.x - b.x;
        let dz = a.z - b.z;
        const d = Math.hypot(dx, dz);
        if (d >= T.apart) continue;
        if (d < 0.05) [dx, dz] = [Math.cos(a.yaw) * (a.k > b.k ? 1 : -1), -Math.sin(a.yaw) * (a.k > b.k ? 1 : -1)];
        const p = (T.apart - d) / (d < 0.05 ? 1 : d);
        px += dx * p * 2.2;
        pz += dz * p * 2.2;
      }
      a.ox += px * keeps;
      a.oz += pz * keeps;
      const far = Math.hypot(a.ox, a.oz);
      if (far > a.room) {
        a.ox *= a.room / far;
        a.oz *= a.room / far;
      }
    }
  };

  return {
    names: ['throng'],
    regions: [T.region],
    places: () => [...about.values()].filter((w): w is Walker => !!w && w.gone < 0.5 && !Number.isNaN(w.yaw)).map((w) => ({ x: w.x, y: w.y + 1, z: w.z })),
    update(f, here) {
      if (!here || town === null) {
        if (about.size) none();
        return;
      }
      if (town === undefined) { // (a piece of it each frame)
        job ??= layTown();
        const r = job.next();
        if (!r.done) return;
        [town, job] = [r.value, null];
        if (!town) return;
        porch.position.set(town.door.x, town.door.y, town.door.z);
        porch.rotation.y = town.door.yaw;
        streets = town.ways.filter((w) => !w.door).length;
        longest = Math.max(...town.ways.map((w) => w.long));
      }
      const { ways, door, graves } = town;
      if (Math.hypot(f.eye.x - door.x, f.eye.z - door.z) > longest + T.near) {
        if (about.size) none();
        return;
      }
      const [time, dt, { peace }] = [f.time, f.dt, f.seen];
      const share = shareAt(phaseOf(time));
      const from = Math.floor(time / T.every) - 1;
      const to = Math.ceil((time + longest / T.speed) / T.every) + 1;
      for (const k of about.keys()) if (k < from || k > to) about.delete(k);
      churched = Math.max(0, churched - dt / 5);
      let lamps = 0;
      bodies.begin();
      giveWay(Math.min(dt, 0.1));
      going.length = 0;
      for (let k = from; k <= to; k++) {
        let w = about.get(k);
        if (w === undefined) about.set(k, (w = born(k, arrivesAt(k), share, town)));
        if (!w) continue;
        const path = ways[w.way]!;
        const s = path.long - (w.arrives - time) * T.speed;
        if (s < 0 || s > path.long) {
          if (s > path.long && !Number.isNaN(w.yaw)) {
            if (w.lamp) churched = 1;
            w.yaw = NaN;
          }
          continue;
        }
        along(path, s, w.aside, spot);
        const went = Number.isNaN(w.yaw) ? 0 : Math.atan2(Math.sin(spot.yaw - w.yaw), Math.cos(spot.yaw - w.yaw));
        w.turning += (Math.max(-1.2, Math.min(1.2, dt > 0 ? went / dt : 0)) - w.turning) * (1 - Math.exp(-dt * 1.6));
        w.yaw = spot.yaw;
        w.room = Math.min(0.85, Math.max(0, path.room[Math.round(s / STEP)]! - 0.9));
        w.x = spot.x + w.ox;
        w.y = spot.y;
        w.z = spot.z + w.oz;
        going.push(w);
        // who comes near it, and whether there is a fight
        const { off } = nearer(f.seen, w.x, w.z);
        if (off < T.shuns || peace < 0.6) w.waits = T.after;
        else if (off > T.again) w.waits = Math.max(0, w.waits - dt);
        if (w.waits > 0) {
          w.burns = Math.max(0, w.burns - dt / T.gutters);
          if (w.burns < 0.4) w.away = Math.min(1, w.away + dt / T.thins);
        } else {
          w.away = Math.max(0, w.away - dt / T.comes);
          if (w.away < 0.35) w.burns = Math.min(1, w.burns + dt / 2.5);
        }
        const d = Math.hypot(w.x - f.eye.x, w.z - f.eye.z);
        const begins = path.door ? smooth(0, 1.1, s) : smooth(0.3, T.mist, s);
        w.gone = Math.max(w.away, 1 - begins, smooth(T.near - T.rise, T.near, d));
        if (w.gone >= 1) continue;
        // its lantern: it swings with the way it is carried, and out of a turn; and its flame is never quite still
        w.wave = s * T.crawls + w.seed * 40;
        w.fore = 0.13 * Math.sin(w.wave - 0.9) + 0.07 * Math.sin(time * 5.1 + w.seed * 60) * (0.5 + 0.5 * Math.sin(time * 0.6 + w.seed * 20));
        w.over = 0.1 * Math.sin(w.wave * 0.5 + w.seed * 9) + 0.06 * Math.sin(time * 4.7 + w.seed * 35) * (0.5 + 0.5 * Math.cos(time * 0.47 + w.seed * 31)) - Math.max(-0.35, Math.min(0.35, w.turning * 0.5));
        const gutters = w.waits > 0 ? 0.55 + 0.45 * Math.sin(time * 31 + w.seed * 9) : 1;
        w.flame = w.lamp ? w.burns * gutters * (0.9 + 0.1 * Math.sin(time * 7.3 + w.seed * 70) * Math.sin(time * 3.1 + w.seed * 23)) * begins : 0;
        bodies.put(w, w, d);
        if (w.flame < 0.03) continue;
        const shown = w.flame * (1 - smooth(T.near - T.rise - 6, T.near - 4, d));
        bodies.flameOf(w, w, at);
        const near = Math.min(0.5, T.lamp.before / Math.max(0.5, d)); // (its glow lies before the tin and the hand, not within)
        flecks.put(FLECK.pip, at.x + (f.eye.x - at.x) * near, at.y + (f.eye.y - at.y) * near, at.z + (f.eye.z - at.z) * near, T.lamp.pip * (0.95 + 0.1 * w.flame), T.lamp.tint, T.lamp.strong * shown, w.seed);
        flecks.put(FLECK.pip, at.x, at.y, at.z, T.lamp.haze[0]!, T.lamp.tint, T.lamp.haze[1]! * shown * (0.9 + 0.1 * w.flame), w.seed);
        if (lamps < T.lamp.most && lights.put(at.x, at.y - 0.1, at.z, T.lamp.reach, T.lamp.tint, T.lamp.gain * shown)) lamps++;
      }
      bodies.end();
      // the door stands open to them, and is shut to whoever comes up to it
      const open = peace > 0.6 && share > 0 && nearer(f.seen, door.x, door.z).off > T.porch.shuts;
      opening.value = Math.min(1, Math.max(0, opening.value + (open ? dt / T.porch.opens : -dt / T.porch.closes)));
      lit.value = churched;
      porch.visible = opening.value > 0 && Math.hypot(f.eye.x - door.x, f.eye.z - door.z) < 135;
      deathFires(f.eye, time, f.dark * peace, graves);
    },
  };

  /** The fires over the tombs: each stands a while, and is put out, and another has it; stronger as the throng goes in. */
  function deathFires(eye: V3, time: number, night: number, graves: Town['graves']): void {
    const F = T.fires;
    graves.forEach((g, i) => {
      const d = Math.hypot(g.x - eye.x, g.z - eye.z);
      if (d > T.near) return;
      const t = time / F.every + i * 0.618;
      const mine = chance(Math.floor(t) * 7 + i, 21) < F.of ? smooth(0, 0.25, fract(t)) * (1 - smooth(0.7, 1, fract(t))) : 0;
      const burn = mine * night * (0.55 + 0.45 * churched) * (1 - smooth(T.near - 20, T.near, d));
      if (burn < 0.02) return;
      const [x, z] = [g.x + 0.12 * Math.sin(time * 0.9 + i * 3), g.z + 0.12 * Math.cos(time * 0.7 + i * 5)];
      const flick = 0.75 + 0.25 * Math.sin(time * 6.1 + i * 11) * Math.sin(time * 2.7 + i * 5);
      flecks.put(FLECK.brush, x, g.y + 0.22, z, F.size * (0.85 + 0.25 * flick), F.tint, F.strong * burn * flick, fract(i * 0.37), 0.12 * Math.sin(time * 0.8 + i), 0.12 * Math.cos(time * 0.6 + i));
      lights.put(x, g.y + 0.1, z, F.reach, F.tint, F.gain * burn * flick);
    });
  }
}
