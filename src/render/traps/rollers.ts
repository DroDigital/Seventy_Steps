/**
 * What rolls (2026-12-31; rollerModels.ts builds each). It waits over the lane's far end on a perch no head comes near, in plain sight; trodden for, it grinds and rocks in its
 * seat, goes over the lip and is down on the floor as it begins to roll. It turns as fast as it comes, no faster, rides up on what is not round of it, leaps where the floor
 * is not even, and shakes it; at the end it breaks, and what is left lies there and crumbles. Then another comes down on the perch. Render only.
 */

import * as THREE from 'three';
import { ROLL_LOOK } from '../../data/trapLooksHeavy';
import { TRAP } from '../../data/tuning';
import { boulderAt } from '../../systems/dungeonTraps';
import { unitXZ } from '../../systems/trapHits';
import { LAYERS } from '../groundLayers';
import type { Rgb } from '../palette';
import { own, type Geo } from './kit';
import type { MakeTrap } from './made';
import { ROLLERS } from './rollerModels';
import { toWall } from './sway';
import { treadOf } from './tread';
import { bits, dust, dustOf, often } from './trapFx';

const L = ROLL_LOOK;
const R = TRAP.boulder.radius;
type Form = keyof typeof ROLLERS;
const SHED: Readonly<Record<Form, { a: Rgb; b: Rgb; long?: boolean; dust: number }>> = {
  hillstone: { a: [0.3, 0.22, 0.15], b: [0.44, 0.41, 0.36], dust: 0.32 }, lengstone: { a: [0.42, 0.4, 0.46], b: [0.68, 0.66, 0.66], dust: 0.34 }, cask: { a: [0.68, 0.56, 0.28], b: [0.46, 0.32, 0.18], long: true, dust: 0.28 },
};

const RUT_VERT = /* glsl */ `
varying vec2 vP;
void main() {
  vP = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const RUT_FRAG = /* glsl */ `
