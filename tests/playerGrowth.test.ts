/**
 * What comes out of the investigator's clothes stays in them (docs/OUTSIDENESS.md 7.1; render/playerGrowth.ts). At the last step of the way, with
 * all six limbs on him, his back bent and his coat open, the real game is stepped through every blow of every weapon, every other move he has, and
 * his walks and turns, and in each frame the flesh of a limb where it leaves the cloth is held against the points of the cloth itself, as his skin's
 * vertex stage has them. And what lies about that: whose flesh they are, how he walks when he is bent, that a limb is no whip, and that nobody
 * has them who should not. (Which are there at each stage, and how they come: growthPlace.test.ts.)
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { SIM } from '../src/data/tuning';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import { emptyInput, type InputFrame } from '../src/core/input';
import { createRng } from '../src/core/rng';
import { createActorViews } from '../src/render/actorViews';
import { bonesNow } from '../src/render/figureBones';
import { loadFigureModels } from '../src/render/figureModels';
import { skinPoint, type V3 } from '../src/render/figureSkinMath';
import type { Figure } from '../src/render/figures';
import { LIMB_JOINTS, limbsOf } from '../src/render/growthLimbs';
import { carried, neckAt, sewn } from '../src/render/growthOpenings';
import { SIX } from '../src/render/growthSix';
import { growthOn } from '../src/render/growthViews';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { GLASS, type Growth } from '../src/render/playerGrowth';
import { startMove } from '../src/systems/actions';
import { stepGame } from '../src/systems/game';
import { setStage } from '../src/systems/outsideLever';
import { createOverworld } from '../src/systems/overworld';
import type { Stage } from '../src/data/asks/types';
import { place, scriptedGame } from './helpers';

const fileOf = (url: string): string => `public/${url.replace(/^.*?(people|creatures)\//, '$1/').replace(/\?.*$/, '')}`;
let limbs: CreatureModel;
let donor: CreatureModel;
beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(fileOf(String(url)))).buffer));
  await loadFigureModels(['investigator']);
  limbs = parseModel(Uint8Array.from(readFileSync('public/creatures/models/worn/outsideness.s7m')).buffer);
  donor = parseModel(Uint8Array.from(readFileSync('public/creatures/models/wilbur_whateley.s7m')).buffer);
});

/** The points of the cloth about each opening: its edge, near where the limb leaves it. */
const EDGES: Readonly<Record<(typeof SIX)[number]['opening'], (p: V3, bone: string) => boolean>> = {
  cuffL: (p, bone) => /^sleeveL1[01]_/.test(bone) && p[2] > 0.03, // (the last two rings of the cloth his sleeve is since 2026-12-30: render/sleeveRig.ts)
  hemL: (p, bone) => bone.startsWith('coatL') && p[1] < 0.47,
  collarL: (p, bone) => (bone === 'chest' || bone === 'clavL') && p[1] > 1.63 && p[0] > 0,
  vent: (p, bone) => bone.startsWith('coatR') && p[1] < 0.47,
  breast: (p) => p[2] > 0.03 && p[1] > 1.16 && p[1] < 1.56 && p[0] > -0.06 && p[0] < 0.21,
};

interface Point { p: V3; index: number[]; weight: number[] }

/**
 * Of each limb, at the joint that stands in its opening: how far its flesh is off the nearest point of the cloth's edge, and how much nearer to
 * it or further from it than at first is the point of the edge it then lay by. Metres.
 */
