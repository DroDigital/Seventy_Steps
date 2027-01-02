/**
 * The lamps' shadows (round 35; all round each of the nearest eight since 2026-12-27: render/lampShadows.ts): which lamps throw any, which of the six ways
 * about each are drawn and when, and that what a flame burns within does not shut it in. How they fall is looked at in groundedWebGL.test.ts.
 */
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { V3 } from '../src/core/geom';
import { BURNS_THROUGH, LAMP_SHADOWS } from '../src/data/fxTuning';
import { getRegion, REGIONS } from '../src/data/regions';
import { createCasterMotion, type SortedCasters } from '../src/render/casterMotion';
import { LANTERN_CASTER, SOLID, solidAhead } from '../src/render/casterScene';
import { before, createLampShadows, FACES, fallsIn, type Caster } from '../src/render/lampShadows';
import { loadModels } from '../src/render/modelKit';
import { propJob } from '../src/render/propMeshes';
import { castSilhouettes } from '../src/render/silhouetteCasters';
import { createWorldLights, type LightSpot } from '../src/render/worldLights';
import { worldUniforms } from '../src/render/worldMaterial';
import { worldLayout } from '../src/world/placements';
import type { Prop } from '../src/world/props';

const lamp = (slot: number, x: number): Caster => ({ slot, x, y: 2, z: 0, key: `lamp${x}` });

/** An eye at `from` that looks at `to`. */
function eye(from: V3, to: V3): THREE.PerspectiveCamera {
  const c = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 200);
  c.position.set(from.x, from.y, from.z);
  c.lookAt(to.x, to.y, to.z);
  c.updateMatrixWorld(true);
  return c;
}
interface Drawn { way: THREE.Vector3; from: THREE.Vector3; pane: string; by: THREE.Material | null; own: number }
/** `scene` as things that all stand. */
const stood = (scene = new THREE.Scene()): SortedCasters => ({ still: scene, moving: new THREE.Scene(), balls: [], left: [] });
/**
 * A renderer that tells what faces were drawn: which way each looked, from where, and into what part of the atlas. `drawn`: of what stands, into the maps
 * that are kept; `over`: of what moves, into those that are read; `laid`: the panes copied from the one to the other. In the order they were done.
 */
function fake(): { renderer: THREE.WebGLRenderer; drawn: Drawn[]; over: Drawn[]; laid: string[]; cleared: string[]; order: string[] } {
  const [drawn, over, laid, cleared, order]: [Drawn[], Drawn[], string[], string[], string[]] = [[], [], [], [], []];
  let bound: THREE.WebGLRenderTarget | null = null;
  const pane = (): string => bound!.viewport.toArray().join(' ');
  const renderer = {
    autoClear: true,
    getRenderTarget: () => null,
    setRenderTarget: (t: THREE.WebGLRenderTarget | null) => void (bound = t),
    clear: () => cleared.push(pane()),
    render: (scene: THREE.Scene, lens: THREE.PerspectiveCamera) => {
      if (scene === castSilhouettes.scene) return;
      const copy = scene.getObjectByName('lamp-panes') as THREE.Mesh<THREE.InstancedBufferGeometry> | undefined;
      if (copy) {
        const at = copy.geometry.getAttribute('aPane');
        for (let i = 0; i < copy.geometry.instanceCount; i++) laid.push(`${at.getX(i) * LAMP_SHADOWS.size} ${at.getY(i) * LAMP_SHADOWS.size} ${LAMP_SHADOWS.size} ${LAMP_SHADOWS.size}`);
        order.push('laid');
        return;
      }
      const moves = scene.name === 'moving-casters';
      order.push(moves ? 'over' : 'drawn');
      expect(renderer.autoClear, 'what moves is drawn over what stands').toBe(!moves);
      (moves ? over : drawn).push({ way: lens.getWorldDirection(new THREE.Vector3()).round(), from: lens.position.clone(), pane: pane(), by: scene.overrideMaterial, own: SOLID.uniforms.uOwn!.value as number });
    },
  } as unknown as THREE.WebGLRenderer;
  return { renderer, drawn, over, laid, cleared, order };
}
const ways = (drawn: readonly Drawn[]): string[] => [...new Set(drawn.map((d) => d.way.toArray().map((v) => v + 0).join(' ')))].sort();

