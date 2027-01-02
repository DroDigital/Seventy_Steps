import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import type { V3 } from '../src/core/geom';
import { HOLD_STYLES, type HeldPose, type HoldPoint, type HoldStyle } from '../src/data/holdStyles';
import { HELD } from '../src/data/holdTuning';
import { SIM } from '../src/data/tuning';
import { armedMoves, WEAPON_IDS, type WeaponId } from '../src/data/weapons';
import { createActorViews } from '../src/render/actorViews';
import { buildFigure, type Figure } from '../src/render/figures';
import type { Hold } from '../src/systems/components';
import { newPose, playerClip, sampleClip } from '../src/render/playerClips';
import { meeting } from '../src/render/heldMeeting';
import { tieHold } from '../src/render/heldTie';
import { HOLD_POINTS, holdPoints, reachFor } from '../src/render/playerHeld';
import { BALL, bodyOf, HEEL, newBody } from '../src/render/playerRig';
import { poseJoints } from '../src/render/poseBlend';
import { pose } from '../src/render/poses';
import { stepAt } from '../src/systems/travel';
import { armRange } from './armRange';
import { STILL } from './figureSkinPoses';
import { heldAt, WAYS_OUT } from './heldPoses';
import { place, scriptedGame } from './helpers';

const STANDING = HOLD_STYLES.filter((s) => s !== 'borne' && s !== 'pinned');
const at = (o: THREE.Object3D, p = new THREE.Vector3()): THREE.Vector3 => o.localToWorld(p.clone());

/** The investigator as the game draws him, a frame at a time: his move set by hand, and what has hold of him. */
function game(weapon: WeaponId = 'cane') {
  const { g, player } = scriptedGame();
  for (const id of g.ecs.c.model.keys()) if (id !== player) g.ecs.c.model.delete(id);
  place(g, player, 0, 0, 0);
  const [a, tr] = [g.ecs.c.actor.get(player)!, g.ecs.c.transform.get(player)!];
  g.player.weapon = weapon;
  a.moves = armedMoves(weapon);
  const views = createActorViews(new THREE.Scene(), g);
  let time = 1;
  const step = (move: string | null, frame = 0, held?: HeldPose, speed = 0): void => {
    [a.move, a.frame, g.player.held] = [move, frame, held && ({ pose: held } as Hold)]; // (all the picture reads of it)
    tr.prev.z = tr.pos.z;
    const motion = move ? a.moves[move].motion : undefined;
    tr.pos.z += move && (WAYS_OUT as readonly string[]).includes(move) && motion ? -stepAt(motion, frame) : speed / SIM.hz; // (as the simulation takes him: a way out goes backward)
    views.update(0, (time += 1 / SIM.hz));
  };
  step.skip = (): void => void (time += 1 / SIM.hz); // time goes by with nothing drawn
  step(null);
  return { f: new Map(views.figures()).get(player)!, step, a, tr };
}

/** The most any joint turns from one frame to the next, and the most his hips go. */
function watch(f: Figure) {
  const joints = poseJoints(f).filter((j) => !f.skirt.includes(j as THREE.Group) && j !== f.toeR && j !== f.toeL);
  const last = joints.map((j) => j.quaternion.clone());
  const where = (): THREE.Vector3 => f.body.position.clone().add(f.root.position);
  const hips = where();
  return () => {
    let turn = 0;
    joints.forEach((j, i) => {
      turn = Math.max(turn, last[i].angleTo(j.quaternion));
      last[i].copy(j.quaternion);
    });
    const went = hips.distanceTo(where());
    hips.copy(where());
    return { turn, went };
  };
}
const soles = (f: Figure): number[] => {
  f.root.updateMatrixWorld(true);
  return [f.footR, f.footL].map((b) => Math.min(at(b, BALL).y, at(b, HEEL).y));
};

