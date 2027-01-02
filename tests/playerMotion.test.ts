import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PLAYER_CLIPS } from '../src/data/player/playerClips';
import { PLAYER_JOINTS, PLAYER_WEAPON_ENDS } from '../src/data/player/playerIndex';
import { SIM } from '../src/data/tuning';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import { createActorViews } from '../src/render/actorViews';
import { COAT, COLUMNS, NODES, POINTS } from '../src/render/coatCloth';
import { bonesNow } from '../src/render/figureBones';
import { loadFigureModels } from '../src/render/figureModels';
import { skinPoint } from '../src/render/figureSkinMath';
import { buildFigure, type Figure } from '../src/render/figures';
import { HANGS, inHollow } from '../src/render/lanternBulk';
import { hangsNow } from '../src/render/lanternSwing';
import { clipOf, clipTime, newPose, playerClip, sampleClip } from '../src/render/playerClips';
import { TRACK } from '../src/render/playerFrame';
import type { PlayerInput } from '../src/render/playerPose';
import { pose } from '../src/render/poses';
import { cadence } from '../src/render/stridePhase';
import { startMove } from '../src/systems/actions';
import { createWorldGame } from '../src/systems/game';
import { clothes } from './clothes';
import { STILL } from './figureSkinPoses';
import { findGround } from './footHelpers';
import { place, scriptedGame, steps } from './helpers';

beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
  try {
    await loadFigureModels(['investigator']);
  } finally {
    vi.unstubAllGlobals();
  }
});

const bone = (f: Figure, name: string) => f.skin!.bones[f.skin!.names.indexOf(name)];
const at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
const walk = (f: Figure, speed: number, cycle: number, x = 0, z = 1, more: Partial<PlayerInput> = {}) => {
  pose(f, { ...STILL, speed, stride: cycle * 2 * Math.PI, time: cycle / cadence(speed), travelX: x, travelZ: z, ...more });
};

/** The points of his skin that go with the bones whose names match (every `step`-th), as the vertex stage would put them. */
function skinOf(f: Figure, names: RegExp, step = 3): () => THREE.Vector3[] {
  const skin = f.skin!;
  const g = skin.mesh.geometry;
  const four = (key: string, v: number) => {
    const a = g.attributes[key];
    return [a.getX(v), a.getY(v), a.getZ(v), a.getW(v)];
  };
  const list: { p: [number, number, number]; index: number[]; weight: number[] }[] = [];
  for (let i = 0; i < g.attributes.position.count; i += step) {
    const [index, weight] = [four('aSkinIndex', i), four('aSkinWeight', i)];
    if (names.test(skin.names[index[weight.indexOf(Math.max(...weight))]])) list.push({ p: [g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)], index, weight });
  }
  expect(list.length).toBeGreaterThan(100);
  return () => {
    const bones = bonesNow(skin);
    return list.map(({ p, index, weight }) => new THREE.Vector3(...skinPoint(bones, index, weight, p).at).applyMatrix4(f.root.matrixWorld));
  };
}

