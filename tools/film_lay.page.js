/**
 * How the elbows and the cloth of the films fall (2026-12-27, asked for: "everything should have cloth sim in the cinematics"): the page's half of tools/film_lay.mjs. A scene is gone through sixty
 * times a second without being drawn; what hangs on everybody in it falls on them, on what they sit and lean on, and in folds of its own (tools/film/cloth/solver.ts, meets.ts, stands.js),
 * and how it lay is told a few times a second, from its rest, in the frame of the joint it is told from (src/render/film/clothTrack.ts).
 */

import * as THREE from 'three';
import { lengthOf, lensOf, shotAt } from '../src/data/film';
import { FILMS } from '../src/data/films';
import { bringHands } from '../src/render/film/handModel';
import { KEYS } from '../src/render/film/clothTrack';
import { giveFalls, KNOT } from '../src/render/film/elbowTrack';
import { OUT } from '../src/render/film/armsOut';
import { bringNets } from '../src/render/film/coatNets';
import { momentOf } from '../src/render/film/filmSet';
import { girthOf } from '../src/render/film/girth';
import { bringMoves } from '../src/render/film/moves';
import { bringProps } from '../src/render/film/propModel';
import { BACK } from '../src/render/film/readingHall';
import { SETS } from '../src/render/film/sets';
import { bonesNow } from '../src/render/figureBones';
import { skinInto } from '../src/render/figureSkinMath';
import { loadCreatureModels } from '../src/render/models/modelLoad';
import { SEE_THROUGH } from './film_clips.page.js';
import { pathOf } from './film/arms/path';
import { covering } from './film/cloth/blanket.js';
import { blowing } from './film/cloth/sheer.js';
import { bodyOf, trunkOf } from './film/cloth/body.js';
import { coat } from './film/cloth/coat.js';
import { drawn } from './film/cloth/drawn';
import { BARE, gown, pressed } from './film/cloth/gown.js';
import { MOST, planes, rubbing } from './film/cloth/meets';
import { CUT, sleeve } from './film/cloth/sleeve.js';
import { STUFFS } from './film/cloth/solver';
import { standing } from './film/cloth/stands.js';

const HZ = 60;
const TOLD = 2 * KEYS; // ...of which so many are told: tools/film/cloth/pack.py evens them into what is kept
const UNIT = 2e-5; // metres
const BLANKETS = 4e-5; // ...of a blanket's, which goes farther than any coat
const SHEER = 1.5e-4; // ...and of a curtain's, that the wind has
const STEPS = 14;
const LEAP = { far: 0.15, turn: (25 * Math.PI) / 180 }; // from one sixtieth to the next: more than that, and it is another pose, not a movement
const WARM = { arms: 60, still: 110, room: 45, cut: 40 }; // ticks: an arm goes from where its sleeve was cut to where it is wanted; it is let hang; when the room is there, and when its sleeve is as it was cut, of those
const REACH = 0.2; // metres round a joint its cloth may be
const ARM = /^(clav|shoulder|arm|elbow|forearm|upper|hand)/;
const UNDER = /^(clav|shoulder|arm|elbow|forearm|upper|hand|body|leg|knee)/; // ...and round whoever wears a whole coat

const LINED = { coat: 0.2, tweed: 0.17, linen: 0.26 }; // how a sleeve rubs on the arm in it: a lined one slips, and comes down again when the arm does
const NEAR = 0.05; // metres: what is farther off than that when a sixtieth of a second begins is not met within it
const FITS = { up: [0.01, 0.024], easy: [0.35, 1.2], most: 0.3, taut: 0.003, by: 0.55, every: 8, from: 16, hard: 4 }; // metres over the wrist a sleeve is to end: on an arm that hangs, and on one that is bent by more than so much (radians); the most it is let out for that, as a share of it, and how much short of it it may still be; how much of what it is short of at a time, how often, and from when on, ticks; and how much harder it is drawn down till then than after
const HEM = { rows: 0.016, high: 0.05, goes: 0.008 }; // metres: what of a sleeve is its mouth, how much of it is drawn down with that (drawn.ts), and how far it may ride up as its arm goes
const PLATFORM = { wide: 0.27, deep: 0.27, from: 0.45 }; // what a coat's skirts are gathered up on when somebody has just sat down: so far to each side of their hips, and so far under them at first

