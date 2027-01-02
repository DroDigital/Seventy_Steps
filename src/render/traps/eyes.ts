/**
 * What watches from under a ceiling (2026-12-31), marks where the investigator stands, and strikes there: the dreamer's own eye, in a knot of arms that uncurls from
 * it; a congeries of globes that slide over one another in the void and draw up in rings about the greatest; a tarnished glass hung in a crypt, and what comes up out of the depth of it
 * to lay its hand on the pane; eyes, and eyes, in the black of a hole in a ceiling. Each is half asleep until it has chosen; then it opens, comes round and
 * holds still, and the light of its look gathers on the floor where it will fall. The ring there is the ways' (render/wayFx.ts). Render only.
 */

import * as THREE from 'three';
import { EYE_LOOK } from '../../data/trapLooksEyes';
import { TRAP } from '../../data/tuning';
import { ADDED } from '../blend';
import { flashLight } from '../flashLights';
import { tint } from '../meshKit';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { CLEAR_GLASS } from '../worldMaterial';
import { eyeball, lid, pupil } from './eyeballs';
import { bar, chain, DARK, faceted, flat, IRON, join, laid, lightOf, mesh, METAL, OAK, own, plate, rough, shade, stuff, tube, WOOD, type Geo, type P3 } from './kit';
import type { MakeTrap, TrapStage } from './made';
import { bits, dust, dustOf } from './trapFx';

/** Something that watches: how far open it is (0 asleep, 0.35 waiting, 1 struck wide), how near the end of its warning, and the start it gives as it strikes. */
interface Watching { root: THREE.Object3D; look(open: number, warn: number, start: number, time: number, dt: number, toMe: THREE.Vector3): void; drop?(): void }

const K = EYE_LOOK;
const ease = (a: number, b: number, rate: number, dt: number): number => a + (b - a) * (1 - Math.exp(-rate * dt));
const wet = (glow: number): THREE.ShaderMaterial => lightOf(glow, { gloss: [1, 48, 0.7] });
const PELT = (): THREE.ShaderMaterial => stuff('wet flesh', { texture: 'cloth', neutralCloth: true, gloss: [0.55, 22, 0.3] });

/** A body turned toward a place, slowly: its `yaw` and `pitch` come round at `rate`. */
function turning(o: THREE.Object3D, rate: number): (to: THREE.Vector3, dt: number, most?: number) => void {
  let [yaw, pitch] = [NaN, 0];
  o.rotation.order = 'YXZ';
  return (to, dt, most = 1.3) => {
    const [y, p] = [Math.atan2(to.x, to.z), Math.max(-most, Math.min(most, -Math.atan2(to.y, Math.hypot(to.x, to.z))))];
    if (Number.isNaN(yaw)) [yaw, pitch] = [y, p];
    yaw += Math.atan2(Math.sin(y - yaw), Math.cos(y - yaw)) * (1 - Math.exp(-rate * dt));
    pitch = ease(pitch, p, rate, dt);
    o.rotation.set(pitch, yaw, 0);
  };
}

/** A form between two shapes of the same faces, blended as asked. */
function between(a: Geo, b: Geo, m: THREE.Material): { mesh: THREE.Mesh; set(k: number, sway: (i: number, v: THREE.Vector3) => void): void } {
  const geo = a.clone();
  const [p, n] = [geo.getAttribute('position') as THREE.BufferAttribute, geo.getAttribute('normal') as THREE.BufferAttribute];
  p.setUsage(THREE.DynamicDrawUsage);
  n.setUsage(THREE.DynamicDrawUsage);
  const [pa, pb, na, nb] = [a.getAttribute('position'), b.getAttribute('position'), a.getAttribute('normal'), b.getAttribute('normal')];
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  const body = mesh(geo, m);
  body.frustumCulled = false;
  return {
    mesh: body,
    set(k, sway) {
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(pa, i).lerp(w.fromBufferAttribute(pb, i), k);
        sway(i, v);
        p.setXYZ(i, v.x, v.y, v.z);
        v.fromBufferAttribute(na, i).lerp(w.fromBufferAttribute(nb, i), k).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
      }
      p.needsUpdate = n.needsUpdate = true;
    },
  };
}