describe('the lamps cast shadows (round 35)', () => {
  it('sways with its flame, light and shadow together, and is the same lamp all the while (2026-12-22)', () => {
    const lights = createWorldLights();
    lights.add(1, [{ x: 2, y: 2, z: 0, kind: 'torch' }, { x: 0, y: 3, z: 4, kind: 'lamp' }]);
    const at: { torch: THREE.Vector3; lamp: THREE.Vector3; keys: string }[] = [];
    for (let t = 0; t < 8; t += 0.1) {
      lights.update(new THREE.Vector3(), t, null);
      const of = (x: number): THREE.Vector3 => {
        const c = lights.casters.find((o) => Math.round(o.x) === x)!;
        const l = worldUniforms.uLamps.value[c.slot];
        expect([l.x, l.y, l.z]).toEqual([c.x, c.y, c.z]); // the light and the map it is drawn from stand in one place
        return new THREE.Vector3(c.x, c.y, c.z);
      };
      at.push({ torch: of(2), lamp: of(0), keys: lights.casters.map((c) => c.key).sort().join(' ') });
    }
    expect(new Set(at.map((a) => a.keys)).size).toBe(1);
    const farthest = (of: (a: (typeof at)[0]) => THREE.Vector3, home: THREE.Vector3): number => Math.max(...at.map((a) => of(a).distanceTo(home)));
    expect(farthest((a) => a.torch, new THREE.Vector3(2, 2, 0))).toBeGreaterThan(0.012);
    expect(farthest((a) => a.torch, new THREE.Vector3(2, 2, 0))).toBeLessThan(0.05);
    expect(farthest((a) => a.lamp, new THREE.Vector3(0, 3, 4))).toBe(0); // a wick behind glass stands still
  });

  it('lets oriented windows share the maps with lamps, fires and torches', () => {
    const lights = createWorldLights();
    lights.add(1, [
      { x: 2, y: 2, z: 0, kind: 'window', glass: { x: 1.48, y: 2, z: 0 } },
      { x: -3, y: 2, z: 1, kind: 'window', glass: { x: -2.48, y: 2, z: 1 } },
      { x: 1, y: 2, z: 3, kind: 'window' }, // legacy light without a pane direction
      { x: 4, y: 2, z: 0, kind: 'window', glass: { x: 4, y: 2, z: 0 } }, // degenerate direction
      { x: 0, y: 3, z: 0, kind: 'lamp' },
      { x: 6, y: 2, z: 0, kind: 'torch' },
      { x: 8, y: 2, z: 0, kind: 'fire' },
      { x: 1, y: 2, z: 2, kind: 'sigil' },
      { x: -5, y: 2, z: 0, kind: 'window', glass: { x: -5.52, y: 2, z: 0 }, pane: 0.2 }, // this seed is put out at t = 0
    ]);
    lights.update(new THREE.Vector3(), 0, null);
    expect(lights.casters).toHaveLength(5);
    const windows = lights.casters.filter((c) => c.aim);
    expect(windows.map((c) => c.aim)).toEqual([{ x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }]);
    expect(lights.casters.filter((c) => !c.aim).map((c) => Math.round(c.x))).toEqual([0, 6, 8]); // (a flame sways a hair about its place)
    const shadows = createLampShadows();
    shadows.enabled = true;
    shadows.update(lights.casters, 0.1);
    expect(worldUniforms.uLampSlot.value.filter((slot: number) => slot >= 0)).toHaveLength(Math.min(5, LAMP_SHADOWS.count));
  });

  it('throws them all round it: every way the eye sees any of the ground lit through is drawn at once, and the rest one by one', () => {
    const shadows = createLampShadows();
    shadows.enabled = true;
    const { renderer, drawn, cleared } = fake();
    const scene = new THREE.Scene();
    shadows.update([lamp(0, 0)], 0.1);
    shadows.render(renderer, stood(scene), eye({ x: 0, y: 2, z: 5 }, { x: 0, y: 2, z: 0 }));
    expect(cleared).toHaveLength(1); // (what another lamp left there is not this one's)
    expect(ways(drawn).length).toBeGreaterThanOrEqual(5); // it stands before the eye: all but, it may be, one
    expect(new Set(drawn.map((d) => d.pane)).size).toBe(drawn.length); // each into a place of its own
    expect(drawn.every((d) => d.by === SOLID && d.from.equals(new THREE.Vector3(0, 2, 0)))).toBe(true);
    expect(scene.overrideMaterial).toBeNull();
    drawn.length = 0;
    const away = eye({ x: 0, y: 2, z: 5 }, { x: 0, y: 2, z: 30 }); // it is behind the eye now, and lights the ground before it by the one side
    for (let i = 0; i < 40; i++) shadows.render(renderer, stood(scene), away);
    const each = new Map<string, number>();
    for (const d of drawn) each.set(d.way.toArray().join(' '), (each.get(d.way.toArray().join(' ')) ?? 0) + 1);
    expect(each.get('0 0 1')).toBe(40 / LAMP_SHADOWS.every[0]!);
    expect(each.get('0 0 -1') ?? 0).toBeLessThan(each.get('0 0 1')! / 2); // (now and then: a mirror may show it)
    expect(each.get('0 0 -1') ?? 0).toBeGreaterThan(0);
    expect(cleared).toHaveLength(1);
  });

  it('has who moves where they are in every frame, over what stands (2026-12-30)', () => {
    const shadows = createLampShadows();
    shadows.enabled = true;
    const { renderer, drawn, over, laid, order } = fake();
    const scene = new THREE.Scene();
    const cast = (x: number, z: number): THREE.Mesh => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4));
      m.position.set(x, 1, z);
      m.layers.enable(LANTERN_CASTER);
      scene.add(m);
      return m;
    };
    cast(-3, 0); // a post
    const walker = cast(3, 0);
    const apart = createCasterMotion();
    const at = eye({ x: 0, y: 2, z: 9 }, { x: 0, y: 2, z: 0 });
    const step = (x: number): SortedCasters => {
      for (const list of [drawn, over, laid, order]) list.length = 0;
      walker.position.x = x;
      scene.updateMatrixWorld();
      const sorted = apart(scene);
      shadows.update([lamp(0, 0)], 1 / 60);
      shadows.render(renderer, sorted, at);
      return sorted;
    };
    step(3);
    expect(over).toHaveLength(0); // nobody has stirred: all of it is kept
    expect(new Set(laid).size).toBe(6);
    const first = step(3.1);
    expect(first.still.children).toHaveLength(1);
    expect(first.moving.children).toEqual([walker]);
    expect(ways(drawn), 'it is taken out of what is kept at once').toContain('1 0 0');
    for (let i = 0; i < 12; i++) {
      step(3.2 + i * 0.1);
      expect(ways(over), `frame ${i}`).toEqual(['1 0 0']); // where it is, and nowhere else
      expect(laid).toContain(over[0]!.pane); // over what stands there, and not over where it was
      expect(order.indexOf('laid')).toBeLessThan(order.indexOf('over'));
      expect(over[0]!.by).toBe(SOLID);
    }
    step(-200); // it is gone
    expect(over).toHaveLength(0);
    expect(laid.length, 'and nothing of it is left where it was').toBeGreaterThan(0);
    for (let i = 0; i < 200; i++) step(-200);
    step(-200);
    expect(over).toHaveLength(0);
  });

  it('lays what moves from where the flame stood when what stands was drawn', () => {
    const shadows = createLampShadows();
    shadows.enabled = true;
    const { renderer, over } = fake();
    const at = eye({ x: 0, y: 2, z: 9 }, { x: 0, y: 2, z: 0 });
    const sorted: SortedCasters = { ...stood(), moving: Object.assign(new THREE.Scene(), { name: 'moving-casters' }), balls: [{ x: 3, y: 2, z: 0, r: 0.5 }] };
    for (let i = 0; i < 9; i++) {
      over.length = 0;
      shadows.update([{ ...lamp(0, 0), x: i * 0.01 }], 1 / 60);
      shadows.render(renderer, sorted, at);
      const told = (worldUniforms.uLSAt.value as THREE.Vector4[])[0]!;
      expect(over.length).toBeGreaterThan(0);
      for (const d of over) expect([d.from.x, d.from.y, d.from.z]).toEqual([told.x, told.y, told.z]); // (one place for the whole of the map, or the two would lie apart)
    }
  });

  it('tells whether a ball is before a face', () => {
    const [east] = FACES;
    const from = { x: 0, y: 2, z: 0 };
    const at = (x: number, z: number, r = 0.5): boolean => before(east!, from, 14, { x, y: 2, z, r });
    expect(at(3, 0)).toBe(true);
    expect(at(-3, 0)).toBe(false);
    expect(at(0.2, 0)).toBe(true);
    expect(at(3, 3.9)).toBe(true); // (a face looks a little past its side)
    expect(at(3, 5)).toBe(false);
    expect(at(14.4, 0)).toBe(true);
    expect(at(14.6, 0)).toBe(false);
    expect(at(-50, 0, Infinity)).toBe(true);
    for (let n = 0; n < 2000; n++) { // wherever a point is, the ball about it is before the face the shader looks in for it
      const p = new THREE.Vector3(((n * 0.618034) % 1) - 0.5, ((n * 0.754877) % 1) - 0.5, ((n * 0.569840) % 1) - 0.5).multiplyScalar(16);
      const face = FACES.reduce((a, b) => (b.along.dot(p) > a.along.dot(p) ? b : a));
      if (p.length() < 14) expect(before(face, from, 14, { x: p.x, y: p.y + 2, z: p.z, r: 0.01 })).toBe(true);
    }
  });

  it('draws only the ways a window, or a great light\'s beam, throws any of its light', () => {
    const falls = (aim: V3, open: number): string[] => FACES.filter((f) => fallsIn(f, aim, open)).map((f) => f.along.toArray().map((v) => v + 0).join(' ')).sort();
    expect(falls({ x: 0, y: -1, z: 0 }, Math.cos(0.6))).toEqual(['0 -1 0']); // straight down, 34 degrees to its edge: the one way
    expect(falls({ x: 0, y: -1, z: 0 }, Math.cos(0.9))).toEqual(['-1 0 0', '0 -1 0', '0 0 -1', '0 0 1', '1 0 0']); // wider than a die's side: those about it too
    expect(falls({ x: 1, y: 0, z: 0 }, 0)).toEqual(['0 -1 0', '0 0 -1', '0 0 1', '0 1 0', '1 0 0']); // a window: all that is before its wall
    expect(falls({ x: Math.SQRT1_2, y: -Math.SQRT1_2, z: 0 }, Math.cos(0.3))).toEqual(['0 -1 0', '1 0 0']); // aslant: the two it falls between
    const shadows = createLampShadows();
    shadows.enabled = true;
    const { renderer, drawn } = fake();
    shadows.update([{ ...lamp(0, 0), y: 12, aim: { x: 0, y: -1, z: 0 }, open: Math.cos(0.6), far: 30 }], 0.1);
    for (let i = 0; i < 6; i++) shadows.render(renderer, stood(), eye({ x: 0, y: 2, z: 8 }, { x: 0, y: 1, z: 0 }));
    expect(ways(drawn)).toEqual(['0 -1 0']);
  });

  it('misses none of a beam, wherever it points', () => {
    const [aim, way] = [new THREE.Vector3(), new THREE.Vector3()];
    let asked = 0;
    for (let n = 0; n < 4000; n++) { // a beam, and one of the ways its light goes
      const golden = n * 2.399963;
      const y = 1 - (2 * (n + 0.5)) / 4000;
      aim.set(Math.sqrt(1 - y * y) * Math.cos(golden), y, Math.sqrt(1 - y * y) * Math.sin(golden));
      const wide = 0.15 + 1.2 * ((n * 0.618034) % 1);
      const side = new THREE.Vector3(0, 1, 0).cross(aim).normalize().applyAxisAngle(aim, n * 1.7);
      way.copy(aim).applyAxisAngle(side, wide * 0.995 * ((n * 0.754877) % 1) ** 0.3);
      const face = FACES.reduce((a, b) => (b.along.dot(way) > a.along.dot(way) ? b : a)); // the one the shader looks in
      asked++;
      expect(fallsIn(face, aim, Math.cos(wide)), `${n}`).toBe(true);
    }
    expect(asked).toBe(4000);
  });

  it('draws the nearest two lamps every other frame and the rest every fourth, a new one at once', () => {
    const shadows = createLampShadows();
    shadows.enabled = true;
    const { renderer, drawn } = fake();
    const few = [0, 1, 2, 3].map((i) => ({ ...lamp(i, i * 3 - 4), y: 9, aim: { x: 0, y: -1, z: 0 }, open: Math.cos(0.5) })); // (each by the one way it lights)
    shadows.update(few, 0.1);
    const at = eye({ x: 0, y: 2, z: 16 }, { x: 0, y: 2, z: 0 });
    shadows.render(renderer, stood(), at);
    expect(drawn.map((d) => d.from.x).sort((a, b) => a - b)).toEqual(few.map((f) => f.x));
    drawn.length = 0;
    for (let i = 0; i < 32; i++) shadows.render(renderer, stood(), at);
    expect(few.map((f) => drawn.filter((d) => d.from.x === f.x).length)).toEqual([16, 16, 8, 8]);
  });

  it('spreads its drawing out where many are about, and leaves none standing', () => {
    const shadows = createLampShadows();
    shadows.enabled = true;
    const { renderer, drawn } = fake();
    const many = Array.from({ length: 10 }, (_, i) => lamp(i, i * 1.5 - 6));
    shadows.update(many, 0.1);
    const at = eye({ x: 0, y: 2, z: 16 }, { x: 0, y: 2, z: 0 });
    shadows.render(renderer, stood(), at);
    expect(new Set(drawn.map((d) => d.from.x)).size).toBe(LAMP_SHADOWS.count); // every one that has a map has it filled on the first frame, for the light is there already
    const frames: number[] = [];
    const of = new Map<number, number>();
    for (let i = 0; i < 32; i++) {
      drawn.length = 0;
      shadows.render(renderer, stood(), at);
      frames.push(drawn.length);
      for (const x of new Set(drawn.map((d) => d.from.x))) of.set(x, (of.get(x) ?? 0) + 1);
    }
    expect(Math.max(...frames)).toBeLessThanOrEqual(LAMP_SHADOWS.budget + 7); // (a lamp is drawn whole)
    expect(of.get(many[0]!.x)!).toBeGreaterThan(of.get(many[7]!.x)!);
    expect(Math.min(...many.slice(0, 8).map((m) => of.get(m.x) ?? 0))).toBeGreaterThanOrEqual(2); // (eight before the eye at once, lit all round: the most it can be)
  });

  it('a lamp keeps its map while it is among the nearest, the nearest few get one, and its shadow comes in over time', () => {
    const s = createLampShadows();
    s.enabled = true;
    const slots = worldUniforms.uLampSlot.value as number[];
    const fadeOf = (k: number): number => (worldUniforms.uLSAt.value as THREE.Vector4[])[k]!.w;
    const lamps = Array.from({ length: LAMP_SHADOWS.count + 2 }, (_, i) => lamp(i, i + 1));
    s.update(lamps, 0.05);
    expect(slots.slice(0, lamps.length).filter((v) => v >= 0)).toHaveLength(LAMP_SHADOWS.count);
    const first = slots[0]!;
    expect(first).toBeGreaterThanOrEqual(0);
    expect(fadeOf(first), 'before its map is drawn, what stands there is another lamp\'s').toBe(0);
    s.render(fake().renderer, stood(), eye({ x: 4, y: 2, z: 16 }, { x: 4, y: 2, z: 0 }));
    const fade0 = fadeOf(first);
    expect(fade0).toBeGreaterThan(0);
    s.update([lamps[3]!, lamps[0]!, lamps[1]!, lamps[2]!, ...lamps.slice(4)].map((c, i) => ({ ...c, slot: i })), 0.05); // the order changes, the lamps do not
    expect(slots[1]).toBe(first); // lamp 1 (now slot 1) has the same map as before
    expect(fadeOf(first)).toBeGreaterThan(fade0);
    for (let i = 0; i < 20; i++) s.update(lamps, 0.05);
    expect(fadeOf(first)).toBe(1);
    const nearer = [lamp(0, 40), ...lamps.map((c, i) => ({ ...c, slot: i + 1 }))]; // one comes nearer than all of them: the farthest that has a map lets it go, by and by
    s.update(nearer, 0.05);
    expect(slots[0]).toBe(-1);
    for (let i = 0; i < 20; i++) s.update(nearer, 0.05);
    expect(slots[0]).toBeGreaterThanOrEqual(0);
    expect(slots[LAMP_SHADOWS.count]).toBe(-1);
  });

  it('fewer throw any on a slow machine, and those it had too many of go by and by (2026-12-28)', () => {
    const s = createLampShadows();
    s.enabled = true;
    const slots = worldUniforms.uLampSlot.value as number[];
    const lamps = Array.from({ length: LAMP_SHADOWS.count }, (_, i) => lamp(i, i * 1.5 - 5));
    const at = eye({ x: 0, y: 2, z: 16 }, { x: 0, y: 2, z: 0 });
    for (let i = 0; i < 12; i++) (s.update(lamps, 0.05), s.render(fake().renderer, stood(), at));
    expect(slots.filter((v) => v >= 0)).toHaveLength(LAMP_SHADOWS.count);
    Object.assign(s, { most: 4, budget: 4 });
    s.update(lamps, 0.05);
    expect(slots.filter((v) => v >= 0), 'none is put out at a stroke').toHaveLength(LAMP_SHADOWS.count);
    for (let i = 0; i < 24; i++) (s.update(lamps, 0.05), s.render(fake().renderer, stood(), at));
    expect(slots.map((v, i) => (v >= 0 ? i : -1)).filter((i) => i >= 0), 'the nearest keep theirs').toEqual([0, 1, 2, 3]);
    const frames: number[] = [];
    for (let i = 0; i < 32; i++) {
      const { renderer, drawn } = fake();
      s.render(renderer, stood(), at);
      frames.push(drawn.length);
    }
    expect(Math.max(...frames)).toBeLessThanOrEqual(7); // (one lamp at a time, whole)
    expect(Math.min(...[0, 1].map((i) => frames.filter((n, k) => k % 2 === i && n > 0).length))).toBeGreaterThan(0);
  });

  it('none cast when shadows are off', () => {
    const s = createLampShadows();
    s.enabled = false;
    s.update([lamp(0, 1)], 0.1);
    expect((worldUniforms.uLampSlot.value as number[]).every((v) => v === -1)).toBe(true);
  });
});

