/**
 * The Boston train at night (2026-12-25; data/film.ts): a compartment with its lamp swaying, the country going by under the moon (nightCountry.ts), the lamps beside the line wheeling their light
 * through the window, and the telegram (telegram.ts), read, folded and put away. All of it is in the glass too, pale over the country (filmPane.ts; 2026-12-26). Then the line goes into a tunnel
 * (2027-01-01), and three of its lamps show the seat opposite, in the room and in the glass, with nobody on it; and by each of the next three there is more of somebody who sits there, in the glass and
 * nowhere else (2027-01-02: three, so that the name under the telegram is long said and is not taken for his). Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../data/film';
import { carriage, HIGH, LEFT, PANE } from './carriage';
import { actor, createCast, type Actor } from './filmCast';
import { alive } from './filmLife';
import { during, over } from './filmMotion';
import { bend, lean, lids, lookAt, sit } from './filmPoses';
import { sheetHold, type Side } from './filmHands';
import { between, hold, spot, way, type Hold } from './filmReach';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet, Moment } from './filmSet';
import { filmPane, inGlassAlone } from './filmPane';
import { BRASS, rod, turned } from './furnish';
import { nightCountry } from './nightCountry';
import { createKit } from './setKit';
import { telegram, type Telegram } from './telegram';

const SPEED = 21; // metres a second
const MOON: V3 = [-1, 0.21, -0.36]; // over the levels, where it is seen (what falls into the compartment comes from nearer by: `light.sun`)
const WALL = 2.5; // where a tunnel's stands beyond the glass
const PASSES = [5.1, 11.5]; // the seconds at which a lamp beside the line goes by the window
const TUNNEL = { speed: 13, slows: 0.4, first: 0.55, every: 0.65 }; // metres a second in it, and how many seconds it takes to come down to that; seconds after its mouth that one of its own lamps goes by, and the next after it
const HIS = 3; // which of them is the first that shows him: by those before it (0, 1 and 2) nobody is there
const CAME = 2.16; // seconds after its mouth that somebody is: between the last of those and the first of his
const TILTS = [3.8, 4.9] as const; // ...and between which his head goes over to one side, and nothing else of him moves
const PASSING = 1;
const IN_THE_GLASS = [4, 5] as const; // those of the lamps below that burn in the glass alone

/** 0 before `from`, 1 after `to`, and gently between. */
const ease = (x: number, from: number, to: number): number => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
/** One knock that is over in about `wide` seconds each way. */
const knock = (x: number, wide: number): number => Math.exp(-((x / wide) ** 2));
/** Metres gone, `into` seconds after the mouth of the tunnel. */
const gone = (into: number): number => (into <= 0 ? into * SPEED : into * TUNNEL.speed + (SPEED - TUNNEL.speed) * TUNNEL.slows * (1 - Math.exp(-into / TUNNEL.slows)));
/** Seconds after the mouth that the tunnel's lamp `n` goes by. */
const lampAt = (n: number): number => TUNNEL.first + n * TUNNEL.every;
/** How far the carriage is off its springs' middle, metres: a slow rolling, and the joints of the rails. */
const jolted = (time: number): number => 0.006 * Math.sin(time * 11.3) * Math.sin(time * 2.7) + 0.003 * Math.sin(time * 23);