/** Somebody whose clothes are followed, from one moment they are seen at to the last. */
function wearer(who, a, stuff, room) {
  const { skin } = a.f;
  const names = skin.names;
  const of = (name) => names.indexOf(name);
  const mesh = skin.mesh;
  mesh.updateWorldMatrix(true, false);
  const s = STUFFS[stuff];
  let bones = bonesNow(skin);
  const shirt = !!a.clothes.coat?.cut; // (a nightshirt's net: src/render/film/shirtCut.ts)
  const body = bodyOf(skin, () => bones, { thick: s.thick, slips: LINED[stuff], rubs: s.rubs, form: shirt ? BARE : undefined });
  const { arms, legs, size } = body;
  const elbows = ['R', 'L'].map((side) => skin.inverseBind[of(`elbow${side}`)]);
  const scale = new THREE.Vector3().setFromMatrixScale(mesh.matrixWorld).toArray();
  const t3 = new Float64Array(3);
  const v = new THREE.Vector3();
  const { coat: whole } = a.clothes;
  const is = shirt ? BARE.trunk : whole ? a.place.userData.actor.who : null;

  /** Each piece of cloth: its net, what it is told as, what it meets of whoever is in it. */
  const cloths = whole
    ? [{ net: whole, ...(shirt ? { ...gown(whole, stuff, scale), press: pressed(whole) } : coat(whole, elbows, stuff, scale)), parts: whole.parts, limbs: [...arms, ...legs].flatMap((l) => l.its), holds: (i) => whole.held[i] }]
    : a.clothes.nets.map((net) => {
      const k = net.name.endsWith('R') ? 0 : 1;
      const points = Uint16Array.from({ length: net.rest.length / 3 }, (_, i) => i);
      return { net, ...sleeve(net, elbows[k], stuff, size), parts: [{ name: net.name, points }], limbs: [...legs.map((l) => l.its[0]), ...arms[k].its], holds: (i) => net.held[Math.floor(i / net.cols)] };
    });
  for (const c of cloths) {
    c.count = c.net.rest.length / 3;
    [c.trunk, c.about] = [planes(c.count, s.rubs, a.clings), planes(c.count, s.rubs)];
    c.skinned = new Float64Array(c.count * 3);
    c.told = c.parts.map((part) => ({ ...part, takes: [], take: null, side: part.name === 'sleeveR' ? 0 : part.name === 'sleeveL' ? 1 : -1 }));
    c.sleeves = c.told.filter((n) => n.side >= 0);
    for (const n of c.sleeves) {
      const high = [...n.points].map((i) => [i, new THREE.Vector3().fromArray(c.net.rest, i * 3).applyMatrix4(elbows[n.side]).y]);
      const low = Math.min(...high.map(([, y]) => y));
      n.rows = [0, 0.038].map((up) => [...high.keys()].filter((k) => high[k][1] - low - up < HEM.rows && high[k][1] - low >= up)); // its mouth, and its third row
      n.drawn = drawn(n.rows[0].map((k) => n.points[k]), HEM.rows / 2, new Map(high.filter(([, y]) => y < low + HEM.high).map(([i, y]) => [i, 1 - (y - low) / HEM.high])));
    }
    c.meets = c.limbs.map((l) => ({ step: l.step, push: l.push, near: l.near, only: [] }));
  }

  /** Where each point of a net would be if it were skin, in the world. */
  const skins = ({ net: { rest, ids, weights }, count, skinned }) => {
    for (let i = 0; i < count; i++) {
      skinInto(bones, ids, weights, i * 4, rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2], t3, 0);
      v.fromArray(t3).applyMatrix4(mesh.matrixWorld).toArray(skinned, i * 3);
    }
  };
  const out = new THREE.Vector3();
  const way = [0, 0, 0];
  const ask = new THREE.Vector3();
  /** How far over the wrist a sleeve is to end as its arm is bent now, metres. */
  const ends = (n) => THREE.MathUtils.lerp(...FITS.up, THREE.MathUtils.smoothstep(skin.bones[of(`elbow${n.side ? 'L' : 'R'}`)].quaternion.angleTo(new THREE.Quaternion()), ...FITS.easy));
  /** A sixtieth of a second. `there`: whether what stands about is there yet; `more`: what else the cloth meets. */
  const tick = (there, more = []) => {
    bones = bonesNow(skin);
    body.follow();
    for (const c of cloths) for (const n of c.sleeves) n.drawn.to(arms[n.side].wrist, arms[n.side].elbow, (ends(n) + (n.fits ? 0 : HEM.goes)) * size, n.fits ? FITS.hard : 1);
    const girth = whole ? null : girthOf(a);
    const trunkIn = whole ? trunkOf(is, skin, bones) : null;
    for (const c of cloths) {
      const { cloth, count, skinned, trunk, about, holds, meets } = c;
      skins(c);
      for (const m of meets) m.only = [];
      for (let i = 0; i < count; i++) {
        const o = i * 3;
        const held = holds(i);
        if (held) cloth.hold(i, skinned[o], skinned[o + 1], skinned[o + 2], held);
        for (const m of meets) if (m.near(cloth.p, i, NEAR)) m.only.push(i);
        if (whole) {
          const deep = trunkIn(cloth.p[o], cloth.p[o + 1], cloth.p[o + 2], way) + s.thick;
          if (deep > -0.03) trunk.set(i, way[0], way[1], way[2], deep, cloth.p);
          else trunk.none(i);
        } else {
          const own = Math.max(0, girth(ask.fromArray(skinned, o)) + s.thick);
          const deep = girth(ask.fromArray(cloth.p, o), out) + s.thick - own;
          if (deep > -0.03) trunk.set(i, out.x, out.y, out.z, deep, cloth.p);
          else trunk.none(i);
        }
        const off = there ? room(cloth.p[o], cloth.p[o + 1], cloth.p[o + 2], way) : null;
        if (off !== null && off < 0.03) about.set(i, way[0], way[1], way[2], s.thick - off, cloth.p);
        else about.none(i);
      }
      cloth.frame(1 / HZ, STEPS, [...more, ...c.sleeves.map((n) => n.drawn), trunk, about, ...meets]);
    }
  };

  /** What a coat's skirts are gathered up on: it comes up from under them to what they sit on. */
  const platform = () => {
    const [hips, turn] = [new THREE.Vector3(), new THREE.Quaternion()];
    a.f.body.updateWorldMatrix(true, false);
    a.f.body.getWorldPosition(hips);
    a.place.getWorldQuaternion(turn);
    const [x, z] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)].map((d) => d.applyQuaternion(turn).toArray());
    const seat = a.place.getWorldPosition(new THREE.Vector3()).y + a.seat + s.thick;
    let top = seat - PLATFORM.from;
    return {
      rise: (k) => (top = seat - PLATFORM.from * (1 - k)),
      push(p, q, i) {
        const o = i * 3;
        const deep = top - p[o + 1];
        if (deep <= 0 || deep > 0.3) return;
        const [dx, dz] = [p[o] - hips.x, p[o + 2] - hips.z];
        if (Math.abs(dx * x[0] + dz * x[2]) > PLATFORM.wide || Math.abs(dx * z[0] + dz * z[2]) > PLATFORM.deep) return;
        p[o + 1] += Math.min(deep, 3 * MOST);
      },
    };
  };

  /** Everybody's joints are brought from where their clothes were cut to where they are now, and the clothes let fall. */
  const begin = (t) => {
    const its = [];
    const seen = new Set();
    const none = new THREE.Quaternion();
    const swung = (o) => (whole && (o === a.f.armR || o === a.f.armL) ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (o === a.f.armR ? -1 : 1) * OUT) : none);
    for (const from of whole ? [a.f.body] : [a.f.clavR ?? a.f.armR, a.f.clavL ?? a.f.armL]) from.traverse((o) => {
      if (!seen.has(o) && o.isObject3D && !o.isMesh) its.push([o, o.quaternion.clone(), swung(o)]);
      seen.add(o);
    });
    const shoulders = a.shoulders ? [[a.f.armR, a.shoulders.R], [a.f.armL, a.shoulders.L]].map(([o, home]) => [o, o.position.clone(), home]) : [];
    const pose = (k) => {
      for (const [o, q, from] of its) o.quaternion.slerpQuaternions(from, q, k);
      for (const [o, p, home] of shoulders) o.position.lerpVectors(home, p, k);
      a.f.root.updateMatrixWorld(true);
    };
    pose(0);
    bones = bonesNow(skin);
    body.anew();
    for (const c of cloths) {
      skins(c);
      c.cloth.anew();
      c.cloth.p.set(c.skinned);
      c.cloth.q.set(c.skinned);
      c.cloth.v.fill(0);
    }
    const seat = whole && a.seat !== undefined ? platform() : null;
    for (const c of cloths) for (const n of c.sleeves) {
      [n.out, n.fits] = [0, true];
      n.drawn.anew();
    }
    for (let i = 1; i <= WARM.arms + WARM.still; i++) {
      const k = Math.min(1, i / WARM.arms);
      pose(k * k * (3 - 2 * k));
      if (i > FITS.from && i % FITS.every === 0 && i < WARM.arms + WARM.still - 2 * FITS.every) for (const c of cloths) fitted(c);
      for (const c of cloths) c.cloth.cut(Math.min(1, i / WARM.cut));
      rubbing.share = i < WARM.arms + WARM.still - 30 ? 0.2 : 1;
      seat?.rise(Math.min(1, i / WARM.arms));
      tick(i > (whole ? WARM.arms : WARM.room), seat ? [seat] : []);
    }
    rubbing.share = 1;
    pose(1);
    for (const c of cloths) for (const n of c.sleeves) n.fits = false;
    for (const c of cloths) for (const n of c.told) n.takes.push((n.take = { who, net: n.name, from: t, keys: [], pose: [] }));
  };

  /** Where its points lie (`lain`, if it is told otherwise than it lies), from their rest, in the frame of each point's joint. */
  const lies = (c, n) => {
    const back = mesh.matrixWorld.clone().invert();
    const joint = new THREE.Quaternion();
    const { rest, joint: js } = c.net;
    const key = new Float32Array(n.points.length * 3);
    n.points.forEach((i, k) => {
      const o = js[i] * 8;
      v.fromArray(c.lain ?? c.cloth.p, i * 3).applyMatrix4(back).sub(ask.fromArray(bones, o + 4)).applyQuaternion(joint.fromArray(bones, o).conjugate());
      key.set([v.x - rest[i * 3], v.y - rest[i * 3 + 1], v.z - rest[i * 3 + 2]], k * 3);
    });
    return key;
  };

  /** A sleeve's rings, by how far down the arm they were cut: how high each lies on it now, and how far its middle is from the bone, metres. */
  const rings = (c, n, key) => {
    const { rest } = c.net;
    return n.rows.map((row) => {
      const mid = new THREE.Vector3();
      for (const k of row) mid.addScaledVector(ask.set(...[0, 1, 2].map((e) => rest[n.points[k] * 3 + e] + key[k * 3 + e])).applyMatrix4(elbows[n.side]), 1 / row.length);
      return { up: mid.y, off: Math.hypot(mid.x, mid.z) };
    });
  };

  /** Lets a sleeve out, or takes it in again, toward where it is to end on the arm as that is bent now. */
  const fitted = (c) => {
    for (const n of c.sleeves) {
      const side = n.side ? 'L' : 'R';
      const wrist = ask.setFromMatrixPosition(skin.inverseBind[of(`hand${side}`)].clone().invert()).applyMatrix4(elbows[n.side]).y;
      const [mouth] = rings(c, n, lies(c, n));
      n.out = Math.min(FITS.most, Math.max(0, n.out + ((mouth.up - HEM.rows / 2 - wrist - ends(n) - FITS.taut) * FITS.by) / (CUT.top[1] - wrist)));
      c.fits[Math.min(n.side, c.fits.length - 1)](n.out);
    }
  };

  /** How it lies is told. */
  const tell = (t) => {
    for (const c of cloths) c.lain = c.press?.(c.cloth.p);
    for (const c of cloths) for (const n of c.told) {
      if (!n.take.keys.length) n.take.from = t;
      const key = lies(c, n);
      n.take.keys.push(key);
      if (n.side < 0) continue;
      const [mouth, third] = rings(c, n, key);
      const now = n.take.from + (n.take.keys.length - 1) / TOLD;
      if (third.up - mouth.up < (n.take.folds?.[0] ?? 9)) n.take.folds = [third.up - mouth.up, now]; // how far its third row is over its mouth, at the least, and when: less than two fingers', and it has turned over
      if (mouth.off > (n.take.slips?.[0] ?? 0)) n.take.slips = [mouth.off, now]; // ...and how far the middle of its mouth was from the arm: more than two fingers', and the arm is out of it
      if (mouth.up > (n.take.rides?.[0] ?? -9)) n.take.rides = [mouth.up, now]; // ...and how high on the forearm it was at the most, from the elbow
      n.take.out = n.out;
    }
  };

  const turnOf = (bone) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(bone.matrixWorld)).normalize(); // (a child's or a tall man's are drawn out: no pure turn)
  /** How an arm hangs from the trunk, and the forearm from it: two turns. */
  const bent = (side) => {
    const turn = (name) => turnOf(skin.bones[of(name)]);
    const [trunk, arm, elbow] = [turn('torso'), turn(`arm${side}`), turn(`elbow${side}`)];
    return [trunk.conjugate().multiply(arm), arm.clone().conjugate().multiply(elbow)].flatMap((q) => q.toArray().map((x) => +x.toFixed(4)));
  };

  let last = null;
  let ticks = 0;
  return {
    /** Goes on to `t`, a sixtieth after the last. `seen`: and how it lies then is wanted. */
    on(t, seen = true) {
      a.f.root.updateWorldMatrix(true, true);
      const now = names.map((name, i) => skin.bones[i]).filter((b, i) => b && ARM.test(names[i])).map((b) => [new THREE.Vector3().setFromMatrixPosition(b.matrixWorld), turnOf(b)]);
      const leapt = !last || now.some(([p, q], i) => p.distanceTo(last[i][0]) > LEAP.far || q.angleTo(last[i][1]) > LEAP.turn);
      last = now;
      if (leapt) {
        begin(t);
        ticks = 0;
      } else tick(true);
      if (!seen) return void (ticks = 0);
      if (ticks % HZ === 0) for (const c of cloths) for (const n of c.told) n.take.pose.push([+t.toFixed(3), ...bent(n.name.endsWith('L') ? 'L' : 'R')]); // (by its name, as tests/filmLaid.test.ts reads it: a shirt's left arm is no sleeve of its own, and has no `side`)
      if (ticks++ % (HZ / TOLD) === 0) tell(t);
    },
    off() {
      last = null;
    },
    takes: () => cloths.flatMap((c) => c.told.flatMap((n) => n.takes)),
    cloths,
  };
}