describe('what a flame burns within', () => {
  beforeAll(async () => void (await loadModels()));

  it('is left out of its own light\'s maps and of no other\'s', () => {
    const shadows = createLampShadows();
    shadows.enabled = true;
    const { renderer, drawn } = fake();
    shadows.update([{ ...lamp(0, 0), own: 1234 }, lamp(1, 3)], 0.1);
    shadows.render(renderer, stood(), eye({ x: 1, y: 2, z: 8 }, { x: 1, y: 2, z: 0 }));
    expect(new Set(drawn.filter((d) => d.from.x === 0).map((d) => d.own))).toEqual(new Set([1234]));
    expect(new Set(drawn.filter((d) => d.from.x === 3).map((d) => d.own))).toEqual(new Set([0]));
    expect(SOLID.uniforms.uOwn!.value).toBe(0);
  });

  it('is told of each thing that would shut its flame in, wherever the world stands one', () => {
    const of = new Map<string, { p: Prop; region: string }>();
    const see = (p: Prop, region: string): void => {
      const key = `${p.set?.id ?? p.kind}${p.set?.v ? `/${p.set.v}` : ''}${p.set?.lit ? ` lit as a ${p.set.lit}` : ''}`;
      if (!of.has(key)) of.set(key, { p, region });
    };
    for (const a of worldLayout().arenas) for (const p of a.decor) see(p, a.region);
    for (const d of worldLayout().dungeons) for (const p of d.decor) see(p, d.layout.region);
    const [ray, tri, hit] = [new THREE.Ray(), new THREE.Triangle(), new THREE.Vector3()];
    /** From how many of 48 sides `near` hides a flame: round about it, from a little over level to where the floor before it lies. */
    const hidden = (s: LightSpot, near: readonly THREE.Triangle[]): number => {
      ray.origin.set(s.x, s.y, s.z);
      let hid = 0;
      for (let k = 0; k < 48; k++) {
        const [a, up] = [(k % 16) * (Math.PI / 8) + 0.07, [0.1, -0.15, -0.45][Math.floor(k / 16)]!];
        ray.direction.set(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up));
        if (near.some((t) => ray.intersectTriangle(tri.copy(t).a, tri.b, tri.c, false, hit) && hit.distanceTo(ray.origin) > LAMP_SHADOWS.near && hit.distanceTo(ray.origin) < 3)) hid++;
      }
      return hid;
    };
    const shut: string[] = [];
    const told = new Set<string>();
    let flames = 0;
    for (const [key, { p, region }] of of) {
      const made: { spots: LightSpot[]; cast: THREE.Mesh[] } = { spots: [], cast: [] };
      const job = propJob([{ ...p, x: 0, y: 0, z: 0, yaw: 0, built: true }], getRegion(region) ?? REGIONS[0]!, (meshes, l) => {
        made.spots = l;
        made.cast = meshes.filter((m) => m.layers.isEnabled(LANTERN_CASTER)); // (what stands, and what moves of itself: where it was made)
      });
      while (!job.next().done);
      const { spots, cast } = made;
      const burning = spots.filter((s) => !s.slight && (s.kind === 'torch' || s.kind === 'fire' || s.kind === 'lamp'));
      if (!cast.length || !burning.length) continue;
      flames += burning.length;
      const all = cast.flatMap(({ geometry }) => {
        const [at, own, index] = [geometry.getAttribute('position'), geometry.getAttribute('aOwn'), geometry.index!];
        return Array.from({ length: index.count / 3 }, (_, i) => ({
          own: own ? own.getX(index.getX(i * 3)) : 0,
          t: new THREE.Triangle(...([0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(at, index.getX(i * 3 + k))) as [THREE.Vector3, THREE.Vector3, THREE.Vector3])),
        }));
      });
      for (const s of burning) {
        const hid = hidden(s, all.filter((o) => !s.own || o.own !== s.own).map((o) => o.t));
        if (hid > 40) shut.push(`${key}: hidden from ${hid} of 48 sides`); // (a furnace shows its fire by its door alone, and lights what is before that)
        if (s.own) told.add(p.set?.id ?? p.kind);
      }
    }
    expect(told).toEqual(new Set(BURNS_THROUGH)); // (none is listed that the world does not stand)
    expect(flames).toBeGreaterThan(60);
    expect([...new Set(shut)].sort()).toEqual([]);
  }, 120_000);
});

describe('what is drawn into the maps of a flame, asked for before the first is lit (2026-12-28)', () => {
  it('has normals and has none, alone and in a crowd: a program each', () => {
    const kinds = solidAhead().children.map((o) => {
      const m = o as THREE.Mesh;
      expect(m.material).toBe(SOLID);
      return `${o instanceof THREE.InstancedMesh ? 'a crowd' : 'one'} ${m.geometry.hasAttribute('normal') ? 'with' : 'without'} normals`;
    });
    expect(kinds.sort()).toEqual(['a crowd with normals', 'a crowd without normals', 'one with normals', 'one without normals']);
  });
});