function dreamer(s: TrapStage): Watching {
  const { radius: r, arms } = K.dreamer;
  const root = new THREE.Group();
  const body = new THREE.Group();
  const eye = new THREE.Group();
  const lit = wet(0.1);
  const black = wet(0);
  const hide: Rgb = [0.27, 0.36, 0.26];
  eye.add(mesh(eyeball({ r, white: [0.62, 0.62, 0.42], blood: [0.36, 0.22, 0.16], iris: [0.74, 0.62, 0.18], rim: [0.12, 0.2, 0.09], wide: 0.72, seed: 3 }), lit));
  const slit = mesh(pupil(r, 'bar', 0.6), black);
  eye.add(slit);
  const lids = [true, false].map((up) => { const q = mesh(lid(r, up, hide, [0.4, 0.3, 0.26], up ? 1 : 2, 1.6), PELT()); body.add(q); return q; });
  body.add(eye);
  const cuts = 30, sides = 8;
  const shapes = Array.from({ length: arms }, (_, i) => {
    const a = (i / arms) * Math.PI * 2 + own(i, 4) * 0.4;
    const [c, q, turn] = [Math.cos(a), Math.sin(a), (own(i, 5) - 0.5) * 1.6];
    const long = 0.85 + 0.5 * own(i, 6);
    const thick = (t: number): number => r * (0.24 * (1 - t) ** 0.8 + 0.018);
    const paint = (t: number): Rgb => scaleRgb(mixRgb(hide, [0.5, 0.5, 0.36], 0.3 + 0.3 * Math.sin(t * 60)), 0.65 + 0.5 * own(i, 8) - 0.2 * t);
    const round = (t: number, over: number): P3 => { const [f, o] = [Math.PI * (0.92 - 0.86 * t), r * over]; const b = a + turn * t; return [Math.sin(f) * Math.cos(b) * o, Math.sin(f) * Math.sin(b) * o, Math.cos(f) * o]; };
    const shut = Array.from({ length: 7 }, (_, k) => round(k / 6, 1.2 + 0.08 * own(i * 7 + k, 9)));
    const open = Array.from({ length: 7 }, (_, k): P3 => { const t = k / 6; const curl = t * t * 3.4 * (own(i, 11) > 0.5 ? 1 : -1); const o = r * (0.5 + 1.75 * t * long); const hang = r * (0.75 + 1.15 * Math.max(0, q)) * t ** 1.8 * long; return [c * o * 1.08 - q * curl * r * 0.2, q * o + c * curl * r * 0.2 - hang, r * (-0.85 + 0.34 * t - 0.95 * t * t)]; }); // borne out from behind it, and hanging
    return { i, form: between(tube(shut, thick, paint, sides, cuts), tube(open, thick, paint, sides, cuts), PELT()) };
  });
  for (const { form } of shapes) body.add(form.mesh);
  root.add(body);
  const [carry, turnEye] = [turning(body, K.turn.body), new THREE.Vector3()];
  let [wide, blink] = [0.3, 0];
  return {
    root,
    look(open, warn, start, time, dt, toMe) {
      carry(toMe, dt);
      wide = ease(wide, open, open > wide ? 9 : 1.5, dt);
      blink = Math.max(0, blink - dt * 5);
      if (open < 0.5 && blink === 0 && Math.random() < dt * 0.22) blink = 2;
      const shutNow = Math.min(1, Math.max(0, 1 - Math.abs(blink - 1)));
      const gap = (0.2 + 0.92 * wide) * (1 - shutNow);
      lids[0]!.rotation.x = -gap;
      lids[1]!.rotation.x = gap * 0.86;
      turnEye.copy(toMe).applyQuaternion(body.quaternion.clone().invert());
      eye.rotation.set(-Math.atan2(turnEye.y, turnEye.z) * 0.8 + 0.02 * Math.sin(time * 1.7), Math.atan2(turnEye.x, turnEye.z) * 0.8 + 0.03 * Math.sin(time * 2.3), 0);
      slit.scale.set(1, 1.15 - 0.72 * warn + 0.9 * start, 1);
      lit.uniforms.uEmissive!.value = 0.1 + 0.22 * wide + 0.4 * warn + 0.5 * start;
      for (const { i, form } of shapes) {
        const late = Math.min(1, Math.max(0, wide * 1.25 - 0.25 * own(i, 12)));
        const beat = time * (0.7 + 0.5 * own(i, 13)) + i * 2.4;
        form.set(late * late * (3 - 2 * late), (_n, v) => {
          const out = Math.hypot(v.x, v.y, v.z) / r - 0.9;
          const k = Math.max(0, out) * r * (0.13 - 0.09 * warn);
          v.x += Math.sin(beat + out * 3.1) * k;
          v.y += Math.cos(beat * 1.13 + out * 2.7) * k;
          v.z += Math.sin(beat * 0.8 + out * 2.2) * k + start * 0.12 * Math.max(0, out);
        });
      }
      body.position.y = 0.1 * Math.sin(time * 0.6);
      if (Math.random() < dt * 1.6) bits(s.particles, body.getWorldPosition(new THREE.Vector3()), { n: 1, r: r, out: 0.02, up: 0, size: 0.03, color: [0.4, 0.5, 0.36], life: 1.6 }); // slime
    },
    drop: () => { lit.dispose(); black.dispose(); },
  };
}