const [X, Y, Z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const PUT = new THREE.Quaternion();
const FLAT = new THREE.Euler();
const KEPT = 0.106; // metres from the telegram's middle, and under it, that his hands have it
const LOW = -0.045;
/** Where the folded telegram goes, in the frame of his ribs (his left, up, before him): what he has it by, with its crease at his coat's edge, and once it is in as far as his fingers... */
const COAT = { before: [-0.169, 0.043, 0.206], within: [-0.071, 0.078, 0.205], edge: -0.06, rise: [0.34, 0.02], slant: [0.1, 0.58], push: 0.028 } as const; // ...where that edge is, which way it goes in (it comes upright as it does, as the edge is, and is turned in to him), and how much further the tips of them push it

/** Lays the telegram as he has it at a moment: before his eyes, lower as he folds it, and then along his breast and into his coat. `read`: where he had it to read and to fold it, which stays there. */
function carried(wire: Telegram, read: THREE.Object3D, me: Actor, m: Moment, jolt: number): void {
  const [fold, press, away, slip] = [m.k('fold'), m.k('press'), m.k('away'), m.k('slip')];
  const since = m.t - (m.scene.marks?.press?.[1] ?? 0);
  wire.fold({
    over: fold,
    lag: 0.13 * Math.sin(Math.PI * fold),
    creased: press,
    springs: since > 0 ? 0.13 * (1 - Math.exp(-since * 9) * Math.cos(since * 24)) * (1 - slip) : 0,
  });
  const low = during(m.t, 8.3, 9);
  const tilt = 0.86 + 0.24 * low;
  read.position.set(-0.42 - 0.02 * low, 0.85 + 0.005 * low + 0.35 * jolt, -0.22 - 0.05 * low);
  read.quaternion.setFromEuler(FLAT.set(tilt, Math.PI, 0.1 * low));
  wire.root.position.copy(read.position);
  wire.root.quaternion.copy(read.quaternion);
  if (away <= 0) return;
  const ribs = me.f.chest ?? me.f.torso;
  // along his breast, its face to him and its fold going first, to his left and a little up
  const [rise, slant] = [COAT.rise, COAT.slant].map(([a, b]) => a + (b - a) * slip);
  X.set(-Math.cos(rise), -Math.sin(rise), 0);
  Y.set(-Math.sin(rise), Math.cos(rise), 0);
  Z.set(0, 0, 1);
  X.multiplyScalar(Math.cos(slant)).addScaledVector(Z, Math.sin(slant));
  Z.crossVectors(X, Y);
  ribs.updateWorldMatrix(true, false);
  PUT.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)).premultiply(ribs.getWorldQuaternion(new THREE.Quaternion()));
  // it is carried by where his fingers have it
  const held = wire.place(KEPT, LOW).at;
  const [x, y, z] = COAT.before.map((v, i) => v + (COAT.within[i] - v) * slip);
  const goal = spot(ribs, x, y, z);
  held.lerp(goal, away);
  held.addScaledVector(way(ribs, 0, 0.3, 1), 0.05 * over(away));
  wire.root.quaternion.slerp(PUT, away);
  held.sub(wire.place(KEPT, LOW).at);
  wire.root.position.add(held);
}

/** The last of it goes in before the tips of his fingers, and nothing of it is drawn that his coat has. */
function tucked(wire: Telegram, me: Actor, m: Moment): void {
  const [from, to] = m.scene.marks?.slip ?? [1e4, 1e4];
  const pushed = during(m.t, to - 0.04, to + 0.12);
  wire.root.visible = pushed < 1;
  if (m.t < from || pushed >= 1) return wire.tuck(null);
  wire.root.position.addScaledVector(way(wire.root, -1, 0, 0), COAT.push * pushed);
  wire.tuck(me.f.chest ?? me.f.torso, COAT.edge);
}

/** His hands on it: each by its lower corner, the thumbs on its face; the left one brings its half over, lets go of it, runs the thumb down the crease and goes back to his knee; the right one
 *  keeps the two halves, takes them to his coat, and lies there. */