describe('the investigator as he stands and goes', () => {
  it('keeps his free hand out of the lantern at his hip, at his ease, on guard and at every pace', () => {
    const f = buildFigure('player');
    const glove = skinOf(f, /^(handL|palmL|(thumb|index|middle|ring|little)\w*L)/);
    for (const weapon of WEAPON_IDS) {
      for (const speed of [0, 1.4, 4.2, 6.4]) {
        for (const fight of [0, 1]) {
          for (let i = 0; i < 12; i++) {
            walk(f, speed, i / 12, 0, 1, { weapon, fight, ...(speed ? {} : { time: 0.8 * i }) });
            const pivot = at(f.lantern!);
            let into = 0;
            for (const p of glove()) if (p.y < pivot.y - 0.09 && p.y > pivot.y - 0.35) into = Math.max(into, 0.065 - Math.hypot(p.x - pivot.x, p.z - pivot.z)); // (the cage: 14 cm across, 25 high)
            expect(into, `${weapon} ${speed} m/s, fight ${fight}, ${i}/12`).toBeLessThan(0.012);
          }
        }
      }
    }
  });

  // the author, 2026-12-30: "the left arm is bent at an unnatural angle and should hang more loosely"; "the wrist resting on the cane appears to be bent unnaturally"; "his wrists exhibit excessive stiffness"
  it('lets his free arm hang at his ease, and leans on the cane with a wrist that is not broken back', () => {
    const f = buildFigure('player');
    /** How far a joint is bent from straight, degrees. */
    const bent = (above: THREE.Object3D, joint: THREE.Object3D, below: THREE.Vector3): number => THREE.MathUtils.radToDeg(at(joint).sub(at(above)).angleTo(below.clone().sub(at(joint))));
    for (const weapon of WEAPON_IDS) {
      for (let i = 0; i < 24; i++) {
        walk(f, 0, 0, 0, 1, { weapon, time: 0.5 * i });
        expect(bent(f.armL, f.elbowL, at(f.handL)), `${weapon}: his left elbow`).toBeLessThan(40);
        expect(bent(f.elbowL, f.handL, f.handL.localToWorld(new THREE.Vector3(0, -0.1, 0))), `${weapon}: his left wrist`).toBeLessThan(25);
        // 2026-12-31: "the character's free arm (left) remains tucked too far inward"
        const out = f.root.worldToLocal(at(f.handL)).x - f.root.worldToLocal(at(f.armL)).x;
        expect(out, `${weapon}: his left hand hangs clear of his coat`).toBeGreaterThan(0.14); // (0.10 before, the sleeve against his skirts)
        expect(out, `${weapon}: and is not held out from him`).toBeLessThan(0.23);
        if (weapon === 'cane') expect(bent(f.elbowR, f.handR, f.handR.localToWorld(new THREE.Vector3(0, -0.1, 0))), 'his wrist on the cane').toBeLessThan(22);
      }
    }
  });

  it('swings his free hand from a loose wrist at every pace, after his arm', () => {
    const f = buildFigure('player');
    for (const weapon of WEAPON_IDS) {
      for (const speed of [1.4, 4.2, 6.4]) {
        const down = Array.from({ length: 24 }, (_, i) => (walk(f, speed, i / 24, 0, 1, { weapon }), new THREE.Vector3(0, -1, 0).applyQuaternion(f.handL.quaternion)));
        let most = 0;
        for (const p of down) for (const q of down) most = Math.max(most, THREE.MathUtils.radToDeg(p.angleTo(q)));
        expect(most, `${weapon}, ${speed} m/s`).toBeGreaterThan(9);
      }
    }
  });

  it('holds his head steady at every pace, and still goes up and down on his legs', () => {
    const f = buildFigure('player');
    for (const speed of [0.45, 1.4, 2.2, 3, 4.2, 6.4]) {
      const [head, hips] = [f.head, f.body].map((j) => {
        const y = Array.from({ length: 60 }, (_, i) => (walk(f, speed, i / 60), at(j).y));
        return Math.max(...y) - Math.min(...y);
      });
      expect(head, `${speed}: his head`).toBeLessThan(0.056);
      if (speed > 1) expect(hips, `${speed}: his hips`).toBeGreaterThan(0.02);
    }
  });

  it('aligns the toes with the heels on both fitted boots at every detail level', () => {
    const skin = buildFigure('player').skin!;
    expect(skin.fitted).toBe(true);
    for (const { object } of (skin.mesh.parent as THREE.LOD).levels) {
      const p = (object as THREE.Mesh).geometry.attributes.position;
      for (const side of [-1, 1]) {
        const heel: number[] = [], toe: number[] = [];
        for (let i = 0; i < p.count; i++) {
          const x = side * p.getX(i);
          if (x <= 0 || p.getY(i) > 0.075) continue;
          if (p.getZ(i) < -0.02) heel.push(x);
          if (p.getZ(i) > 0.155) toe.push(x);
        }
        const middle = (xs: number[]) => (Math.max(...xs) + Math.min(...xs)) / 2;
        expect(Math.abs(middle(toe) - middle(heel))).toBeLessThan(0.02);
      }
    }
  });

  it('preserves every keyed cue and samples finite unit rotations between keys', () => {
    const out = newPose();
    for (const id of Object.keys(PLAYER_CLIPS)) {
      const c = playerClip(id)!;
      for (const t of Object.values(c.marks)) {
        sampleClip(c, t, out);
        for (const [j, tr] of c.tracks.entries()) if (tr) expect(out.q.slice(4 * j, 4 * j + 4)).toEqual(tr.slice(t * 4, t * 4 + 4));
      }
      for (let t = 0.5; t < c.n - 1; t++) {
        sampleClip(c, t, out);
        for (let j = 0; j < c.tracks.length; j++) {
          const length = new THREE.Quaternion().fromArray(out.q, j * 4).length();
          if (!(Math.abs(1 - length) < 0.0001)) throw Error(id + ' joint ' + j + ' @ ' + t);
        }
      }
    }
  });
});

