/**
 * The Boston train at night (2026-12-25; data/film.ts): a compartment with its lamp swaying, the country going by under the moon, the
 * lamps of small stations wheeling their light through the window, and the telegram, whose words are struck onto it as they are read.
 * Then the line goes into a tunnel, and the black glass shows who is in the seat opposite, where nobody is. Render only.
 */

import * as THREE from 'three';
import { sentencesOf, type FilmScene } from '../../data/film';
import { createRng } from '../../core/rng';
import { box, tint } from '../meshKit';
import type { Rgb } from '../palette';
import { createCast, emptyHanded, type Actor } from './filmCast';
import { alive } from './filmLife';
import { bend, lean, lids, lookAt, sit } from './filmPoses';
import { sheetHold } from './filmHands';
import { hold, spot, way } from './filmReach';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet } from './filmSet';
import { filmSky } from './filmSky';
import { BRASS, rod, turned } from './furnish';
import { agedPaper, drawnSheet, wrapped } from './paper';
import { headCloth, resort } from './views';
import { createKit, pierced, sash, sheet, slab, type Kit, type Opening } from './setKit';

const [LEFT, RIGHT, END, HIGH] = [-1, 1.3, 1.2, 2.3];
const MAHOGANY: Rgb = [0.42, 0.22, 0.14];
const DEEP: Rgb = [0.28, 0.15, 0.1];
const PLUSH: Rgb = [0.2, 0.26, 0.22];
const PANE: Opening = { x: 0, wide: 1.25, sill: 0.92, head: 1.86 };
const LOOP = 96; // metres of country that come round again
const SPEED = 21;

/** How far from the compartment's middle a seat's back stands, sprung and (`tufts`) buttoned, at `x` along it and `y` over the floor. */
function plush(x: number, y: number, tufts = 0.03): number {
  const [u, v] = [(x - LEFT) / (RIGHT - LEFT), (y - 0.44) / 0.86];
  const e = Math.min(1, Math.min(u, 1 - u) * 20, Math.min(v, 1 - v) * 10);
  return END - 0.03 - 0.13 * Math.sqrt(Math.max(0, e)) + tufts * Math.max(0, Math.cos(x * 16) * Math.cos(y * 16)) ** 5;
}

/** Where heads rest, a white cloth; and two framed views of the line's resorts. */
function trimmings(root: THREE.Object3D): void {
  const [CLOTH_Y, PRINT_Y] = [1.165, 1.56];
  for (const [side, turn] of [[-1, 0], [1, Math.PI]]) {
    const wall = new THREE.Group(); // (the one is the other turned about)
    wall.position.x = turn ? LEFT + RIGHT : 0;
    wall.rotation.y = turn;
    const along = (x: number): number => (turn ? LEFT + RIGHT - x : x);
    for (const x of [-0.42, 0.62].map(along)) {
      const cloth = headCloth(0.4, 0.26, (dx, dy) => -plush(x + dx, Math.min(1.296, CLOTH_Y + dy), 0)); // (it is stretched over the buttons)
      cloth.mesh.position.set(x, CLOTH_Y, 0);
      wall.add(cloth.mesh);
    }
    for (const x of [-0.38, 0.6].map(along)) {
      const print = resort(0.38, 0.22, x * side < 0 ? 'shore' : 'hills');
      print.position.set(x, PRINT_Y, -(END - 0.0395));
      wall.add(print);
    }
    root.add(wall);
  }
}