varying vec2 vP;
uniform float uTo;
uniform float uDark;
float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(12.99, 78.23))) * 43758.5); }
void main() {
  if (vP.y > uTo) discard;
  float edge = 0.2 + 0.09 * sin(vP.y * 3.1) + 0.05 * sin(vP.y * 8.3 + 1.0);
  float a = 1.0 - smoothstep(edge * 0.5, edge + 0.1, abs(vP.x + 0.04 * sin(vP.y * 1.7)));
  a *= uDark * (0.5 + 0.5 * grain(vP * 22.0)) * (0.7 + 0.3 * sin(vP.y * 5.3)) * smoothstep(0.0, 0.5, vP.y);
  if (a < 0.01) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}`;

/** How high its middle rides over a level floor at each turn of it about x. */
function rides(shape: readonly Geo[], steps = 72): (angle: number) => number {
  const high = Array.from({ length: steps }, (_, i) => {
    const [c, s] = [Math.cos((i / steps) * Math.PI * 2), Math.sin((i / steps) * Math.PI * 2)];
    let low = 0;
    for (const g of shape) { const p = g.getAttribute('position'); for (let k = 0; k < p.count; k += 2) low = Math.min(low, p.getY(k) * c - p.getZ(k) * s); }
    return -low;
  });
  return (angle) => { const t = ((((angle / (Math.PI * 2)) % 1) + 1) % 1) * steps; const i = Math.floor(t); return high[i % steps]! + (high[(i + 1) % steps]! - high[i % steps]!) * (t - i); };
}

export const makeBoulder: MakeTrap = (l, s) => {
  const { p } = l;
  const form = p.form as Form;
  const shed = SHED[form];
  const root = new THREE.Group();
  const way = unitXZ(p.from!, p.to!);
  const lane = new THREE.Group(); // its origin on the floor where the roll begins, +z the way it goes
  lane.position.set(p.from!.x - p.at.x, 0, p.from!.z - p.at.z);
  lane.rotation.y = Math.atan2(way.x, way.z);
  root.add(lane);
  const made = ROLLERS[form]();
  const { ball, shards } = made;
  ball.rotation.order = 'YXZ';
  const ride = rides(made.shape);
  const start = { x: p.from!.x - way.x * L.back, y: p.at.y, z: p.from!.z - way.z * L.back };
  const across = { x: way.z, z: -way.x }; // the lane's own x, in the world
  const high = p.top - p.at.y;
  const perch = made.perch({ walls: [toWall(l, s, start, { x: -across.x, z: -across.z }, L.perch, 2.4), toWall(l, s, start, across, L.perch, 2.4)], foot: L.perch + 0.38, high });
  perch.position.z = -L.back;
  lane.add(perch, ball);
  const seat = L.perch + 0.38 - 0.1;
  const rut = new THREE.ShaderMaterial({
    uniforms: { uTo: { value: 0 }, uDark: { value: 0 } }, vertexShader: RUT_VERT, fragmentShader: RUT_FRAG, transparent: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
  const track = new THREE.Mesh(new THREE.PlaneGeometry(0.9, way.len, 1, 1).rotateX(-Math.PI / 2).translate(0, 0.045, way.len / 2), rut);
  track.renderOrder = LAYERS.shadow;
  track.visible = false;
  lane.add(track);
  const flying = shards.map((q, i) => { lane.add(q.mesh); q.mesh.visible = false; return { ...q, i, pos: new THREE.Vector3(), v: new THREE.Vector3(), spin: new THREE.Vector3(), rest: false, gone: 1.2 * own(i, 95) }; });
  const tread = treadOf(l, s);
  const roof = dustOf(s.kit.wall);
  let since = 99; // seconds since it broke
  let [turned0, hop, hopV, beat, next] = [0, 0, 0, 0, 0];
  const spot = (x: number, y: number, z: number): { x: number; y: number; z: number } => ({ x: p.from!.x + across.x * x + way.x * z, y: p.at.y + y, z: p.from!.z + across.z * x + way.z * z });
  const grit = (n: number, x: number, y: number, z: number, r: number, up = 0): void => {
    if (n) bits(s.particles, spot(x, y, z), { n, r, out: 0.35, up, size: 0.028, color: shed.a, other: shed.b, long: shed.long, floor: p.at.y, life: 1.9 });
  };

  return {
    root,
    step(m) {
      tread.step(m);
      const { state, t } = l;
      const speed = { x: way.x, z: way.z };
      ball.visible = true;
      if (state === 'on') {
        const b = boulderAt(l);
        const gone = Math.hypot(b.x - p.from!.x, b.z - p.from!.z);
        const angle = gone / R;
        if (gone > next) { // a stone in its way
          next = gone + L.hop.every * (0.6 + 0.8 * Math.random());
          if (hop <= 0) hopV = Math.sqrt(2 * 9.8 * L.hop.by * (0.4 + 0.6 * Math.random()));
        }
        hopV -= 9.8 * m.dt;
        hop += hopV * m.dt;
        if (hop < 0) {
          if (hopV < -0.6 && m.near) grit(5, 0, 0.05, gone, 0.4, 1.2);
          hop = 0;
          hopV = hopV < -0.5 ? -hopV * 0.3 : 0;
        }
        ball.position.set(L.stray * Math.sin(gone * 1.3 + 0.4) * Math.min(1, gone), ride(angle + turned0) + hop, gone);
        ball.rotation.set(angle + turned0, 0.07 * Math.sin(gone * 1.1), form === 'hillstone' ? 0.09 * Math.sin(gone * 1.7) : 0.04 * Math.sin(gone * 1.7));
        rut.uniforms.uTo!.value = gone;
        rut.uniforms.uDark!.value = made.rut;
        track.visible = true;
        if (m.passed('on', 0) || (t <= 2 && beat === 0)) {
          beat = 1;
          if (m.near) {
            s.felt(p.from!, L.felt.land, 14);
            dust(s.particles, spot(0, 0.05, 0), { n: 18, r: 0.5, out: 1.9, up: 0.3, size: 0.4, alpha: 0.4, life: 1.4, color: s.dust });
            grit(16, 0, 0.05, 0, 0.5, 2.2);
          }
        }
        if (m.near) {
          if (t % L.felt.every === 0) s.felt(b, L.felt.by, L.felt.reach);
          for (let i = often(26, m.dt); i > 0; i--) dust(s.particles, spot((Math.random() - 0.5) * 0.8, 0.05, gone - 0.45), { n: 1, r: 0.15, out: 0.4, up: 0.45, size: 0.36, grow: 3, alpha: shed.dust, life: 1.2, color: s.dust, way: { x: speed.x * 1.6, y: 0.1, z: speed.z * 1.6 } });
          for (let i = often(40, m.dt); i > 0; i--) bits(s.particles, spot((Math.random() - 0.5) * 0.9, 0.04, gone + (Math.random() < 0.6 ? 0.45 : -0.4)), { n: 1, r: 0.06, out: 0.7, up: 2, size: 0.032, color: Math.random() < 0.5 ? s.dust : shed.a, other: shed.b, long: shed.long && Math.random() < 0.7, floor: p.at.y, way: { x: speed.x * 2.4, y: 0, z: speed.z * 2.4 } });
        }
        since = 99;
        return;
      }
      if (state === 'rest' && l.t < L.again[0] && track.visible) {
        if (m.passed('rest', 0) || (since > 90 && l.t < 30)) { // it has come to the end, and breaks
          since = 0;
          for (const q of flying) {
            const [x, y, z] = q.at;
            q.pos.set(x, y, z).applyEuler(ball.rotation).add(ball.position);
            q.mesh.quaternion.copy(ball.quaternion);
            const out = 1.3 + 1.7 * Math.random();
            q.v.set((q.pos.x / 0.6) * out + Math.random() - 0.5, 1.2 + 2.4 * Math.random(), 0.9 + 1.9 * Math.random() * (z > -0.2 ? 1 : 0.4) - 0.9 * (q.i % 3 === 0 ? 1 : 0));
            q.spin.set(Math.random() * 14 - 5, Math.random() * 10 - 5, Math.random() * 12 - 6);
            q.rest = false;
            q.mesh.scale.setScalar(1);
          }
          if (m.near) {
            s.felt(p.to!, L.felt.land, 12);
            const e = way.len;
            dust(s.particles, spot(0, 0.3, e), { n: 22, r: 0.6, out: 1.8, up: 0.7, size: 0.5, grow: 3, alpha: 0.42, life: 1.7, color: form === 'cask' ? [0.5, 0.42, 0.3] : shed.b });
            bits(s.particles, spot(0, 0.5, e), { n: 46, r: 0.5, out: 2.3, up: 3, size: 0.05, color: shed.a, other: shed.b, long: shed.long, floor: p.at.y, life: 2 });
          }
        }
      }
      // what is left of it
      since += m.dt;
      const lying = since < 90;
      rut.uniforms.uDark!.value = made.rut * Math.max(0, 1 - Math.max(0, since - 1) / 4);
      if (lying && since > 5) track.visible = false;
      for (const q of flying) {
        const k = Math.min(1, Math.max(0, (since - L.lies - q.gone) / 0.7));
        q.mesh.visible = lying && k < 1;
        if (!q.mesh.visible) continue;
        if (!q.rest) {
          q.v.y -= 9.8 * m.dt;
          q.pos.addScaledVector(q.v, m.dt);
          q.mesh.rotation.x += q.spin.x * m.dt;
          q.mesh.rotation.y += q.spin.y * m.dt;
          q.mesh.rotation.z += q.spin.z * m.dt;
          if (q.pos.y < q.r) {
            q.pos.y = q.r;
            q.v.set(q.v.x * 0.5, -q.v.y * 0.28, q.v.z * 0.5);
            q.spin.multiplyScalar(0.42);
            if (m.near && q.v.y > 0.5) dust(s.particles, spot(q.pos.x, 0.03, q.pos.z), { n: 1, r: 0.05, out: 0.4, up: 0.2, size: 0.2, alpha: 0.3, life: 0.8, color: s.dust });
            if (q.v.y < 0.35) q.rest = true;
          }
        } else if (form === 'cask') { // a stave falls flat
          const e = q.mesh.rotation;
          e.x += (Math.round(e.x / Math.PI) * Math.PI - e.x) * Math.min(1, m.dt * 9);
          e.z += (Math.round(e.z / Math.PI) * Math.PI - e.z) * Math.min(1, m.dt * 9);
        }
        q.mesh.position.copy(q.pos);
        q.mesh.position.y -= k * q.r * 1.6;
        q.mesh.scale.set(1 - 0.25 * k, 1 - 0.8 * k, 1 - 0.25 * k);
        if (m.near && k > 0) for (let i = often(7, m.dt); i > 0; i--) { grit(1, q.pos.x, q.r, q.pos.z, q.r, 0.4); dust(s.particles, spot(q.pos.x, 0.05, q.pos.z), { n: 1, r: 0.12, out: 0.15, up: 0.2, size: 0.18, alpha: 0.26, life: 1, color: shed.b }); }
      }
      // the one on the perch
      beat = 0;
      hop = hopV = 0;
      next = 1.2 + Math.random();
      const base = seat + R;
      if (state === 'rest' && lying) {
        const [from, to] = L.again;
        const k = (l.t - from) / (to - from);
        ball.visible = k > 0;
        const fall = Math.min(1, k * 1.7);
        const after = Math.max(0, k * 1.7 - 1);
        ball.position.set(0, base + (high + 1 - base) * (1 - fall * fall) + 0.1 * Math.abs(Math.sin(after * 9)) * Math.exp(-after * 6), -L.back);
        ball.rotation.set(-1.2 * (1 - fall) + 0.1 * Math.sin(after * 11) * Math.exp(-after * 4), 0, 0);
        turned0 = 0;
        if (fall >= 1 && beat === 0 && after > 0 && after < 0.06 && m.near) {
          s.felt(p.from!, 0.05, 12);
          grit(8, 0, seat, -L.back, 0.6);
          dust(s.particles, spot(0, seat, -L.back), { n: 6, r: 0.5, out: 0.7, up: 0, size: 0.3, alpha: 0.3, life: 1.3, color: roof });
        }
        return;
      }
      const w = state === 'warn' ? t : 0;
      const tip = Math.max(0, (w - (TRAP.boulder.warn - L.tip)) / L.tip);
      if (tip <= 0) {
        const k = w / (TRAP.boulder.warn - L.tip);
        const shove = form === 'cask' ? Math.max(0, Math.sin(k * Math.PI * 5)) ** 3 : 1; // (the cask is shoved, and shoved again)
        const rock = w ? L.rock * k * (0.35 + 0.65 * Math.sin(w * 0.42) * shove) : 0;
        ball.rotation.set(rock, 0, w ? 0.02 * Math.sin(w * 1.9) * k : 0);
        ball.position.set(w ? 0.012 * k * Math.sin(w * 2.3) : 0, base, -L.back + rock * R);
        if (w && m.near) {
          grit(often(50 * k, m.dt), 0, seat - 0.3, -L.back + 0.6, 0.6);
          if (often(16 * k, m.dt)) dust(s.particles, spot((Math.random() - 0.5) * 1.6, seat - 0.25, -L.back + 0.6), { n: 1, r: 0.2, out: 0.1, up: -0.7, size: 0.24, alpha: 0.34, life: 1.3, sink: 0.5, color: roof });
          if (t % 9 === 0) s.felt(p.from!, 0.02 + 0.02 * k, 16);
        }
      } else { // over the lip, and down
        const u = Math.min(1, tip / 0.42);
        const z = -L.back + L.back * (tip < 0.42 ? 0.62 * u * u : 0.62 + 0.38 * ((tip - 0.42) / 0.58));
        const f = Math.max(0, (tip - 0.3) / 0.7);
        turned0 = (z + L.back) / R;
        ball.position.set(0, base - (base - ride(turned0)) * f * f, z);
        ball.rotation.set(turned0, 0, 0);
        turned0 = L.back / R;
        if (m.near) grit(often(60, m.dt), 0, Math.max(0.3, ball.position.y - 0.6), z, 0.5);
      }
    },
    drop: () => rut.dispose(),
  };
};