describe('the skirts of his coat (render/coatCloth.ts, playerCloth.ts)', () => {
  /** Metres: the longest any length of the cloth is over what it was cut to, down its columns. */
  function stretched(f: Figure): number {
    const { rest, now } = f.skin!.coat!;
    let most = 0;
    for (let i = 0; i < POINTS; i++) {
      if (i % NODES === NODES - 1) continue;
      const d = (p: Float32Array) => Math.hypot(p[3 * i] - p[3 * i + 3], p[3 * i + 1] - p[3 * i + 4], p[3 * i + 2] - p[3 * i + 5]);
      most = Math.max(most, d(now) - d(rest));
    }
    return most;
  }
  const hangs = new Float32Array(HANGS);
  /** How deep any of its points is in one of his legs, metres: but for those the lantern at his belt lies on, where his breeches give way with it (render/lanternBulk.ts). */
  function inLegs(f: Figure): number {
    const { now } = f.skin!.coat!;
    const lies = hangsNow(f, hangs);
    let most = 0;
    for (const [a, b, r0, r1] of [[f.legR, f.kneeR, 0.104, 0.092], [f.kneeR, f.footR, 0.092, 0.066], [f.legL, f.kneeL, 0.104, 0.092], [f.kneeL, f.footL, 0.092, 0.066]] as const) {
      const bone = new THREE.Line3(at(a), at(b));
      const p = new THREE.Vector3(), q = new THREE.Vector3();
      for (let i = 0; i < POINTS; i++) {
        if (i % NODES < 1) continue;
        p.fromArray(now, 3 * i);
        if (lies && i >= POINTS / 2 && inHollow(hangs, p.x, p.y, p.z, COAT.under + 0.01) > 0) continue;
        const t = bone.closestPointToPointParameter(p, true);
        bone.at(t, q);
        most = Math.max(most, r0 + (r1 - r0) * t - p.distanceTo(q));
      }
    }
    return most;
  }
  const hem = (f: Figure): THREE.Vector3[] => Array.from({ length: POINTS / NODES }, (_, c) => new THREE.Vector3().fromArray(f.skin!.coat!.now, 3 * (c * NODES + NODES - 1)));
  const hips = (f: Figure) => at(f.body);

  it('hangs about where it was cut to while he stands, and moves no joint the game reads', () => {
    const f = buildFigure('player'), step = clothes(f);
    const { rest, now } = f.skin!.coat!;
    for (let i = 0; i < 90; i++) {
      pose(f, { ...STILL, time: i / 60 });
      const before = bonesNow(f.skin!).slice(0, PLAYER_JOINTS.length * 8);
      step(i / 60, false, true);
      expect(bonesNow(f.skin!).slice(0, before.length)).toEqual(before);
    }
    f.root.updateMatrixWorld(true);
    const p = new THREE.Vector3();
    let far = 0;
    for (let i = 0; i < POINTS; i++) far = Math.max(far, p.fromArray(rest, 3 * i).applyMatrix4(f.body.matrixWorld).distanceTo(new THREE.Vector3().fromArray(now, 3 * i)));
    expect(far).toBeLessThan(0.16);
    expect(inLegs(f)).toBeLessThan(0.02);
  });

  it('is on every level of his body', () => {
    const skin = buildFigure('player').skin!;
    for (const { object } of (skin.mesh.parent as THREE.LOD).levels) {
      const g = (object as THREE.Mesh).geometry;
      const used = new Set<number>();
      for (let i = 0; i < g.attributes.position.count; i++) for (let k = 0; k < 4; k++) if (g.attributes.aSkinWeight.getComponent(i, k) > 0.01) used.add(g.attributes.aSkinIndex.getComponent(i, k));
      const coat = skin.names.map((n, i) => [n, i] as const).filter(([n]) => n.startsWith('coat'));
      expect(coat).toHaveLength(2 * COLUMNS * (NODES - 1));
      expect(coat.filter(([, i]) => !used.has(i)).map(([n]) => n)).toEqual([]);
    }
  });

  it('streams behind him as he runs, keeps its lengths, stays out of his legs and under his belt, and comes to hang again', () => {
    const f = buildFigure('player'), step = clothes(f);
    let [long, deep, over] = [0, 0, -Infinity];
    let trail = 0;
    let [speed, stride] = [0, 0];
    const play = (from: number, to: number, top: number) => {
      for (let i = from; i < to; i++) {
        speed += THREE.MathUtils.clamp(top - speed, -0.7, 0.5); // (as quickly as he starts and stops)
        stride += (2 * Math.PI * cadence(speed)) / 60;
        f.root.position.z += speed / 60;
        pose(f, { ...STILL, speed, stride, time: i / 60 });
        step(i / 60, false, true);
        const at0 = hips(f);
        long = Math.max(long, stretched(f));
        deep = Math.max(deep, inLegs(f));
        for (const p of hem(f)) (over = Math.max(over, p.y - at0.y)), (trail = Math.min(trail, p.z - at0.z));
      }
    };
    play(0, 150, 6.4);
    expect(long, 'stretched').toBeLessThan(0.04);
    expect(deep, 'in his legs').toBeLessThan(0.105); // (pressed to a thigh as it drives through, and for a moment behind its face: the trousers are drawn behind the coat, shaders/figureSkin.ts)
    expect(over, 'its hem over his hips').toBeLessThan(0.05);
    expect(trail, 'its tails behind him').toBeLessThan(-0.4);
    play(150, 270, 0);
    expect(Math.min(...hem(f).map((p) => p.z - hips(f).z)), 'at rest again').toBeGreaterThan(-0.34);
  });

  it('goes over his legs as he strikes, and is not left within them', () => {
    let [pictures, within] = [0, 0];
    for (const weapon of WEAPON_IDS) {
      for (const [move, def] of Object.entries(armedMoves(weapon))) {
        if (!def.hit) continue;
        const f = buildFigure('player'), step = clothes(f);
        for (let i = 0; i < 30; i++) (pose(f, { ...STILL, weapon, fight: 1, draw: 1, time: i / 60 }), step(i / 60, false, true));
        for (let i = 0; i < def.frames; i++) {
          pose(f, { ...STILL, weapon, move, def, frame: i, fight: 1, draw: 1 });
          step((30 + i) / 60, false, true, undefined, 0, true);
          pictures++;
          if (inLegs(f) > 0.06) within++; // (deeper than his trousers are drawn behind the coat: they would be seen through it)
        }
      }
    }
    expect(within / pictures, `${within} of ${pictures} pictures`).toBeLessThan(0.1);
  });

  /** How far his left cloth's front edge lies past the right's, toward his right, at the hem: metres, more than nothing where the coat is closed. */
  const lapped = (f: Figure): number => {
    const { now } = f.skin!.coat!, half = POINTS / 2, m = new THREE.Matrix4().copy(f.body.matrixWorld).invert();
    const x = (i: number) => new THREE.Vector3().fromArray(now, 3 * i).applyMatrix4(m).x;
    return x(half - 1) - x(half + NODES - 1);
  };

  // the author, 2026-12-30: "a clipping artifact is present on the lower portion of the coat"
  it('is closed in front as he stands at his ease, whatever he carries, his left cloth over his right', () => {
    for (const weapon of WEAPON_IDS) {
      const f = buildFigure('player'), step = clothes(f);
      for (let i = 0; i < 180; i++) {
        pose(f, { ...STILL, weapon, time: i / 60 });
        step(i / 60, false, true);
        if (i > 60) expect(lapped(f), `${weapon}, ${i}`).toBeGreaterThan(0.01);
      }
    }
  });

  it('lets no knee through as he goes: deeper than his trousers are drawn behind the coat', () => {
    for (const [speed, share] of [[1.4, 0.001], [4.2, 0.04], [6.4, 0.11]]) {
      let [pictures, within] = [0, 0];
      for (const weapon of WEAPON_IDS) {
        const f = buildFigure('player'), step = clothes(f);
        for (let i = 0; i < 360; i++) {
          f.root.position.z += speed / 60;
          pose(f, { ...STILL, weapon, speed, stride: (2 * Math.PI * cadence(speed) * i) / 60, time: i / 60 });
          step(i / 60, false, true);
          if (i < 60) continue;
          pictures++;
          if (inLegs(f) > 0.06) within++;
        }
      }
      expect(within / pictures, `${speed} m/s: ${within} of ${pictures} pictures`).toBeLessThan(share);
    }
  });

  it('comes down about his legs again after a roll or a leap back, with any weapon', () => {
    for (const weapon of WEAPON_IDS) {
      for (const move of ['roll', 'backstep']) {
        const f = buildFigure('player'), step = clothes(f);
        const def = armedMoves(weapon)[move];
        for (let i = 0; i < 30; i++) (pose(f, { ...STILL, weapon, time: i / 60 }), step(i / 60, false, true));
        for (let i = 0; i < def.frames + 45; i++) {
          pose(f, i < def.frames ? { ...STILL, weapon, move, def, frame: i } : { ...STILL, weapon, time: i / 60 });
          step((30 + i) / 60, false, true);
          expect(f.skin!.coat!.now.every(Number.isFinite)).toBe(true);
        }
        const y = hips(f).y;
        for (const p of hem(f)) expect(p.y, `${weapon} ${move}: its hem`).toBeLessThan(y - 0.3);
        expect(stretched(f), `${weapon} ${move}`).toBeLessThan(0.02);
      }
    }
  });

  it('hangs the same whatever the picture’s rate, waits while he is held still, and is laid afresh after a jump', () => {
    const tails = [30, 60, 144].map((hz) => {
      const f = buildFigure('player'), step = clothes(f);
      for (let i = 0; i <= 2 * hz; i++) {
        f.root.position.z = (4 * i) / hz;
        step(i / hz, false, true);
      }
      const { now } = f.skin!.coat!;
      const was = now.slice();
      step(2 + 1 / hz, true); // held in a blow
      now.forEach((x, i) => expect(Math.abs(x - was[i])).toBeLessThan(0.004)); // (but for what the lantern has under it, which swings on)
      const back = Math.min(...hem(f).map((p) => p.z - hips(f).z));
      f.root.position.x += 30;
      step(2 + 2 / hz, false, true);
      expect(Math.min(...hem(f).map((p) => p.x)), 'it goes with him').toBeGreaterThan(29);
      expect(stretched(f)).toBeLessThan(0.01);
      f.root.position.x -= 1; // held for good and set down by hand a while after, as a picture is taken (tools/player_shots.mjs)
      step(2.3 + 2 / hz, true);
      expect(Math.max(...hem(f).map((p) => Math.abs(p.x - hips(f).x))), 'laid about him again').toBeLessThan(0.45);
      return back;
    });
    expect(Math.max(...tails), 'blown back').toBeLessThan(-0.21);
    expect(Math.max(...tails) - Math.min(...tails)).toBeLessThan(0.06);
  });

  // 2026-12-23: a blow that lands holds him for a few frames, and he still goes the rest of that step's way: his skirts stayed where they were in the world, 4 to 20 cm off his belt
  it('stays on his belt while a blow that lands holds him, with any weapon', () => {
    for (const weapon of WEAPON_IDS) for (const move of ['light1', 'heavy1']) {
      const { g, player, dummy } = scriptedGame();
      for (const id of [...g.ecs.c.model.keys()]) if (id !== player) g.ecs.c.model.delete(id);
      place(g, player, 0, 0, 0);
      place(g, dummy, 0, 1.6, Math.PI);
      const a = g.ecs.c.actor.get(player)!;
      a.moves = armedMoves(weapon);
      g.player.weapon = weapon;
      const scene = new THREE.Scene();
      const views = createActorViews(scene, g);
      const p = new THREE.Vector3(), q = new THREE.Vector3();
      let [held, off] = [0, 0];
      startMove(a, move);
      for (let i = 0; i < a.moves[move].frames; i++) {
        steps(g, 1);
        views.update(0.5, (i + 0.5) / SIM.hz);
        scene.updateMatrixWorld(true);
        const { skin } = scene.getObjectByName('skin') as THREE.Mesh & { skin: NonNullable<Figure['skin']> };
        const { rest, now } = skin.coat!;
        const belt = skin.bones[skin.names.indexOf('torso')].matrixWorld;
        for (let n = 0; n < POINTS; n += NODES) off = Math.max(off, p.fromArray(rest, 3 * n).applyMatrix4(belt).distanceTo(q.fromArray(now, 3 * n)));
        if (a.hitstop > 0) held++;
      }
      expect(held, `${weapon} ${move}: it lands`).toBeGreaterThan(0);
      expect(off, `${weapon} ${move}: off his belt`).toBeLessThan(0.002);
    }
  });
});