function hands(wire: Telegram, read: THREE.Object3D, me: Actor, m: Moment): void {
  const { t } = m;
  const held = (side: Side, x: number, y: number, lean = 0.6): Hold => {
    const at = wire.place(x, y);
    const up = way(wire.root, 0, 1, 0);
    return { at: at.at, by: 'pinch', ...sheetHold(side, at.face, at.inward.multiplyScalar(0.8).addScaledVector(up, lean)), wrist: 1.1 };
  };
  const [press, away] = [m.k('press'), m.k('away')];
  const [folded, pressed] = [m.scene.marks?.fold?.[1] ?? 0, m.scene.marks?.press ?? [0, 0]];
  // the left: its thumb comes off the edge, and it pushes its half up and over from behind, sliding in to the crease as that falls; then it has the crease itself between the two and goes along it
  const ribs = me.f.chest ?? me.f.torso;
  const [right, up, out] = [way(read, 1, 0, 0), way(read, 0, 1, 0), way(read, 0, 0, 1)];
  const fold = m.k('fold');
  const slides = during(fold, 0.2, 1);
  const round = during(t, folded - 0.25, pressed[0] + 0.04); // from on top of the crease to either side of it
  const gone = during(t, pressed[1] + 0.02, pressed[1] + 0.75);
  const behind = wire.place(-KEPT - 0.024 * knock(fold - 0.15, 0.09) + (KEPT - 0.014) * slides, LOW + (0.066 - LOW) * slides);
  const at = behind.at.addScaledVector(behind.face, -0.012 * during(fold, 0.06, 0.26));
  const roll = 0.7 * slides; // (and it comes palm down a little, on a forearm that goes straight on into it)
  const pushes: Hold = { at, by: 'pinch', palm: way(ribs, -Math.cos(roll), -Math.sin(roll), 0.1), along: way(ribs, -0.3, 0.05, 0.95), wrist: 1.1 };
  const brings = between({ ...held('L', -KEPT, LOW), at }, pushes, during(fold, 0, 0.55));
  const creases: Hold = { at: spot(read, 0.003, 0.066 - 0.128 * press, 0.001), by: 'pinch', ...sheetHold('L', out, right.clone().multiplyScalar(0.8).addScaledVector(up, 0.3)), wrist: 1.1 }; // (and it lets go there, and does not go after the other as that takes it to his coat)
  const left = between(brings, creases, round);
  (left.at as THREE.Vector3).addScaledVector(right, -0.02 * over(round));
  me.hands.L.shape('paper', 'loose', 0.3 * knock(fold - 0.2, 0.16) + 0.25 * over(round) + gone);
  hold(me, 'L', left, 1 - gone);
  // the right
  const opens = knock(t - folded + 0.06, 0.13); // (its thumb lets the other half in under it)
  const from = m.scene.marks?.rest?.[0] ?? 0;
  const goes = during(t, from - 0.03, from + 0.6); // from his coat's edge over on to his breast, out round what hangs there
  const closes = during(t, 15.8, 16.8); // (and it takes hold of his coat there, once somebody is in the glass)
  me.hands.R.shape('paper', 'loose', 0.42 * opens);
  hold(me, 'R', held('R', KEPT, LOW, 0.6 - 0.35 * away));
  if (goes >= 1) me.hands.R.shape('loose', 'grasp', 0.6 * closes);
  else if (goes > 0) me.hands.R.shape('paper', 'loose', (t - from + 0.03) / 0.63); // (it opens as it turns)
  hold(me, 'R', { at: spot(ribs, 0.035 - 0.012 * closes, 0.085, 0.2 + (0.044 * over(goes ** 0.82)) / Math.max(goes, 0.02)), palm: way(ribs, -0.12, -0.04, -1), along: way(ribs, 1, 0.42, -0.22), elbow: [-0.55, -1, 0.1] }, goes);
}