function meter(f: Figure, growth: Growth): () => { off: number; slid: number }[] {
  const skin = f.skin!;
  const g = skin.mesh.geometry;
  const four = (key: string, v: number): number[] => [0, 1, 2, 3].map((k) => (g.attributes[key] as THREE.BufferAttribute).getComponent(v, k));
  const edges = SIX.map(({ opening }) => {
    const list: Point[] = [];
    for (let v = 0; v < g.attributes.position.count; v++) {
      const p: V3 = [g.attributes.position.getX(v), g.attributes.position.getY(v), g.attributes.position.getZ(v)];
      const [index, weight] = [four('aSkinIndex', v), four('aSkinWeight', v)];
      if (EDGES[opening](p, skin.names[index[weight.indexOf(Math.max(...weight))]])) list.push({ p, index, weight });
    }
    expect(list.length, opening).toBeGreaterThan(8);
    return list;
  });
  const first: { of: Point; far: number }[] = [];
  const at = new THREE.Vector3();
  const into = new THREE.Matrix4();
  return () => {
    const bones = bonesNow(skin);
    into.copy(skin.root.matrixWorld).invert();
    return SIX.map(({ neck }, k) => {
      const { joints, hidden, radius } = growth.lie(k);
      at.fromArray(joints, hidden * 3).applyMatrix4(into);
      const reach = (e: Point): number => {
        const { at: p } = skinPoint(bones, e.index, e.weight, e.p);
        return Math.hypot(p[0] - at.x, p[1] - at.y, p[2] - at.z);
      };
      let [nearest, far] = [edges[k][0], Infinity];
      for (const e of edges[k]) {
        const d = reach(e);
        if (d < far) [nearest, far] = [e, d];
      }
      first[k] ??= { of: nearest, far };
      return { off: Math.max(0, far - radius[hidden] * neck[1]), slid: Math.abs(reach(first[k].of) - first[k].far) };
    });
  };
}

/**
 * How far the flesh that lies under his skirt stands out through the outer face of it, metres: at places down the hidden length, from the middle
 * of the flesh to the cloth before it. The last of it, by the edge, is not asked: there the cloth ends, and the limb with it comes out.
 */
function through(f: Figure, growth: Growth, k: number): () => number {
  const skin = f.skin!;
  const g = skin.mesh.geometry;
  const index = g.getIndex()!;
  const four = (key: string, v: number): number[] => [0, 1, 2, 3].map((k) => (g.attributes[key] as THREE.BufferAttribute).getComponent(v, k));
  const { hidden, radius } = growth.lie(k);
  const side = sewn(skin, SIX[k].seat!.angle, [0.05], [0.05], SIX[k].seat!.side)[0];
  const [way, from, q] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const near = (v: number): boolean => skin.names[four('aSkinIndex', v)[0]].startsWith(`coat${SIX[k].seat!.side}`) && Math.hypot(g.attributes.position.getX(v) - side.bind.x, g.attributes.position.getZ(v) - side.bind.z) < 0.2 && g.attributes.position.getY(v) < side.bind.y + 0.4;
  const faces: [number, number, number][] = [];
  for (let i = 0; i < index.count; i += 3) {
    const face: [number, number, number] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (face.every(near)) faces.push(face);
  }
  const points = new Map([...new Set(faces.flat())].map((v) => [v, { p: [g.attributes.position.getX(v), g.attributes.position.getY(v), g.attributes.position.getZ(v)] as V3, index: four('aSkinIndex', v), weight: four('aSkinWeight', v), now: new THREE.Vector3() }]));
  const into = new THREE.Matrix4();
  const ray = new THREE.Ray();
  return () => {
    const bones = bonesNow(skin);
    into.copy(skin.root.matrixWorld).invert();
    for (const e of points.values()) e.now.fromArray(skinPoint(bones, e.index, e.weight, e.p).at);
    way.copy(carried(side, new THREE.Vector3(), true)).sub(carried(side, from)).transformDirection(into);
    const { joints } = growth.lie(k);
    let most = 0;
    for (let at = 0; at <= hidden - 0.5; at += 0.25) {
      const [i, t] = [Math.floor(at), at % 1];
      from.fromArray(joints, i * 3).lerp(q.fromArray(joints, i * 3 + 3), t).applyMatrix4(into);
      const thick = (radius[i] * (1 - t) + radius[i + 1] * t) * SIX[k].neck[0];
      ray.set(from, way);
      let cloth = -1; // (the outermost face of the cloth before it, or behind the middle of it)
      for (const [a, b, c] of faces) if (ray.intersectTriangle(points.get(a)!.now, points.get(b)!.now, points.get(c)!.now, false, q)) cloth = Math.max(cloth, q.distanceTo(from));
      if (cloth >= 0) {
        most = Math.max(most, thick - cloth);
        continue;
      }
      ray.direction.negate(); // (nothing before it: it lies in the vent and is seen from there, or it is out of the coat altogether)
      for (const [a, b, c] of faces) if (ray.intersectTriangle(points.get(a)!.now, points.get(b)!.now, points.get(c)!.now, false, q) && q.distanceTo(from) < 0.06) most = Math.max(most, thick + q.distanceTo(from));
    }
    return most;
  };
}

