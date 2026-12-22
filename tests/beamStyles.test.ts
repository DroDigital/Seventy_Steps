import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BEAM_FALLS, BEAM_PATTERNS, BEAM_STYLES } from '../src/data/beamStyles';
import { baseOf } from '../src/data/bossMoves';
import { ENTITIES } from '../src/data/registry';
import { SHOTS } from '../src/data/shotForms';
import { beamLook, LIGHT_FLOOR, lookOf } from '../src/render/attackLook';
import { createBeams } from '../src/render/beams';
import { luma, rgbToHsv, type Rgb } from '../src/render/palette';
import { moveDef, startMove } from '../src/systems/actions';
import { createGame } from '../src/systems/game';

const BEAMS = ['beam', 'sweep_beam'];

describe('beam styles', () => {
  it('gives every creature that fires a beam a pattern of its own, and uses most of the patterns', () => {
    const casters = ENTITIES.filter((e) => {
      const all = new Set<string>(e.behavior.attacks.map(baseOf));
      for (const script of [e.bossScript, e.eldritchVariant?.bossScript]) for (const p of script?.phases ?? []) for (const a of p.attacks) all.add(baseOf(a.id)); // a horror's own beam is built on the library's (2026-11-24), and may be its second body's alone (the High Priest's lamp, 2026-12-22)
      return BEAMS.some((b) => all.has(b));
    });
    expect(casters.length).toBeGreaterThan(15);
    expect(casters.filter((e) => !BEAM_STYLES[e.id]).map((e) => e.id)).toEqual([]);
    const used = new Set(casters.map((e) => BEAM_STYLES[e.id]));
    expect(used.size).toBeGreaterThanOrEqual(7);
    for (const p of Object.values(BEAM_STYLES)) expect(BEAM_PATTERNS).toContain(p);
    for (const id of [...Object.keys(BEAM_STYLES), ...Object.keys(BEAM_FALLS)]) expect(ENTITIES.some((e) => e.id === id), id).toBe(true);
  });
});

describe('a beam in the light of its own blow (2026-12-22, Phase 16c)', () => {
  const hue = (c: Rgb): number => rgbToHsv(c)[0] * 360;
  const horror = (id: string) => {
    const g = createGame({ creature: id });
    return { g, e: [...g.ecs.c.fight.keys()][0]! };
  };

  it('is Hypnos\'s red-gold shaft and the flame of the High Priest\'s lamp, as bright as any light, and no other blow of theirs changes', () => {
    for (const [id, moves, from, to] of [['hypnos', ['hypnos_ray', 'hypnos_ray_2', 'hypnos_circle'], 10, 30], ['high_priest', ['priest_lamp', 'priest_lamp_2', 'priest_sweep'], 28, 45]] as const) {
      const { g, e } = horror(id);
      expect(Object.keys(SHOTS[id].hues!).sort(), id).toEqual([...moves].sort());
      for (const move of moves) {
        const look = beamLook(g, e, move);
        expect(hue(look.line), move).toBeGreaterThan(from);
        expect(hue(look.line), move).toBeLessThan(to);
        expect(luma(look.line), move).toBeGreaterThanOrEqual(LIGHT_FLOOR - 1e-6);
        expect(look.accent, move).toEqual(look.line);
        expect(look.motif, move).toBe(lookOf(id).motif);
      }
      expect(beamLook(g, e, 'no_such_blow')).toBe(lookOf(id));
      expect(beamLook(g, e, null)).toBe(lookOf(id));
    }
  });

  it('falls on Hypnos\'s own head before he looses it and all through its sweep, from the northeast, and on nobody else', () => {
    const ribbons = (id: string, move: string, frame: number, head?: { x: number; y: number; z: number }): { n: number; at: number[]; leaves: number[] } => {
      const { g, e } = horror(id);
      const scene = new THREE.Scene();
      const beams = createBeams(scene, g, head && (() => head));
      const camera = new THREE.PerspectiveCamera();
      camera.position.set(0, 5, 20);
      camera.updateMatrixWorld();
      const a = g.ecs.c.actor.get(e)!;
      startMove(a, move);
      a.frame = frame;
      beams.update(0, 1, camera);
      const geo = (scene.children[0] as THREE.Mesh).geometry;
      const p = geo.getAttribute('position').array as Float32Array;
      const mean = (k: number): number[] => [0, 1, 2].map((i) => (p[k * 3 + i] + p[(k + 1) * 3 + i]) / 2);
      return { n: geo.drawRange.count / 6, at: [...mean(0), ...mean(2)], leaves: mean(4) };
    };
    const head = { x: 1, y: 1.8, z: -2 };
    for (const move of ['hypnos_ray', 'hypnos_ray_2', 'hypnos_circle']) {
      const { n, at } = ribbons('hypnos', move, 24, head);
      expect(n, move).toBe(1); // the shaft alone, with no aura
      for (const [i, v] of [head.x, head.y, head.z].entries()) expect(at[3 + i], move).toBeCloseTo(v, 4);
      expect(at[0] - at[3], move).toBeGreaterThan(3); // east is +x
      expect(at[2] - at[5], move).toBeGreaterThan(3); // north is +z
      expect(at[1] - at[4], move).toBeGreaterThan(3);
    }
    expect(ribbons('hypnos', 'hypnos_ray', 2).n).toBe(0); // not from the first frame
    const circle = ribbons('hypnos', 'hypnos_circle', 70, head);
    expect(circle.n).toBe(1 + 5); // the shaft on him, and the shaft from his brow, which opens from the brow's width
    expect(Math.hypot(circle.leaves[0] - head.x, circle.leaves[2] - head.z)).toBeLessThan(0.2); // (the blow's own line runs from his axis, a metre up)
    expect(head.y - circle.leaves[1]).toBeCloseTo(0.1, 4);
    expect(ribbons('hypnos', 'hypnos_eyes', 24).n).toBe(0);
    const { g, e } = horror('joseph_curwen');
    const act = g.ecs.c.actor.get(e)!;
    const beam = Object.keys(act.moves).find((move) => {
      startMove(act, move);
      return !!moveDef(act)?.sweep || !!moveDef(act)?.shot;
    })!;
    expect(beam).toBeTruthy();
    expect(ribbons('joseph_curwen', beam, 10).n, beam).toBe(0);
  });
});
