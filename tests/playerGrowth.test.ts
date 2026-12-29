/**
 * What comes out of the investigator's clothes stays in them (docs/OUTSIDENESS.md 7.1; render/playerGrowth.ts). The real game is stepped through
 * every blow of every weapon, every other move he has, and his walks and turns, and in each frame the flesh of a limb where it leaves the cloth
 * is held against the points of the cloth itself, as his skin's vertex stage has them.
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { SIM } from '../src/data/tuning';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import { emptyInput, type InputFrame } from '../src/core/input';
import { createActorViews } from '../src/render/actorViews';
import { bonesNow } from '../src/render/figureBones';
import { loadFigureModels } from '../src/render/figureModels';
import type { FigureSkin } from '../src/render/figureSkin';
import { skinPoint, type V3 } from '../src/render/figureSkinMath';
import type { Figure } from '../src/render/figures';
import { cutLimbs, LIMB_JOINTS } from '../src/render/growthLimbs';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { GROWN, growthOf, type Growth } from '../src/render/playerGrowth';
import { startMove } from '../src/systems/actions';
import { stepGame } from '../src/systems/game';
import { place, scriptedGame } from './helpers';

let donor: CreatureModel;
beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
  try {
    await loadFigureModels(['investigator']);
  } finally {
    vi.unstubAllGlobals();
  }
  donor = parseModel(Uint8Array.from(readFileSync('public/creatures/models/wilbur_whateley.s7m')).buffer);
});

/** The points of the cloth about each opening: its edge, near where the limb leaves it. */
const EDGES: Readonly<Record<(typeof GROWN)[number]['opening'], (p: V3, bone: string) => boolean>> = {
  cuffL: (p, bone) => bone === 'forearmL' && p[2] > 0.03 && (p[0] - 0.381) * 0.669 - (p[1] - 1.262) * 0.743 > 0.262,
  hemL: (p, bone) => bone.startsWith('coatL') && p[1] < 0.47,
  collarL: (p, bone) => (bone === 'chest' || bone === 'clavL') && p[1] > 1.63 && p[0] > 0,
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
  const edges = GROWN.map(({ opening }) => {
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
    return GROWN.map(({ neck }, k) => {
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

function stage() {
  const { g, player } = scriptedGame();
  for (const id of g.ecs.c.model.keys()) if (id !== player) g.ecs.c.model.delete(id);
  place(g, player, 0, 0, 0);
  const scene = new THREE.Scene();
  const views = createActorViews(scene, g);
  let time = 0;
  const growth = growthOf(new THREE.Scene(), donor);
  let f: Figure | undefined;
  const step = (input: Partial<InputFrame> = {}): void => {
    stepGame(g, { ...emptyInput(), ...input });
    views.update(1, (time += 1 / SIM.hz));
    if (!f) {
      const { skin } = scene.getObjectByName('skin') as THREE.Mesh & { skin: FigureSkin };
      f = { ...Object.fromEntries(skin.names.map((n, i) => [n, skin.bones[i]])), root: skin.root, skin } as unknown as Figure;
    }
    growth.follow(f, { haste: 0, tense: 0 }, 1 / SIM.hz);
  };
  step();
  return { g, player, growth, f: f!, step };
}

describe('the limbs that come out of him', () => {
  it('are his donor’s own flesh: no point of the page is lost or moved, and none is drawn outside itself', () => {
    const { model, limbs } = cutLimbs(donor, GROWN.map((l) => l.cut));
    expect(model.pages).toBe(donor.pages);
    expect(limbs.map((l) => l.joints)).toEqual(GROWN.map(() => LIMB_JOINTS));
    const lod = model.lods[0];
    const uvs = new Set(Array.from({ length: donor.lods[1].verts }, (_, v) => `${donor.lods[1].uv[v * 2]},${donor.lods[1].uv[v * 2 + 1]}`));
    const own = model.lods[1];
    for (let v = 0; v < own.verts; v++) expect(uvs.has(`${own.uv[v * 2]},${own.uv[v * 2 + 1]}`)).toBe(true);
    for (let v = 0; v < lod.verts; v++) {
      const [k, y] = [lod.part[v], lod.pos[v * 3 + 1]];
      expect(y).toBeLessThan(0.001);
      expect(-y).toBeLessThan(GROWN[k].cut.long + 0.02);
      expect(lod.weights.subarray(v * 4, v * 4 + 4).reduce((a, b) => a + b)).toBe(255);
    }
  });

  it('never leave the cloth they come out of, in any move with any weapon', () => {
    const { g, player, growth, f, step } = stage();
    const actor = g.ecs.c.actor.get(player)!;
    for (let i = 0; i < 40; i++) step();
    const read = meter(f, growth);
    read();
    const worst = GROWN.map(() => ({ off: 0, slid: 0, offIn: '', slidIn: '' }));
    const watch = (what: string): void => read().forEach(({ off, slid }, k) => {
      if (off > worst[k].off) [worst[k].off, worst[k].offIn] = [off, what];
      if (slid > worst[k].slid) [worst[k].slid, worst[k].slidIn] = [slid, what];
    });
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
    for (const [k, w] of worst.entries()) {
      expect(w.off, `${GROWN[k].opening} stands off its cloth: ${w.offIn}`).toBeLessThan(0.02);
      expect(w.slid, `${GROWN[k].opening} has gone along its cloth: ${w.slidIn}`).toBeLessThan(0.025);
    }
  }, 240000);
});