/** Him in the game, `at` this stage of the way, stepped as it steps. */
async function stage(at: Stage, settle = 200) {
  vi.spyOn(Math, 'random').mockImplementation(createRng(Number(process.env.SEED ?? 1))); // (a struck man is shaken by chance, and his coat with him: the same way every time. SEED=2 is another)
  const { g, player } = scriptedGame();
  for (const id of [...g.ecs.c.combatant.keys()]) if (id !== player) for (const c of [g.ecs.c.brain, g.ecs.c.combatant, g.ecs.c.actor, g.ecs.c.model]) c.delete(id);
  g.overworld ??= createOverworld('arkham');
  setStage(g, at);
  place(g, player, 0, 0, 0);
  const scene = new THREE.Scene();
  const views = createActorViews(scene, g);
  let time = 0;
  const step = (input: Partial<InputFrame> = {}): void => {
    stepGame(g, { ...emptyInput(), ...input });
    views.update(1, (time += 1 / SIM.hz));
  };
  step();
  step();
  if (at >= 2) await vi.waitFor(() => expect(growthOn(g)).toBeTruthy());
  for (let i = 0; i < settle; i++) step();
  const f = [...views.figures()].find(([id]) => id === player)![1];
  return { g, player, scene, growth: growthOn(g)!, f, step };
}

const tips = (growth: Growth): THREE.Vector3[] => SIX.map((_, k) => growth.tip(k, new THREE.Vector3()));

