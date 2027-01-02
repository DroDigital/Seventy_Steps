import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BEAM_GAZES } from '../src/data/beamStyles';
import { BLOW_ECLIPSES, BLOW_STREAMS } from '../src/data/blowAir';
import { ENTITIES } from '../src/data/registry';
import { createBeams } from '../src/render/beams';
import { createBlowAir } from '../src/render/blowAir';
import { createEclipse } from '../src/render/eclipse';
import type { Particles, ParticleSpec } from '../src/render/particles';
import { createPostPass } from '../src/render/postPass';
import { createRealmLook } from '../src/render/realmLook';
import { createSky } from '../src/render/sky';
import { worldUniforms } from '../src/render/worldMaterial';
import { moveDef, startMove } from '../src/systems/actions';
import { toCombatant } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { beamLine } from '../src/systems/strikes';

const horror = (id: string) => {
  const g = createGame({ creature: id });
  const e = [...g.ecs.c.fight.keys(), ...g.ecs.c.brain.keys()][0]!; // (an ally fights nobody by itself: it has only its mind)
  const at = (move: string | null, frame = 0): void => {
    const a = g.ecs.c.actor.get(e)!;
    if (move) startMove(a, move);
    else a.move = null;
    a.frame = frame;
  };
  return { g, e, at };
};

describe('what gathers for a blow (2026-12-22, Phase 16d: data/blowAir.ts)', () => {
  it('is told of moves the horrors have, and one of an ally\'s (2026-12-24, Phase 21c), inside their frames', () => {
    const moves = Object.assign({}, ...ENTITIES.filter((d) => d.bossScript || d.tier === 'ally').map((d) => toCombatant(d).moves)) as ReturnType<typeof toCombatant>['moves'];
    expect(Object.keys(BLOW_STREAMS).sort()).toEqual(['bokrug_doom', 'greatones_cloud', 'nasht_step']);
    for (const [move, s] of Object.entries(BLOW_STREAMS)) {
      expect(moves[move], move).toBeDefined();
      expect(s.frames[0], move).toBeLessThan(s.frames[1]);
      expect(s.frames[1], move).toBeLessThanOrEqual(moves[move]!.frames);
      expect(s.ring[0], move).toBeGreaterThan(s.ring[1]);
      if (s.left) expect(moves[move]!.effect?.kind, `${move} takes its caster away`).toBe('teleport');
    }
    for (const [move, d] of Object.entries(BLOW_ECLIPSES)) {
      expect(moves[move]?.marks, move).toBeDefined(); // (it holds until the last of them has fallen)
      expect(d.from + d.in * 60, `${move}: whole before anything is marked`).toBeLessThanOrEqual(moves[move]!.marks!.frame);
    }
  });

  it('comes in to its caster while the blow winds up and at no other time, and stands where a god went and where it comes', () => {
    for (const [id, move] of [['bokrug', 'bokrug_doom'], ['great_ones', 'greatones_cloud'], ['nasht_kaman_thah', 'nasht_step']] as const) {
      const { g, e, at } = horror(id);
      const laid: ParticleSpec[] = [];
      const air = createBlowAir(g, { spawn: (p: ParticleSpec) => void laid.push(p), update: () => {} } as Particles);
      const s = BLOW_STREAMS[move]!;
      const p = g.ecs.c.transform.get(e)!.pos;
      g.ecs.c.transform.get(g.player.id)!.pos = { x: p.x + 6, y: p.y, z: p.z };
      for (const [m, frame] of [[null, 0], [move, 0], [move, s.frames[1]]] as const) {
        at(m, frame);
        for (let i = 0; i < 20; i++) air.update();
        expect(laid, `${m} ${frame}`).toEqual([]);
      }
      const most = s.per * (s.frames[1] - s.frames[0]);
      const wind = (drawn: number): number => { // the whole of it, a picture drawn every so many frames of the move
        laid.length = 0;
        for (let f = s.frames[0]; f <= s.frames[1]; f += drawn) {
          at(move, f);
          air.update();
        }
        return laid.length;
      };
      const [quick, slow] = [wind(1), wind(3)];
      for (const n of [quick, slow]) {
        expect(n, move).toBeGreaterThan(most * 0.25);
        expect(n, move).toBeLessThan(most * 1.05);
      }
      const once = laid.length;
      for (let i = 0; i < 40; i++) air.update();
      expect(laid.length, 'a screen drawn oftener than the fight is stepped lays no more of it').toBe(once);
      for (const q of laid) {
        const from = Math.hypot(q.x - p.x, q.z - p.z);
        const to = Math.hypot(q.x + q.vx! * q.life - p.x, q.z + q.vz! * q.life - p.z);
        expect(from).toBeLessThanOrEqual(s.ring[0] + 1e-6);
        expect(to, 'it comes nearer').toBeLessThan(from);
        expect(to).toBeLessThanOrEqual(s.ring[1] + 1e-6);
      }
      laid.length = 0;
      const to = { x: p.x + 5, y: p.y, z: p.z };
      g.events.emit('Teleported', { entity: e, from: { ...p }, to });
      expect(laid.length, move).toBe(2 * (s.left ?? 0));
      if (s.left) expect(laid.filter((q) => Math.hypot(q.x - to.x, q.z - to.z) < 1.5).length).toBe(s.left);
      g.ecs.c.dead.set(e, {} as never);
      laid.length = 0;
      for (let i = 0; i < 20; i++) air.update();
      expect(laid, 'nothing comes in to the dead').toEqual([]);
    }
  });
});

