/**
 * Peaslee's lecture room (2026-12-25; data/film.ts): morning in tall windows, the backs of a class, and the professor at his blackboard.
 * He goes on talking, and does not look at what his hand is drawing. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import { actor, createCast } from './filmCast';
import { alive } from './filmLife';
import { lookAt, sit, stand } from './filmPoses';
import { carry, hold, spot, way } from './filmReach';
import { newLight } from './filmLight';
import type { FilmSet } from './filmSet';
import { filmSky } from './filmSky';
import { OAK, readingTable, rod, WALNUT } from './furnish';
import { drawnSheet } from './paper';
import { createKit, pierced, sash, slab, type Opening } from './setKit';

const [LEFT, RIGHT, BACK, NEAR, HIGH] = [-5, 5, -3, 7, 4.6];
const PLASTER: Rgb = [0.62, 0.58, 0.48];
const FRAME: Rgb = [0.4, 0.28, 0.18];
const WINDOWS: readonly Opening[] = [-1.4, 1.5, 4.4].map((z) => ({ x: -z, wide: 1.5, sill: 1.05, head: 3.7 }));
const BOARD = { w: 4.4, h: 1.5, y: 1.72 };
const CHALK = 'rgba(232,232,222,';

/** What the hand draws: a stair going down from the left, turn under turn, and a key at the foot of it; in the board's own metres, a line to each run of points. */
const STAIR: readonly (readonly [number, number])[] = Array.from({ length: 23 }, (_, i) => [0.42 + Math.ceil(i / 2) * 0.075, 0.42 - Math.floor(i / 2) * 0.07] as const);
const KEY: readonly (readonly (readonly [number, number])[])[] = [
  Array.from({ length: 19 }, (_, i) => [1.5 + 0.06 * Math.cos((i / 18) * Math.PI * 2 + Math.PI / 2), -0.28 + 0.06 * Math.sin((i / 18) * Math.PI * 2 + Math.PI / 2)] as const),
  [[1.5, -0.34], [1.5, -0.62]],
  [[1.5, -0.6], [1.57, -0.6], [1.57, -0.54]],
  [[1.5, -0.52], [1.55, -0.52]],
];
const RUNS = [STAIR, ...KEY];

