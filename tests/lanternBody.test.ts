/** The lantern's own model and how it is put together (2026-12-28; docs/LANTERN.md "The body"): the file the tool writes, the passes it is drawn in, and how it takes the place of the one baked with his kit. */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { LAMP_CASTER, LANTERN_CASTER } from '../src/render/casterScene';
import { loadFigureModels } from '../src/render/figureModels';
import { buildFigure } from '../src/render/figures';
import { FLAME_MARK } from '../src/render/flames';
import { buildLantern, wearLantern, type LanternBody } from '../src/render/lanternBody';
import { LANTERN_PARTS, parseLantern, setLanternModel, type LanternModel } from '../src/render/lanternModel';
import { CASTER } from '../src/render/moonShadow';
import { castParts } from '../src/render/personCast';
import { standing } from '../src/render/showpieces';
import { asks as counted, LEAST } from './shaderUniforms';

const file = readFileSync('public/lantern/lantern.s7m');
const bytes = (): ArrayBuffer => Uint8Array.from(file).buffer;
let model: LanternModel;

beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
  try {
    [model] = await Promise.all([parseLantern(bytes()), loadFigureModels(['investigator'])]);
  } finally {
    vi.unstubAllGlobals();
  }
});
afterEach(() => setLanternModel(null));

const box = (g: THREE.BufferGeometry): THREE.Box3 => new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute);

describe('the file', () => {
  it('holds the metal, the chain, the shutter and the two glasses, whole: every point finite, every facing one metre long, every triangle of points it has', () => {
    for (const [name, g] of [...Object.entries(model.parts), ...Object.entries(model.glass)]) {
      const at = g.getAttribute('position'), facing = g.getAttribute('normal'), faces = g.getIndex()!;
      expect(at.count, name).toBeGreaterThan(100);
      expect(Array.from(at.array).every(Number.isFinite), name).toBe(true);
      let short = 0;
      for (let i = 0; i < facing.count; i++) if (Math.abs(Math.hypot(facing.getX(i), facing.getY(i), facing.getZ(i)) - 1) > 0.02) short++;
      expect(short, `${name}: facings that are not of length 1`).toBe(0);
      expect(Array.from(faces.array).reduce((most, i) => Math.max(most, i), 0), name).toBeLessThan(at.count);
      expect(faces.count % 3, name).toBe(0);
    }
  });

  it('is a lantern of a hand\'s size, hung by its ring: the belt\'s ring at the origin, all of it under that, and its foot clear of his boot', () => {
    const all = new THREE.Box3();
    for (const g of [model.parts.metal, model.parts.chain, ...Object.values(model.glass)]) all.union(box(g)); // (the shutter's own foot is at 0: its program slides it)
    expect(all.max.y).toBeLessThan(0.01);
    expect(all.max.y).toBeGreaterThan(-0.002);
    expect(all.min.y).toBeGreaterThan(-0.36);
    expect(all.min.y).toBeLessThan(-0.3);
    expect(all.max.x - all.min.x).toBeLessThan(0.16);
    expect(all.max.z - all.min.z).toBeLessThan(0.16);
    expect(Math.abs(all.max.x + all.min.x), 'hung by its middle').toBeLessThan(0.004);
  });

  it('has its wick within the globe and its oil under that, a globe that leaves the flame room, and a shutter that waits over it and comes down round it', () => {
    const globe = box(model.glass.globe), font = box(model.glass.font);
    expect(globe.containsPoint(model.wick.clone().setY(model.wick.y + 0.01))).toBe(true);
    expect(font.max.y).toBeLessThan(model.wick.y);
    expect(font.min.y).toBeLessThanOrEqual(model.font.foot + 0.002);
    expect(font.max.y).toBeGreaterThanOrEqual(model.font.head - 0.002);
    expect(model.font.head).toBeGreaterThan(model.font.foot + 0.02);
    const drum = box(model.parts.shutter), tall = drum.max.y - drum.min.y, girth = (drum.max.x - drum.min.x) / 2;
    expect(girth, 'within the glass').toBeLessThan((globe.max.x - globe.min.x) / 2);
    expect(girth, 'and outside the flame').toBeGreaterThan(0.012);
    expect(model.shutter.high, 'up: over the flame').toBeGreaterThan(model.wick.y + 0.05);
    expect(model.shutter.low, 'down: from under the wick...').toBeLessThan(model.wick.y);
    expect(model.shutter.low + tall, '...to over the flame').toBeGreaterThan(model.wick.y + 0.042);
  });

  it('has three square pages, one size for colours and forms, and says at each point what the page says there, for when it is seen from afar', () => {
    const { colour, form, light } = model.pages;
    for (const p of [colour, form, light]) {
      const { width, height, data } = p.image as { width: number; height: number; data: Uint8Array };
      expect(width).toBe(height);
      expect(Math.log2(width) % 1, 'a power of two, for its smaller copies').toBe(0);
      expect(data.length).toBe(width * height * 4);
    }
    expect((colour.image as { width: number }).width).toBe((form.image as { width: number }).width);
    const { width, data } = colour.image as { width: number; data: Uint8Array };
    const metal = model.parts.metal, uv = metal.getAttribute('uv'), says = metal.getAttribute('aColour');
    let off = 0;
    for (let i = 0; i < uv.count; i += 7) {
      const at = (Math.min(width - 1, Math.floor(uv.getY(i) * width)) * width + Math.min(width - 1, Math.floor(uv.getX(i) * width))) * 4;
      off += Math.abs(says.getY(i) - data[at + 1]! / 255);
    }
    expect(off / Math.ceil(uv.count / 7), 'the green of a point beside its texel\'s, on the whole').toBeLessThan(0.12);
  });

  it('can be put back as it was with the octopus\'s arms: the copy that is kept is read as this one is', async () => {
    const old = await parseLantern(Uint8Array.from(readFileSync('tools/lantern/kept/octopus/lantern.s7m')).buffer); // ("save a copy of the lamp so I can go back to it if I want")
    expect(old.wick.y).toBe(model.wick.y);
    expect(old.font).toEqual(model.font);
  });

  it('is refused when it is not a lantern: another container, another model, a page cut short, a part missing', async () => {
    const spoilt = (change: (head: { id: string; parts: { name: string }[]; pages: { colour: { bytes: number } } }) => void): ArrayBuffer => {
      const length = new DataView(file.buffer, file.byteOffset).getUint32(8, true), head = JSON.parse(new TextDecoder().decode(file.subarray(12, 12 + length)));
      change(head);
      const text = Buffer.from(JSON.stringify(head).padEnd(length + 400));
      const start = Buffer.from(file.subarray(0, 12));
      start.writeUInt32LE(text.length, 8);
      return Uint8Array.from(Buffer.concat([start, text, file.subarray(12 + length)])).buffer;
    };
    expect((await parseLantern(spoilt(() => {}))).wick.y).toBe(model.wick.y); // (as it is, it is read)
    await expect(parseLantern(new Uint8Array(64).buffer)).rejects.toThrow('not a model of this game');
    await expect(parseLantern(spoilt((h) => { h.id = 'ghoul'; }))).rejects.toThrow('ghoul');
    await expect(parseLantern(spoilt((h) => { h.parts = h.parts.filter((p) => p.name !== 'chain'); }))).rejects.toThrow('chain');
    await expect(parseLantern(spoilt((h) => { h.pages.colour.bytes = 4000; }))).rejects.toThrow();
  });

  it('is made from a model that may ship, and says so where it lies and in the list of what was brought in', () => {
    const says = readFileSync('public/lantern/CREDITS.md', 'utf8'), list = readFileSync('docs/ASSETS.md', 'utf8');
    expect(says).toMatch(/CC0/);
    expect(says).toContain('polyhaven.com/a/Lantern_01');
    expect(list).toContain('public/lantern');
  });
});