describe('the limbs that come out of him', () => {
  it('are his donor’s own flesh, with his page as it was painted', () => {
    const cuts = limbsOf(limbs);
    expect(cuts.map((l) => l.joints)).toEqual(SIX.map(() => LIMB_JOINTS));
    expect(donor.lods[0].tris, 'a limb is Tripo’s own work, and not a tube').toBeGreaterThan(0);
    for (const lod of limbs.lods) for (let v = 0; v < lod.verts; v++) {
      expect(lod.pos[v * 3 + 1]).toBeLessThan(0.001);
      expect(-lod.pos[v * 3 + 1]).toBeLessThan(SIX[lod.part[v]].cut.long + 0.03);
      expect(lod.weights.subarray(v * 4, v * 4 + 4).reduce((a, b) => a + b)).toBe(255);
    }
  });

  it('are each of a length, a girth, a pace and a manner of its own', () => {
    for (const key of ['long', 'chain'] as const) expect(new Set(SIX.map((l) => l.cut[key])).size, key).toBe(SIX.length);
    for (const key of ['pace', 'curl', 'phase', 'firm'] as const) expect(new Set(SIX.map((l) => l.nature[key])).size, key).toBe(SIX.length);
    limbsOf(limbs).forEach((cut, k) => {
      const { hidden } = SIX[k].nature;
      const across = Math.max(...[1, 2, 3].map((past) => 200 * cut.radius[hidden + past] * neckAt(SIX[k], hidden + past)));
      expect(across, `centimetres across by the root of the ${SIX[k].opening}'s, once it is clear of the cloth`).toBeGreaterThan(6);
      expect(across).toBeLessThan(12);
    });
  });

  it('never leave the cloth they come out of, in any move with any weapon', async () => {
    const { g, player, growth, f, step } = await stage(5);
    const actor = g.ecs.c.actor.get(player)!;
    const read = meter(f, growth);
    read();
    const worst = SIX.map(() => ({ off: 0, slid: 0, offIn: '', slidIn: '' }));
    const out = [3].map((k) => through(f, growth, k));
    let [frames, stood] = [0, 0];
    const where = new Map<string, number>();
    const watch = (what: string): void => {
      frames++;
      if (out.some((o) => o() > 0.004)) {
        stood++;
        const move = what.replace(/ \d+$/, '');
        where.set(move, (where.get(move) ?? 0) + 1);
      }
      read().forEach(({ off, slid }, k) => {
        if (off > worst[k].off) [worst[k].off, worst[k].offIn] = [off, what];
        if (slid > worst[k].slid) [worst[k].slid, worst[k].slidIn] = [slid, what];
      });
    };
    for (const weapon of WEAPON_IDS) {
      g.player.weapon = weapon;
      actor.moves = armedMoves(weapon);
      for (const [move, def] of Object.entries(actor.moves)) {
        if (move === 'death' || (weapon !== WEAPON_IDS[0] && !/^(light|heavy)/.test(move))) continue;
        g.ecs.c.health.get(player)!.hp = g.ecs.c.health.get(player)!.max;
        startMove(actor, move);
        for (let i = 0; i < Math.min(240, def.frames + 14); i++) {
          step();
          watch(`${weapon} ${move} ${i}`);
        }
      }
    }
    for (const [what, input] of Object.entries({ walk: { moveY: 0.45 }, run: { moveY: 1 }, turn: { moveY: -1 }, aside: { moveX: 1 }, stand: {} })) for (let i = 0; i < 70; i++) {
      step(input);
      watch(`${what} ${i}`);
    }
    if (process.env.SHOW) console.log(worst.map((w, k) => `${SIX[k].opening} off ${(100 * w.off).toFixed(2)} (${w.offIn}) slid ${(100 * w.slid).toFixed(2)} (${w.slidIn})`).join('\n'), stood / frames, [...where].map(([move, n]) => `${move} ${n}`).join(', '));
    // two centimetres: but the one at his breast comes out of a coat that stands open a hand's breadth, whose edge his arm swings to and fro, and the one behind out of the slit between two skirts;
    // and the sleeve of the two at his cuff is cloth that swings round his arm as he turns: it goes to and fro about the flesh in it, and lies on it all the same
    for (const [k, w] of worst.entries()) {
      const { opening } = SIX[k];
      const [off, slid] = opening === 'breast' ? [0.04, 0.08] : opening === 'vent' ? [0.03, 0.045] : opening === 'cuffL' ? [0.01, 0.055] : [0.02, 0.03];
      expect(w.off, `${opening} stands off its cloth: ${w.offIn}`).toBeLessThan(off);
      expect(w.slid, `${opening} has gone along its cloth: ${w.slidIn}`).toBeLessThan(slid);
    }
    // (one frame in twenty before the cloth itself kept it back, about one in fifty now: where a stride folds the skirt over on itself it is seen a hand's breadth above the
    // edge, for a frame or three. The one in the vent is not asked: it is seen in the slit)
    expect(stood / frames, 'the flesh under his skirt stands through the flat of it').toBeLessThan(0.03);
  }, 240000);

  it('leave him his walk: his hips go as they went, and no limb is a whip', async () => {
    const hips = async (at: Stage): Promise<{ high: number[]; fast: number[] }> => {
      const { g, player, growth, f, step } = await stage(at);
      place(g, player, 0, 0, 0);
      const [high, fast]: [number[], number[]] = [[], []];
      const p = new THREE.Vector3();
      for (let i = 0; i < 60; i++) step({ moveY: 0.45 });
      let was = growth ? tips(growth) : [];
      const from = f.root.position.clone();
      for (let i = 0; i < 150; i++) {
        step({ moveY: 0.45 });
        f.root.updateMatrixWorld(true);
        high.push(f.body.getWorldPosition(p).y - f.root.position.y);
        if (at < 5) continue;
        const now = tips(growth);
        const gone = f.root.position.clone().sub(from);
        fast.push(...now.map((t, k) => (t.sub(gone).distanceTo(was[k]) * SIM.hz)));
        was = now;
      }
      return { high, fast };
    };
    const [plain, bent] = [await hips(1), await hips(5)];
    expect(Math.min(...bent.high), 'a boot that lags draws him down to it').toBeGreaterThan(Math.min(...plain.high) - 0.02);
    const fast = bent.fast.sort((a, b) => a - b);
    expect(fast[Math.floor(fast.length * 0.5)], 'metres a second, the end of a limb about him: the middle of them').toBeLessThan(2);
    expect(fast[Math.floor(fast.length * 0.95)]).toBeLessThan(5);
  }, 120000);

  it('bend, and never fold: one piece never lies back on the one before it', async () => {
    const { growth, step } = await stage(5);
    const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
    let most = 0;
    for (let i = 0; i < 300; i++) {
      step(i < 60 ? {} : { moveY: i < 180 ? 0.45 : 1 });
      for (let k = 0; k < SIX.length; k++) {
        const { joints, hidden, radius } = growth.lie(k);
        for (let j = hidden + 4; j < radius.length; j++) {
          const at = (n: number, into: THREE.Vector3): THREE.Vector3 => into.set(joints[n * 3 + 3] - joints[n * 3], joints[n * 3 + 4] - joints[n * 3 + 1], joints[n * 3 + 5] - joints[n * 3 + 2]);
          most = Math.max(most, at(j - 1, a).angleTo(at(j, b)));
        }
      }
    }
    expect(most).toBeLessThan(1.1);
  }, 120000);

  it('hide neither his flame nor his weapon hand from either camera', async () => {
    const { growth, f, step } = await stage(5, 260);
    const [cam, ray, p] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const seen = { flame: 0, hand: 0, of: 0 };
    for (let i = 0; i < 240; i++) {
      step(i < 120 ? {} : { moveY: 0.45 });
      f.root.updateMatrixWorld(true);
      for (const [x, y, z] of [[-0.8, 1.63, -3], [-0.6, 2.56, -5.9]]) { // the two cameras of data/cameraModes.ts, behind him
        cam.set(x, y, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), f.root.rotation.y).add(f.root.position);
        seen.of++;
        for (const [what, o] of [['flame', f.flame!], ['hand', f.handR]] as const) {
          o.getWorldPosition(ray).sub(cam);
          const far = ray.length();
          ray.divideScalar(far);
          const hidden = SIX.some((_, k) => {
            const { joints, hidden: first, radius } = growth.lie(k);
            for (let j = first; j < radius.length; j++) {
              p.fromArray(joints, j * 3).sub(cam);
              const along = p.dot(ray);
              if (along < far - 0.03 && p.addScaledVector(ray, -along).length() < radius[j]) return true;
            }
            return false;
          });
          if (hidden) seen[what]++;
        }
      }
    }
    expect(seen.flame / seen.of).toBeLessThan(0.02);
    expect(seen.hand / seen.of).toBeLessThan(0.02);
  }, 120000);

  it('are drawn on him in the flesh and, a stage ahead, only for his shadow, glass and water', async () => {
    const drawn = async (at: Stage, ending?: string): Promise<{ on: number; ahead: number }> => {
      const { g, scene, step } = await stage(at, 30);
      if (ending) {
        g.overworld!.ending = ending as NonNullable<typeof g.overworld>['ending'];
        step();
      }
      const many = { on: 0, ahead: 0 };
      for (const o of scene.children as THREE.Mesh[]) {
        if (!o.name.startsWith('creature:outsideness') || !o.visible) continue;
        const { instanceCount } = o.geometry as THREE.InstancedBufferGeometry;
        many[o.layers.isEnabled(0) ? 'on' : 'ahead'] += instanceCount;
        if (!o.layers.isEnabled(0)) expect(o.layers.isEnabled(GLASS)).toBe(true);
      }
      return many;
    };
    expect(await drawn(0)).toEqual({ on: 0, ahead: 0 });
    expect(await drawn(1)).toEqual({ on: 0, ahead: 0 });
    expect(await drawn(2)).toEqual({ on: 0, ahead: 1 });
    expect(await drawn(3)).toEqual({ on: 1, ahead: 1 });
    expect(await drawn(5)).toEqual({ on: 1, ahead: 0 });
    expect(await drawn(5, 'seal')).toEqual({ on: 0, ahead: 0 });
    expect(await drawn(5, 'silver_key')).toEqual({ on: 0, ahead: 0 });
    expect(await drawn(3, 'herald')).toEqual({ on: 1, ahead: 0 });
  }, 120000);
});
