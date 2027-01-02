/**
 * Armitage's desk (2026-12-25; data/film.ts): the sign of the old towns drawn on a sheet of the library's paper, stroke after stroke, and a lantern brought across, turned up and given into the
 * investigator's hand. (2026-12-26, asked for: "armitage has unnatural robot-like movements when handing the lantern": every hand here goes its own way through the places it has to be at, the
 * lantern hangs from the one that carries it, and he looks at what he does before he does it.) Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../data/film';
import { STROKES } from '../signMeshes';
import type { Rgb } from '../palette';
import { armitage, createCast, type Actor } from './filmCast';
import { alive } from './filmLife';
import { during, hung, track } from './filmMotion';
import { bend, lids, lookAt, sit, stand } from './filmPoses';
import { between, gesture, hold, leanTo, spot, type HandKey, type Hold } from './filmReach';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet, Moment } from './filmSet';
import { BRASS, chair, openBook, readingTable, turned, WALNUT } from './furnish';
import { TABLE_HOOD, TABLE_LAMP, tableLamp } from './lamps';
import { handLamp, LAMP, type Tended } from './ownLantern';
import { inkPage, writing, type Point, type Stroke } from './ink';
import { agedPaper, drawnSheet, written } from './paper';
import { cases } from './shelves';
import { createKit, pierced, sash, sheet, slab, type Kit, type Opening } from './setKit';

const TOP = 0.765;
const INK = { x: -0.31, y: TOP + 0.004, z: 0.12 }; // (by the hand that dips)
const PAPER = { w: 0.27, h: 0.36, x: 0, z: -0.12, yaw: 0.16 }; // (near him, and turned a little as a right hand has it)
const SIZE = 0.19 / 1.35; // metres on the sheet to one of the sign's

/** The sign as a pen makes it: the stem, and then each branch out of it, none quite straight. */
const SIGN: readonly Stroke[] = STROKES.map(([x, y, lean, long]) => ({
  way: Array.from({ length: 41 }, (_, i) => {
    const s = i / 40;
    return [(x + Math.sin(lean) * long * s + 0.012 * Math.sin(s * 9 + x * 5 + lean * 3)) * SIZE, (y + Math.cos(lean) * long * s) * SIZE - 0.095] as const;
  }),
  wide: (k) => 0.0021 + 0.0007 * Math.sin(k * 3.1) + 0.0009 * Math.exp(-(((k - 0.02) / 0.05) ** 2)) - 0.0011 * Math.max(0, k - 0.82) * 5, // (the nib: heavy where it is set down, thin where it lifts)
}));

/** The light in it: what every such sign in the world has about its strokes (signViews.ts), a bone core in violet; a cooler one than the world's, or the sheet, which is warm, makes it pink. */
const SHINES: Rgb = [0.56, 0.43, 1.5];

/** The pen's way over it (tools/film/sound reads it too, for the scratching). */
export const penGoes = (): ReturnType<typeof writing> => writing(SIGN, { pace: 0.21, gap: 0.36, up: 0.012 });

/** The sheet, and the pen's way over it: `s` seconds after it is first set down. */
function signSheet(): { mesh: THREE.Mesh; at(s: number): Point; secs: number; show(done: number, glow?: number): void } {
  const paper = drawnSheet(PAPER.w, PAPER.h, 3000, 0.0025);
  agedPaper(paper.ctx, '#e6dabb', false);
  paper.changed();
  const pen = penGoes();
  const ink = written(paper, inkPage(PAPER.w, PAPER.h, 5200, SIGN, 'ink'), [0.02, 0.026, 0.05], SHINES, 0.3);
  return { mesh: paper.mesh, at: pen.at, secs: pen.secs, show: ink.show };
}

/*
 * The lantern's way, in seconds from when he brings it (the mark `give`). He stands: a lantern on a table is taken by its bail from above, and nobody who sits there can do it but with an elbow
 * at his ear. It is on its way already as the lens finds it; it is set down, turned up, held out over the table, and lowered into a hand.
 */