function compartment(kit: Kit): void {
  kit.lay('runner', slab(LEFT, RIGHT, -0.1, 0, -END, END, [0.36, 0.3, 0.28]));
  kit.put('polish', { x: LEFT, yaw: Math.PI / 2 }, pierced(2 * END + 0.4, HIGH, 0.09, [PANE], MAHOGANY));
  kit.put('polish', { x: LEFT, yaw: Math.PI / 2 }, ...sash(PANE, 0.045, 1, 1, DEEP), slab(-0.72, 0.72, PANE.sill - 0.05, PANE.sill, -0.02, 0.07, MAHOGANY), slab(-0.72, 0.72, PANE.head, PANE.head + 0.06, 0, 0.03, MAHOGANY));
  kit.put('metal', { x: LEFT, yaw: Math.PI / 2 }, slab(-0.62, 0.62, PANE.head - 0.16, PANE.head - 0.145, 0, 0.012, BRASS));
  kit.lay('polish', slab(RIGHT, RIGHT + 0.06, 0, HIGH, -END - 0.1, END + 0.1, MAHOGANY), slab(LEFT, RIGHT, 0, HIGH, -END - 0.06, -END, MAHOGANY), slab(LEFT, RIGHT, 0, HIGH, END, END + 0.06, MAHOGANY));
  kit.lay('plaster', sheet(12, 1, (u, v) => [LEFT + (RIGHT - LEFT) * u, HIGH + 0.18 * Math.sin(Math.PI * u) - 0.02, (v - 0.5) * 2 * END], [0.62, 0.57, 0.46]));
  for (const s of [-1, 1]) {
    // the seat: a deep sprung cushion, its back buttoned
    const at = (z: number): number => s * z;
    kit.lay('polish', slab(LEFT, RIGHT, 0, 0.28, Math.min(at(0.62), at(END)), Math.max(at(0.62), at(END)), DEEP));
    kit.lay('cloth', sheet(24, 8, (u, v) => {
      const e = Math.min(1, Math.min(u, 1 - u) * 18, Math.min(v, 1 - v) * 7);
      return [LEFT + (RIGHT - LEFT) * u, 0.28 + 0.2 * Math.sqrt(Math.max(0, e)), s < 0 ? -0.58 - (END - 0.58) * v : 0.58 + (END - 0.58) * (1 - v)];
    }, PLUSH));
    kit.lay('cloth', sheet(40, 18, (u, v) => {
      const [x, y] = [LEFT + (RIGHT - LEFT) * u, 0.44 + 0.86 * v];
      return [s < 0 ? x : LEFT + RIGHT - x, y, s * plush(x, y)];
    }, PLUSH));
    // the rack over it, and what is on it
    for (let i = 0; i < 9; i++) kit.lay('metal', rod([LEFT + 0.1 + i * 0.26, 1.78, s * END], [LEFT + 0.1 + i * 0.26, 1.83, s * (END - 0.34)], 0.007, BRASS, 5));
    kit.lay('metal', rod([LEFT, 1.83, s * (END - 0.34)], [RIGHT, 1.83, s * (END - 0.34)], 0.011, BRASS), rod([LEFT, 1.8, s * (END - 0.16)], [RIGHT, 1.8, s * (END - 0.16)], 0.006, BRASS));
    // two framed views of the line's resorts
    for (const x of [-0.38, 0.6]) kit.lay('polish', slab(x - 0.22, x + 0.22, 1.42, 1.7, s * (END - 0.02) - 0.012, s * (END - 0.02) + 0.012, DEEP), slab(x - 0.19, x + 0.19, 1.45, 1.67, s * (END - 0.034) - 0.004, s * (END - 0.034) + 0.004, [0.5, 0.46, 0.34]));
  }
  kit.put('leather', { x: -0.4, y: 1.86, z: -0.98 }, slab(-0.33, 0.33, 0, 0.2, -0.17, 0.17, [0.4, 0.22, 0.12]), slab(-0.335, 0.335, 0.13, 0.142, -0.175, 0.175, [0.24, 0.13, 0.08]));
  kit.put('metal', { x: -0.4, y: 1.86, z: -0.98 }, slab(-0.16, -0.12, 0.1, 0.15, 0.17, 0.182, BRASS), slab(0.12, 0.16, 0.1, 0.15, 0.17, 0.182, BRASS));
}