describe('deep in snow (render/snowPrints.ts lets him down into it)', () => {
  it('has his boots in it, and his lantern, his skirts and what he drops on its face', () => {
    const g = createWorldGame();
    const { x, z } = findGround(g, 'mountains', 'snow', 20)!;
    const [tr, a] = [g.ecs.c.transform.get(g.player.id)!, g.ecs.c.actor.get(g.player.id)!];
    for (const id of [...g.ecs.c.model.keys()]) if (id !== g.player.id) g.ecs.c.model.delete(id);
    g.overworld!.region = 'mountains';
    tr.pos = { x, y: g.world.ground(x, z), z };
    [tr.prev, tr.yaw, tr.prevYaw] = [{ ...tr.pos }, 0, 0];
    const views = createActorViews(new THREE.Scene(), g);
    let time = 0;
    const draw = (frames = 1) => {
      for (let i = 0; i < frames; i++) views.update(1, (time += 1 / 60), false);
      const f = new Map(views.figures()).get(g.player.id)!;
      f.root.updateMatrixWorld(true);
      return f;
    };
    const over = (p: THREE.Vector3): number => p.y - g.world.ground(p.x, p.z);
    const f = draw(90);
    for (const foot of [f.footR, f.footL]) expect(over(at(foot)) - f.ankle, 'his boots').toBeLessThan(-0.04);
    a.dir = { x: 0, z: 1 };
    startMove(a, 'roll');
    for (let frame = 0; frame < a.moves.roll.frames; frame++) {
      a.frame = frame;
      expect(over(at(draw().flame!)), `his flame, @${frame} of a roll`).toBeGreaterThan(0.03);
    }
    [a.move, a.frame] = [null, 0];
    g.player.kneeling = { x, z: z + 1 };
    draw(150);
    const skirts = Array.from({ length: POINTS }, (_, i) => over(new THREE.Vector3().fromArray(f.skin!.coat!.now, 3 * i)));
    expect(Math.min(...skirts), 'his skirts about his knee').toBeGreaterThan(-0.01);
    g.player.kneeling = null;
    draw(120);
    startMove(a, 'death');
    a.frame = a.moves.death.frames - 1;
    draw(60);
    const weapon = Object.values(f.arms!).find((m) => m.visible)!;
    const ends = PLAYER_WEAPON_ENDS[g.player.weapon].map((p) => over(f.hold!.localToWorld(new THREE.Vector3(...p))));
    expect(weapon.visible).toBe(true);
    expect(Math.min(...ends), 'and the end of what he held').toBeGreaterThan(-0.02);
  });
});