function congeries(): Watching {
  const root = new THREE.Group();
  const { globes: n, inner, reach, rings } = K.congeries;
  const hues: Rgb[] = [[0.62, 0.42, 0.86], [0.36, 0.66, 0.78], [0.8, 0.5, 0.66], [0.46, 0.78, 0.6], [0.82, 0.72, 0.5], [0.42, 0.46, 0.88]];
  const list = Array.from({ length: n }, (_, i) => {
    const r = i === 0 ? 0.3 : i <= inner ? 0.12 + 0.07 * own(i, 2) : 0.07 + 0.09 * own(i, 2);
    const [one, two] = [hues[i % hues.length]!, hues[(i * 5 + 2) % hues.length]!];
    const g = laid(tint(new THREE.IcosahedronGeometry(r, 4), [1, 1, 1]));
    shade(g, (x, y, z) => { // the skin of a bubble: bands of one colour into another, dark between
      const t = 0.5 + 0.5 * Math.sin((x * 1.3 + y * 2.1 + z) * (7 / r) * 0.2 + 2.2 * rough(x / r, y / r, z / r, i));
      return scaleRgb(mixRgb(one, two, t), 0.35 + 0.8 * Math.abs(Math.sin(t * 3 + y / r)));
    });
    g.computeVertexNormals();
    const m = lightOf(0.2, { gloss: [1, 34, 0.8] });
    const globe = mesh(g, m);
    root.add(globe);
    return { globe, m, r, a: own(i, 3) * 6.28, b: own(i, 4) * 6.28, far: i === 0 ? 0.16 : reach * (0.5 + 0.5 * own(i, 5)), pace: 0.25 + 0.5 * own(i, 6), at: new THREE.Vector3(), i };
  });
  const [aim, side, up, goal] = [new THREE.Vector3(0, -0.4, 1).normalize(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let drawn = 0;
  return {
    root,
    look(open, warn, start, time, dt, toMe) {
      goal.copy(toMe).normalize();
      aim.lerp(goal, 1 - Math.exp(-K.turn.eye * dt)).normalize();
      side.set(aim.z, 0, -aim.x).normalize();
      up.crossVectors(aim, side);
      drawn = ease(drawn, open > 0.5 ? Math.min(1, 0.35 + warn) : 0, open > 0.5 ? 8 : 1.4, dt);
      for (const q of list) {
        const [a, b] = [q.a + time * q.pace, q.b + time * q.pace * 0.63];
        goal.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(q.far * (1 + 0.14 * Math.sin(time * 1.1 + q.i)));
        const first = q.i <= inner; // drawn up, they stand in two rings about the great one, wheeling against each other: it is looking
        const turn = q.i === 0 ? 0 : first ? ((q.i - 1) / inner) * Math.PI * 2 + time * 0.9 : ((q.i - 1 - inner) / (n - 1 - inner)) * Math.PI * 2 - time * 0.6;
        const wide = q.i === 0 ? 0 : (first ? rings[0] : rings[1]) * (1.12 - 0.24 * warn + 0.5 * start);
        const k = drawn * drawn * (3 - 2 * drawn);
        q.at.copy(goal).multiplyScalar(1 - k).addScaledVector(aim, (q.i === 0 ? 0.1 + 0.16 * warn : first ? 0.04 : -0.1) * k).addScaledVector(side, Math.cos(turn) * wide * k).addScaledVector(up, Math.sin(turn) * wide * k);
        q.globe.position.copy(q.at);
        q.globe.rotation.set(time * q.pace, time * q.pace * 1.7, q.a);
        q.globe.scale.setScalar((1 + 0.08 * Math.sin(time * 2.1 + q.i * 1.9)) * (1 + 0.35 * start));
        q.m.uniforms.uEmissive!.value = 0.2 + 0.1 * Math.sin(time * 1.3 + q.i) + 0.4 * warn * (q.i === 0 ? 1.2 : 0.35) + 0.6 * start;
      }
    },
    drop: () => { for (const q of list) q.m.dispose(); },
  };
}

/** Who comes up in the glass: a thing long dead, a hand held out. Flat-backed; +z is toward the pane. */
function outsider(): Geo {
  const bone: Rgb = [0.6, 0.58, 0.48], hole: Rgb = [0.02, 0.018, 0.02];
  const skull = laid(tint(new THREE.SphereGeometry(0.135, 20, 16), bone));
  const p = skull.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    let [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    if (y < 0) { x *= 1 + y * 2.6; z *= 1 + y * 0.6; y *= 1.5; }
    const socket = Math.max(0, 1 - Math.hypot((Math.abs(x) - 0.052) / 0.036, (y - 0.008) / 0.032));
    if (z > 0) z -= 0.05 * socket + 0.04 * Math.max(0, 1 - Math.hypot(x / 0.045, (y + 0.125) / 0.034));
    p.setXYZ(i, x, y, z);
  }
  shade(skull, (x, y, z) => {
    if (z < 0) return 0.4;
    if (Math.hypot((Math.abs(x) - 0.052) / 0.038, (y - 0.008) / 0.034) < 1 || Math.hypot(x / 0.013, (y + 0.052) / 0.022) < 1 || Math.hypot(x / 0.046, (y + 0.125) / 0.034) < 1) return [hole[0] / bone[0], hole[1] / bone[1], hole[2] / bone[2]];
    return 0.72 + 0.35 * rough(x * 30, y * 30, z * 20, 3);
  });
  skull.computeVertexNormals();
  const rag: Rgb = [0.24, 0.23, 0.2];
  const cloak = tube([[0, 0.02, -0.06], [0, -0.16, -0.08], [0, -0.42, -0.1], [0, -0.9, -0.1]], (t) => 0.1 + 0.19 * Math.min(1, t * 2.2), (t) => scaleRgb(rag, 0.5 + 0.7 * own(Math.floor(t * 20), 3)), 14, 18);
  shade(cloak, (x, y) => 0.6 + 0.5 * Math.abs(Math.sin(x * 38 + y * 4)));
  const parts: Geo[] = [skull, cloak, tube([[0.2, -0.24, -0.05], [0.27, -0.44, 0.03], [0.24, -0.26, 0.12], [0.22, -0.16, 0.17]], (t) => 0.036 - 0.016 * t, scaleRgb(bone, 0.7), 7)];
  const palm: P3 = [0.22, -0.13, 0.185];
  parts.push(laid(tint(new THREE.SphereGeometry(0.04, 10, 8).scale(1, 1.15, 0.4).translate(...palm), scaleRgb(bone, 0.8))));
  for (let i = 0; i < 5; i++) { // fingers spread upon the pane
    const a = i === 4 ? -1.25 : -0.5 + i * 0.36;
    const long = i === 4 ? 0.075 : 0.125 - 0.012 * Math.abs(i - 1.4);
    parts.push(tube([palm, [palm[0] + Math.sin(a) * long * 0.62, palm[1] + Math.cos(a) * long * 0.62, palm[2] - 0.004], [palm[0] + Math.sin(a) * long * 1.25, palm[1] + Math.cos(a) * long * 1.25, palm[2] + 0.012]], (t) => 0.0125 - 0.005 * t + 0.003 * Math.sin(t * 9), scaleRgb(bone, 0.9), 6, 8));
  }
  return join(parts);
}

function glass(room: number): Watching {
  const { wide: w, tall: h, deep } = K.mirror;
  const root = new THREE.Group();
  const hung = new THREE.Group();
  const gilt = (k: number): Rgb => mixRgb([1.05, 0.82, 0.38], [0.42, 0.33, 0.22], own(k, 3) ** 2);
  const arch = (r: number, foot: number, n: number): [number, number][] => { // a pointed arch, from its left foot over to its right
    const [half, spring] = [r, h * 0.16];
    const side = Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = (i / n) * (Math.PI / 3); return [half - 2 * half * Math.cos(a) + (0), spring + 2 * half * Math.sin(a)]; });
    return [[-half, foot], ...side, ...side.slice(0, -1).reverse().map(([x, y]): [number, number] => [-x, y]), [half, foot]];
  };
  const [inner, outer] = [arch(w * 0.38, -h * 0.44, 10), arch(w * 0.5, -h * 0.5, 10)];
  const frame = plate(outer, 0.09, [0.4, 0.3, 0.14], [[...inner].reverse()], 0.02);
  shade(frame, (x, y) => { const g = gilt(Math.floor(x * 14) * 31 + Math.floor(y * 14)); return [g[0] / 0.4, g[1] / 0.3, g[2] / 0.14]; });
  const bead: Geo[] = [];
  const middle = arch(w * 0.44, -h * 0.47, 10);
  const path = middle.map(([x, y]): P3 => [x, y, 0.045]);
  bead.push(tube(path, (t) => 0.017 + 0.006 * Math.sin(t * 190), (t) => gilt(Math.floor(t * 60)), 6, 120));
  const crest: Geo[] = [faceted(plate([[-0.08, 0], [-0.13, 0.1], [-0.05, 0.13], [0, 0.26], [0.05, 0.13], [0.13, 0.1], [0.08, 0]], 0.05, gilt(4), [], 0.014)).translate(0, h * 0.16 + w * 0.8, 0)];
  hung.add(mesh(join([frame, ...bead, ...crest]), METAL()));
  const back = join([flat(tint(new THREE.PlaneGeometry(w * 0.9, h * 1.02).translate(0, 0.08, -deep), [0.02, 0.02, 0.024])), bar(w * 0.86, 0.02, deep, 0, -h * 0.45, -deep / 2, [0.05, 0.045, 0.04]), bar(0.02, h * 0.9, deep, -w * 0.41, -0.02, -deep / 2, [0.06, 0.055, 0.05]), bar(0.02, h * 0.9, deep, w * 0.41, -0.02, -deep / 2, [0.06, 0.055, 0.05])]);
  hung.add(mesh(back, stuff('void', { texture: 'cloth', neutralCloth: true })));
  const pale = lightOf(0);
  const who = mesh(outsider().scale(0.92, 0.92, 0.92), pale);
  hung.add(who);
  const shape = new THREE.Shape(inner.map(([x, y]) => new THREE.Vector2(x, y)));
  const pane = mesh(laid(tint(new THREE.ShapeGeometry(shape).translate(0, 0, 0.004), [0.5, 0.56, 0.62])), stuff('pane', { ...CLEAR_GLASS, opacity: 0.2 }));
  pane.castShadow = false;
  hung.add(pane);
  const crack: Geo[] = []; // where the hand has been laid before
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + own(i, 21) * 0.5;
    const long = 0.12 + 0.24 * own(i, 22);
    const [cx, cy] = [0.2, -0.1];
    crack.push(tube([[cx, cy, 0.008], [cx + Math.cos(a) * long * 0.5 + 0.012 * (own(i, 23) - 0.5), cy + Math.sin(a) * long * 0.5, 0.008], [cx + Math.cos(a + 0.12) * long, cy + Math.sin(a + 0.12) * long, 0.008]].map(([x, y, z]): P3 => [Math.max(-w * 0.37, Math.min(w * 0.37, x!)), y!, z!]), 0.0018, [0.7, 0.76, 0.8], 3, 6));
  }
  hung.add(mesh(join(crack), PELT()));
  root.add(hung);
  const drop = Math.max(0.2, room - 0.02);
  const chains = [-1, 1].map((k) => { const c = mesh(chain(k * w * 0.36, drop, 0, drop - h * 0.16 - w * 0.3, scaleRgb(IRON, 0.8), 0.12, 0.013), METAL()); root.add(c); return c; });
  const carry = turning(hung, K.turn.body);
  let [near, was] = [0, 0];
  return {
    root,
    look(open, warn, start, time, dt, toMe) {
      carry(toMe, dt, 0.55);
      const swing = Math.atan2(Math.sin(hung.rotation.y - was), Math.cos(hung.rotation.y - was)) / Math.max(dt, 1e-3);
      was = hung.rotation.y;
      hung.rotation.z = 0.02 * Math.sin(time * 0.9) + 0.03 * Math.max(-1, Math.min(1, swing)) + start * 0.05 * Math.sin(time * 40);
      for (const c of chains) c.rotation.y = hung.rotation.y;
      near = ease(near, open > 0.5 ? Math.min(1, 0.45 + warn * 0.7) : 0.12 + 0.1 * Math.sin(time * 0.4), open > 0.5 ? 6 : 0.8, dt);
      who.position.set(0.03 * Math.sin(time * 0.7) * (1 - near), 0.16 + 0.012 * Math.sin(time * 1.3), -deep * 0.95 + (deep - 0.2) * near + 0.03 * start);
      who.rotation.z = 0.06 * Math.sin(time * 0.5) * (1 - warn) + 0.14 * warn; // its head goes over, as if to see better
      pale.uniforms.uEmissive!.value = 0.22 * near + 0.75 * warn + 0.7 * start;
      who.visible = near > 0.06;
    },
    drop: () => pale.dispose(),
  };
}