const DOWN: V3 = [0.2, TOP + 0.0045, -0.1];
const TURNED = Math.PI; // (its wheel to him who will turn it)
const GOES = track([
  [-1.4, 0.55, TOP + 0.15, -0.62], [-0.4, 0.43, TOP + 0.13, -0.44], [0.6, 0.28, TOP + 0.085, -0.2], [1.3, 0.206, TOP + 0.016, -0.106], [1.6, ...DOWN], [4.72, ...DOWN],
  [5.35, 0.183, TOP + 0.094, -0.01], [6.15, 0.16, TOP + 0.158, 0.14], [6.55, 0.16, TOP + 0.158, 0.14], [7.0, 0.16, TOP + 0.14, 0.145], [7.3, 0.16, TOP + 0.14, 0.145], [8.7, 0.17, TOP + 0.165, 0.2], [9.9, 0.18, TOP + 0.19, 0.27],
]);
const LET_GO = 7.25;
/** The bail let go of: it stands upright a moment, falls over about its ears and knocks on the tank, twice more, and lies there. How far it lies over at the end, how long it falls (the sound has the knocks: tools/film/sound),
 * how long it is up again each time and how far; radians and seconds. */
const BAIL = { rests: 2.76, stands: 0.14, falls: 0.34, again: [[0.27, 0.34], [0.13, 0.07]] } as const;
function fallen(since: number): number {
  const { rests, stands, falls, again } = BAIL;
  if (since <= 0) return 0;
  if (since < falls) { // (as anything falls that stood on its end: slowly, and then all at once)
    const haste = Math.log(Math.tan((rests + stands) / 4) / Math.tan(stands / 4)) / falls;
    return 4 * Math.atan(Math.tan(stands / 4) * Math.exp(haste * since)) - stands;
  }
  let on = since - falls;
  for (const [secs, far] of again) {
    if (on < secs) return rests - far * 4 * (on / secs) * (1 - on / secs);
    on -= secs;
  }
  return rests;
}
/** How much of it hangs from his hand: none where it stands, and less and less as another comes under it. */
const hangs = (s: number): number => (1 - during(s, 1.35, 1.6) + during(s, 4.72, 5.02)) * (1 - during(s, 6.72, 7.05));
const SWINGS = hung(GOES, LAMP.top, -1.4, 10, hangs);
/** The wick: low as he brings it, and up by two turns of its wheel. */
const WICK = track([[2.72, 0.1], [3.18, 0.55], [3.42, 0.55], [3.95, 1.07], [4.4, 1]]);
/** How its fire is tended as he brings it and turns it up: what hurries it on its way, in its own frame (it is turned half round), hurries the flame. */
function tended(s: number): Tended {
  const H = 1 / 20;
  const [a, b, c] = [s - H, s, s + H].map((t) => GOES(t));
  const [ax, ay, az] = a.map((_, i) => (a[i] - 2 * b[i] + c[i]) / (H * H));
  return { gain: WICK(s)[0], ax: -ax, az: -az, jolt: Math.hypot(ax, ay, az), air: Math.hypot(...a.map((x, i) => c[i] - x)) / (2 * H) };
}
const WHEEL = track([[2.72, 0], [3.18, 0.62], [3.42, 0.62], [3.95, 1.3]]);
const [WX, WY, WZ] = LAMP.wheel;
const KNOB: V3 = [DOWN[0] - WX, DOWN[1] + WY, DOWN[2] - WZ]; // (it stands turned half round)