function board(): { mesh: THREE.Mesh; draw(k: number): readonly [number, number] } {
  const b = drawnSheet(BOARD.w, BOARD.h, 420);
  const { ctx } = b;
  const [w, h] = [ctx.canvas.width, ctx.canvas.height];
  const at = (x: number, y: number): [number, number] => [w / 2 + (x / BOARD.w) * w, h / 2 - (y / BOARD.h) * h];
  const blank = document.createElement('canvas');
  [blank.width, blank.height] = [w, h];
  const c = blank.getContext('2d')!;
  c.fillStyle = '#3a4a43';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { // the ghosts of other lessons
    const [x, y, r] = [(((i * 379) % 1000) / 1000) * w, (((i * 617) % 1000) / 1000) * h, h * (0.3 + 0.05 * (i % 7))]; // each a sweep of the arm, in the streaks a dry cloth leaves
    const [from, long] = [((i * 53) % 63) / 10, 0.5 + 0.09 * (i % 9)];
    c.lineCap = 'round';
    for (let n = 0; n < 46; n++) {
      const off = n / 45 - 0.5;
      c.strokeStyle = `${CHALK}${(0.034 * (1 - 4 * off * off) * (0.3 + (((n * 7 + i) * 97) % 100) / 100)).toFixed(4)})`;
      c.lineWidth = h * (0.002 + 0.004 * ((n * 31) % 5) / 5);
      c.beginPath();
      c.arc(x, y, r + off * h * 0.13, from + 0.06 * Math.sin(n * 3.7), from + long + 0.08 * Math.sin(n * 5.3));
      c.stroke();
    }
  }
  c.strokeStyle = c.fillStyle = `${CHALK}.8)`;
  c.lineWidth = 3.4;
  c.lineCap = c.lineJoin = 'round';
  c.font = `${h * 0.15}px "IM Fell English", Georgia, serif`;
  c.textAlign = 'center';
  c.fillText('M E M O R Y', w * 0.27, h * 0.17);
  c.beginPath(); // how it falls away with the days
  for (let i = 0; i <= 40; i++) c.lineTo(w * (0.08 + 0.36 * (i / 40)), h * (0.84 - 0.52 * Math.exp((-i / 40) * 3.2)));
  c.moveTo(w * 0.08, h * 0.27);
  c.lineTo(w * 0.08, h * 0.88);
  c.lineTo(w * 0.46, h * 0.88);
  c.stroke();
  for (let i = 1; i < 7; i++) c.fillRect(w * (0.08 + i * 0.054), h * 0.86, 3, h * 0.04);
  let shown = -1;
  const whole = RUNS.reduce((sum, r) => sum + r.length - 1, 0);
  return {
    mesh: b.mesh,
    draw(k) {
      let left = k * whole;
      let tip: readonly [number, number] = STAIR[0];
      const fresh = k !== shown;
      if (fresh) {
        ctx.drawImage(blank, 0, 0);
        ctx.strokeStyle = `${CHALK}.92)`;
        ctx.lineWidth = 5;
        ctx.lineCap = ctx.lineJoin = 'round';
      }
      for (const run of RUNS) {
        if (left <= 0) break;
        if (fresh) ctx.beginPath();
        if (fresh) ctx.moveTo(...at(...run[0]));
        for (let i = 1; i < run.length && left > 0; i++, left--) {
          const s = Math.min(1, left);
          tip = [run[i - 1][0] + (run[i][0] - run[i - 1][0]) * s, run[i - 1][1] + (run[i][1] - run[i - 1][1]) * s];
          if (fresh) ctx.lineTo(...at(...tip));
        }
        if (fresh) ctx.stroke();
      }
      if (fresh) {
        shown = k;
        b.changed();
      }
      return tip;
    },
  };
}