describe('the investigator held (render/playerHeld.ts, tools/player/clips/held.py)', () => {
  it('has a loop for every way of being held, that closes on itself and is long enough not to be seen to come round', () => {
    const [a, b, c] = [newPose(), newPose(), newPose()];
    for (const style of HOLD_STYLES) {
      const clip = playerClip(`held.${style}`)!;
      expect(clip.loop, style).toBe(true);
      expect(clip.frames, style).toBeGreaterThanOrEqual(90);
      expect(clip.frames, style).toBeLessThanOrEqual(130);
      // no faster over the seam than elsewhere, in where he is and in how he is turned
      const go = (t: number): { hips: number; turn: number } => {
        const [p, q] = [bodyOf(sampleClip(clip, t, a), newBody()), bodyOf(sampleClip(clip, t + 1, b), newBody())];
        return { hips: p.hips.distanceTo(q.hips), turn: Math.max(p.chest.angleTo(q.chest), p.head.angleTo(q.head), p.body.angleTo(q.body)) };
      };
      const all = Array.from({ length: clip.frames - 2 }, (_, i) => go(i));
      const seam = [clip.frames - 2, clip.frames - 1, clip.frames].map(go);
      for (const k of ['hips', 'turn'] as const) expect(Math.max(...seam.map((s) => s[k])), `${style}: ${k} over the seam`).toBeLessThanOrEqual(Math.max(...all.map((s) => s[k])) * 1.05);
      sampleClip(clip, clip.frames, c);
      sampleClip(clip, 0, a);
      a.q.forEach((x, i) => expect(c.q[i]).toBeCloseTo(x, 5));
    }
  });

  it('never stands still in a grip: his ribs, his head, his free arm and his hips are all at work, and not all at once', () => {
    const clip = (style: HoldStyle) => playerClip(`held.${style}`)!;
    for (const style of HOLD_STYLES) {
      const c = clip(style);
      const bodies = Array.from({ length: c.frames }, (_, i) => bodyOf(sampleClip(c, i, newPose()), newBody()));
      const speed = (k: 'body' | 'chest' | 'head'): number[] => bodies.map((b, i) => b[k].angleTo(bodies[(i + 1) % c.frames][k]));
      for (const k of ['body', 'chest', 'head'] as const) {
        const s = speed(k);
        for (let i = 0; i < c.frames; i++) { // (in no half second does a part of him not move at all)
          let sum = 0;
          for (let j = 0; j < 30; j++) sum += s[(i + j) % c.frames];
          expect(sum, `${style}: ${k} from ${i}`).toBeGreaterThan(0.03);
        }
      }
      const peak = (s: number[]): number => s.indexOf(Math.max(...s));
      const peaks = (['body', 'chest', 'head'] as const).map((k) => peak(speed(k)));
      expect(new Set(peaks).size, `${style}: ${peaks}`).toBeGreaterThan(1);
    }
  });

  it.each(['cane', 'axe'] as const)('is caught at anything with the %s, and goes into the grip with no pop', (weapon) => {
    const before: Record<string, (s: ReturnType<typeof game>) => void> = {
      standing: ({ step }) => void Array.from({ length: 20 }, () => step(null)),
      running: ({ step }) => void Array.from({ length: 50 }, () => step(null, 0, undefined, 4.2)),
      'in a blow': ({ step }) => void Array.from({ length: 14 }, (_, i) => step('light1', i)),
      'in a roll': ({ step }) => void Array.from({ length: 16 }, (_, i) => step('roll', i, undefined, 4)),
    };
    for (const style of HOLD_STYLES) {
      for (const [what, run] of Object.entries(before)) {
        const s = game(weapon);
        run(s);
        const seen = watch(s.f);
        for (let t = 0; t < 40; t++) {
          s.step('held', t, heldAt(style, t));
          const { turn, went } = seen();
          expect(turn, `${style}, caught ${what} @${t}`).toBeLessThan(what === 'in a roll' ? 0.9 : 0.75);
          expect(went, `${style}, caught ${what} @${t}: his hips`).toBeLessThan(style === 'pinned' ? 0.16 : 0.12);
        }
      }
    }
  });

  it('is in the grip within ten frames after he is caught', () => {
    for (const style of HOLD_STYLES) {
      if (style === 'pinned') continue; // (he has first to be thrown down)
      const { f, step } = game('razor');
      for (let i = 0; i < 30; i++) step(null);
      for (let t = 0; t <= 10; t++) step('held', t, heldAt(style, t));
      const target = bodyOf(sampleClip(playerClip(`held.${style}`)!, 10, newPose()), newBody());
      expect(f.body.quaternion.angleTo(target.body), style).toBeLessThan(0.05);
      expect(f.body.quaternion.clone().multiply(f.torso.quaternion).multiply(f.chest!.quaternion).angleTo(target.chest), style).toBeLessThan(0.05);
    }
  });

  it('wrenches quicker and further without a jump in his struggle, and goes back to it', () => {
    for (const style of HOLD_STYLES) {
      const most = (wrench: (t: number) => number): { turn: number; far: number } => {
        const { f, step } = game('razor');
        const seen = watch(f);
        const mean = new THREE.Vector4();
        const heads: THREE.Quaternion[] = [];
        let turn = 0;
        for (let t = 0; t < 280; t++) {
          step('held', t, heldAt(style, t, { wrench: wrench(t) }));
          const s = seen();
          if (t < 30) continue;
          turn = Math.max(turn, s.turn);
          const q = f.body.quaternion.clone().multiply(f.torso.quaternion).multiply(f.chest!.quaternion);
          heads.push(q);
          mean.add(new THREE.Vector4(q.x, q.y, q.z, q.w).multiplyScalar(Math.sign(q.dot(heads[0])) || 1));
        }
        mean.normalize();
        const middle = new THREE.Quaternion(mean.x, mean.y, mean.z, mean.w);
        return { turn, far: Math.sqrt(heads.reduce((s, q) => s + q.angleTo(middle) ** 2, 0) / heads.length) };
      };
      const [calm, hard, bouts] = [most(() => 0), most(() => 1), most((t) => +(t % 70 < 30))];
      expect(hard.far, `${style}: how far his ribs go`).toBeGreaterThan(calm.far * 1.2);
      expect(hard.turn, style).toBeLessThan(0.75);
      expect(bouts.turn, `${style}: as it comes and goes`).toBeLessThan(Math.max(calm.turn, hard.turn) * 1.25 + 0.05);
    }
  });

  it('is jolted by each hurt, his ribs before his head and his head before his arms, and is over it in some fourteen frames', () => {
    for (const style of HOLD_STYLES) {
      const f = buildFigure('player'), g = buildFigure('player');
      const def = armedMoves('razor').held;
      const off = { ribs: [] as number[], head: [] as number[], arm: [] as number[] };
      for (let t = 0; t < 90; t++) {
        const hurt = t < 60 ? 1000 : t - 60;
        pose(f, { ...STILL, weapon: 'razor', move: 'held', def, frame: t, time: t / 60, held: heldAt(style, t) });
        pose(g, { ...STILL, weapon: 'razor', move: 'held', def, frame: t, time: t / 60, held: heldAt(style, t, { hurt }) });
        if (t < 60) continue;
        off.ribs.push(f.chest!.quaternion.angleTo(g.chest!.quaternion));
        off.head.push(f.head.quaternion.angleTo(g.head.quaternion));
        off.arm.push(f.armR.quaternion.angleTo(g.armR.quaternion));
      }
      const first = (k: keyof typeof off): number => off[k].findIndex((x) => x > 0.02);
      expect(Math.max(...off.ribs), style).toBeGreaterThan(0.12);
      expect(first('ribs'), style).toBeLessThan(first('arm'));
      expect(first('ribs'), style).toBeLessThanOrEqual(first('head'));
      for (const k of ['ribs', 'head', 'arm'] as const) for (const x of off[k].slice(HELD.hurt.frames + 5)) expect(x, `${style}: ${k}`).toBeLessThan(0.02);
    }
  });

  it('is lifted by as much as he is said to be, his boots clear of the ground, and neither under it', () => {
    for (const style of HOLD_STYLES) {
      const { f, step } = game('cutlass');
      for (let i = 0; i < 20; i++) step(null);
      for (let t = 0; t < 180; t++) {
        const lift = 0.9 * THREE.MathUtils.smoothstep(t, 12, 40);
        step('held', t, heldAt(style, t, { lift }));
        const low = Math.min(...soles(f));
        expect(low, `${style} @${t}`).toBeGreaterThan(-0.03);
        if (lift > 0.5) expect(low, `${style} @${t}: hangs`).toBeGreaterThan(0.15);
      }
      const low = heldAt(style, 200, { lift: 0 });
      pose(f, { ...STILL, weapon: 'cutlass', move: 'held', def: armedMoves('cutlass').held, held: low });
      const y = f.body.position.y;
      pose(f, { ...STILL, weapon: 'cutlass', move: 'held', def: armedMoves('cutlass').held, held: { ...low, lift: 0.5 } });
      expect(f.body.position.y - y, style).toBeCloseTo(0.5, 5);
    }
  });

  it('stands on the ground while he is not lifted, and a boot that bears his weight does not slide on it', () => {
    for (const style of STANDING) {
      const { f, step } = game('rapier');
      for (let i = 0; i < 30; i++) step(null);
      const was = [new THREE.Vector3(), new THREE.Vector3()];
      const down = [0, 0];
      let stood = 0;
      const frames = playerClip(`held.${style}`)!.frames;
      for (let t = 0; t < 2 * frames; t++) {
        step('held', t, heldAt(style, t));
        f.root.updateMatrixWorld(true);
        [f.footR, f.footL].forEach((b, i) => {
          const ball = at(b, BALL);
          const on = ball.y < 0.0125;
          down[i] = on ? down[i] + 1 : 0;
          if (on && t > 12) {
            stood++;
            if (down[i] > 2) expect(Math.hypot(ball.x - was[i].x, ball.z - was[i].z), `${style} @${t}, boot ${i}`).toBeLessThan(0.012);
          }
          was[i].copy(ball);
        });
      }
      expect(stood / (2 * frames), `${style}: boots on the ground`).toBeGreaterThan(0.6);
    }
  });

  it.each(WEAPON_IDS)('comes out of every grip with the %s without a pop, from the ground or from where he hung, and onto his guard', (weapon) => {
    const moves = armedMoves(weapon);
    for (const style of HOLD_STYLES) {
      for (const way of style === 'pinned' ? (['kickoff'] as const) : WAYS_OUT.filter((w) => w !== 'kickoff')) {
        const heights = style === 'pinned' ? [0] : way === 'tear' ? [0, 0.25] : style === 'borne' ? [0, 0.8, 5.2] : [0, 0.8]; // (who tears himself out higher up falls: `dropped`)
        for (const lift of heights) {
          const { f, step } = game(weapon);
          for (let i = 0; i < moves.light1.frames; i++) step('light1', i); // (the sword-cane's blade is out)
          for (let t = 0; t < 50; t++) step('held', t, heldAt(style, t, { lift: lift * THREE.MathUtils.smoothstep(t, 5, 40) }));
          const seen = watch(f);
          const name = `${style} to ${way}, from ${lift} m`;
          for (let frame = 0; frame < moves[way].frames; frame++) {
            step(way, frame);
            const { turn, went } = seen();
            expect(turn, `${name} @${frame}`).toBeLessThan(1.25);
            expect(went, `${name} @${frame}: his hips`).toBeLessThan(lift > 1 ? 0.45 : way === 'flung' ? 0.2 : 0.17); // (hurled down from up there)
            expect(Math.min(...soles(f)), `${name} @${frame}: his boots`).toBeGreaterThan(-0.045);
          }
          for (let i = 0; i < 30; i++) {
            step(null);
            const { turn, went } = seen();
            expect(turn, `${name}: on guard after ${i}`).toBeLessThan(0.3);
            expect(went, `${name}: on guard after ${i}, his hips`).toBeLessThan(0.05);
          }
        }
      }
    }
  });

  it.each(WEAPON_IDS)('dies in a grip with the %s: he falls from as high as he hung as a stone falls, and goes down where he lands', (weapon) => {
    const frames = armedMoves(weapon).death.frames;
    for (const [style, lift] of [['throat', 0], ['throat', 1.1], ['borne', 1.1], ['clasp', 0.4], ['borne', 5.2]] as const) {
      const { f, step } = game(weapon);
      for (let i = 0; i < armedMoves(weapon).light1.frames; i++) step('light1', i);
      for (let t = 0; t < 60; t++) step('held', t, heldAt(style, t, { lift: lift * THREE.MathUtils.smoothstep(t, 5, 50) }));
      const name = `${style}, ${lift} m`;
      const seen = watch(f);
      const heights = [f.body.position.y];
      for (let frame = 0; frame < frames; frame++) {
        step('death', frame);
        const { turn } = seen();
        expect(turn, `${name} @${frame}`).toBeLessThan(1.25);
        heights.push(f.body.position.y);
        expect(Math.min(...soles(f)), `${name} @${frame}: his boots`).toBeGreaterThan(-0.045);
      }
      const down = heights.slice(Math.ceil(Math.sqrt((2 * lift) / HELD.fall.gravity) * SIM.hz) + 1);
      if (lift) down.forEach((y, i) => i && expect(y - down[i - 1], `${name}: he does not get up again`).toBeLessThan(0.02));
      const lands = Math.sqrt((2 * lift) / HELD.fall.gravity) * SIM.hz;
      for (let i = 1; i < heights.length; i++) expect(heights[i - 1] - heights[i], `${name} @${i}: falls`).toBeLessThan((HELD.fall.gravity * Math.min(i, lands)) / SIM.hz ** 2 + 0.05);
      expect(heights[Math.floor(lands * 0.5)], `${name}: half-way down in time he is three quarters up`).toBeGreaterThan(lift * 0.7);
      expect(heights.at(-1), `${name}: he lies`).toBeLessThan(0.3);
    }
  });

  it.each(WEAPON_IDS)('dies on his back under what has him pinned, with the %s, and does not stand up for it', (weapon) => {
    const { f, step } = game(weapon);
    for (let t = 0; t < 90; t++) step('held', t, heldAt('pinned', t));
    const seen = watch(f);
    for (let frame = 0; frame < armedMoves(weapon).death.frames; frame++) {
      step('death', frame);
      const { turn, went } = seen();
      expect(turn, `@${frame}`).toBeLessThan(0.5);
      expect(went, `@${frame}: his hips`).toBeLessThan(0.05);
      f.root.updateMatrixWorld(true);
      expect(at(f.head).y, `@${frame}: his head`).toBeLessThan(0.55);
      expect(Math.min(...soles(f)), `@${frame}: his boots`).toBeGreaterThan(-0.03);
    }
    expect(at(f.head).y).toBeLessThan(0.3);
  });

  it('stays down though the picture stood still for a second while he was dying', () => {
    const { f, step } = game('cane');
    for (let t = 0; t < 60; t++) step('held', t, heldAt('pinned', t));
    for (let frame = 0; frame < 50; frame++) step('death', frame);
    for (let i = 0; i < 60; i++) step.skip();
    for (let frame = 110; frame < 140; frame++) {
      step('death', frame);
      f.root.updateMatrixWorld(true);
      expect(at(f.head).y, `@${frame}`).toBeLessThan(0.3);
    }
  });

  it('dies his own death on his feet a moment after he has torn free', () => {
    const [a, b] = [game('razor'), game('razor')];
    for (let t = 0; t < 40; t++) a.step('held', t, heldAt('throat', t, { lift: 0.8 }));
    for (let i = 0; i < armedMoves('razor').tear.frames; i++) a.step('tear', i);
    for (let i = 0; i < 60; i++) for (const s of [a, b]) s.step('death', i);
    expect(a.f.body.position.y).toBeCloseTo(b.f.body.position.y, 3);
  });

  it('keeps his weapon in his hand throughout, and the sword-cane’s sheath in his belt until he can take it', () => {
    const { f, step } = game('cane');
    const shown = (): string[] => [f.arms!.cane.visible && 'cane', f.arms!.cane_drawn.visible && 'blade', f.tucked!.visible && 'tucked', f.props!.sheath.visible && 'sheath'].filter((x) => x !== false);
    for (let i = 0; i < 20; i++) step('light1', i);
    expect(shown()).toEqual(['blade', 'sheath']);
    for (let t = 0; t < 60; t++) (step('held', t, heldAt('throat', t)), expect(shown(), `@${t}`).toEqual(['blade', 'tucked']));
    const seen: string[] = [];
    for (let i = 0; i < armedMoves('cane').tear.frames; i++) (step('tear', i), seen.push(shown().join()));
    const took = seen.indexOf('blade,sheath');
    expect(took).toBe(playerClip('cane.tear')!.marks.sheath);
    expect(new Set(seen.slice(0, took))).toEqual(new Set(['blade,tucked']));
    expect(new Set(seen.slice(took))).toEqual(new Set(['blade,sheath']));
  });

  it('says where a grip lies on him: each place on its own side, at its own height, and with him as he is moved', () => {
    const f = buildFigure('player');
    pose(f, STILL);
    const p = holdPoints(f);
    expect(Object.keys(p).sort()).toEqual([...HOLD_POINTS].sort());
    for (const k of ['neck', 'shoulder', 'upperArm', 'ribs', 'waist', 'thigh'] as const) {
      const [l, r] = [p[`${k}L`], p[`${k}R`]];
      expect(l.x - r.x, k).toBeGreaterThan(0.1);
      expect(Math.abs(l.y - r.y), k).toBeLessThan(0.12);
    }
    expect(p.neckL.y).toBeGreaterThan(p.shoulderL.y);
    expect(p.shoulderL.y).toBeGreaterThan(p.ribsL.y);
    expect(p.ribsL.y).toBeGreaterThan(p.waistL.y);
    expect(p.waistL.y).toBeGreaterThan(p.thighL.y);
    expect(p.back.z).toBeLessThan(p.ribsL.z - 0.08);
    f.root.position.set(3, 1, -2);
    f.root.rotation.y = Math.PI;
    const q = holdPoints(f);
    for (const k of HOLD_POINTS) expect(q[k].distanceTo(new THREE.Vector3(3 - p[k].x, p[k].y + 1, -2 - p[k].z)), k).toBeLessThan(1e-6);
  });

  it('lays his free hand on one of its wrists, the one he can come at, stays on that one while it is there, and takes it away when he is let go of', () => {
    const f = buildFigure('player');
    const def = armedMoves('razor').held;
    const me = 77 as Entity;
    const way = (x: number, y: number, z: number): V3 => ({ x, y, z });
    const draw = (t: number, held: boolean, wrists: Partial<Record<HoldPoint, V3>>): void => {
      pose(f, { ...STILL, weapon: 'razor', move: held ? 'held' : null, def: held ? def : undefined, frame: t, time: t / 60, held: held ? heldAt('clasp', t) : undefined });
      if (held) meeting(me).wrists = wrists;
      tieHold(f, me, held ? heldAt('clasp', t) : null, held ? 'corpse_seize' : null, 1 / 60);
      f.root.updateMatrixWorld(true);
    };
    const palm = new THREE.Vector3();
    const from = (w: V3): number => f.handL.getWorldPosition(palm).distanceTo(new THREE.Vector3(w.x, w.y, w.z));
    draw(0, true, {});
    const { ribsL, ribsR } = meeting(me).on!;
    const [near, off, far] = [way(ribsL.x, ribsL.y, ribsL.z + 0.16), way(ribsR.x, ribsR.y, ribsR.z + 0.16), way(0, 1, 4)];
    for (let t = 1; t < 30; t++) draw(t, true, { ribsR: far });
    expect(from(far), 'out of his reach: he does not reach for it').toBeGreaterThan(2);
    for (let t = 30; t < 60; t++) draw(t, true, { ribsL: near });
    const on = from(near);
    expect(on).toBeLessThan(0.2);
    for (let t = 60; t < 90; t++) draw(t, true, { ribsR: off, ribsL: near });
    expect(from(near), 'another comes: he keeps to his').toBeLessThan(on + 0.06);
    for (let t = 90; t < 130; t++) draw(t, false, {});
    expect(meeting(me).on, 'nothing has hold of him').toBeNull();
  });

  it('brings his free hand to what has him, within what an arm does, and lets it go no quicker than it came', () => {
    const f = buildFigure('player');
    const def = armedMoves('razor').held;
    for (const style of ['throat', 'shoulder', 'clasp', 'wrapped'] as const) {
      const wrist = new THREE.Vector3();
      const last = [f.armL, f.elbowL, f.handL].map(() => new THREE.Quaternion());
      for (let t = 0; t < 90; t++) {
        pose(f, { ...STILL, weapon: 'razor', move: 'held', def, frame: t, time: t / 60, held: heldAt(style, t) });
        const { neckL, shoulderR, ribsR } = holdPoints(f);
        wrist.copy(style === 'throat' ? neckL : style === 'shoulder' ? shoulderR : ribsR).add(new THREE.Vector3(0, 0, 0.16)); // the grabber's wrist, a hand's length before him
        const off = reachFor(f, t < 50 ? wrist : null, 1, 1 / 60);
        if (t > 12 && t < 50) {
          expect(off, `${style} @${t}`).toBeLessThan(0.05);
          const r = armRange(f, 'L');
          expect(r.bend, `${style} @${t}: his wrist`).toBeLessThan(1.17);
        }
        [f.armL, f.elbowL, f.handL].forEach((j, i) => {
          if (t) expect(last[i].angleTo(j.quaternion), `${style} @${t}, joint ${i}`).toBeLessThan(0.6);
          last[i].copy(j.quaternion);
        });
      }
      expect(reachFor(f, null, 1, 1), style).toBe(Infinity);
    }
  });
});
