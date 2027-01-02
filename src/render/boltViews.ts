/**
 * Bolts in flight (render only). Each is the body its caster's shot look names (render/shotLook.ts, built in shotShapes*.ts: a gout of
 * the sea, a torn page, a snake, a trilobed eye...), flown as its form flies
 * (pointing where it goes, turning over, spinning), and it flies where the simulation put it. A body is of its own matter, lit as the
 * world is (shaders/shotMatter.ts); some parts sway, swell or flap in the vertex shader. Its geometry is built ahead, in a
 * thread of its own (render/shotBodies.ts). One that burns (shotFire.ts) is wreathed in the book's flames and lit by them, not
 * by its thrower's light.
 */

import * as THREE from 'three';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { attackLook } from './attackLook';
import { HUE_LIGHT, type FlameHue } from './flameRamp';
import { stream, streaming } from './foeFire';
import { ELEMENTS } from './fxKit';
import { LAID_ORDER, laidAs } from './laidSoft';
import type { Rgb } from './palette';
import { SHOT_FRAG, SHOT_VERT } from './shaders/shotMatter';
import { bodyOf } from './shotBodies';
import { fireOf, flameSeats, type FlameSeat } from './shotFire';
import { FLIGHT } from './shotShapes';
import { shotLook, type ShotForm } from './shotLook';
import { worldUniforms } from './worldMaterial';

const CAPACITY = 64;

/** What the flames of each hue light their shot with. */
const LIGHT: Readonly<Record<FlameHue, Rgb>> = { warm: [1, 0.66, 0.34], ...HUE_LIGHT };

/** The shots of one form in the air, those that burn apart from those that do not. */
interface Flock {
  mesh: THREE.InstancedMesh;
  seeds: THREE.InstancedBufferAttribute;
  backs: THREE.InstancedBufferAttribute | null; // (of those that burn: the way their flames stream)
  seats: readonly FlameSeat[];
  n: number;
}

export interface BoltViews {
  update(alpha: number, time: number): void;
}

export function createBoltViews(scene: THREE.Scene, g: Game): BoltViews {
  const made = (more: THREE.ShaderMaterialParameters): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({ ...more, uniforms: { ...worldUniforms }, vertexShader: SHOT_VERT, fragmentShader: SHOT_FRAG, side: THREE.DoubleSide, depthWrite: true });
  const [plain, burning] = [made(laidAs(1)), made({ defines: { BURNS: '' } })];
  const flocks = new Map<string, Flock>();
  const flockOf = (form: ShotForm, burns: boolean): Flock => {
    const key = burns ? `${form}!` : form;
    let flock = flocks.get(key);
    if (!flock) {
      const geo = bodyOf(form);
      const seats = burns ? flameSeats(geo) : [];
      const seeds = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY), 1);
      const backs = burns ? new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY * 3), 3) : null;
      geo.setAttribute('aSeed', seeds);
      if (backs) geo.setAttribute('aBack', backs);
      const mesh = new THREE.InstancedMesh(geo, burns ? burning : plain, CAPACITY);
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.renderOrder = LAID_ORDER;
      mesh.setColorAt(0, new THREE.Color(1, 1, 1));
      scene.add(mesh);
      flocks.set(key, (flock = { mesh, seeds, backs, seats, n: 0 }));
    }
    return flock;
  };
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const turn = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const axis = new THREE.Vector3();
  const [AXIS_X, AXIS_Y, AXIS_Z] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
  const at = new THREE.Vector3();
  const seat = new THREE.Vector3();
  const size = new THREE.Vector3();
  const tint = new THREE.Color();
  const loosedIn = new Map<number, string | null>(); // each bolt's blow, read off its caster when first drawn (2026-12-07: Orne's salts, Hutchinson's lights)

  return {
    update(alpha, time) {
      for (const f of flocks.values()) f.n = 0;
      for (const [id, b] of g.ecs.c.bolt) {
        if (b.faction === 'player' && (b.pool?.fire || b.owner === g.player.id)) continue; // (a flask of oil; the ball of the Alert's gun, boats/alertView.ts)
        const tr = g.ecs.c.transform.get(id);
        if (!tr) continue;
        if (!loosedIn.has(id)) loosedIn.set(id, g.ecs.c.actor.get(b.owner)?.move ?? null);
        const look = shotLook(creatureOf(g, b.owner)?.id, b.lob, loosedIn.get(id), id);
        const hue = fireOf(look.form, look.color, ELEMENTS[attackLook(g, b.owner).motif].burns);
        const flock = flockOf(look.form, hue !== null);
        const { mesh, n } = flock;
        if (n >= CAPACITY) continue;
        const flight = FLIGHT[look.form];
        at.set(tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, tr.prev.y + (tr.pos.y - tr.prev.y) * alpha, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha);
        const seed = (id * 2.399) % (Math.PI * 2);
        const [vx, vy, vz] = [b.vel.x, b.vel.y, b.vel.z];
        const speed = Math.hypot(vx, vy, vz);
        const yaw = speed > 0.05 ? Math.atan2(vx, vz) : tr.prevYaw + (tr.yaw - tr.prevYaw) * alpha;
        const t = time * flight.rate + seed;
        if (flight.mode === 'tumble') q.setFromAxisAngle(axis.set(Math.sin(seed * 1.3), 1, Math.cos(seed * 0.7)).normalize(), t);
        else {
          q.setFromEuler(euler.set(flight.mode === 'point' && speed > 0.05 ? -Math.asin(Math.max(-1, Math.min(1, vy / speed))) : 0, yaw, 0));
          if (flight.mode === 'point') q.multiply(turn.setFromAxisAngle(AXIS_Z, t));
          else if (flight.mode === 'flip') q.multiply(turn.setFromAxisAngle(AXIS_X, t));
          else q.multiply(turn.setFromAxisAngle(AXIS_Y, flight.mode === 'turn' ? t : t * 0.2));
        }
        const s = b.radius * flight.size;
        mesh.setMatrixAt(n, m4.compose(at, q, size.set(s, s, s)));
        mesh.setColorAt(n, tint.setRGB(...(hue ? LIGHT[hue] : look.color)));
        flock.seeds.setX(n, seed);
        flock.n = n + 1;
        if (!hue) continue;
        const back = streaming(b.vel);
        flock.backs!.setXYZ(n, ...back);
        flock.seats.forEach((f, i) => {
          seat.set(...f.at).multiplyScalar(s).applyQuaternion(q).add(at);
          stream(seat, back, f.tall * s, hue, (id * 0.37 + i * 0.29) % 1, f.wide, f.form);
        });
      }
      for (const id of loosedIn.keys()) if (!g.ecs.c.bolt.has(id)) loosedIn.delete(id);
      for (const { mesh, seeds, backs, n } of flocks.values()) {
        mesh.count = n;
        mesh.visible = n > 0;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        seeds.needsUpdate = true;
        if (backs) backs.needsUpdate = true;
      }
    },
  };
}
