/**
 * Peaslee's lecture (2026-12-25; data/film.ts): low sun through tall windows, the backs of a class, and the professor at his slate. He goes on talking to them, and does not look at what his hand is
 * drawing, until it is done. (2026-12-26: the room is lectureRoom.ts, the slate chalkBoard.ts.) Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../data/film';
import type { Rgb } from '../palette';
import { blackboard, BOARD } from './chalkBoard';
import { actor, createCast, type Actor } from './filmCast';
import { alive } from './filmLife';
import { newLight } from './filmLight';
import { during, reach, track } from './filmMotion';
import { gaze, hang, lids, lookAt, sit, stand, type Look } from './filmPoses';
import { between, carry, hold, leanTo, spot, way, type Hold } from './filmReach';
import type { FilmSet, Moment } from './filmSet';
import { filmSky } from './filmSky';
import { rod } from './furnish';
import { BENCHES, DESK_TOP, lectureRoom, ROOM, SEATS } from './lectureRoom';
import { createKit, slab } from './setKit';

/** Whom he looks at as he talks: from one to another of them, once at the slate as he turns to it, and then never again till the thing is there. */
const LOOKS: readonly Look[] = [
  [0, 0.9, -1.6, 1.2, 3.2], [1.6, 2.0, 0.9, 1.25, 2.6], [2.65, 3.35, 0.5, 2.2, ROOM.back], [4.2, 5.3, -1.3, 1.2, 2.6],
  [6.0, 7.1, 0.6, 1.2, 3.0], [7.8, 9.3, -2.2, 1.2, 3.2], [10.75, 14, 1.4, 1.5, ROOM.back],
];
const BLINKS = [1.25, 2.4, 3.6, 5.65, 7.45, 10.05, 11.6];
/** How he is turned: to the class, then along the slate, and full to it when he has seen. */
const TURNS = track([[1.9, -0.42], [3.1, -0.95], [9.9, -0.95], [11.5, -1.55]]);
const STEPS_BACK = [11.0, 12.3] as const;
const LOWERS = [10.7, 11.9] as const; // ...and lets his hand down
const FALLS = 11.35; // the second the chalk leaves his fingers
const THICK = [0.013, 0.0012, 0.006]; // the dust in the sun, by the shot: less of it where the lens looks into the light
const CLASS: readonly (readonly [who: string, row: 0 | 1, seat: number, hair: Rgb])[] = [
  ['gilman', 0, 0, [0.16, 0.1, 0.07]], ['wilmarth', 0, 1, [0.36, 0.25, 0.14]], ['carter', 0, 3, [0.12, 0.09, 0.08]], ['curtis', 0, 4, [0.3, 0.2, 0.12]],
  ['morgan', 1, 1, [0.2, 0.15, 0.1]], ['dyer', 1, 2, [0.1, 0.08, 0.07]], ['gilman', 1, 4, [0.4, 0.27, 0.13]],
];