function manyEyes(s: TrapStage, room: number): Watching {
  const root = new THREE.Group();
  const { pairs, spread } = K.eyes;
  const top = Math.min(1.2, room);
  // The ceiling's hole: boards broken down round it, laths, and the dark that bulges out of it.
  const wood: Geo[] = [];
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * Math.PI * 2 + own(i, 2) * 0.2;
    const [long, down] = [0.3 + 0.4 * own(i, 3), 0.25 + 0.9 * own(i, 4)];
    const b = bar(0.1 + 0.05 * own(i, 5), 0.022, long, 0, 0, -long / 2 + 0.05, scaleRgb(OAK, 0.45 + 0.4 * own(i, 6)), 0.005);
    wood.push(b.rotateZ((own(i, 7) - 0.5) * 0.5).rotateX(-down).rotateY(a).translate(Math.sin(a) * (spread * 0.98), top - 0.03, Math.cos(a) * (spread * 0.98)));
  }
  root.add(mesh(join(wood), WOOD()));
  const dark = laid(tint(new THREE.SphereGeometry(1, 36, 22), DARK));
  const body = mesh(dark, stuff('dark', { texture: 'cloth', neutralCloth: true, gloss: [0.25, 12, 0.2] }));
  const p = dark.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 + 0.13 * rough(x * 0.8, y * 0.8, z * 0.8, 6);
    p.setXYZ(i, x * spread * k, y * 0.62 * k, z * spread * k);
  }
  dark.computeVertexNormals();
  body.position.y = top - 0.18;
  root.add(body);
  const colours: [Rgb, Rgb][] = [[[0.8, 0.62, 0.16], [0.2, 0.1, 0.03]], [[0.78, 0.3, 0.2], [0.22, 0.04, 0.03]], [[0.6, 0.7, 0.5], [0.1, 0.16, 0.1]], [[0.74, 0.72, 0.66], [0.2, 0.18, 0.16]]];
  const lit = wet(0.3);
  const ink = wet(0);
  const eyes = Array.from({ length: pairs * 2 }, (_, i) => {
    const pair = Math.floor(i / 2);
    const r = 0.052 + 0.075 * own(pair, 2) ** 2;
    const a = pair * 2.4 + own(pair, 3);
    const f = 0.35 + 0.95 * Math.sqrt((pair + 0.4) / pairs); // radians from straight down
    const off = (i % 2 ? 1 : -1) * r * 1.5;
    const at = new THREE.Vector3(Math.sin(a) * Math.sin(f) * spread * 0.98 + Math.cos(a) * off, -Math.cos(f) * 0.62, Math.cos(a) * Math.sin(f) * spread * 0.98 - Math.sin(a) * off);
    const [iris, rim] = colours[pair % colours.length]!;
    const holder = new THREE.Group();
    holder.position.copy(at).multiplyScalar(0.99).add(new THREE.Vector3(0, top - 0.18, 0));
    const ball = new THREE.Group();
    const spot = mesh(pupil(r, pair % 3 === 1 ? 'slit' : 'round', pair % 3 === 1 ? 0.5 : 0.3), ink);
    ball.add(mesh(eyeball({ r, white: [0.66, 0.6, 0.5], blood: [0.5, 0.12, 0.1], iris, rim, wide: 0.7, seed: pair }), lit), spot);
    const lids = [true, false].map((up) => { const q = mesh(lid(r, up, [0.045, 0.036, 0.036], [0.2, 0.09, 0.08], i, 1), PELT()); holder.add(q); return q; });
    holder.add(ball);
    root.add(holder);
    return { holder, spot, lids, pair, carry: turning(holder, K.turn.eye * (0.4 + 0.9 * own(pair, 8))), gap: 0, shut: own(pair, 9) * 4, late: own(pair, 10), on: own(pair, 11) };
  });
  const to = new THREE.Vector3();
  let dusty = 0;
  return {
    root,
    look(open, warn, start, time, dt, toMe) {
      body.scale.setScalar(1 + 0.02 * Math.sin(time * 1.1) + 0.05 * warn);
      for (const e of eyes) {
        e.shut -= dt * (open > 0.5 ? 0 : 1);
        if (e.shut < -0.16) e.shut = 1.4 + 4 * own(Math.floor(time * 3), e.pair);
        const wakes = open > 0.5 ? 1 : e.on > 0.45 ? 0.5 : 0.0; // some sleep, until all of them look
        const goal = e.shut < 0 ? 0 : wakes * (0.55 + 0.5 * Math.min(1, warn * 1.4)) + 0.25 * start;
        e.gap = ease(e.gap, goal, open > 0.5 ? 5 + 9 * (1 - e.late) : 16, dt);
        e.lids[0]!.rotation.x = -1.25 * e.gap;
        e.lids[1]!.rotation.x = 1.05 * e.gap;
        to.copy(toMe).sub(e.holder.position);
        if (open < 0.5 && e.late > 0.6) to.x += 1.6 * Math.sin(time * 0.7 + e.pair * 2); // (not all of them look at you yet)
        e.carry(to, dt, 1.5);
        e.spot.scale.setScalar(1.15 - 0.5 * warn + 0.5 * start);
      }
      lit.uniforms.uEmissive!.value = 0.3 + 0.35 * warn + 0.4 * start;
      dusty += dt;
      if (dusty > 0.5 && warn > 0) {
        dusty = 0;
        const c = root.getWorldPosition(new THREE.Vector3());
        c.y += top - 0.1;
        bits(s.particles, c, { n: 3, r: spread, out: 0.05, up: 0, size: 0.03, color: dustOf('plaster'), life: 2 });
      }
    },
    drop: () => { lit.dispose(); ink.dispose(); },
  };
}