export function train(): FilmSet {
  const kit = createKit();
  carriage(kit);
  kit.build();
  const pane = filmPane([LEFT - 0.045, (PANE.head + PANE.sill) / 2, 0], PANE.wide, PANE.head - PANE.sill);
  pane.lamps = IN_THE_GLASS;
  pane.air = 0.4;
  kit.root.add(pane.mesh);

  const shade = new THREE.Group(); // the lamp in the roof, that swings
  shade.position.set(0.12, HIGH + 0.12, 0);
  kit.root.add(shade);
  kit.thing('metal', [rod([0, 0, 0], [0, -0.16, 0], 0.012, BRASS), turned([[0.02, -0.14], [0.06, -0.16], [0.065, -0.175], [0.02, -0.17]], BRASS)], shade);
  kit.thing('glow', turned([[0.05, -0.17], [0.095, -0.2], [0.1, -0.24], [0.07, -0.285], [0, -0.3]], [1.15, 0.88, 0.55], 16), shade);
  const country = nightCountry(SPEED, MOON, [1.1, 1.12, 1.05], WALL);
  kit.root.add(country.mesh);
  const wire = telegram(kit.root);
  const read = new THREE.Object3D();
  kit.root.add(read);
  const cast = createCast(kit.root);
  const light = newLight({
    sun: { to: [-1, 0.27, 0.34], tone: [0.7, 0.9, 1.5] }, // (so low that it goes in over his knees to his breast and under his brim, and leaves the coat on his lap dark)
    air: [0.3, 0.27, 0.29],
    mist: [0.012, 0.45, 0.6, 1.7], // (and none beyond the glass)
    haze: { tone: [0.02, 0.02, 0.03], near: 30, far: 130, most: 1 },
    grade: [[0.016, 0.012, 0.022], [0.2, 0.16, 0.2], [0.64, 0.52, 0.42], [1, 0.94, 0.8]],
    graded: 0.3,
  });
  const lamps: FilmLamp[] = [
    { at: [0.12, 2.1, 0], range: 4.4, tone: [1.05, 0.74, 0.42], power: 1, flicker: 0.05, shadow: true, halo: 0.42, hood: [46, 74, 0.13] }, // (what is over its shade is dark)
    { at: [-2.6, 1.9, 0], range: 7, tone: [1.15, 0.9, 0.55], power: 0, shadow: true, aim: [1, -0.12, 0], air: 0.5 }, // the lamps beside the line, whose light goes through the compartment as they go by
    { at: [-0.5, 1.02, -0.2], range: 1.15, tone: [1, 0.74, 0.46], power: 0 }, // what the telegram throws back up under the brim of his hat
    { at: [-0.66, 1.32, -0.34], range: 0.8, tone: [0.55, 0.66, 0.95], power: 0 }, // and the glass, on his face, once he looks into it
    { at: [0.62, 1.66, 1.0], range: 2.6, tone: [0.56, 0.75, 1.15], power: 0, shadow: true, aim: [-1, -0.4, -0.22], wide: 50, beam: true }, // for whoever sits opposite, in the glass: two that stand behind him, as it has him, and light nothing but the edge of him: that of his brim, his face, his sleeve and his gloves...
    { at: [-0.05, 1.86, 1.72], range: 2.4, tone: [0.5, 0.7, 1.15], power: 0 }, // ...and that of his hat, his shoulder and his back
  ];
  light.lamps = lamps;

  const seated = (a: Actor, side: 1 | -1, time: number, forward = 0): void => {
    a.place.position.set(-0.42, 0, side * (0.78 - 0.05 * forward));
    a.place.rotation.y = side < 0 ? 0 : Math.PI;
    sit(a, time, { height: 0.46 + 0.5 * jolted(time - 0.05), lean: 0.02 + 0.2 * forward, feet: [[-0.13, 0.37], [0.12, 0.27]] }); // (the cushion gives a little after the floor)
    const swing = 0.012 * Math.sin(time * 1.7 + 1) + 0.006 * Math.sin(time * 11.3) * Math.sin(time * 2.7); // the carriage's, taken up by the back and given back by the neck
    a.f.torso.rotation.z += swing;
    a.f.head.rotation.z -= swing * 0.8;
  };
  /** A lamp beside the line that has come `z` metres past the middle of the window, and is seen `till` so many on either side of it. */
  const goesBy = (z: number, power: number, till: number): void => {
    if (Math.abs(z) > till) return;
    lamps[PASSING].at = [-2.7, 2.0, z];
    lamps[PASSING].power = power * (1 - (z / till) ** 2);
  };

  /**
   * Whoever sits opposite: bolt upright and quite still, one glove over the other. He has what the lamps of the tunnel leave him: his brim, then his shoulder, then all of him; and when he is there
   * his head goes slowly a little to one side, as somebody's does who looks at a thing in a case. At him who sits there, and not at whoever looks on.
   */
  const opposite = (time: number, into: number): void => {
    const man = cast.man();
    inGlassAlone(man.place);
    pane.alone = [man.place];
    seated(man, 1, time);
    bend(man.f.torso, [0.02]);
    lookAt(man, -0.42, 1.2, -0.6, 0.7);
    const tilts = during(into, ...TILTS);
    lean(man.f.head, [0.05 * tilts, 0.2 * tilts, 0.17 * tilts], 1);
    alive(man, time, 4, { head: 0.1, back: 0.2, breath: 0.35, hands: 0.1 });
    const ribs = man.f.chest ?? man.f.torso;
    for (const [side, s] of [['R', -1], ['L', 1]] as const) {
      man.hands[side].shape('rests');
      hold(man, side, { at: spot(ribs, s * (side === 'R' ? 0.035 : 0.03), side === 'R' ? -0.1 : -0.075, side === 'R' ? 0.24 : 0.285), palm: way(ribs, 0, -0.35, -1), along: way(ribs, -s, side === 'R' ? -0.1 : 0.05, 0.1), elbow: [-0.8, -1, 0] });
    }
    man.place.visible = into > CAME;
  };

  return {
    root: kit.root,
    cast,
    light,
    beacon: MOON,
    panes: [pane],
    tick(m) {
      cast.begin(m);
      const { t, time, shot } = m;
      const jolt = jolted(time);
      const into = m.since('tunnel'); // seconds since its mouth came by the window
      const deep = ease(into, 0, 1.5); // how far the eye has got used to the dark
      const stirs = ease(into, 1.3, 2.8); // how much deeper he breathes: from a little before anybody is there
      const open = 1 - ease(into, -0.06, 0.06); // the night is still there
      const own = [1, 0.8, 1, 0.8][shot] * open; // (how much of the moon a picture has is its own)
      kit.root.position.y = 0.5 * jolt;
      light.sun.tone = [1.05 * own, 1.4 * own, 2.35 * own];
      light.air = [0.07 + 0.045 * open, 0.06 + 0.05 * open, 0.07 + 0.075 * open];
      shade.rotation.set(0.05 * Math.sin(time * 2.2) + jolt * 3, 0, 0.07 * Math.sin(time * 1.7 + 1) + jolt * 4);
      lamps[0].at = [0.12 + 0.24 * shade.rotation.z, 2.08, -0.24 * shade.rotation.x];
      lamps[0].power = ([0.95, 0.95, 1.15, 1.45][shot] - 0.2 * deep) * (1 - 0.45 * knock(into - 0.16, 0.07) - 0.85 * knock(into - CAME, 0.06)); // (it sinks for a moment as the line goes in, and once again)
      lamps[PASSING].power = 0;
      const nth = Math.max(0, Math.round((into - TUNNEL.first) / TUNNEL.every)); // which of the tunnel's lamps is the nearest
      if (into > 0) goesBy(gone(into) - gone(lampAt(nth)), 2.6, 4.3);
      else for (const at of PASSES) goesBy((t - at) * SPEED, 2.4, 8);
      const look = m.k('look');
      const glass = m.k('glass');
      country.soft = glass * open * [1, 1, 0.4, 0.5][shot];
      country.tick(time, time * SPEED + (into > 0 ? gone(into) - into * SPEED : 0), gone(into), 0.5 + 0.5 * deep, [...lamps[PASSING].at, lamps[PASSING].power * 0.6]);
      pane.share = 0.02 + 0.065 * ease(t, 0.7, 2.7) + 0.32 * deep;
      pane.looked = glass;
      pane.soft = 0.02 * (1 - glass);
      pane.blank = ease(into, -0.05, 0.1);

      // he reads, and his eyes go with the telegram to his coat, and then to nothing; a lamp goes by, and he looks to the window: his head first, then his ribs, then his back
      const [from, to] = m.scene.marks?.look ?? [1e4, 1e4];
      const [headTurns, ribsTurn, backTurns] = [during(t, from, from + 0.62 * (to - from)), during(t, from + 0.08, to - 0.1), during(t, from + 0.2, to + 0.15)];
      const beside = ease(into, lampAt(HIS + 2), lampAt(HIS + 2) + 1.5); // something is in the glass, and he has not understood yet
      const me = cast.on('me', () => actor('player'));
      seated(me, -1, time, backTurns);
      bend(me.f.torso, [0.05 + 0.07 * (1 - backTurns) + 0.05 * beside, -0.17 * backTurns, me.f.torso.rotation.z]);
      if (me.f.chest) me.f.chest.rotation.y -= 0.24 * ribsTurn;
      const [up, before] = [during(t, 10, 10.7), during(t, 10.9, 11.6)];
      lookAt(me, -0.42, 0.85 + 0.1 * up + 0.16 * before, -0.24 + 0.06 * up + 0.3 * before, 0.8);
      lean(me.f.head, [0.02 + 0.03 * beside, -0.6 + 0.26 * deep - 0.05 * beside, 0.04 + 0.06 * beside], headTurns);
      lids(me, 0.35 * (1 - headTurns));
      alive(me, time, 1, { head: 0.6 + 0.4 * look, breath: 1 + 0.6 * stirs });
      carried(wire, read, me, m, jolt);
      wire.write(m.scene);
      hands(wire, read, me, m);
      tucked(wire, me, m);

      if (shot === 3) opposite(time, into);
      // what one of the tunnel's lamps has shown stays seen: an eye knows then where to look
      const lit = (n: number): number => ease(into, lampAt(n) - 0.16, lampAt(n) + 0.08);
      const by = into > 0 ? knock(into - lampAt(nth), 0.11) : 0;
      lamps[0].hood = shot === 3 ? [56, 86, 0.13] : [46, 74, 0.13]; // (and the wall over the seats, so that whoever sits there stands out before it)
      const [brim, sleeve, all] = [lit(HIS), lit(HIS + 1), lit(HIS + 2)];
      lamps[4].power = (3.6 * brim + 1.8 * sleeve + 1.6 * all) * (1 + 1.2 * by);
      lamps[4].aim = [-1, -0.14 - 0.3 * sleeve, -0.22]; // (his brim at first, and then the whole of him)
      lamps[4].wide = 20 + 34 * sleeve;
      lamps[5].power = (4 * sleeve + 3.4 * all) * (1 + 1.2 * by);
      lamps[2].power = (0.06 + 0.3 * ease(t, 8.3, 9.2) * (1 - ease(t, 10, 10.8))) * open;
      const sheet = wire.root.position;
      lamps[2].at = [sheet.x - 0.08 * look, sheet.y + 0.2, sheet.z + 0.02];
      // and the night in the window: along the side of his nose, his cheek and his jaw that is turned to it, while he bows over his breast; then on all of his face
      const bows = during(t, 10.35, 10.95) * (1 - headTurns);
      lamps[3].at = [-0.66 - 0.42 * bows, 1.32 - 0.16 * bows, -0.34];
      lamps[3].range = 0.8 + 0.4 * bows;
      lamps[3].tone = [0.55 - 0.12 * bows, 0.66 - 0.02 * bows, 0.95 + 0.17 * bows];
      lamps[3].power = 0.28 * look * (0.5 + 0.5 * open) + 1.75 * bows;
    },
    dispose() {
      kit.dispose();
      pane.dispose();
      country.dispose();
    },
  };
}