describe('weight, follow-through and attention', () => {
  it('lets the weapon swing with a sprint, and swings his free arm with the other leg, the other way about in retreat', () => {
    const f = buildFigure('player');
    const world = new THREE.Quaternion();
    for (const weapon of WEAPON_IDS) {
      const point = Array.from({ length: 16 }, (_, i) => {
        pose(f, { ...STILL, stride: (i * Math.PI) / 8, speed: 6.4, weapon });
        return new THREE.Vector3(0, -1, 0).applyQuaternion(f.hold!.getWorldQuaternion(world));
      });
      expect(Math.max(...point.flatMap((a) => point.map((b) => a.angleTo(b)))), weapon).toBeGreaterThan(0.15);
    }
    for (const dir of [-1, 1]) {
      // the right heel strikes at 0: going ahead his left hand is ahead then, and behind as the left one does
      const z = [0, 0.5].map((t) => (walk(f, 1.6, t, 0, dir), at(f.handL).z));
      expect(dir * (z[0] - z[1]), String(dir)).toBeGreaterThan(0.1);
    }
  });

  it('keeps the keyed weapon arc throughout every active hit and parry window', () => {
    const f = buildFigure('player'), raw = newPose(), q = new THREE.Quaternion();
    const chain = ['body', 'torso', 'chest', 'clavR', 'armR', 'elbowR', 'handR', 'hold'] as const;
    for (const weapon of WEAPON_IDS) {
      for (const [move, def] of Object.entries(armedMoves(weapon))) {
        const window = def.hit?.window ?? def.parry;
        if (!window) continue;
        const clip = clipOf(weapon, move)!;
        for (let frame = window[0]; frame <= window[1]; frame += 0.5) {
          sampleClip(clip, clipTime(clip, def, frame), raw);
          pose(f, { ...STILL, move, def, frame, weapon });
          for (const j of chain) expect(q.fromArray(raw.q, TRACK[j] * 4).normalize().angleTo(f[j]!.quaternion), `${clip.id} @${frame}: ${j}`).toBeLessThan(1e-3);
        }
      }
    }
  });

  it('strikes standing: no blow bows him till his head is at his belt, or in the foe', () => {
    const f = buildFigure('player'), [head, hips, up] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const weapon of WEAPON_IDS) {
      for (const [move, def] of Object.entries(armedMoves(weapon))) {
        if (!def.hit) continue;
        for (let frame = 0; frame < def.frames; frame++) {
          pose(f, { ...STILL, move, def, frame, weapon, fight: 1, draw: 1 });
          f.root.updateMatrixWorld(true);
          const bent = THREE.MathUtils.radToDeg(up.setFromMatrixColumn(f.chest!.matrixWorld, 1).normalize().angleTo(f.root.up));
          expect(bent, `${weapon}.${move} @${frame}: his ribs`).toBeLessThan(50);
          const over = f.head.getWorldPosition(head).y - f.body.getWorldPosition(hips).y;
          expect(over, `${weapon}.${move} @${frame}: his head over his hips`).toBeGreaterThan(0.36);
          expect(head.z, `${weapon}.${move} @${frame}: his head ahead of where he stands`).toBeLessThan(0.4); // (the nearest foe's body begins some 40 cm off)
        }
      }
    }
  });

  it('looks down to read, flinches at the shot and comes to rest in the held death pose', () => {
    const f = buildFigure('player'), moves = armedMoves('cane');
    const show = (move: string, frame: number) => pose(f, { ...STILL, move, frame, def: moves[move] });
    show('chant', 15);
    expect(f.skin!.gaze!.y).toBeLessThan(-0.002);
    const shot = moves.shoot.shot!.frame;
    show('shoot', shot);
    expect(f.skin!.blink).toBe(0);
    expect(f.skin!.gaze!.length()).toBe(0);
    show('shoot', shot + 3);
    expect(f.skin!.blink).toBe(1);
    show('shoot', shot + 10);
    expect(f.skin!.blink).toBe(0);
    show('death', moves.death.frames - 1);
    expect(f.skin!.blink).toBe(1);
    expect(f.skin!.breathing).toBe(0);
    pose(f, STILL);
    expect(f.skin!.breathing).toBe(1);
  });

  it('rests with his left hand about the shaft his other leans on, or laid on that fist, or on his knee if the weapon lies beside him, and it stays there as he breathes', () => {
    const f = buildFigure('player');
    for (const weapon of WEAPON_IDS) {
      const on = weapon === 'razor' || weapon === 'rapier' ? f.kneeL : f.handR;
      const apart = Array.from({ length: 20 }, (_, i) => {
        pose(f, { ...STILL, weapon, time: i / 5, kneel: 1 });
        return on.worldToLocal(at(f.handL));
      });
      expect(apart[0].length(), weapon).toBeLessThan(on === f.kneeL ? 0.15 : 0.22);
      for (const p of apart) expect(p.distanceTo(apart[0]), weapon).toBeLessThan(0.01);
    }
  });

  it('lets the scarf’s end and the hat settle, each by itself, and discards momentum on teleport', () => {
    const f = buildFigure('player'), step = clothes(f);
    const [hat, scarf, end] = ['hat', 'scarf0', 'scarf1'].map((n) => bone(f, n));
    const turn = (j: THREE.Object3D) => Math.abs(j.rotation.x) + Math.abs(j.rotation.z);
    const move = (i: number, x: number, paused = false) => {
      f.root.position.x = x;
      step(i / 60, paused, true);
      return [hat, scarf, end].map((j) => j.rotation.z);
    };
    for (let i = 0; i < 90; i++) move(i, 0);
    const [brim0, tail0] = move(90, 0);
    const [brim, tail] = move(91, 0.08);
    expect(brim - brim0).toBeGreaterThan(0);
    expect(tail - tail0).toBeLessThan(-(brim - brim0));
    expect(move(92, 0.08, true).slice(0, 2)).toEqual([brim, tail]);
    for (let i = 93; i < 260; i++) move(i, 0.08);
    const rest = [hat, scarf, end].map(turn);
    for (let i = 260; i < 280; i++) move(i, 0.08);
    [hat, scarf, end].forEach((j, i) => expect(Math.abs(turn(j) - rest[i])).toBeLessThan(0.0005));
    expect(turn(hat)).toBeLessThan(0.001);
    expect(move(280, 8).map(Math.abs)).toEqual([0, 0, 0]);
  });

  it('swings the satchel, the holster and the oil flask from his belt as he runs, on the coat and not in it, and they hang again', () => {
    const f = buildFigure('player'), step = clothes(f);
    const { rest, now } = f.skin!.coat!;
    f.root.updateMatrixWorld(true);
    const p = new THREE.Vector3(), inverse = new THREE.Matrix4();
    // the coat's nodes that each lies on as he is built, and how far off it they are there
    const weights = ([['satchel', 0.12], ['holster', 0.06], ['flask', 0.06]] as const).map(([name, wide]) => {
      const joint = bone(f, name), nodes: [number, number][] = [];
      inverse.copy(joint.matrixWorld).invert();
      for (let i = 0; i < rest.length; i += 3) {
        p.fromArray(rest, i).applyMatrix4(f.body.matrixWorld).applyMatrix4(inverse);
        if (i % (3 * NODES) && Math.abs(p.x) < wide && p.y < -0.05 && p.y > -0.19 && Math.abs(p.z) < 0.1) nodes.push([i, p.z]);
      }
      return { name, joint, nodes, still: joint.quaternion.clone(), most: 0 };
    });
    expect(weights[0].nodes.length, 'the coat under the satchel').toBeGreaterThan(1);
    let [speed, stride] = [0, 0];
    const play = (from: number, to: number, top: number) => {
      for (let i = from; i < to; i++) {
        speed += THREE.MathUtils.clamp(top - speed, -0.7, 0.5);
        stride += (2 * Math.PI * cadence(speed)) / 60;
        f.root.position.z += speed / 60;
        pose(f, { ...STILL, speed, stride, time: i / 60 });
        step(i / 60, false, true);
        f.root.updateMatrixWorld(true);
        for (const w of weights) {
          w.most = Math.max(w.most, w.joint.quaternion.angleTo(w.still));
          inverse.copy(w.joint.matrixWorld).invert();
          for (const [n, off] of w.nodes) expect(p.fromArray(now, n).applyMatrix4(inverse).z - off, `the coat through the ${w.name}, frame ${i}`).toBeLessThan(0.03);
        }
      }
    };
    play(0, 90, 0);
    for (const w of weights) (expect(w.joint.quaternion.angleTo(w.still), `${w.name} hangs as it was made, but for the folds of the coat under it`).toBeLessThan(0.3), (w.most = 0));
    play(90, 240, 6.4);
    for (const w of weights) (expect(w.most, `${w.name} swings`).toBeGreaterThan(0.06), expect(w.most, `${w.name} flies up`).toBeLessThan(0.95));
    play(240, 420, 0);
    const settled = weights.map((w) => w.joint.quaternion.clone());
    play(420, 440, 0);
    weights.forEach((w, i) => expect(w.joint.quaternion.angleTo(settled[i]), `${w.name} still swings`).toBeLessThan(0.02));
  });
});