/** What a program's text says it is given, and is not given by Three.js itself. */
const GIVEN = new Set(['modelMatrix', 'modelViewMatrix', 'projectionMatrix', 'viewMatrix', 'normalMatrix', 'cameraPosition', 'isOrthographic', 'instanceMatrix']);
/** What a program says there is a function for (`float f(vec2 p);`) and does not hold: the shared pieces lean on each other so, and a program that leaves one out does not compile (2026-12-30: the lamps' light came to be sieved, and none of these had the sieve). */
const promised = (text: string): string[] => [...text.matchAll(/^\s*(?:float|int|bool|vec[234]|mat[234])\s+(\w+)\s*\([^(){};]*\)\s*;/gm)].map((d) => d[1]!)
  .filter((name) => !new RegExp(`\\b${name}\\s*\\([^(){};]*\\)\\s*\\{`).test(text));
/** ...in the branches its defines leave it. */
function asks(m: THREE.ShaderMaterial): string[] {
  const names: string[] = [], defined = m.defines ?? {};
  for (const text of [m.vertexShader, m.fragmentShader]) {
    const open: boolean[] = [];
    for (const line of text.split('\n')) {
      const on = /^\s*#\s*(ifdef|ifndef)\s+(\w+)/.exec(line);
      if (on) open.push((on[2]! in defined) === (on[1] === 'ifdef'));
      else if (/^\s*#\s*if\b/.test(line)) open.push(true);
      else if (/^\s*#\s*(else|elif)/.test(line)) open.push(!open.pop());
      else if (/^\s*#\s*endif/.test(line)) open.pop();
      else if (open.every(Boolean)) for (const u of line.matchAll(/\buniform\s+(?:highp\s+|mediump\s+|lowp\s+)?\w+\s+(\w+)/g)) names.push(u[1]!);
    }
  }
  return [...new Set(names)].filter((n) => !GIVEN.has(n));
}
const meshes = (b: LanternBody): THREE.Mesh[] => {
  const all: THREE.Mesh[] = [];
  b.group.traverse((o) => { if (o instanceof THREE.Mesh && o.layers.isEnabled(0)) all.push(o); }); // (what the eye is shown)
  return all;
};

describe('the body', () => {
  it('gives every program all that it asks for, in the game and on a page of the menus', () => {
    for (const shown of [false, true]) {
      const body = buildLantern(model, shown);
      expect(meshes(body).length).toBeGreaterThanOrEqual(LANTERN_PARTS.length + 6);
      for (const mesh of meshes(body)) {
        const m = mesh.material as THREE.ShaderMaterial;
        expect(asks(m).filter((n) => !(n in m.uniforms)), `${mesh.name}${shown ? ' on a page' : ''}`).toEqual([]);
        for (const name of asks(m)) expect(m.uniforms[name]!.value, `${mesh.name}: ${name}`).not.toBeUndefined();
        const { vectors, samplers } = counted(m.fragmentShader, new Set(Object.keys(m.defines ?? {})));
        expect(vectors, `${mesh.name}: no more numbers than every device gives a program`).toBeLessThanOrEqual(LEAST.fragmentVectors);
        expect(samplers, `${mesh.name}: nor more pictures`).toBeLessThanOrEqual(LEAST.samplers);
        for (const text of [m.vertexShader, m.fragmentShader]) expect(promised(text), `${mesh.name}: what it calls is there`).toEqual([]);
      }
      body.dispose();
    }
  });

  it('is drawn from behind forward: the brass, the far wall, the oil, the flame, and the near wall over it', () => {
    const body = buildLantern(model);
    const order = (name: string): number => Math.max(...meshes(body).filter((m) => m.name === name).map((m) => m.renderOrder));
    for (const part of ['lantern', 'chain', 'shutter']) {
      const m = meshes(body).find((o) => o.name === part)!.material as THREE.ShaderMaterial;
      expect(m.transparent, part).toBe(false);
      expect(m.depthWrite, part).toBe(true);
    }
    const passes = ['lantern-mark', 'lantern-far', 'lantern-font', 'lantern-flame-shade', 'lantern-flame', 'lantern-flame-body', 'lantern-near'].map(order);
    expect(passes).toEqual([...passes].sort((a, b) => a - b));
    expect(new Set(passes).size).toBe(passes.length);
  });

  it('leaves the picture\'s mark alone where it only lays light over it, and hides nothing by depth but the flame', () => {
    const body = buildLantern(model);
    for (const mesh of meshes(body)) {
      const m = mesh.material as THREE.ShaderMaterial;
      if (!m.transparent) continue;
      expect(m.blending, mesh.name).toBe(THREE.CustomBlending); // (never AdditiveBlending: it would add to the mark)
      const marks = mesh.name === 'lantern-mark' || mesh.name === 'lantern-flame-body';
      expect([m.blendSrcAlpha, m.blendDstAlpha], mesh.name).toEqual(marks ? [THREE.OneFactor, THREE.ZeroFactor] : [THREE.ZeroFactor, THREE.OneFactor]);
      expect(m.depthWrite, mesh.name).toBe(mesh.name === 'lantern-flame-body');
    }
    expect(body.now.uMark.value, 'a person\'s thing, that keeps its own colours').toBe(0.75);
    const flame = meshes(body).find((m) => m.name === 'lantern-flame-body')!.material as THREE.ShaderMaterial;
    expect(flame.fragmentShader).toContain(FLAME_MARK.toFixed(1));
    const page = buildLantern(model, true);
    expect(page.now.uMark.value, 'on a page: there, whole').toBe(1);
    expect(meshes(page).some((m) => m.name === 'lantern-mark')).toBe(false);
  });

  it('is his own: two of them share the model and no number', () => {
    const [a, b] = [buildLantern(model), buildLantern(model)];
    a.now.uTurned.value = 2;
    a.now.uFire.value.set(9, 9, 9);
    expect(b.now.uTurned.value).not.toBe(2);
    expect(b.now.uFire.value.x).toBeLessThan(2);
    expect(a.model.parts.metal).toBe(b.model.parts.metal);
  });

  it('stands in the moon\'s maps and the lamps\' by an outline of its own, that the eye is never shown: its size, solid where it is brass and oil, open where it is glass', () => {
    const body = buildLantern(model), cast = body.cast!;
    expect(cast.parent).toBe(body.turned);
    expect([0, CASTER, LAMP_CASTER, LANTERN_CASTER].map((l) => cast.layers.isEnabled(l))).toEqual([false, true, true, false]);
    expect(buildLantern(model, true).cast).toBeUndefined();
    const whole = box(model.parts.metal).union(box(model.parts.chain)), own = box(cast.geometry);
    for (const end of ['min', 'max'] as const) expect(own[end].distanceTo(whole[end]), end).toBeLessThan(0.014);
    body.group.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    ray.layers.enableAll();
    const stops = (y: number, x = 0): boolean => {
      ray.set(new THREE.Vector3(x, y, 1), new THREE.Vector3(0, 0, -1));
      return ray.intersectObject(cast).length > 0;
    };
    const { foot, head } = model.font;
    expect([(foot + head) / 2, model.wick.y + 0.02, model.chimney + 0.03, -0.02].map((y) => stops(y)), 'tank, globe, hood, chain').toEqual([true, false, true, true]);
    expect([0.06, -0.06].map((x) => stops(-0.2, x)), 'its two tubes').toEqual([true, true]);
  });
});

describe('at his belt', () => {
  it('takes the place of the lantern baked with his kit, with its flame\'s place at the wick; where it could not be read, that one stays', () => {
    const plain = buildFigure('player');
    expect(plain.lamp).toBeUndefined();
    expect(plain.lantern!.getObjectByName('chain')).toBeDefined();
    const kit = plain.lantern!.getObjectByName('lantern');
    expect(kit).toBeDefined();

    setLanternModel(model);
    const f = buildFigure('player');
    expect(f.lamp!.group.parent).toBe(f.lantern);
    const chains: THREE.Object3D[] = [], bodies: THREE.Object3D[] = [];
    f.lantern!.traverse((o) => {
      if (o.name === 'chain') chains.push(o);
      if (o.name === 'lantern') bodies.push(o);
    });
    expect(chains.length, 'one chain').toBe(1);
    expect(bodies.length, 'one lantern').toBe(1);
    f.root.updateMatrixWorld(true);
    const flame = f.flame!.getWorldPosition(new THREE.Vector3()), wick = f.lantern!.localToWorld(model.wick.clone());
    expect(flame.distanceTo(wick)).toBeLessThan(0.05);
    expect(f.flameMesh!.visible, 'the teardrop of old').toBe(false);
    wearLantern(f); // a second time changes nothing
    expect(f.lantern!.children.filter((o) => o.name === 'lantern-body').length).toBe(1);
  });

  // the author, 2026-12-31: "The investigator in the pause menu still shows the old lantern model": he is built for the page before the title, sooner than its model could be read, and kept
  it('takes its place on a page too, on one who was built for it before its model was read', () => {
    for (const who of ['investigator', 'companion'] as const) {
      setLanternModel(null);
      const { x } = standing(who, 'cane');
      const hangs = (name: string): number => {
        let n = 0;
        x.holder.traverse((o) => void (n += +(o.name === name)));
        return n;
      };
      x.tick!(0);
      expect(hangs('lantern-body'), `${who}, before it is read`).toBe(0);
      setLanternModel(model);
      x.tick!(1 / 30); // (the page is open as it comes)
      expect(hangs('lantern-body'), `${who}, the new one`).toBe(1);
      expect(hangs('lantern') + hangs('chain'), `${who}: one lantern on one chain`).toBe(2);
      standing(who, 'axe').x.tick!(1);
      expect(hangs('lantern-body'), `${who}, when the page is opened again`).toBe(1);
    }
  });

  it('turns to stone with him, all of it under one stone', () => {
    setLanternModel(model);
    const f = buildFigure('player');
    const brass = f.materials.filter((m) => m.uniforms.uStoneBody && meshes(f.lamp!).some((o) => o.material === m));
    expect(brass.length).toBe(3);
    expect(new Set(brass.map((m) => m.uniforms.uStoneBody)).size).toBe(1);
  });

  it('casts no shadow of itself in its own light, but in that of whoever carries the lantern beside him', () => {
    setLanternModel(model);
    const [his, theirs] = [buildFigure('player'), buildFigure('player')];
    castParts(his, true);
    castParts(theirs, false);
    expect([his, theirs].map((f) => f.lamp!.cast!.layers.isEnabled(LANTERN_CASTER))).toEqual([false, true]);
  });
});