/** Over his right hand's way it is the ends of the thumb and the first finger that are told of: by his side, at the wheel, and then on the table, where he leans on it. */
const LEANS: HandKey = [5.35, [-0.22, TOP + 0.027, -0.2], [0.1, -0.98, 0.15], [0.2, -0.12, 0.97]];
const RIGHT = gesture([
  [0.9, [-0.24, TOP + 0.02, -0.6], [0.85, -0.3, -0.2], [0.1, -0.95, 0.3]],
  [1.75, [-0.12, TOP + 0.13, -0.36], [0.62, -0.72, 0.1], [0.3, -0.6, 0.74]],
  [2.55, [KNOB[0] - 0.004, KNOB[1] + 0.002, KNOB[2] - 0.002], [0.62, -0.6, 0.3], [0.62, -0.5, 0.6]],
  [4.0, [KNOB[0] - 0.004, KNOB[1] + 0.002, KNOB[2] - 0.002], [0.62, -0.6, 0.3], [0.62, -0.5, 0.6]],
  [4.55, [-0.04, TOP + 0.11, -0.2], [0.4, -0.85, 0.15], [0.4, -0.4, 0.82]],
  LEANS,
]);
/** Where they look: at the lamp, and then at the one who gives it, as if to ask. */
const LIT: V3 = [0.165, TOP + 0.21, 0.1];
const HIS: V3 = [0.06, 1.4, -0.22];
const THEY_LOOK = track([[4, ...LIT], [5.78, ...LIT], [6.55, ...HIS], [7.5, ...HIS], [8.35, 0.17, TOP + 0.26, 0.16], [9.4, 0.17, TOP + 0.26, 0.16]]);
const THEY_GAZE = track([[4, ...LIT], [5.72, ...LIT], [5.92, ...HIS], [7.42, ...HIS], [7.66, 0.17, TOP + 0.26, 0.16], [9.4, 0.17, TOP + 0.26, 0.16]]);
const THEY_BLINK = [5.7, 7.4];
const LEFT_BACK = gesture([
  [LET_GO, [0.16, TOP + 0.485, 0.145], [0.05, -1, 0.1], [-0.2, -0.3, 0.93]],
  [LET_GO + 0.35, [0.22, TOP + 0.47, 0.04], [-0.25, -0.9, 0.2], [-0.12, -0.4, 0.9]],
  [LET_GO + 0.85, [0.3, TOP + 0.22, -0.2], [-0.4, -0.85, 0.05], [-0.05, -0.7, 0.7]],
  [LET_GO + 1.35, [0.29, TOP + 0.04, -0.32], [-0.2, -0.95, 0.02], [-0.1, -0.35, 0.92]],
]);
/** Where the other sits, and how far round: to the right of the lens that is their eyes, so that the arm comes in by the side of the picture and its shoulder is never in it. */
const SITS = { at: [0.62, 0, 0.78], turn: Math.PI + 0.8 } as const;
/** Their hand: up from under the table's edge, open, and under the lantern's foot. */
const TAKES = gesture([
  [5.2, [0.5, TOP - 0.02, 0.56], [0.1, 0.8, -0.5], [-0.6, 0.3, -0.74]],
  [5.95, [0.34, TOP + 0.09, 0.3], [0.05, 0.97, -0.2], [-0.68, 0.1, -0.73]],
  [6.7, [0.168, TOP + 0.118, 0.155], [0.097, 1, -0.033], [-0.696, 0.044, -0.711]],
], 0);
/** Where he looks: at the lamp, at its wick, up at whoever sits opposite; at the hands as they meet, and up again. His eyes go first, his head after them and never the whole way (he looks at them from under his brows), and his back last. */
const FACES: V3 = [0.4, 1.13, 0.5]; // (so far his head comes up for it)
const WICKS: V3 = [0.17, TOP + 0.07, -0.11];
const HANDS: V3 = [0.16, TOP + 0.3, 0.15];
const LOOKS = track([[-0.5, 0.36, TOP + 0.2, -0.3], [1.4, 0.2, TOP + 0.12, -0.09], [1.95, 0.2, TOP + 0.12, -0.09], [2.35, ...WICKS], [4.1, ...WICKS], [5.05, ...FACES], [5.75, ...FACES], [6.6, ...HANDS], [7.45, ...HANDS], [8.5, ...FACES]]);
const SLOW = track([[-0.5, 0.36, TOP + 0.2, -0.3], [1.9, 0.2, TOP + 0.12, -0.09], [4.25, 0.17, TOP + 0.08, -0.1], [5.4, ...FACES], [6.0, ...FACES], [6.9, ...HANDS], [7.6, ...HANDS], [8.8, ...FACES]]);
const BLINKS = [4.2, 5.68, 7.55];
/** His back over the table: how far it is bent, turned and leant to a side. */
const BACK = track([[-0.5, 0.1, -0.12, -0.03], [0.7, 0.24, -0.1, 0], [1.6, 0.38, -0.02, 0.02], [2.6, 0.62, 0.05, 0.02], [4.3, 0.64, 0.05, 0.02], [5.3, 0.57, -0.02, 0.03], [6.2, 0.55, -0.12, 0.03], [7.3, 0.55, -0.12, 0.03], [9.4, 0.46, -0.05, 0.02]]); // (bent over the lamp he looks up: the two of them are level, with the flame between)
/** How he draws (2026-12-27, asked for: "his right arm's elbow should be more to his right because then the pose will look way more natural"): the hand turned in from the right, as the forearm it is on comes from there, and the elbow out by the table's edge. */
const DRAWS = {
  swing: 0.45, elbow: [-1, -0.45, -0.1], firm: 2.5,
  bent: 0.47, back: -0.79, // (how far he is bent over the sheet, and where he sits for it)
  seat: [0.12, 0, -0.84], lamp: [-0.52, TOP + 0.6, 0.12],
} as const;
/** Where he stands: the last two steps to the table's edge, from beside his chair. */
const COMES = track([[-1.6, 0.42, -1.02], [0.55, 0.05, -0.73]]);
const STEPS = 0.62; // seconds to each

