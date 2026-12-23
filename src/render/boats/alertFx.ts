/**
 * What the Alert throws up: coal smoke out of her funnel, thicker as her fires are drawn on, blown back over her; spray at her stem and along her
 * side as she runs; steam at her whistle; the flash and the white bank of her brass gun; splinters and water where she is stove; and, as her bows go
 * into him, water thrown up on both her bows. The smoke, the steam and the water's sheets are solid billows (smoke.ts), the drops and splinters the
 * game's particles; her foam is wake.ts. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { ALERT } from '../../data/alertTuning';
import type { Boat } from '../../systems/boat';
import type { Game } from '../../systems/components';
import { flashLight } from '../flashLights';
import { mixRgb, scaleRgb, BASE, type Rgb } from '../palette';
import type { Particles } from '../particles';
import { createSmoke } from './smoke';

const SOOT: Rgb = scaleRgb(BASE.charcoal, 1.15);
const STEAM: Rgb = scaleRgb(BASE.bone, 1.15);
const POWDER: Rgb = mixRgb(BASE.bone, BASE.seaGrey, 0.25);
const FOAM: Rgb = mixRgb(BASE.bone, BASE.seaGrey, 0.35);
const SPRAY: Rgb = mixRgb(BASE.bone, BASE.seaGrey, 0.3);
const WOOD: Rgb = scaleRgb(BASE.rust, 0.9);
const FLASH: Rgb = [1, 0.86, 0.55];
const ICHOR: Rgb = [0.34, 0.46, 0.3]; // "a slushy nastiness as of a cloven sunfish"
const FUNNEL: V3 = { x: 0, y: ALERT.funnel[0], z: ALERT.funnel[1] };

const rand = (a: number, b: number): number => a + (b - a) * Math.random();

export interface Station {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
}

export interface AlertFx {
  /** Her smoke and spray this frame; `at` where she is drawn. */
  steam(at: Station, b: Boat, dt: number, time: number): void;
  /** What hangs behind her ball. */
  trail(at: V3): void;
  update(dt: number): void;
}

const place = (at: Station, p: V3): V3 => {
  const [s, c] = [Math.sin(at.yaw), Math.cos(at.yaw)];
  return { x: at.x + p.x * c + p.z * s, y: at.y + p.y, z: at.z - p.x * s + p.z * c };
};