export function lecture(): FilmSet {
  const kit = createKit();
  kit.lay('boards', slab(LEFT, RIGHT, -0.2, 0, BACK, NEAR, [0.5, 0.36, 0.24]), slab(LEFT, RIGHT, 0, 0.2, BACK, BACK + 2.1, [0.46, 0.33, 0.22]));
  kit.lay('plaster', slab(LEFT, RIGHT, 0, HIGH, BACK - 0.2, BACK, PLASTER), slab(RIGHT, RIGHT + 0.2, 0, HIGH, BACK, NEAR, PLASTER), slab(LEFT, RIGHT, HIGH, HIGH + 0.2, BACK, NEAR, [0.6, 0.57, 0.5]), slab(LEFT, RIGHT, 0, HIGH, NEAR, NEAR + 0.2, PLASTER));
  kit.put('plaster', { x: LEFT, z: 2, yaw: Math.PI / 2 }, pierced(NEAR - BACK + 1, HIGH, 0.35, WINDOWS.map((o) => ({ ...o, x: o.x + 2 })), PLASTER));
  for (const o of WINDOWS) kit.put('wood', { x: LEFT, z: 2, yaw: Math.PI / 2 }, ...sash({ ...o, x: o.x + 2 }, 0.2, 2, 4, FRAME, 0.05), slab(o.x + 2 - 0.85, o.x + 2 + 0.85, o.sill - 0.06, o.sill, -0.18, 0.1, FRAME));
  kit.lay('polish', slab(LEFT, RIGHT, 0, 1.0, BACK, BACK + 0.05, WALNUT));
  const half = BOARD.w / 2;
  for (const [x0, x1, y0, y1] of [[-half - 0.09, half + 0.09, BOARD.y + BOARD.h / 2, BOARD.y + BOARD.h / 2 + 0.09], [-half - 0.09, half + 0.09, BOARD.y - BOARD.h / 2 - 0.09, BOARD.y - BOARD.h / 2], [-half - 0.09, -half, BOARD.y - BOARD.h / 2, BOARD.y + BOARD.h / 2], [half, half + 0.09, BOARD.y - BOARD.h / 2, BOARD.y + BOARD.h / 2]]) kit.lay('polish', slab(x0, x1, y0, y1, BACK, BACK + 0.09, OAK));
  kit.lay('polish', slab(-half, half, BOARD.y - BOARD.h / 2 - 0.05, BOARD.y - BOARD.h / 2 - 0.02, BACK + 0.05, BACK + 0.2, OAK)); // the ledge for the chalk
  readingTable(kit, { x: -2.6, y: 0.2, z: -1.7 }, 1.5, 0.7, OAK);
  kit.put('leather', { x: -2.8, y: 0.965, z: -1.7, yaw: 0.3 }, slab(-0.13, 0.13, 0, 0.05, -0.09, 0.09, [0.34, 0.12, 0.1]));
  for (const [row, z] of [1.5, 3.1].entries())
    for (const x of [-2.5, 0, 2.5]) {
      kit.lay('polish', slab(x - 1.05, x + 1.05, 0.72, 0.76, z - 0.52, z - 0.12, OAK), slab(x - 1, x - 0.94, 0, 0.72, z - 0.5, z - 0.14, OAK), slab(x + 0.94, x + 1, 0, 0.72, z - 0.5, z - 0.14, OAK), slab(x - 1.05, x + 1.05, 0.4, 0.45, z + 0.05, z + 0.4, OAK), slab(x - 1.05, x + 1.05, 0.45, 0.86, z + 0.38, z + 0.42, OAK));
      if ((row + x) % 2) kit.put('paper', { x: x + 0.3, y: 0.762, z: z - 0.32, yaw: 0.2 }, slab(-0.13, 0.13, 0, 0.006, -0.09, 0.09, [0.84, 0.8, 0.7]));
    }
  const chalk = kit.thing('paper', rod([0, 0, 0], [0, 0, 0.055], 0.006, [0.92, 0.92, 0.88], 7));
  const lesson = board();
  lesson.mesh.position.set(0, BOARD.y, BACK + 0.055);
  kit.root.add(lesson.mesh);
  const sky = filmSky();
  kit.root.add(sky.mesh);
  sky.look.uTop.value.set(0.4, 0.5, 0.66);
  sky.look.uLow.value.set(1.15, 1.0, 0.8);
  sky.look.uStars.value = 0;
  kit.build();
  const cast = createCast(kit.root);
  const light = newLight({
    sun: { to: [-1, 0.68, 0.12], tone: [2.9, 2.3, 1.6] },
    air: [0.4, 0.38, 0.36],
    hemi: [0.8, 1],
    haze: { tone: [0.6, 0.53, 0.42], near: 10, far: 48, most: 0.7 },
    grade: [[0.03, 0.022, 0.018], [0.29, 0.22, 0.17], [0.74, 0.6, 0.45], [1.02, 0.97, 0.86]],
    graded: 0.3,
    bloom: 1.15,
    shafts: WINDOWS.map((o) => ({ from: [LEFT, 3.6, -o.x], to: [0.3, 0, -o.x - 0.64], wide: 1.5, ends: 2.1, tone: [0.75, 0.56, 0.36] })),
    shine: 0.6,
    lamps: [
      { at: [0.6, 3.0, -1.0], range: 6, tone: [1.0, 0.9, 0.76], power: 0.75 }, // the day off the ceiling, onto the board
      { at: [-1.5, 3.4, 3.4], range: 8, tone: [1.0, 0.86, 0.7], power: 0.45 },
    ],
  });
  const CLASS = [['gilman', -2.9, 1.72, [0.16, 0.1, 0.07]], ['wilmarth', -0.45, 1.74, [0.36, 0.25, 0.14]], ['carter', 0.55, 1.7, [0.12, 0.09, 0.08]], ['curtis', 2.4, 1.72, [0.3, 0.2, 0.12]], ['morgan', -1.9, 3.32, [0.2, 0.15, 0.1]]] as const;
  return {
    root: kit.root,
    cast,
    light,
    tick(m) {
      cast.begin();
      sky.look.uTime.value = m.time;
      const tip = lesson.draw(m.k('draw'));
      const [bx, by] = [tip[0], BOARD.y + tip[1]];
      const p = cast.on('peaslee', () => actor('peaslee'));
      const along = tip[0] + 0.4 - 0.4 * (1 - m.k('reach')); // to the right of it, so that what he has drawn is seen
      p.place.position.set(along, 0.2, BACK + 0.45);
      p.place.rotation.y = -0.35;
      const [writes, sees] = [m.k('reach'), m.k('sees')];
      stand(p, m.time, { weight: 0.6, apart: 0.3, before: 0.12, seed: 3 });
      const looks = -1.3 + 0.9 * Math.sin(m.time * 0.6);
      lookAt(p, looks, 1.3, 3, 1 - writes);
      lookAt(p, bx + 0.05, by - 0.05, BACK, writes * (0.62 + 0.38 * sees)); // (at what he draws, but for a glance at them)
      p.f.torso.rotation.y -= 0.35 * writes; // (the shoulder goes back to the board with the arm)
      alive(p, m.time, 3, { head: 1 - 0.7 * sees, breath: 1.2 });
      const talk = Math.sin(m.time * 1.9) + 0.5 * Math.sin(m.time * 3.1 + 1);
      p.hands.L.shape('loose', 'open', 0.55 + 0.25 * talk); // the hand that explains
      const chest = p.f.torso;
      hold(p, 'L', { at: spot(chest, 0.24 + 0.03 * Math.sin(m.time * 1.3), 0.2 + 0.035 * talk, 0.34 + 0.03 * Math.sin(m.time * 1.7)), palm: way(chest, -0.35, 1, 0.1 + 0.2 * talk), along: way(chest, -0.25, 0.1, 1), elbow: [-0.6, -0.9, -0.1] }, 1 - 0.75 * sees);
      p.hands.R.shape('loose', 'pen', Math.min(1, writes * 2 + 0.6));
      hold(p, 'R', { at: [bx + 0.012, by - 0.012, BACK + 0.1], by: 'pinch', palm: [-0.55, -0.35, -0.75], along: [-0.4, 0.55, -0.74], elbow: [-0.28, -1, 0.15], wrist: 0.7 }, writes);
      carry(p, 'R', chalk, 'pinch', new THREE.Euler(0, 0, 0));
      if (writes > 0.98) chalk.lookAt(bx, by, BACK + 0.058);
      else chalk.quaternion.copy(p.f.handR.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(1.9, 0, 0)));
      for (const [who, x, z, hair] of CLASS) {
        const s = cast.on(who, () => actor(who, { bare: hair }));
        s.place.position.set(x, 0, z + 0.02);
        s.place.rotation.y = Math.PI;
        sit(s, m.time, { height: 0.45, lean: 0.2 + 0.08 * Math.sin(x * 5) });
        lookAt(s, p.place.position.x, 1.75, BACK + 0.6, 0.8);
        alive(s, m.time, x);
        s.hands.L.shape('flat', 'loose', 0.5);
        hold(s, 'L', { at: [x - 0.1, 0.785, z - 0.3], palm: [0, -1, 0], along: [0.75, 0, -0.6], elbow: [-1, -0.4, 0] });
        s.hands.R.shape('loose');
        hold(s, 'R', { at: [x + 0.12, 0.8, z - 0.26], palm: [0.1, -1, 0], along: [-0.6, 0, -0.8], elbow: [-1, -0.4, 0] });
      }
    },
    dispose: () => kit.dispose(),
  };
}