const TABLE = { top: TOP, x: [-0.95, 0.95], z: [-0.525, 0.525] } as const;

/** What is behind whoever sits before him: more of the library, and one of its tall windows with the night in it. */
const WINDOW: Opening = { x: 2.35, wide: 2.1, sill: 1.15, head: 4.1, arch: true };
const WALL = 3.5; // metres to the right of the table's middle
function beyond(kit: Kit): void {
  const yaw = -Math.PI / 2; // (what was along x goes along z, and it looks back at the table)
  kit.put('plaster', { x: WALL, yaw }, pierced(9, 6, 0.5, [WINDOW], [0.34, 0.31, 0.27]));
  kit.put('polish', { x: WALL, yaw }, ...sash(WINDOW, 0.3, 3, 5, [0.2, 0.13, 0.09], 0.05), slab(WINDOW.x - 1.2, WINDOW.x + 1.2, WINDOW.sill - 0.07, WINDOW.sill, -0.3, 0.16, WALNUT));
  kit.put('glow', { x: WALL + 0.45, yaw }, sheet(8, 24, (u, v) => [WINDOW.x + (u - 0.5) * 2.4, 1 + 4.4 * v, 0], (_, v) => [0.05 + 0.03 * v, 0.085 + 0.05 * v, 0.17 + 0.1 * v]));
  cases(kit, { x: WALL, z: -1.1, yaw }, 2, 3.1, 90, WALNUT);
}