const BEAM_VERT = /* glsl */ `
varying vec2 vP;
varying float vFace;
void main() {
  vP = uv;
  vec4 at = modelViewMatrix * vec4(position, 1.0);
  vFace = abs(dot(normalize(normalMatrix * normal), normalize(-at.xyz)));
  gl_Position = projectionMatrix * at;
}`;
const BEAM_FRAG = /* glsl */ `
varying vec2 vP;
varying float vFace;
uniform vec3 uTone;
uniform float uThere;
uniform float uTime;
void main() {
  float along = 1.0 - vP.y; // 0 at the eye, 1 on the floor
  float motes = 0.72 + 0.28 * sin(vP.x * 37.7 + 3.0 * sin(along * 9.0 - uTime * 2.0)) * sin(along * 23.0 - uTime * 5.0);
  float a = uThere * smoothstep(0.05, 0.85, vFace) * motes * (0.35 + 0.65 * (1.0 - along)) * smoothstep(0.0, 0.08, along);
  if (a < 0.004) discard;
  gl_FragColor = vec4(uTone, a);
}`;

/** What is seen of its look: a shaft of thin light in the dust, from the eye to where it will strike. */
function gazeBeam(tone: Rgb): { mesh: THREE.Mesh; lay(to: THREE.Vector3, there: number, time: number): void; drop(): void } {
  const uniforms = { uTone: { value: new THREE.Vector3(...tone) }, uThere: { value: 0 }, uTime: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms, vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false, ...ADDED });
  const B = K.beam;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(B.from, B.to, 1, 28, 1, true).translate(0, -0.5, 0), m); // from its origin down -y
  body.visible = false;
  body.frustumCulled = false;
  const [down, way] = [new THREE.Vector3(0, -1, 0), new THREE.Vector3()];
  return {
    mesh: body,
    lay(to, there, time) {
      body.visible = there > 0.005;
      if (!body.visible) return;
      const long = to.length();
      body.quaternion.setFromUnitVectors(down, way.copy(to).divideScalar(long));
      body.scale.set(1, long, 1);
      uniforms.uThere.value = there;
      uniforms.uTime.value = time;
    },
    drop: () => { m.dispose(); body.geometry.dispose(); },
  };
}