/** What stands still through a scene, at each of its shots. */
function rooms(scene) {
  const seen = new Map(); // by shot: each mesh, and where it was
  const boxes = new Map(); // ...and where the arms of its people are
  const p = new THREE.Vector3();
  for (let t = 0.02; t < lengthOf(scene); t += 0.5) {
    const { index } = shotAt(scene, t);
    const set = setOf(scene.shots[index].set ?? scene.set);
    set.tick(momentOf(scene, t, 0.5, index));
    set.root.updateMatrixWorld(true);
    const its = seen.get(index) ?? new Map();
    seen.set(index, its);
    const box = boxes.get(index) ?? [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
    boxes.set(index, box);
    for (const a of set.cast?.people.values() ?? []) {
      if (a.place.visible) a.f.skin.bones.forEach((b, i) => {
        if (!b || !(a.clothes?.coat ? UNDER : ARM).test(a.f.skin.names[i])) return;
        p.setFromMatrixPosition(b.matrixWorld).toArray().forEach((v, k) => {
          box[0][k] = Math.min(box[0][k], v - REACH);
          box[1][k] = Math.max(box[1][k], v + REACH);
        });
      });
    }
    (function walk(o) {
      if (!o.visible || o.userData.actor || o.parent?.userData.blanket) return; // (a blanket is no thing that stands, but cloth itself)
      if (o.isMesh && o.layers.isEnabled(0) && !SEE_THROUGH.has(o.name) && !o.isInstancedMesh && o.geometry.getAttribute('position') && o.material.uniforms && o.material.depthWrite && !o.material.transparent) {
        const was = its.get(o);
        if (!was) its.set(o, { at: o.matrixWorld.clone(), still: true });
        else if (was.still && o.matrixWorld.elements.some((x, i) => Math.abs(x - was.at.elements[i]) > 1e-4)) was.still = false;
      }
      for (const c of o.children) walk(c);
    })(set.root);
  }
  const made = new Map();
  return (index) => {
    const its = [...(seen.get(index) ?? [])].filter(([, w]) => w.still).map(([o]) => o);
    const key = `${index}:${its.map((o) => o.id).join()}`;
    if (!made.has(key)) made.set(key, standing(its, boxes.get(index)));
    return made.get(key);
  };
}

const dressed = (a) => a.clothes && (a.clothes.nets.length > 0 || a.clothes.coat);
const made = new Map();
const setOf = (i) => {
  if (!made.has(i)) made.set(i, SETS[i].make());
  return made.get(i);
};
const sceneOf = async (id) => {
  const scene = Object.values(FILMS).flatMap((f) => f.scenes).find((s) => s.id === id);
  const ids = [...new Set([scene.set, ...scene.shots.map((s) => s.set ?? scene.set)])];
  await Promise.all([bringHands(), bringMoves(), bringNets(), bringProps(ids.flatMap((i) => SETS[i].things ?? [])), loadCreatureModels(ids.flatMap((i) => SETS[i].bodies ?? []))]);
  return scene;
};

const SPLIT = 0.04; // metres a hand goes in a sixtieth: more, and it was put elsewhere
/** Goes through a scene once: where its elbows fall (src/render/film/elbowTrack.ts), and whose clothes there are to be laid, for how many seconds. */
export async function arms(id) {
  const scene = await sceneOf(id);
  giveFalls(id, []);
  const setAt = (t) => {
    const { index } = shotAt(scene, t);
    return [setOf(scene.shots[index].set ?? scene.set), index];
  };
  const tick = (t, dt) => {
    const [set, index] = setAt(t);
    set.tick(momentOf(scene, t, dt, index));
    return set;
  };
  const people = {};
  for (const { userData: { blanket } } of blanketsOf(scene)) people[`${blanket.who}~`] = blanket.wakes ? lengthOf(scene) : 3;
  if (blows(scene)) people['window~'] = 12;
  const sets = new Set();
  for (let t = 0.05; t < lengthOf(scene); t += 0.25) {
    const set = tick(t, 0.25);
    sets.add(set);
    for (const [who, a] of set.cast?.people ?? []) if (a.place.visible && dressed(a)) people[who] = (people[who] ?? 0) + 0.25;
  }
  let now = new Map();
  for (const set of sets) for (const [who, a] of set.cast?.people ?? []) a.asked = (side, nth, k, to, all) => { // (of one hold the last is the one; but where the hand is, whatever its elbow does, is told first)
    const key = `${who} ${side} ${nth}`;
    now.set(key, { k, to: now.get(key)?.to ?? to.toArray(), all });
  };
  const ways = [];
  const open = new Map();
  for (let n = 0; n / HZ <= lengthOf(scene); n++) {
    now = new Map();
    tick(n / HZ, 1 / HZ);
    for (const [key, it] of now) {
      let way = open.get(key);
      if (!way || way.last !== n - 1 || Math.hypot(...it.to.map((x, i) => x - way.its.at(-1).to[i])) > SPLIT) {
        const [who, side, nth] = key.split(' ');
        ways.push((way = { who, side, nth: Number(nth), from: n / HZ, its: [] }));
        open.set(key, way);
      }
      way.its.push(it);
      way.last = n;
    }
  }
  for (const set of sets) for (const a of set.cast?.people.values() ?? []) a.asked = undefined;
  const each = Math.round(KNOT * HZ);
  const falls = ways.map(({ who, side, nth, from, its }) => {
    const weighs = [];
    for (let n = 0; n < its.length + each - 1; n += each) {
      const near = [-1, 0, 1].map((d) => its[Math.min(its.length - 1, Math.max(0, n + d))]);
      weighs.push(near[1].all.map((_, i) => near.reduce((sum, { k, all }) => sum + (Math.max(0.03, k) * all[i]) / near.length, 0)));
    }
    return { who, side, nth, from, turns: pathOf(weighs, KNOT).map((x) => Math.round(x * 1000)) };
  });
  giveFalls(id, falls);
  return { people, falls };
}

/** Lays the cloth of a scene from `from` to `to`: its takes, each moment's a list of numbers. `only`: whom of its people. */
export async function lay(id, { from = 0, to = 1e9, only = null, say = () => {} } = {}) {
  const scene = await sceneOf(id);
  const room = rooms(scene);
  const people = new Map();
  let about = null;
  const end = Math.min(to, lengthOf(scene));
  const first = Math.round(from * HZ);
  const spent = { set: 0, cloth: 0 };
  const dressedIn = (set) => [...(set.cast?.people ?? [])].filter(([who, a]) => dressed(a) && (!only || only.includes(who)));
  const wears = (who, a, index) => {
    const key = `${scene.shots[index].set ?? scene.set}:${who}`;
    if (!people.has(key)) people.set(key, wearer(who, a, a.clothes.stuff, (...p) => about(...p)));
    return people.get(key);
  };
  let before = null;
  for (let n = first; n / HZ <= end; n++) {
    const t = n / HZ;
    const { index } = shotAt(scene, t);
    const set = setOf(scene.shots[index].set ?? scene.set);
    about = room(index);
    // whoever is seen in the midst of going has been going for a while, and so has what they wear
    if (set !== before) for (let k = Math.round((set.root.userData.going ?? 0) * HZ); k > 0; k--) {
      set.tick(momentOf(scene, t - k / HZ, 1 / HZ, index));
      set.root.updateMatrixWorld(true);
      for (const [who, a] of dressedIn(set)) if (a.place.visible) wears(who, a, index).on(t - k / HZ, false);
    }
    before = set;
    const t0 = performance.now();
    set.tick(momentOf(scene, t, 1 / HZ, index));
    set.root.updateMatrixWorld(true);
    const t1 = performance.now();
    for (const [who, a] of dressedIn(set)) {
      if (a.place.visible) wears(who, a, index).on(t);
      else people.get(`${scene.shots[index].set ?? scene.set}:${who}`)?.off();
    }
    spent.set += t1 - t0;
    spent.cloth += performance.now() - t1;
    if (n % HZ === 0) {
      say(`${id} ${t.toFixed(0)} s (${(spent.set / 1000).toFixed(1)} s its set, ${(spent.cloth / 1000).toFixed(1)} s its cloth)`);
      await new Promise((r) => setTimeout(r));
    }
  }
  return { takes: [...people.values()].flatMap((p) => p.takes()), spent };
}

/** The beds of a scene's own set, each with who is under its blanket and whether they get up. */
function blanketsOf(scene) {
  const beds = [];
  setOf(scene.set).root.traverse((o) => {
    if (o.userData.blanket) beds.push(o);
  });
  for (const { userData: { blanket } } of beds) blanket.wakes = !!scene.marks?.[`up${blanket.seed}`];
  return beds;
}

/** When the muslin at its window is first seen, if it is. */
function blows(scene) {
  let its = null;
  setOf(scene.set).root.traverse((o) => (its ??= o.userData.muslin ? o : null));
  return its && scene.marks?.dream ? scene.marks.dream[0] : 0;
}
/** Lays it, from then until the lens has gone out past it. */
export async function sheer(id) {
  const scene = await sceneOf(id);
  const from = blows(scene) - 0.1;
  const eye = (t) => lensOf(scene, t, 0).eye;
  const over = blowing(from, eye);
  const keys = [over.lies()];
  for (let n = 1; from + n / HZ < lengthOf(scene) && eye(from + n / HZ)[2] > BACK; n++) {
    over.on();
    if (n % (HZ / TOLD) === 0) keys.push(over.lies());
    if (n % HZ === 0) await new Promise((r) => setTimeout(r));
  }
  return { who: 'window', net: 'muslin', from, keys, unit: SHEER };
}

/** Lays the blankets of some of its beds: of whoever gets up from the scene's first moment to its last, and of the rest as they have breathed out, and in. */
export async function covers(id, whos) {
  const scene = await sceneOf(id);
  const set = setOf(scene.set);
  const takes = [];
  for (const bed of blanketsOf(scene).filter((b) => whos.includes(b.userData.blanket.who))) {
    const { who, seed, wakes } = bed.userData.blanket;
    const to = (t) => {
      set.tick(momentOf(scene, t, 1 / HZ, shotAt(scene, t).index));
      set.root.updateMatrixWorld(true);
    };
    const breath = (1.15 * momentOf(scene, 0, 0, 0).time + seed * 2.3) / (2 * Math.PI); // (`lie`, src/render/film/filmPoses.ts: how many they have drawn)
    const out = wakes ? 0 : ((((0.75 - breath) % 1) + 1) % 1) * ((2 * Math.PI) / 1.15);
    to(out);
    const a = set.cast.people.get(who);
    const over = covering(bed, a);
    const { names, bones } = a.f.skin;
    const [trunk, thigh] = ['torso', 'legR'].map((n) => bones[names.indexOf(n)]);
    const poseAt = (t) => [+t.toFixed(3), ...[trunk, thigh].flatMap((b) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(b.matrixWorld)).normalize().toArray().map((x) => +x.toFixed(4)))];
    over.fall();
    const take = { who, net: wakes ? 'blanket' : 'breath', from: 0, keys: [over.lies()], pose: [poseAt(out)], unit: BLANKETS, still: !wakes };
    const last = wakes ? Math.floor(lengthOf(scene) * HZ) : Math.round((Math.PI / 1.15) * HZ);
    for (let n = 1; n <= last; n++) {
      to(out + n / HZ);
      over.on();
      if (wakes && n % HZ === 0) take.pose.push(poseAt(n / HZ));
      if (wakes ? n % (HZ / TOLD) === 0 : n === last) take.keys.push(over.lies());
    }
    takes.push(take);
  }
  return takes;
}