export function lecture(): FilmSet {
  const kit = createKit();
  lectureRoom(kit);
  const chalk = kit.thing('paper', rod([0, 0, 0], [0, 0, 0.055], 0.0058, [0.93, 0.93, 0.89], 12));
  const notes = kit.thing('leather', slab(-0.009, 0.009, -0.15, 0.04, -0.062, 0.062, [0.17, 0.08, 0.06], 0.004));
  kit.thing('paper', slab(-0.0075, 0.0075, -0.146, 0.036, -0.065, 0.058, [0.74, 0.68, 0.54], 0.001), notes);
  const lesson = blackboard();
  lesson.mesh.position.set(0, BOARD.y, ROOM.back + 0.045);
  kit.root.add(lesson.mesh);
  const sky = filmSky();
  kit.root.add(sky.mesh);
  sky.look.uTop.value.set(0.4, 0.5, 0.66);
  sky.look.uLow.value.set(1.15, 1.0, 0.8);
  sky.look.uStars.value = 0;
  kit.build();
  const cast = createCast(kit.root);
  const light = newLight({
    sun: { to: [1, 0.3, 0.35], tone: [3.5, 2.75, 1.95] },
    air: [0.2, 0.19, 0.2],
    hemi: [0.7, 1],
    mist: [0.016, 0.5, 0.55, 14],
    haze: { tone: [0.12, 0.095, 0.07], near: 8, far: 44, most: 0.6 },
    grade: [[0.014, 0.014, 0.018], [0.2, 0.165, 0.145], [0.68, 0.56, 0.43], [1.03, 0.97, 0.86]],
    graded: 0.28,
    lamps: [
      { at: [4.3, 2.9, -0.95], range: 6.5, tone: [0.62, 0.72, 0.9], power: 0.55 }, // the sky in the windows
      { at: [4.3, 2.9, 3.6], range: 7, tone: [0.62, 0.72, 0.9], power: 0.45 },
      { at: [-0.2, 0.7, -1.2], range: 5, tone: [1.0, 0.72, 0.46], power: 0.3 }, // the sun off the platform's boards
    ],
  });

  /** The place of the chalk on the slate, `s` seconds after it is set to it. */
  const onSlate = (s: number): THREE.Vector3 => {
    const p = lesson.at(s);
    return new THREE.Vector3(p.x, BOARD.y + p.y, ROOM.back + 0.047 + p.up);
  };
  /** Where he stands to reach it: he goes with his hand, and a little after it. */
  const standsAt = (s: number): number => [-0.7, -0.45, -0.2, 0.05, 0.3, 0.55].reduce((sum, d) => sum + lesson.at(s + d).x, 0) / 6 + 0.43;

  const professor = (m: Moment): void => {
    const p = cast.on('peaslee', () => actor('peaslee'));
    const s = m.since('draw');
    const [falling, back] = [during(m.t, ...LOWERS), during(m.t, ...STEPS_BACK)];
    const writes = m.k('reach') * (1 - falling);
    p.place.position.set(standsAt(s) + 0.3 * back - 0.13 * writes * (1 - during(s, 0.2, 1.5)), ROOM.step, ROOM.back + 0.57 + 0.34 * back);
    p.place.rotation.y = TURNS(m.t)[0];
    stand(p, m.time, { weight: 0.55, apart: 0.27, before: 0.1, seed: 3 });
    const says = 1 - during(m.t, 9.3, 9.8);
    const beat = says * (0.6 * Math.sin(m.time * 2.3) + 0.4 * Math.sin(m.time * 3.7 + 1)) * (0.6 + 0.4 * Math.sin(m.time * 0.8));
    p.f.torso.rotation.y -= 0.16 * writes; // (the shoulder goes back to the slate with the arm)
    const eyes = [standsAt(s), ROOM.step + 1.63, ROOM.back + 0.57] as const;
    const [look, slow] = [gaze(LOOKS, m.t, eyes), gaze(LOOKS, m.t - 0.22, eyes)];
    lookAt(p, look[0], look[1], look[2], 0.95, slow);
    p.f.head.rotation.x += 0.035 * beat;
    p.f.head.rotation.z += 0.02 * says * Math.sin(m.time * 1.1);
    lids(p, Math.max(...BLINKS.map((at) => during(m.t, at, at + 0.09) * (1 - during(m.t, at + 0.11, at + 0.3)))));
    alive(p, m.time, 3, { head: 0.5, breath: 1.15, back: 0.7 });
    hang(p, 'L', { out: 0.2, bent: 0.5 + 0.09 * beat + 0.1 * says, turn: 0.5, back: 0.02 });
    p.hands.L.shape('clasp');
    carry(p, 'L', notes, 'palm', new THREE.Euler(0, 0, 0));
    // the hand that draws: a gesture with the chalk in it to them, and then to the slate
    p.hands.R.shape('pinch');
    const tip = onSlate(s);
    tip.z += 0.1 * (1 - during(s, -0.5, 0));
    const held: Hold = { at: [tip.x + 0.02, tip.y - 0.012, tip.z + 0.043], by: 'pinch', palm: [-0.35, -0.5, -0.8], along: [-0.5, 0.5, -0.7], wrist: 0.8 };
    /** Down from the slate to his side, out round the board's ledge. */
    const lowered = (k: number): Hold => {
      const way_ = between(held, { ...held, at: spot(p.place, -0.33, 0.9, 0.13), palm: way(p.place, 1, 0, 0.25), along: way(p.place, -0.05, -1, 0.2) }, k);
      (way_.at as THREE.Vector3).z += 0.12 * Math.sin(Math.PI * k);
      return way_;
    };
    hold(p, 'R', lowered(falling), m.k('reach') * (1 - during(m.t, LOWERS[1] - 0.35, LOWERS[1] + 0.5)));
    const falls = m.t - FALLS;
    carry(p, 'R', chalk, 'pinch', new THREE.Euler(1.9, 0, 0));
    if (falls > 0) { // out of his fingers, and away over the boards
      const { x, z } = lowered(during(FALLS, ...LOWERS)).at as THREE.Vector3;
      const from = 1.12 + ROOM.step;
      const down = Math.min(falls, Math.sqrt((2 * (from - ROOM.step)) / 9.81));
      const rolls = Math.max(0, falls - down);
      chalk.position.set(x + 0.05 * down + 0.22 * (1 - Math.exp(-2.2 * rolls)), Math.max(ROOM.step + 0.006, from - 4.9 * falls * falls) + 0.05 * Math.abs(Math.sin(rolls * 11)) * Math.exp(-6 * rolls), z + 0.12 * down);
      chalk.rotation.set(9 * down, 1.2 + 2 * down, 7 * down);
    } else if (writes > 0) {
      const own = chalk.quaternion.clone();
      chalk.lookAt(tip.x, tip.y, tip.z);
      chalk.quaternion.copy(own.slerp(chalk.quaternion, during(writes, 0.55, 1)));
    }
  };

  const student = (m: Moment, a: Actor, i: number, x: number, z: number, teacher: V3): void => {
    a.place.position.set(x, 0, z + 0.62);
    a.place.rotation.y = Math.PI;
    a.table = { top: DESK_TOP, x: [-3.85, 2.95], z: [z - 0.24, z + 0.24] };
    const seed = i * 1.7 + 2;
    sit(a, m.time, { height: 0.51, lean: 0.24 + 0.1 * Math.sin(i * 2.3), ...(x === SEATS[2] && { feet: [[-0.21, 0.45], [0.2, 0.4]], apart: 0.55 }) }); // (the one in the middle has the desk's leg between his own)
    const hushed = during(m.t, 9.6 + 0.12 * i, 10.4 + 0.12 * i);
    const every = 5.2 + 0.7 * Math.sin(i * 4);
    const at = (m.t + i * 2.1) % every;
    const writes = i % 3 === 2 ? 0 : during(at, 0.4, 0.95) * (1 - during(at, every - 1.7, every - 1.1)) * (1 - hushed); // (they look down to write, and up again)
    const page: V3 = [x + 0.07, DESK_TOP, z - 0.06];
    const to = teacher.map((v, k) => v + (page[k] - v) * writes);
    lookAt(a, to[0], to[1], to[2], 0.92);
    alive(a, m.time, seed, { head: 0.7, hands: 0.5 });
    const line = (m.time * 0.42 + i * 0.37) % 1; // (a line, and back to the next)
    const across = line < 0.84 ? line / 0.84 : 1 - reach((line - 0.84) / 0.16);
    const pen: V3 = [x + 0.09 + writes * (0.055 * (across - 0.5) + 0.003 * Math.sin(m.time * 17)), DESK_TOP + 0.03 + 0.012 * (1 - writes), z - 0.02 + writes * 0.003 * Math.cos(m.time * 19)];
    leanTo(a, [['R', [x + 0.09, pen[1], z + 0.02]]], 0.4);
    a.hands.L.shape('flat', 'loose', 0.45);
    hold(a, 'L', { at: [x - 0.15, DESK_TOP + 0.022, z + 0.05], palm: [0, -1, 0], along: [0.62, 0, -0.78], on: DESK_TOP + 0.001 });
    a.hands.R.shape('pen');
    hold(a, 'R', { at: pen, by: 'nib', palm: [-0.62, -0.72, 0.2], along: [-0.35, -0.3, -0.88] });
  };

  return {
    root: kit.root,
    cast,
    light,
    tick(m) {
      cast.begin(m);
      sky.look.uTime.value = m.time;
      const s = m.since('draw');
      light.mist = [THICK[Math.min(m.shot, THICK.length - 1)], 0.5, 0.55, 14];
      const near = m.shot === 0 ? 1 : 0.52; // (close by the board the sun on it would be all there is to see, and his coat in it one pale patch)
      light.sun.tone = [3.5 * near, 2.75 * near, 1.95 * near];
      lesson.show(s <= 0 ? 0 : lesson.at(s).done);
      professor(m);
      const eyes: V3 = [standsAt(s), 1.75, ROOM.back + 0.6];
      CLASS.forEach(([who, row, seat, hair], i) => student(m, cast.on(`class${i}`, () => actor(who, { bare: hair })), i, SEATS[seat], BENCHES[row], eyes));
    },
    dispose: () => kit.dispose(),
  };
}