describe('a beam that is a look (data/beamStyles.ts BEAM_GAZES)', () => {
  it('comes down out of the Great One\'s eyes on to the line it sweeps, which is lit from where the nearest of it falls', () => {
    const { g, e, at } = horror('great_ones');
    at('greatones_glance', 70);
    const sweep = moveDef(g.ecs.c.actor.get(e)!)!.sweep!;
    const p = g.ecs.c.transform.get(e)!.pos;
    const eyes = { x: p.x + 0.1, y: p.y + 3.9, z: p.z + 0.3 };
    for (const known of [eyes, undefined]) { // drawn as its model, and as its picture
      const scene = new THREE.Scene();
      const beams = createBeams(scene, g, undefined, () => known);
      const camera = new THREE.PerspectiveCamera();
      camera.position.set(p.x + 5, p.y + 3, p.z + 14);
      camera.updateMatrixWorld();
      beams.update(0, 1, camera);
      const geo = (scene.children[0] as THREE.Mesh).geometry;
      const at3 = geo.getAttribute('position').array as Float32Array;
      const mean = (k: number): number[] => [0, 1, 2].map((i) => (at3[k * 3 + i]! + at3[(k + 1) * 3 + i]!) / 2);
      const line = beamLine(g, e, sweep, 70, 0);
      const length = Math.hypot(line.to.x - line.from.x, line.to.z - line.from.z);
      const lands = BEAM_GAZES.great_ones!.filter((far, i) => i === 0 || far < length);
      expect(geo.drawRange.count / 6).toBe(lands.length + 2); // its rays, and the line's aura and beam
      for (const [k, far] of lands.entries()) {
        const [a, b] = [mean(k * 4), mean(k * 4 + 2)];
        if (known) for (const [i, v] of [known.x, known.y, known.z].entries()) expect(a[i]).toBeCloseTo(v, 4);
        else expect(a[1] - p.y).toBeGreaterThan(3.5);
        expect(Math.hypot(b[0]! - line.from.x, b[2]! - line.from.z)).toBeCloseTo(Math.min(far, length), 3);
        expect(b[1]).toBeCloseTo(line.from.y, 4);
      }
      const starts = mean(lands.length * 4);
      expect(Math.hypot(starts[0]! - line.from.x, starts[2]! - line.from.z)).toBeCloseTo(Math.min(lands[0]!, length), 3);
    }
  });
});

describe('the eclipse a blow calls down (data/blowAir.ts BLOW_ECLIPSES)', () => {
  it('takes the moon, her light and the sky\'s colours before the stars fall, holds until the last has, and gives them back', () => {
    const { g, e, at } = horror('great_ones');
    const post = createPostPass(new THREE.Texture());
    const sky = createSky(createRealmLook(post));
    const u = (sky.mesh.material as THREE.ShaderMaterial).uniforms;
    const eclipse = createEclipse(g, sky.mesh, post);
    const dark = BLOW_ECLIPSES.greatones_stars!;
    let t = 0;
    const lit = (): { light: number; ambient: number; moon: number; sky: number } => { // a frame, from lights set anew
      worldUniforms.uLightColor.value.set(1, 1, 1);
      worldUniforms.uAmbient.value.set(1, 1, 1);
      for (const c of [u.uMoonColor, u.uHorizon, u.uZenith, u.uFogColor]) (c.value as THREE.Vector3).set(1, 1, 1);
      for (const c of [u.uSkyMid, u.uSide]) (c!.value as THREE.Vector4).set(1, 1, 1, 0.3);
      eclipse.update((t += 1 / 60));
      return { light: worldUniforms.uLightColor.value.x, ambient: worldUniforms.uAmbient.value.x, moon: (u.uMoonColor.value as THREE.Vector3).x, sky: (u.uZenith.value as THREE.Vector3).x };
    };
    const whole = { light: 1, ambient: 1, moon: 1, sky: 1 };
    at('greatones_glance', 60);
    expect(lit()).toEqual(whole);
    at('greatones_stars', dark.from);
    expect(lit()).toEqual(whole);
    at('greatones_stars', dark.from + Math.round(dark.in * 30));
    const half = lit();
    expect(half.light).toBeLessThan(0.7);
    expect(half.light).toBeGreaterThan(1 - dark.light);
    at('greatones_stars', 44);
    const deep = lit();
    for (const c of [u.uSkyMid, u.uSide]) expect((c!.value as THREE.Vector4).toArray(), 'the middle of the sky sinks with its two ends, and lies no lower for it').toEqual([deep.sky, deep.sky, deep.sky, 0.3]);
    expect(deep.light).toBeCloseTo(1 - dark.light, 6);
    expect(deep.ambient).toBeCloseTo(1 - dark.ambient, 6);
    expect(deep.moon).toBeCloseTo(1 - dark.moon, 6);
    expect(deep.sky).toBeCloseTo(1 - dark.sky, 6);
    const star = g.ecs.spawn();
    g.ecs.c.mark.set(star, { owner: e, faction: 'enemy', radius: 1, delay: 40, total: 48, damage: 1, poise: 0, look: 'star' });
    at(null);
    for (let i = 0; i < 120; i++) expect(lit().light).toBeCloseTo(1 - dark.light, 6); // its blow is over, and a star still to fall
    g.ecs.c.mark.delete(star);
    let was = lit().light;
    for (let i = 0; i < dark.out * 60 + 5; i++) {
      const now = lit().light;
      expect(now).toBeGreaterThanOrEqual(was - 1e-9);
      was = now;
    }
    expect(lit()).toEqual(whole);
  });
});