/** What goes by: a line of poles with their wires, hedges, trees, a farm with a light in it, and hills that hardly move. */
function country(root: THREE.Object3D): { hills: THREE.Object3D; near: THREE.Group; kits: Kit[] } {
  const near = createKit();
  const far = createKit();
  root.add(near.root, far.root);
  const rng = createRng(1928);
  for (let z = -LOOP * 1.5; z < LOOP * 1.5; z += LOOP / 3) {
    near.lay('wood', rod([-5.2, -2, z], [-5.2, 5.6, z], 0.11, [0.2, 0.17, 0.15]), slab(-5.75, -4.65, 4.8, 4.92, z - 0.05, z + 0.05, [0.2, 0.17, 0.15]), slab(-5.65, -4.75, 4.3, 4.4, z - 0.05, z + 0.05, [0.2, 0.17, 0.15]));
    for (const [x, y] of [[-5.7, 4.95], [-5.4, 4.95], [-5, 4.95], [-4.7, 4.95]])
      for (let k = 0; k < 8; k++) { // the wires, that dip between the poles
        const [a, b] = [k / 8, (k + 1) / 8];
        const dip = (t: number): number => y - 0.55 * 4 * t * (1 - t);
        near.lay('metal', rod([x, dip(a), z + (a * LOOP) / 3], [x, dip(b), z + (b * LOOP) / 3], 0.012, [0.1, 0.1, 0.12], 3));
      }
  }
  const once: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 46; i++) {
    const [z, x] = [rng() * LOOP, -9 - 34 * rng() ** 1.4];
    const tall = 3 + 6 * rng();
    const c: Rgb = [0.13 + 0.04 * rng(), 0.16 + 0.04 * rng(), 0.14];
    if (rng() < 0.6) for (let k = 0; k < 3; k++) once.push(tint(new THREE.ConeGeometry(tall * (0.3 - 0.07 * k), tall * 0.5, 7).translate(x, -2 + tall * (0.35 + 0.27 * k), z), c));
    else {
      once.push(rod([x, -2, z], [x, tall * 0.5 - 1, z], 0.14, [0.12, 0.1, 0.09], 5));
      for (let k = 0; k < 4; k++) once.push(tint(new THREE.IcosahedronGeometry(tall * (0.17 + 0.08 * rng()), 1).translate(x + (rng() - 0.5) * tall * 0.4, tall * (0.5 + 0.22 * rng()) - 1, z + (rng() - 0.5) * tall * 0.4), c));
    }
  }
  for (let i = 0; i < 60; i++) once.push(tint(new THREE.IcosahedronGeometry(0.5 + 0.7 * rng(), 1).scale(1.5, 0.8, 1.6).translate(-6.8 - 1.2 * rng(), -1.9, rng() * LOOP), [0.12, 0.15, 0.12]));
  const farm = [slab(-27, -21, -2, 2.4, 30, 39, [0.3, 0.27, 0.25]), slab(-26, -23, -2, 3.4, 44, 49, [0.34, 0.16, 0.13])];
  const lights = [box(0.08, 1, 0.8, -20.96, 0.6, 33, [1.2, 0.8, 0.36]), box(0.08, 1, 0.8, -20.96, 0.6, 36.4, [1.2, 0.8, 0.36])];
  for (const turn of [-2, -1, 0, 1]) {
    near.lay('cloth', ...once.map((g) => g.clone().translate(0, 0, turn * LOOP)));
    near.lay('wood', ...farm.map((g) => g.clone().translate(0, 0, turn * LOOP)));
    near.lay('glow', ...lights.map((g) => g.clone().translate(0, 0, turn * LOOP)));
  }
  far.lay('cloth', slab(-220, -2.2, -2.6, -2.1, -200, 200, [0.17, 0.19, 0.16]));
  far.lay('cloth', sheet(60, 3, (u, v) => {
    const z = (u - 0.5) * 420;
    return [-105 - 26 * v, -4 + v * (11 + 7 * Math.sin(z * 0.021) + 4 * Math.sin(z * 0.057 + 1) + 2 * Math.sin(z * 0.13)), -z];
  }, [0.14, 0.16, 0.18]));
  near.build();
  far.build();
  return { hills: far.root, near: near.root, kits: [near, far] };
}

const TYPED = '"Special Elite", "Courier New", Courier, monospace';

interface Telegram {
  mesh: THREE.Mesh;
  write(scene: FilmScene, t: number): void;
}

/** The form, and as much of its message as has been read out by `t`: a sentence is struck in the time it is spoken. */
function telegram(root: THREE.Object3D): Telegram {
  const paper = drawnSheet(0.24, 0.165, 4600, 0, 0.004);
  root.add(paper.mesh);
  const { ctx } = paper;
  const [w, h] = [ctx.canvas.width, ctx.canvas.height];
  const blank = document.createElement('canvas');
  [blank.width, blank.height] = [w, h];
  const form = blank.getContext('2d')!;
  agedPaper(form, '#dfc98f');
  form.strokeStyle = form.fillStyle = 'rgba(50,34,20,.85)';
  form.textAlign = 'center';
  form.font = `700 ${h * 0.105}px "IM Fell English", Georgia, serif`;
  form.fillText('T E L E G R A M', w / 2, h * 0.15);
  form.lineWidth = h * 0.006;
  form.strokeRect(w * 0.035, h * 0.045, w * 0.93, h * 0.91);
  form.lineWidth = h * 0.003;
  for (const y of [0.19, 0.205, 0.3]) {
    form.beginPath();
    form.moveTo(w * 0.06, h * y);
    form.lineTo(w * 0.94, h * y);
    form.stroke();
  }
  let shown = '';
  return {
    mesh: paper.mesh,
    write(scene, t) {
      const sentences = sentencesOf(scene.text ?? '');
      let struck = '';
      for (const [i, s] of sentences.entries()) {
        const words = scene.words.find((x) => i >= (x.from ?? 0) && i < (x.to ?? sentences.length));
        const k = words ? Math.min(1, Math.max(0, (t - words.at + 0.25) / words.hold)) : 1;
        struck += s.slice(0, Math.ceil(s.length * k)) + (i === sentences.length - 2 ? '\n' : ' ');
        if (k < 1) break;
      }
      const now = `${scene.date}|${struck}`;
      if (now === shown) return;
      shown = now;
      ctx.drawImage(blank, 0, 0);
      ctx.fillStyle = '#2a1c2e';
      ctx.textAlign = 'left';
      ctx.font = `${h * 0.062}px ${TYPED}`;
      const from = (scene.date ?? '').toLocaleUpperCase();
      ctx.fillText(from, w * 0.06, h * 0.27, w * 0.88);
      ctx.font = `${h * 0.078}px ${TYPED}`;
      const [body, sign = ''] = struck.toLocaleUpperCase().split('\n');
      const lines = [...wrapped(ctx, body.trim(), w * 0.86), ...(sign.trim() ? ['', `          ${sign.trim()}`] : [])];
      lines.forEach((line, i) => {
        for (const [j, c] of [...line].entries()) ctx.fillText(c, w * 0.07 + j * h * 0.0425, h * (0.39 + i * 0.092) + h * 0.004 * Math.sin(i * 7 + j * 13)); // (each struck a hair off the line)
      });
      paper.changed();
    },
  };
}