/** The same, for tools/film/cloth/pack.py: its numbers as text. `falls`: where the elbows are; `when`: from when to when, if not all of it. */
export async function laid(id, only, falls, when = {}) {
  giveFalls(id, falls);
  const [blankets, people] = [only.filter((w) => w.endsWith('~')).map((w) => w.slice(0, -1)), only.filter((w) => !w.endsWith('~'))]; // (`bed3~`: the blanket of the third)
  const { takes, spent } = people.length ? await lay(id, { only: people, ...when }) : { takes: [], spent: {} };
  if (blankets.includes('window')) takes.push(await sheer(id));
  takes.push(...await covers(id, blankets));
  const text = (keys, unit) => {
    const all = new Int16Array(keys.length * keys[0].length);
    keys.forEach((k, n) => k.forEach((x, i) => (all[n * k.length + i] = Math.max(-32767, Math.min(32767, Math.round(x / unit))))));
    const bytes = new Uint8Array(all.buffer);
    const parts = [];
    for (let i = 0; i < bytes.length; i += 32768) parts.push(String.fromCharCode(...bytes.subarray(i, i + 32768)));
    return btoa(parts.join(''));
  };
  return { spent, unit: UNIT, rate: TOLD, takes: takes.filter((k) => k.keys.length).map(({ keys, ...k }) => ({ ...k, count: keys.length, long: keys[0].length, keys: text(keys, k.unit ?? UNIT) })) };
}

/** Such takes, to be worn at once, as they are (`giveTakes`, src/render/film/clothTrack.ts). */
export const raw = (takes) => takes.filter((k) => k.keys.length).map(({ who, net, from, still, keys: told }) => {
  const keys = told.filter((_, i) => still || i % (TOLD / KEYS) === 0);
  const long = keys[0].length;
  const shapes = new Float32Array(long * keys.length);
  keys.forEach((k, i) => shapes.set(k, i * long));
  const shares = new Float32Array(keys.length ** 2);
  keys.forEach((_, i) => (shares[i * keys.length + i] = 1));
  return { who, net, from, count: keys.length, middle: new Float32Array(long), shapes, size: new Float32Array(keys.length).fill(1), shares };
});