export function desk(): FilmSet {
  const kit = createKit();
  kit.lay('parquet', slab(-7, 7, -0.2, 0, -3, 4, [0.4, 0.3, 0.22]));
  kit.lay('polish', slab(-7, 7, 0, 4, -2.75, -2.6, WALNUT));
  cases(kit, { z: -2.6 }, 5, 3.1, 60, WALNUT, (x, y) => Math.abs(x - 0.78) < 0.3 && y > 0.75 && y < 1.3); // (what is seen between his arm and his coat as he lifts the lantern, from the side and from before: one red back there was a cut in his sleeve, one pale one a piece of shirt)
  beyond(kit);
  readingTable(kit, {}, 1.9, 1.05, [0.42, 0.24, 0.14]);
  kit.lay('baize', slab(-0.42, 0.42, TOP, TOP + 0.004, -0.35, 0.27, [0.34, 0.46, 0.33])); // the blotter
  tableLamp(kit, { x: -0.62, y: TOP, z: -0.2 });
  const seat = createKit(); // his own chair: under him as he draws, and pushed back as he left it
  chair(seat, { scale: [1.08, 1, 1] });
  seat.build();
  kit.root.add(seat.root);
  const theirs = createKit(); // and the one for whoever comes to him
  chair(theirs, { x: SITS.at[0] + 0.06, z: SITS.at[2] + 0.06, yaw: SITS.turn });
  theirs.build();
  kit.root.add(theirs.root);
  openBook(kit, { x: 0.68, y: TOP, z: 0.12, yaw: -0.4 }, 0.36);
  let y = TOP;
  for (const [c, h, yaw] of [[[0.34, 0.12, 0.1], 0.05, 0.1], [[0.16, 0.2, 0.28], 0.04, 0.35], [[0.36, 0.28, 0.14], 0.055, -0.1]] as [Rgb, number, number][]) {
    kit.put('leather', { x: -0.7, y, z: 0.22, yaw }, slab(-0.13, 0.13, 0, h, -0.09, 0.09, c), slab(-0.122, 0.134, 0.006, h - 0.006, -0.084, 0.084, [0.8, 0.74, 0.6]));
    y += h;
  }
  kit.put('glass', INK, turned([[0, 0], [0.032, 0], [0.034, 0.035], [0.02, 0.045], [0.022, 0.056]], [0.3, 0.32, 0.4], 14)); // the ink
  kit.put('metal', INK, turned([[0.018, 0.02], [0.02, 0.05]], [0.06, 0.05, 0.08], 14));
  const lamp = handLamp(kit.root);
  const pen = kit.thing('polish', turned([[0, 0.027], [0.0036, 0.027], [0.0042, 0.05], [0.0036, 0.12], [0.0024, 0.168], [0, 0.17]], [0.5, 0.2, 0.11], 14)); // a steel-nibbed pen in a turned holder
  kit.thing('metal', turned([[0.0003, 0], [0.0014, 0.007], [0.0026, 0.016], [0.0024, 0.021], [0.004, 0.022], [0.0043, 0.034], [0.0038, 0.035]], BRASS, 14), pen);
  const page = signSheet();
  const flat = new THREE.Group();
  flat.position.set(PAPER.x, TOP + 0.0055, PAPER.z);
  flat.rotation.set(-Math.PI / 2, 0, PAPER.yaw);
  flat.add(page.mesh);
  kit.root.add(flat);
  kit.build();
  const cast = createCast(kit.root);
  const lamps: FilmLamp[] = [
    { at: [-0.62, TOP + TABLE_LAMP, -0.2], range: 3.4, tone: [1.05, 0.76, 0.44], power: 1, flicker: 0.03, shadow: true, halo: 0.18, hood: TABLE_HOOD },
    { at: [0, 0, 0], range: 3.2, tone: [1.1, 0.7, 0.34], power: 0, shadow: true, halo: 0.3 }, // (the lantern's: its fire is its own)
    { at: [1.9, 2.5, -2.1], range: 4.6, tone: [0.55, 0.68, 1.0], power: 1.1, shadow: true, aim: [-0.72, -0.42, 0.56] }, // the night, down his shoulder from behind
    { at: [0, 0, 0], range: 0.5, tone: [1.15, 0.5, 0.13], power: 0, air: 0 }, // what of the lantern's fire comes through its oil: on a hand under it, and on the baize about its foot
  ];
  const light = newLight({
    air: [0.27, 0.245, 0.26],
    haze: { tone: [0.03, 0.026, 0.034], near: 4, far: 16, most: 1 },
    grade: [[0.016, 0.012, 0.016], [0.21, 0.16, 0.16], [0.68, 0.53, 0.38], [1, 0.94, 0.78]],
    graded: 0.32,
    lamps,
  });
  /** The sign's light (2026-12-27, the review: "a painted cyan line, no light on paper or hand"): it comes up out of the sheet, on whatever is held over it and lies beside it. What of it lies on the sheet itself is
   * the ink's own (ink.ts). (2027-01-02: from a hair under it. Over it, they flooded the whole sheet with violet, and the sign hardly stood out.) */
  const COLD = { at: [[0, 0.045, -0.012], [0, -0.05, -0.012], [0, -0.005, 0.045]], power: [0.62, 0.62, 0.16] } as const; // (and a little of it from over the middle of the sheet: a pool about the sign)
  flat.updateMatrixWorld(true);
  const cold = COLD.at.map(([x, y, z]): FilmLamp => ({ at: flat.localToWorld(new THREE.Vector3(x, y, z)).toArray(), range: 0.5, tone: [...SHINES], power: 0, air: 0 }));
  lamps.push(...cold);
  const tip = new THREE.Vector3();
  /** Where the pen's point is, `s` seconds after it was first set down, in the world. */
  const pointAt = (s: number): THREE.Vector3 => {
    const p = page.at(s);
    return flat.localToWorld(new THREE.Vector3(p.x, p.y, 0.0012 + p.up));
  };

  /** He draws: the pen comes down out of the air, goes over the sheet, and is lifted off it when it is done. */
  const draws = (a: Actor, m: Moment): void => {
    const s = m.since('draw');
    const p = page.at(s);
    const [done, woke] = [page.secs, m.since('glow')];
    const aside0 = during(s, done + 0.04, done + 1.25); // (the hand gives the sheet free: what it was drawn by has gone out of it, and comes up at him)
    const off = 0.045 * (1 - during(s, -0.7, 0)) + 0.034 * during(s, done - 0.02, done + 0.55); // before and after it
    tip.copy(pointAt(s));
    tip.y += off;
    tip.x -= 0.125 * aside0;
    tip.z -= off * 0.5 + 0.03 * aside0;
    const seen = [-0.15, 0.05, 0.25, 0.45].map((late) => pointAt(s + late)).reduce((sum, q) => sum.add(q), new THREE.Vector3()).multiplyScalar(0.25); // the eyes a little ahead of the pen
    const [aside, near] = [tip.x - PAPER.x, tip.z - PAPER.z];
    const bent = DRAWS.bent + 0.1 * near;
    a.place.position.set(0.12, 0, DRAWS.back); // (bent over the sheet he sits forward, and has it before his right half, or the elbow of the hand that draws has no room but across his own ribs)
    sit(a, m.time, { height: 0.52, lean: bent });
    bend(a.f.chest, [0.08]);
    a.f.torso.rotation.y += 0.35 * aside;
    lookAt(a, seen.x, TOP, seen.z, 0.92, [PAPER.x + 0.5 * (seen.x - PAPER.x), TOP, PAPER.z + 0.4 * (seen.z - PAPER.z)]);
    alive(a, m.time, 2, { hands: 0.3, head: 0.35, back: 0.5 });
    a.hands.R.shape('pen');
    a.hands.L.shape('flat');
    const drag = during(s, 0, 0.4) * (1 - during(s, done, done + 0.5)); // (it gives a little with every stroke, and draws back from what shines)
    const start = during(woke, 0.35, 0.95);
    const keeps: V3 = [PAPER.x + 0.15 + 0.02 * during(s, 1.5, 2.2) + 0.035 * p.x * drag + 0.012 * start, TOP + 0.022, PAPER.z - 0.11 + 0.015 * during(s, 1.5, 2.2) - 0.022 * p.y * drag - 0.008 * start]; // the left keeps the sheet
    leanTo(a, [['R', tip], ['L', keeps]]);
    const { wrist, at, shaft } = a.hands.R;
    const swing = DRAWS.swing - 1.5 * aside + 0.05 * Math.sin(s * 2.9) * Math.min(1, 1 - off * 12); // (the hand turns with the forearm it is on)
    const [cos, sin] = [Math.cos(swing), Math.sin(swing)];
    const round = ([x, up, z]: V3): V3 => [x * cos + z * sin, up, z * cos - x * sin];
    hold(a, 'R', { at: tip, by: 'nib', palm: round([0.676, -0.63 - 0.6 * near, -0.381]), along: round([0.276, -0.263 + 0.7 * off, 0.924]), elbow: DRAWS.elbow, firm: DRAWS.firm }); // the side of the little finger on the sheet, the pen at half a right angle
    wrist.updateWorldMatrix(true, false);
    pen.position.copy(at('nib').applyMatrix4(wrist.matrixWorld)); // (where the hand has it, wherever that is)
    pen.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), shaft().transformDirection(wrist.matrixWorld));
    hold(a, 'L', { at: keeps, palm: [0, -1, 0], along: [-0.55, 0, 0.85], on: TOP + 0.0045 + 0.003 * start });
  };

  /** The lantern, wherever it is: hung from a hand, or stood. */
  const hangsAt = (s: number): void => {
    const [x, up, z] = GOES(s);
    const [tx, tz] = SWINGS(s);
    lamp.root.rotation.set(tx, TURNED + 0.1 * during(s, 4.5, 6), tz, 'XZY');
    const under = new THREE.Vector3(0, -LAMP.top, 0).applyEuler(new THREE.Euler(tx, 0, tz, 'XZY'));
    lamp.root.position.set(x, up + LAMP.top, z).add(under);
    const turns = WHEEL(s)[0];
    lamp.wheel.quaternion.setFromAxisAngle(new THREE.Vector3(...LAMP.shaft).normalize(), -turns * 2.4);
    lamp.bail.rotation.x = fallen(s - LET_GO - 0.14);
  };

  /** He brings the lamp, turns it up, and holds it out until it is taken. */
  const gives = (a: Actor, m: Moment): void => {
    const s = m.since('give');
    hangsAt(s);
    const [over, round, tilts] = BACK(s);
    const [x, z] = COMES(s);
    const step = 1 - during(s, 0.2, 0.75);
    a.place.position.set(x, -0.014 * step * (1 + Math.cos((s / STEPS) * 2 * Math.PI)), z);
    stand(a, m.time, { weight: 0.5, seed: 2 });
    a.f.torso.rotation.x += over;
    a.f.torso.rotation.y += round;
    a.f.torso.rotation.z += tilts + 0.02 * step * Math.sin((s / STEPS) * Math.PI);
    const [look, slow] = [LOOKS(s), SLOW(s - 0.12)];
    lookAt(a, look[0], look[1], look[2], 0.95, slow);
    lids(a, Math.max(...BLINKS.map((at) => during(s, at, at + 0.09) * (1 - during(s, at + 0.11, at + 0.3)))));
    alive(a, m.time, 2, { hands: 0.5, head: 0.7, back: 0.8 });
    const right = RIGHT(s);
    const grip = spot(lamp.root, 0, LAMP.top + 0.004, 0);
    const opened = during(s, LET_GO, LET_GO + 0.4);
    const free = during(s, LET_GO + 0.1, LET_GO + 0.6);
    leanTo(a, s > 1.3 ? [['L', free > 0.5 ? LEFT_BACK(s).at : grip], ['R', right.at]] : [['L', grip]], 0.3);
    const lifts = hangs(s);
    a.hands.L.shape('ring', 'loose', opened);
    const out = during(s, 3.3, 4.4) * (1 - during(s, 5.5, 6.6)); // (as he takes its weight his elbow goes out from his side, and from before one sees cuff and sleeve beside his fist, and not a hand by itself in the dark)
    const carried: Hold = { at: grip, by: 'hook', palm: [0.02, -1, 0.12 - 0.3 * lifts], along: [-0.22 - 0.12 * out, -0.2 - 0.3 * lifts, 0.9], elbow: [1 - 2 * out, 0.3 - 0.5 * out, -0.3 + 0.2 * out], firm: 1.2 + 0.8 * out }; // (the forearm comes down to it from his side: bent back at the wrist, his cuff stood under his fingers like a plate)
    const back: Hold = LEFT_BACK(s);
    hold(a, 'L', free > 0 ? between(carried, back, free) : carried);
    const pinched = during(s, 2.05, 2.5) * (1 - during(s, 4.02, 4.45));
    const flat = during(s, 4.75, 5.35);
    const loosed = during(s, 3.18, 3.28) * (1 - during(s, 3.34, 3.46)); // (it takes hold again between the two turns)
    if (flat > 0) a.hands.R.shape('loose', 'flat', flat);
    else a.hands.R.shape('loose', 'pinch', pinched * (1 - 0.3 * loosed));
    const twist = (WHEEL(s)[0] - 0.62 * during(s, 3.18, 3.42) * 1 - 0.68 * during(s, 4.0, 4.4)) * 0.75;
    const palm = new THREE.Vector3(...right.palm).applyAxisAngle(new THREE.Vector3(...right.along).normalize(), twist);
    hold(a, 'R', { at: right.at, by: 'pinch', palm, along: right.along, wrist: 0.9 }, during(s, 0.9, 1.7)); // (till then it hangs by his side)
    pen.position.set(-0.2, TOP + 0.009, 0.16);
    pen.rotation.set(0, 0.5, 1.52);
  };

  /** Who it is given to: their hand comes up open from under the table's edge, and closes round the lantern's foot. They look at the lamp that is held out to them, and up at him who holds it. */
  const takes = (m: Moment): void => {
    const s = m.since('give');
    const f = cast.me();
    f.place.position.set(...SITS.at);
    f.place.rotation.y = SITS.turn;
    sit(f, m.time, { height: 0.48, lean: 0.12 });
    const [x, y, z] = THEY_LOOK(s);
    lookAt(f, x, y, z, 0.95, THEY_LOOK(s - 0.14));
    f.looks = THEY_GAZE(s) as unknown as V3;
    lids(f, Math.max(...THEY_BLINK.map((at) => during(s, at, at + 0.09) * (1 - during(s, at + 0.11, at + 0.3)))));
    alive(f, m.time, 1, { hands: 0.4, head: 0.6, back: 0.6 });
    const way = TAKES(s);
    const foot = spot(lamp.root, 0.0117, -0.0096, 0.0041); // (its foot rests on the roots of the fingers and the mound of the thumb)
    const at = new THREE.Vector3(...way.at).lerp(foot, during(s, 6.3, 6.72));
    leanTo(f, [['R', new THREE.Vector3(0.28, TOP + 0.11, 0.26).lerp(new THREE.Vector3(0.125, TOP + 0.105, 0.115), during(s, 4.8, 6.7))]], 0.5); // (their back has gone most of the way before the hand comes, and further than it must: with an arm stretched to its end the hand fell short of the lantern's foot, and its thumb was in it)
    f.hands.R.shape('open', 'bears', 0.3 * during(s, 5.95, 6.6) + 0.7 * during(s, 6.62, 7.1));
    hold(f, 'R', { at, palm: way.palm, along: way.along, wrist: 1 });
    f.hands.L.shape('rests');
  };

  return {
    root: kit.root,
    cast,
    light,
    tick(m) {
      cast.begin(m);
      const a = cast.on('armitage', () => armitage(TOP + 0.006));
      a.table = TABLE;
      const drawing = m.shot === 0;
      const s = m.since('give');
      const cool = m.k('glow') * (1 - m.k('fades'));
      const shines = cool * (1 + 0.035 * Math.sin(m.time * 2.3) + 0.02 * Math.sin(m.time * 5.1 + 1)); // (it is not quite still)
      page.show(m.since('draw') < 0 ? 0 : page.at(m.since('draw')).done, shines);
      lamp.root.visible = !drawing;
      seat.root.position.set(drawing ? DRAWS.seat[0] : -0.34, 0, drawing ? DRAWS.seat[2] : -1.24);
      seat.root.rotation.y = drawing ? 0 : 0.5;
      if (drawing) draws(a, m);
      else gives(a, m);
      theirs.root.visible = s > 5;
      if (m.shot >= 3) takes(m);
      const fire = lamp.burn(m, lamps[1].tone, (t) => tended(t - m.t + s));
      lamps[1].at = fire.at.toArray();
      lamps[1].power = drawing ? 0 : 0.02 + 1.03 * fire.light;
      lamps[3].at = fire.oil.toArray();
      lamps[3].power = 0.95 * lamps[1].power;
      lamps[0].at = drawing ? [...DRAWS.lamp] : [-0.62, TOP + 0.3, -0.2]; // (over his writing it is drawn nearer, or his own sleeve would lie across the page)
      lamps[0].broad = drawing ? 0.2 : 0.07; // (its shade is white within and as broad as a plate: near over a hand that writes, it throws a shadow with no edge)
      lamps[0].power = drawing ? 1 - 0.97 * cool : m.shot === 2 ? 0.25 : 1 - 0.5 * during(s, 2.6, 6); // (the lamp seems to fall back before what the sign gives; and as he looks up it is the flame that lights his face, from one side and from below)
      const across = m.shot >= 3; // (the night comes in by the window behind whoever takes it, and lies along their hat and their shoulder)
      lamps[2].at = across ? [3.1, 2.9, 2.3] : [1.9, 2.5, -2.1];
      lamps[2].aim = across ? [-0.8, -0.48, -0.55] : [-0.72, -0.42, 0.56];
      lamps[2].power = drawing ? 0.42 : across ? 1.5 : 1.1; // (it lay blue on the sheet about the nib, and in the wet ink)
      cold.forEach((l, i) => (l.power = COLD.power[i] * shines));
    },
    dispose: () => kit.dispose(),
  };
}