export function train(): FilmSet {
  const kit = createKit();
  compartment(kit);
  trimmings(kit.root);
  kit.build();
  kit.thing('glass', box(0.004, PANE.head - PANE.sill, PANE.wide, LEFT - 0.045, (PANE.head + PANE.sill) / 2, 0, [0.1, 0.12, 0.15]));

  const shade = new THREE.Group(); // the lamp in the roof, that swings
  shade.position.set(0.12, HIGH + 0.12, 0);
  kit.root.add(shade);
  kit.thing('metal', [rod([0, 0, 0], [0, -0.16, 0], 0.012, BRASS), turned([[0.02, -0.14], [0.06, -0.16], [0.065, -0.175], [0.02, -0.17]], BRASS)], shade);
  kit.thing('glow', turned([[0.05, -0.17], [0.095, -0.2], [0.1, -0.24], [0.07, -0.285], [0, -0.3]], [1.15, 0.88, 0.55], 16), shade);
  const sky = filmSky();
  kit.root.add(sky.mesh);
  const outside = country(kit.root);
  const wire = telegram(kit.root);
  const cast = createCast(kit.root);
  const light = newLight({
    sun: { to: [-1, 0.55, 0.45], tone: [0.7, 0.9, 1.5] },
    air: [0.3, 0.27, 0.29],
    haze: { tone: [0.045, 0.06, 0.1], near: 14, far: 130, most: 1 },
    grade: [[0.016, 0.012, 0.022], [0.2, 0.16, 0.2], [0.64, 0.52, 0.42], [1, 0.94, 0.8]],
    graded: 0.3,
    bloom: 1.1,
  });
  const lamps: FilmLamp[] = [
    { at: [0.12, 2.1, 0], range: 4.4, tone: [1.05, 0.74, 0.42], power: 1, flicker: 0.05, shadow: true, halo: 0.42 },
    { at: [-2.6, 1.9, 0], range: 7, tone: [1.15, 0.9, 0.55], power: 0, shadow: true, aim: [1, -0.12, 0] }, // the lamps of the stations it does not stop at
    { at: [-1.75, 1.5, 0.35], range: 1.5, tone: [0.65, 0.75, 1.0], power: 0 }, // on whoever is in the glass
    { at: [-0.5, 1.02, -0.2], range: 1.15, tone: [1, 0.74, 0.46], power: 0 }, // what the telegram throws back up under the brim of his hat
  ];
  light.lamps = lamps;
  const s = sky.look;
  s.uLow.value.set(0.17, 0.21, 0.32);
  s.uTop.value.set(0.03, 0.045, 0.1);
  s.uMoonTone.value.set(1.2, 1.2, 1.1);

  const seated = (a: Actor, side: 1 | -1, mirror: boolean, time: number): void => {
    a.place.position.set(mirror ? LEFT * 2 + 0.42 : -0.42, 0, side * (mirror ? 0.58 : 0.78)); // (the glass has them a little nearer together: both are to be seen in it)
    a.place.rotation.y = side < 0 ? 0 : Math.PI;
    sit(a, time, { height: 0.46, lean: 0.02, feet: [[-0.13, 0.37], [0.12, 0.27]] });
    const swing = 0.012 * Math.sin(time * 1.7 + 1) + 0.006 * Math.sin(time * 11.3) * Math.sin(time * 2.7); // the carriage's, taken up by the back and given back by the neck
    a.f.torso.rotation.z += swing;
    a.f.head.rotation.z -= swing * 0.8;
  };

  return {
    root: kit.root,
    cast,
    light,
    tick(m) {
      cast.begin();
      const { t, time } = m;
      s.uTime.value = time;
      const jolt = 0.006 * Math.sin(time * 11.3) * Math.sin(time * 2.7) + 0.003 * Math.sin(time * 23);
      const tunnel = m.k('tunnel');
      const dark = tunnel >= 1;
      outside.near.visible = outside.hills.visible = sky.mesh.visible = !dark;
      outside.near.position.z = (time * SPEED) % LOOP;
      outside.near.position.y = jolt * 2;
      s.uMoon.value.set(-1, 0.09, -0.52, dark ? 0 : 0.034);
      light.sun.tone = dark ? [0, 0, 0] : [0.7, 0.9, 1.5];
      light.haze.tone = dark ? [0.006, 0.006, 0.01] : [0.14, 0.175, 0.27];
      shade.rotation.set(0.05 * Math.sin(time * 2.2) + jolt * 3, 0, 0.07 * Math.sin(time * 1.7 + 1) + jolt * 4);
      lamps[0].at = [0.12 + 0.24 * shade.rotation.z, 2.08, -0.24 * shade.rotation.x];
      lamps[0].power = dark ? 0.62 : 0.95;
      const round = ((t + 1.1) % 3.7) / 3.7; // where the next lamp outside is, from ahead of the window to behind it
      const z = -9 + 40 * round;
      lamps[1].at = [-2.7, 2.0, z];
      lamps[1].power = dark || Math.abs(z) > 7 ? 0 : 1.5 * (1 - Math.abs(z) / 7);

      const me = cast.on('me', () => emptyHanded());
      seated(me, -1, false, time);
      const [fold, look] = [m.k('fold'), m.k('look')];
      const sheetAt: [number, number, number] = [-0.42, 0.85 - 0.16 * fold + jolt, -0.22 - 0.06 * fold];
      const tilt = 0.86 + 0.5 * fold;
      wire.mesh.position.set(...sheetAt);
      wire.mesh.rotation.set(tilt, Math.PI, 0);
      wire.write(m.scene, t);
      bend(me.f.torso, [0.05 + 0.07 * (1 - look), -0.17 * look, me.f.torso.rotation.z]);
      if (me.f.chest) me.f.chest.rotation.y -= 0.24 * look;
      lookAt(me, sheetAt[0], sheetAt[1], sheetAt[2], 0.8);
      lean(me.f.head, [0.02, dark ? -0.12 : -0.6, 0.04], look);
      lids(me, 0.35 * (1 - look));
      alive(me, time, 1, { head: 0.6 + 0.4 * look });
      for (const side of ['R', 'L'] as const) { // the sheet between the thumbs and the fingers, by its lower corners
        const out = side === 'R' ? 1 : -1; // (the form looks at him: its right is his right)
        me.hands[side].shape('paper');
        const [up, face] = [way(wire.mesh, 0, 1, 0), way(wire.mesh, 0, 0, 1)];
        const inward = way(wire.mesh, -out, 0, 0);
        hold(me, side, { at: spot(wire.mesh, out * 0.106, -0.045, 0), by: 'pinch', ...sheetHold(side, face, inward.multiplyScalar(0.8).addScaledVector(up, 0.6)), wrist: 1.1 });
      }

      const beside = m.k('beside');
      lamps[2].power = dark ? 0.22 + 0.55 * beside : 0;
      lamps[3].power = 0.06 + 0.32 * look;
      lamps[3].at = [sheetAt[0] - 0.08 * look, sheetAt[1] + 0.2, sheetAt[2] + 0.02];
      if (!dark) return;
      const twin = cast.on('twin', () => emptyHanded({ casts: false })); // the glass has both of them in it
      seated(twin, -1, true, time);
      lean(twin.f.head, [0.02, -0.35, 0], 1);
      alive(twin, time, 1);
      const man = cast.man();
      man.place.visible = beside > 0.01;
      seated(man, 1, true, time);
      bend(man.f.torso, [0.02]);
      lookAt(man, -0.42 * 2, 1.32, 0.05, 0.85);
      alive(man, time, 4, { head: 0.5 });
    },
    dispose() {
      kit.dispose();
      for (const k of outside.kits) k.dispose();
    },
  };
}