export const makeWatcher: MakeTrap = (l, s) => {
  const { p } = l;
  const form = p.form as 'dreamer' | 'congeries' | 'mirror' | 'eyes';
  const room = Math.max(0.4, p.top - p.at.y); // metres of air over it
  const w: Watching = form === 'dreamer' ? dreamer(s) : form === 'congeries' ? congeries() : form === 'mirror' ? glass(room) : manyEyes(s, room);
  const colour = K.colour[form] as Rgb;
  const root = new THREE.Group();
  const beam = gazeBeam(colour);
  root.add(w.root, beam.mesh);
  const [toMe, held, falls] = [new THREE.Vector3(0, -2, 3), new THREE.Vector3(), new THREE.Vector3(0, -3, 0)];
  let start = 0;
  return {
    root,
    step(m) {
      const me = s.g.ecs.c.transform.get(s.g.player.id)?.pos;
      const at = l.mark && l.state === 'warn' ? l.mark : me; // once it has chosen, it looks there and nowhere else
      if (at) toMe.set(at.x - p.at.x, at.y + (l.state === 'warn' ? 0.4 : 1.4) - p.at.y, at.z - p.at.z);
      start = Math.max(0, start - m.dt * 2.6);
      if (l.mark && l.state === 'warn') {
        held.set(l.mark.x, l.mark.y, l.mark.z);
        flashLight({ x: held.x, y: held.y + K.gaze.up, z: held.z }, colour, K.gaze.strength * m.warn, K.gaze.range, 0.2, 7_300 + s.piece);
      }
      if (m.passed('rest', 0) && l.mark) {
        start = 1;
        const [hx, hy, hz] = [l.mark.x, l.mark.y, l.mark.z];
        flashLight({ x: hx, y: hy + 0.8, z: hz }, colour, K.strike.strength, K.strike.range, K.strike.seconds);
        s.felt({ x: hx, y: hy, z: hz }, K.strike.jolt, 9);
        dust(s.particles, { x: hx, y: hy + 0.05, z: hz }, { n: 12, r: 1.2, out: 1.6, up: 0.6, size: 0.5, alpha: 0.32, color: s.dust });
        s.ground.scar({ x: hx, y: hy, z: hz }, TRAP.watcher.burst * 1.05, scaleRgb(colour, 0.12), undefined, 12);
        // where it looked, the air itself is drawn thin: motes torn off the ground all round and gone up its look
        for (let k = 0; k < K.strike.motes; k++) {
          const [a, r] = [Math.random() * 6.28, TRAP.watcher.burst * Math.sqrt(Math.random())];
          const [x, z] = [hx + Math.sin(a) * r, hz + Math.cos(a) * r];
          const up = 1.5 + 3.5 * Math.random();
          s.particles.spawn({ x, y: hy + 0.05 + Math.random() * 0.5, z, vx: ((p.at.x - x) / 3) * up * 0.35, vy: up, vz: ((p.at.z - z) / 3) * up * 0.35, life: 0.35 + 0.5 * Math.random(), size: 0.05, grow: 0.3, color: mixRgb(colour, [1, 1, 1], 0.35), colorEnd: colour, glow: true, shape: 'streak', stretch: 0.14, drag: 0.6 });
        }
        bits(s.particles, { x: hx, y: hy, z: hz }, { n: 16, r: 0.9, out: 1.6, up: 3.2, size: 0.045, color: s.dust, other: scaleRgb(s.dust, 0.55) });
      }
      if (l.mark && l.state === 'warn') falls.set(l.mark.x - p.at.x, l.mark.y - p.at.y, l.mark.z - p.at.z);
      beam.lay(falls, K.beam.warned * (l.state === 'warn' ? m.warn ** 1.3 * (0.85 + 0.15 * Math.sin(m.time * 23)) : 0) + K.beam.struck * start ** 2.5, m.time);
      w.look(l.state === 'warn' ? 1 : start > 0.2 ? 1 : 0.35, m.warn, start, m.time, m.dt, toMe);
    },
    drop: () => { w.drop?.(); beam.drop(); },
  };
};
