/** How what grows in the strange lands moves (2027-01-02; data/plantWays.ts; render/planting/ways.ts; shaders/ways.ts). */
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PLANT_WAYS, WAY, type PlantWay } from '../src/data/plantWays';
import { PLANTINGS, type Planting } from '../src/data/plantings';
import { COURT_CLOCK, COURT_TEMPO } from '../src/render/courtTime';
import { plantDepth, plantMaterial } from '../src/render/planting/material';
import { moveWays, standStill, stepOf, wayPose, wayUniforms } from '../src/render/planting/ways';
import { worldUniforms } from '../src/render/worldMaterial';

const all = PLANTINGS as Record<string, Planting>;
const named = (way: PlantWay): string => `test_${way}`;

describe('the ways of the strange growth', () => {
  beforeAll(() => {
    for (const way of Object.keys(PLANT_WAYS) as PlantWay[]) all[named(way)] = { region: named(way), way } as unknown as Planting;
  });
  afterAll(() => {
    for (const way of Object.keys(PLANT_WAYS) as PlantWay[]) delete all[named(way)];
  });

  it('a realm that names none keeps the common wind whole', () => {
    expect(wayUniforms('dreamlands').uWay.value.toArray()).toEqual([0, 1, 0, 1]);
    for (const [id, p] of Object.entries(PLANTINGS)) if (p?.way) expect(PLANT_WAYS[p.way], id).toBeGreaterThan(0);
  });

  it('what is seen and the shadow it throws are moved by the same hand', () => {
    const eye = plantMaterial('hub', 0), moon = plantDepth('hub', 0);
    for (const m of [eye, moon]) {
      expect(m.vertexShader).toContain('vec3 wayMove(');
      expect(m.vertexShader).toContain('#define WIND_TIME');
      expect(m.vertexShader.indexOf('#define WIND_TIME')).toBeLessThan(m.vertexShader.indexOf('vec3 windMove('));
      for (const u of ['uWay', 'uWayAt', 'uWayWho']) expect(m.uniforms[u], u).toBeDefined();
    }
  });

  it('two places go after the one who walks, one later than the other, and at once where he has come through a gate', () => {
    const who = wayUniforms(named('turning')).uWayWho.value;
    moveWays(1 / 60, 500, 500);
    expect(who.toArray()).toEqual([500, 500, 500, 500]);
    for (let i = 0; i < 30; i++) moveWays(1 / 60, 504, 500);
    expect(who.x).toBeGreaterThan(who.z);
    expect(who.z).toBeGreaterThan(500);
    expect(who.x).toBeLessThan(504);
  });

  it('what turns faces him and bows when he is near; what is a stone does not', () => {
    moveWays(1 / 60, 1000, 1000);
    const far = { ...wayPose(named('turning'), 1000, 960, 2, 0.3, true)! };
    expect(Math.abs(far.yaw)).toBeLessThanOrEqual(WAY.turning.miss + 1e-9); // (he stands to the north of it, which is yaw 0)
    expect(far.lean).toBeCloseTo(0, 6);
    expect(wayPose(named('turning'), 1000, 997.5, 2, 0.3, true)!.lean).toBeGreaterThan(0.1);
    expect(wayPose(named('turning'), 1000, 997.5, 2, 0.3, false)).toBeNull();
  });

  it('the dance keeps the time of the court while that is seen, and goes on by itself when it is not', () => {
    COURT_CLOCK.told = false;
    const from = COURT_CLOCK.swing;
    for (let i = 0; i < 60; i++) moveWays(1 / 60, 0, 0);
    expect(COURT_CLOCK.swing - from).toBeCloseTo(COURT_TEMPO[0]!, 5);
    const then = COURT_CLOCK.swing;
    COURT_CLOCK.told = true; // (the court has moved it on this frame)
    moveWays(1 / 60, 0, 0);
    expect(COURT_CLOCK.swing).toBe(then);
  });

  it('a step of the dance is gathered, taken and let go, and never jerks', () => {
    const at = Array.from({ length: 101 }, (_, i) => stepOf(i / 100));
    expect(Math.max(...at)).toBeGreaterThan(0.85);
    expect(Math.max(...at)).toBeLessThan(1.1);
    expect(Math.min(...at)).toBeLessThan(-0.05); // (it leans back before it)
    expect(at[0]).toBeCloseTo(at[100]!, 5); // (one beat runs into the next)
    const beat = 1 / (COURT_TEMPO[0]! * 2);
    const lean = 0.25 * Math.hypot(WAY.danced.out, WAY.danced.side); // (the tip of a tall plant, metres)
    for (let i = 1; i <= 100; i++) expect(Math.abs(at[i]! - at[i - 1]!) * lean * 100 / beat).toBeLessThan(4); // metres a second
  });

  it('a land that stands still never changes while it is looked at, and has changed when one looks again', () => {
    const region = named('stilled');
    const material = new THREE.ShaderMaterial({ uniforms: wayUniforms(region) });
    const [seen, shade] = [new THREE.Mesh(), new THREE.Mesh()];
    standStill(seen, region, 64, 96, true);
    standStill(shade, region, 64, 96, false);
    const draw = (mesh: THREE.Mesh, at: number): number[] => {
      worldUniforms.uTime.value = at;
      mesh.onBeforeRender(null as never, null as never, null as never, null as never, material, null as never);
      return (material.uniforms.uWay!.value as THREE.Vector4).toArray();
    };
    const first = draw(seen, 10);
    for (let t = 10; t < 20; t += 0.25) expect(draw(seen, t)).toEqual(first);
    for (let t = 20; t < 23; t += 0.25) expect(draw(shade, t)).toEqual(first); // (its shadow is drawn behind one's back, and does not keep it)
    const again = draw(seen, 23);
    expect(again[2]).not.toBe(first[2]);
    expect(Math.sign(again[3]!)).toBe(-Math.sign(first[3]!));
    expect(draw(shade, 23.1)).toEqual(again);
  });
});