export function createAlertFx(scene: THREE.Scene, g: Game, fx: Particles): AlertFx {
  const smoke = createSmoke();
  scene.add(smoke.mesh);
  let [puff, drop] = [0, 0];
  const where = new Map<number, Station>();
  const near = (id: number): Station | undefined => {
    const t = g.ecs.c.transform.get(id);
    return t && { ...t.pos, yaw: t.yaw, speed: 0 };
  };

  /** A sheet of water thrown up at a place, and the drops that fall from it. */
  function burst(at: V3, size: number): void {
    for (let i = 0; i < 12 * size; i++) {
      const a = rand(0, Math.PI * 2);
      const out = rand(0.4, 2.4) * size;
      smoke.puff({
        x: at.x + Math.cos(a) * 0.5 * size, y: at.y + rand(0, 0.6), z: at.z + Math.sin(a) * 0.5 * size, vx: Math.cos(a) * out, vy: rand(3, 8.5) * (0.4 + 0.5 * size), vz: Math.sin(a) * out,
        fall: 10, drag: 0.3, life: rand(0.6, 1.15), size: rand(0.6, 1.1) * size, grow: 2.2, tint: FOAM,
      });
    }
    for (let i = 0; i < 26 * size; i++) {
      const a = rand(0, Math.PI * 2);
      const out = rand(1, 4) * size;
      fx.spawn({
        x: at.x + rand(-1, 1) * size, y: at.y + 0.2, z: at.z + rand(-1, 1) * size, vx: Math.cos(a) * out, vy: rand(4, 9) * (0.5 + 0.5 * size), vz: Math.sin(a) * out,
        gravity: 12, life: rand(0.7, 1.3), size: rand(0.1, 0.28), color: SPRAY, shape: 'streak', alpha: 0.85,
      });
    }
  }

  function splinters(at: V3, n: number): void {
    for (let i = 0; i < n; i++) {
      fx.spawn({
        x: at.x + rand(-0.8, 0.8), y: at.y + rand(0.5, 1.6), z: at.z + rand(-0.8, 0.8), vx: rand(-5, 5), vy: rand(3, 8), vz: rand(-5, 5),
        gravity: 13, life: rand(0.9, 1.6), size: rand(0.08, 0.24), color: WOOD, shape: 'shard', rot: rand(0, 6), spin: rand(-9, 9), alpha: 1, hold: 0.7,
      });
    }
  }

  /** Her whistle: a white plume beside the funnel. */
  function whistle(st: Station): void {
    const w = place(st, { ...FUNNEL, y: FUNNEL.y - 0.6, z: FUNNEL.z + 0.6 });
    for (let i = 0; i < 16; i++) smoke.puff({ ...w, y: w.y + i * 0.05, vx: rand(-0.3, 0.3), vy: rand(2.5, 7), vz: rand(-0.3, 0.3), drag: 1.5, life: rand(0.8, 1.9), size: rand(0.25, 0.45), grow: 3.6, tint: STEAM });
  }

  /** The gun: a flash, a tongue of it, and the powder's bank rolling out along the shot and up. */
  function shot(at: V3, yaw: number): void {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    flashLight({ x: at.x + s, y: at.y + 0.4, z: at.z + c }, FLASH, 1.5, 12, 0.2);
    for (let i = 0; i < 4; i++) smoke.puff({ x: at.x + s * i * 0.55, y: at.y, z: at.z + c * i * 0.55, vx: s * 5, vz: c * 5, life: 0.09 + 0.03 * i, size: 1.7 - 0.3 * i, tint: FLASH, glow: 1 });
    for (let i = 0; i < 26; i++) {
      const on = rand(0, 1);
      smoke.puff({
        x: at.x + s * on * 2, y: at.y + rand(-0.2, 0.3), z: at.z + c * on * 2, vx: s * rand(2, 13) * on + rand(-1.2, 1.2), vy: rand(0.1, 1.5), vz: c * rand(2, 13) * on + rand(-1.2, 1.2),
        drag: 2.4, life: rand(1.2, 2.8), size: rand(0.5, 0.9), grow: 3, tint: POWDER,
      });
    }
  }

  g.events.on('Alert', ({ deed, ship, at }) => {
    const st = near(ship);
    if (!st) return;
    if (deed === 'comes' || deed === 'boarded') whistle(st);
    else if (deed === 'gun') shot(at, st.yaw);
    else if (deed === 'struck' || deed === 'shoulders') {
      burst({ ...at, y: st.y }, deed === 'struck' ? 1.3 : 0.9);
      splinters(deed === 'struck' ? { ...at, y: st.y + 0.6 } : at, deed === 'struck' ? 26 : 10);
    } else if (deed === 'driven') burst({ ...at, y: st.y }, 1.6);
  });
  g.events.on('BoltLanded', ({ owner, at, on, vel }) => { // her ball gone home: into him, a wet green gout; into the sea, a spout
    if (owner !== g.player.id || on === 'spent') return;
    if (on !== 'body') return burst({ ...at, y: at.y - 0.3 }, 1.1);
    const v = Math.hypot(vel.x, vel.z) || 1;
    flashLight(at, FLASH, 0.8, 8, 0.12);
    for (let i = 0; i < 18; i++) {
      const back = rand(1, 7);
      smoke.puff({
        x: at.x, y: at.y, z: at.z, vx: (-vel.x / v) * back + rand(-3, 3), vy: rand(0, 5), vz: (-vel.z / v) * back + rand(-3, 3),
        fall: 7, drag: 1.2, life: rand(0.5, 1.2), size: rand(0.4, 0.8), grow: 2.4, tint: i % 3 ? ICHOR : POWDER,
      });
    }
  });
  g.events.on('Rammed', () => {
    for (const st of where.values()) {
      for (const side of [-1, 1]) burst(place(st, { x: side * 1.6, y: 0, z: ALERT.stem - 1 }), 1.7);
      splinters(place(st, { x: 0, y: 2.4, z: ALERT.stem }), 22);
    }
  });

  return {
    steam(at, b, dt, time) {
      where.clear();
      where.set(0, { ...at });
      const [s, c] = [Math.sin(at.yaw), Math.cos(at.yaw)];
      puff += dt * (b.engine === 'ahead' || b.way === 'coming' ? 8 + 12 * b.steam : 5);
      for (; puff > 1; puff--) {
        const p = place(at, { x: FUNNEL.x + rand(-0.15, 0.15) - b.lie.roll * FUNNEL.y, y: FUNNEL.y, z: FUNNEL.z + rand(-0.15, 0.15) });
        const beat = 0.75 + 0.25 * Math.sin(time * (4 + 8 * b.steam)); // she breathes with her engine
        smoke.puff({
          ...p, vx: s * at.speed * 0.3 + rand(-0.2, 0.7), vy: rand(1.8, 2.8) * beat * (0.7 + 0.6 * b.steam), vz: c * at.speed * 0.3 + rand(-0.4, 0.4),
          drag: 0.42, life: rand(2.6, 5) * (0.7 + 0.5 * b.steam), size: rand(0.55, 0.85) * (0.8 + 0.5 * b.steam), grow: 4.2, tint: SOOT,
        });
      }
      const run = Math.max(0, at.speed);
      if (run < 2.5) return;
      drop += dt * run * 6;
      for (; drop > 1; drop--) { // off her stem, and along her side
        const side = Math.random() < 0.5 ? -1 : 1;
        const z = ALERT.stem - 1.6 - Math.random() ** 2 * 5;
        const p = place(at, { x: side * (0.3 + (ALERT.stem - 1.6 - z) * 0.42), y: 0.15, z });
        const out = side * rand(0.8, 2.2) * (0.5 + run / 14);
        fx.spawn({
          x: p.x, y: p.y, z: p.z, vx: c * out + s * run * 0.55, vy: rand(1.2, 3.4) * (0.4 + run / 14), vz: -s * out + c * run * 0.55,
          gravity: 9.5, life: rand(0.5, 0.95), size: rand(0.09, 0.24), color: SPRAY, shape: Math.random() < 0.3 ? 'disc' : 'streak', alpha: 0.7,
        });
      }
    },
    trail: (at) => smoke.puff({ x: at.x, y: at.y, z: at.z, vy: rand(0, 0.3), life: rand(0.35, 0.7), size: 0.3, grow: 2.2, tint: POWDER }),
    update: (dt) => smoke.update(dt),
  };
}
