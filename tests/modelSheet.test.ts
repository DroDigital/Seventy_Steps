/**
 * The sheets the bodies wear (render/models/modelSheet.ts; docs/CREATURE_MODELS.md §6): what lies on one, that every body lies on its own, and how
 * they are got, kept and let go, on a graphics card that only counts: what a picture that is refused, a card that is lost, a loading and a page of faces
 * ask of it. That each picture is there and is worn is held beside the models themselves (tests/pictures.ts).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PALEST_SHOULDER, PICTURE_GLEAM, PICTURE_LIGHT } from '../src/data/creatureFx';
import { createModelBatch } from '../src/render/models/modelBatch';
import { parseModel, type CreatureModel, type ModelLod, type ModelSheet } from '../src/render/models/modelFormat';
import { morphOffsets } from '../src/render/models/modelMorphs';
import { glowMap, SHEETS, SheetStore, sheetSkin, sheetsOf, skinsWorn } from '../src/render/models/modelSheet';
import { castSilhouettes } from '../src/render/silhouetteCasters';

const read = (file: string): CreatureModel => {
  const b = readFileSync(file);
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const FOLDERS = ['public/creatures/models', 'public/people'];
const files = FOLDERS.flatMap((dir) => readdirSync(dir).filter((f) => f.endsWith('.s7m')).map((f) => join(dir, f)));

describe('what lies on a sheet', () => {
  const sheet = (of: Partial<ModelSheet>): ModelSheet => ({ size: [64, 32], grain: [16, 8], pieces: [], patches: [], glows: [], from: 'creatures', ...of });

  it('says of each place how far it is not lit: a glow where its map has it, and nothing lit elsewhere', () => {
    const map = glowMap(sheet({ glows: [{ at: [8, 4], size: [8, 4], cells: [2, 1], lit: new Uint8Array([200, 55]) }] }), 'base')!;
    expect(map.size).toEqual([16, 8]);
    expect([map.data[16 + 2], map.data[16 + 3]]).toEqual([55, 200]);
    expect(map.data.filter((v) => v !== 255)).toHaveLength(2);
    expect(glowMap(sheet({}), 'base')).toBeNull();
  });

  it('is one for the skins that have the same on it, and another for a skin with a part of its own', () => {
    const own = sheet({ pieces: [{ texture: 'a', at: [0, 0], size: [32, 32] }, { texture: 'b', at: [32, 0], size: [32, 32], skins: ['boss'] }] });
    expect(sheetSkin(own, ['base', 'eldritch', 'boss'], 'eldritch')).toBe('base');
    expect(sheetSkin(own, ['base', 'eldritch', 'boss'], 'boss')).toBe('boss');
  });

  it('has every triangle of its body whole on one picture or one patch', () => {
    const edge = 0.6; // texels: a corner's place is kept in two bytes
    for (const file of files) {
      const model = read(file);
      const { sheet: worn, lods } = model;
      if (!worn) continue;
      const [w, h] = worn.size;
      const skins = new Set(Object.keys(model.skins).flatMap((skin) => skinsWorn(model, skin))); // (what lies there in one skin alone holds nothing in another)
      for (const skin of skins) {
        const laid = [...worn.pieces, ...worn.patches].filter((p) => !p.skins || p.skins.includes(skin));
        const parts = laid.map(({ at, size }) => [at[0] - edge, at[1] - edge, at[0] + size[0] + edge, at[1] + size[1] + edge]);
        let off = 0;
        for (const { index, uv } of lods) {
          for (let i = 0; i < index.length; i += 3) {
            const [a, b, c] = [index[i] * 2, index[i + 1] * 2, index[i + 2] * 2];
            const [low, high] = [Math.min(uv[a], uv[b], uv[c]), Math.max(uv[a], uv[b], uv[c])];
            const [under, over] = [Math.min(uv[a + 1], uv[b + 1], uv[c + 1]), Math.max(uv[a + 1], uv[b + 1], uv[c + 1])];
            const [x0, x1, y0, y1] = [(low / 65535) * w, (high / 65535) * w, (under / 65535) * h, (over / 65535) * h];
            if (!parts.some((p) => x0 >= p[0] && y0 >= p[1] && x1 <= p[2] && y1 <= p[3])) off++;
          }
        }
        expect(off, `${file}, in the skin ${skin}: triangles that run off their picture`).toBe(0);
      }
    }
  });
});

const SIDE = 2048;
let [asked, refused, closed, slow] = [[] as string[], 0, 0, 0];
let lost: Record<string, () => void> = {};

const card = (): THREE.WebGLRenderer => ({
  domElement: { addEventListener: (name: string, run: () => void) => (lost[name] = run) },
  capabilities: { getMaxAnisotropy: () => 16 },
  autoClear: true,
  getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0, setRenderTarget() {},
  getClearColor: (to: THREE.Color) => to, getClearAlpha: () => 1, setClearColor() {}, clear() {},
  copyTextureToTexture() {}, render() {},
}) as unknown as THREE.WebGLRenderer;

/** A body with a page and a picture of its own on a sheet of `size`; one that `turns` has another of each, which a morph turns its skin to. */
const body = (id: string, size = [SIDE, SIDE], turns = false): CreatureModel => ({
  id,
  pages: ['base', ...(turns ? ['white'] : [])].map((name) => ({ name, size: 2, rgba: new Uint8Array(16).fill(90) })),
  skins: { base: [0] },
  meta: turns ? { morphs: [{ name: 'whitened', lods: [] }], turn: { page: 1, morph: 'whitened', from: [0, 1, 0], reach: 1 } } : {},
  sheet: {
    size, grain: [256, 256], patches: [], glows: [], from: 'creatures',
    pieces: [{ texture: id, at: [0, 0], size: [SIDE, SIDE] }, ...(turns ? [{ texture: `${id}_white`, at: [0, 0], size: [SIDE, SIDE], skins: ['white'] }] : [])],
  },
}) as unknown as CreatureModel;

const pass = (seconds: number): Promise<unknown> => vi.advanceTimersByTimeAsync(seconds * 1000);

beforeEach(() => {
  [asked, refused, closed, slow, lost] = [[], 0, 0, 0, {}];
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => setTimeout(run, 16));
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(url.split('/').pop()!.replace('.jpg', ''));
    return refused-- > 0 ? new Response(null, { status: 503 }) : new Response(url); // (a picture's bytes are its own address here)
  });
  let opened = 0;
  vi.stubGlobal('createImageBitmap', async () => {
    await new Promise((done) => setTimeout(done, opened++ % 2 ? slow || 25 : 25));
    return { width: SIDE, height: SIDE, close: () => closed++ };
  });
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the store of the sheets', () => {
  it('hands a picture over some rows a frame, and lets go of what it was read into', async () => {
    const store = new SheetStore(card(), SHEETS.game);
    expect(store.take(body('a'), 'base')).toBeNull();
    expect(store.lacking).toBe(true);
    await pass(0.05);
    expect(store.take(body('a'), 'base'), 'after a frame or two').toBeNull();
    await pass(0.2);
    expect(store.take(body('a'), 'base')?.name).toBe('creatures:a:base:sheet');
    expect([asked, closed]).toEqual([['a'], 1]);
  });

  it('asks again, after a pause, for a picture that could not be read, and not for ever', async () => {
    const store = new SheetStore(card(), SHEETS.game);
    refused = 1;
    store.take(body('a'), 'base');
    await pass(1);
    store.take(body('a'), 'base');
    expect(asked, 'not at once').toHaveLength(1);
    await pass(SHEETS.again);
    store.take(body('a'), 'base');
    await pass(1);
    expect(store.take(body('a'), 'base')).not.toBeNull();
    refused = Infinity;
    for (let s = 0; s < 1200; s++) {
      store.take(body('b'), 'base');
      await pass(1);
    }
    expect(asked.filter((n) => n === 'b')).toHaveLength(SHEETS.tries);
    expect(SHEETS.making).toBe(0);
  });

  it('says when a picture that is drawn once is to be drawn anew: as its sheet is whole, or as one that could not be read is asked for again', async () => {
    const store = new SheetStore(card(), SHEETS.menus);
    const draw = (): boolean => {
      store.reckon();
      store.take(body('a'), 'base');
      return store.bare;
    };
    refused = 1;
    expect([draw(), store.lacking], 'it is being made').toEqual([true, true]);
    await pass(1);
    expect([draw(), store.lacking], 'it could not be read').toEqual([true, false]);
    let again = false;
    void store.anew()!.then(() => (again = true));
    await pass(SHEETS.again - 1.5);
    expect([again, asked.length], 'not before it is asked for again').toEqual([false, 1]);
    await pass(1);
    expect(again).toBe(true);
    expect([draw(), store.lacking], 'asked for again').toEqual([true, true]);
    void store.anew()!.then(() => (again = false));
    await pass(1);
    expect(again, 'it is whole').toBe(false);
    expect([draw(), store.anew()]).toEqual([false, null]);
  });

  it('keeps what it has just made for the body it was made for, though the room is full', async () => {
    slow = 1500; // (one of the two made at a time takes longer than what is worn is held for: the other is done by then, and its face not yet drawn)
    const store = new SheetStore(card(), SHEETS.menus);
    const faces = Array.from({ length: 9 }, (_, i) => ({ model: body(`face${i}`, [2 * SIDE, 2 * SIDE]), done: false, waits: false })); // (two of them are more than there is room for)
    for (let frame = 0; frame < 2000 && faces.some((f) => !f.done); frame++) { // (a list of faces, each drawn once, as ui/inSight.ts draws them)
      const face = faces.find((f) => !f.done && !f.waits);
      if (face) {
        store.reckon();
        store.take(face.model, 'base');
        face.done = !store.lacking;
        face.waits = store.lacking;
        if (face.waits) void store.next().then(() => (face.waits = false));
      }
      await pass(0.016);
    }
    expect(faces.every((f) => f.done)).toBe(true);
    expect(asked, 'each picture once').toHaveLength(faces.length);
  });

  it('lets a list draw each face as its sheet is whole, though another is always being made', async () => {
    slow = 400; // (longer than the next body takes to be made ready: some sheet is being made until the last is whole)
    const store = new SheetStore(card(), SHEETS.menus);
    const faces = Array.from({ length: 12 }, (_, i) => ({ model: body(`list${i}`, [2 * SIDE, SIDE]), done: -1, waits: false }));
    const ready = (i: number, frame: number): boolean => frame * 0.016 >= i * 0.3;
    let frame = 0;
    for (; frame < 2000 && faces.some((f) => f.done < 0); frame++) {
      faces.forEach((face, i) => {
        if (!ready(i, frame) || face.done >= 0 || face.waits) return;
        store.reckon();
        store.take(face.model, 'base');
        if (!store.lacking) face.done = frame;
        else {
          face.waits = true;
          void store.next().then(() => (face.waits = false));
        }
      });
      await pass(0.016);
    }
    expect(faces.every((f) => f.done >= 0)).toBe(true);
    expect(ready(faces.length - 1, faces[0].done), 'the first is drawn before the last body is made ready').toBe(false);
    expect(asked, 'each picture once').toHaveLength(faces.length);
  });

  it('has the picture of the one a page is about before those of its list', async () => {
    const store = new SheetStore(card(), SHEETS.menus);
    const [list, shown] = [[body('face0'), body('face1'), body('face2')], body('shown')];
    const live = (): THREE.Texture | null => {
      store.first = true;
      const sheet = store.take(shown, 'base');
      store.first = false;
      return sheet;
    };
    for (const face of list) store.take(face, 'base');
    expect([live(), asked], 'two of the list’s are being made, and it waits for neither').toEqual([null, ['face0', 'face1', 'shown']]);
    for (let frame = 0; frame < 100 && !live(); frame++) await pass(0.016);
    expect(live()?.name).toBe('creatures:shown:base:sheet');
    store.outline = true; // (only looked at: none is asked for)
    expect(list.map((face) => store.take(face, 'base'))).toEqual([null, null, null]);
    await pass(1); // (theirs are finished too: `making` counts those of every store)
    expect(SHEETS.making).toBe(0);
  });

  it('has both pictures of a body that turns before those of the list, the one it is seen in first', async () => {
    const store = new SheetStore(card(), SHEETS.menus);
    const shown = body('shown', [SIDE, SIDE], true);
    const whole: string[] = [];
    const look = (): void => {
      store.outline = true; // (only looked at)
      for (const [name, model, skin] of [['face0', body('face0'), 'base'], ['face1', body('face1'), 'base'], ['seen', shown, 'base'], ['turned', shown, 'white']] as const)
        if (store.take(model, skin) && !whole.includes(name)) whole.push(name);
      store.outline = false;
    };
    for (let frame = 0; frame < 200 && whole.length < 4; frame++) {
      if (frame === 0) for (const face of ['face0', 'face1']) store.take(body(face), 'base');
      store.first = true;
      for (const skin of skinsWorn(shown, 'base')) store.take(shown, skin);
      store.first = false;
      await pass(0.016);
      look();
    }
    expect(whole.slice(0, 2), 'before either of the list’s, which were asked for first').toEqual(['seen', 'turned']);
    await pass(1);
    expect(SHEETS.making).toBe(0);
  });

  it('begins anew when the graphics card has been lost, also in the midst of handing one over', async () => {
    const store = new SheetStore(card(), SHEETS.game);
    store.take(body('whole'), 'base');
    await pass(1);
    store.take(body('half'), 'base');
    await pass(0.06);
    expect(SHEETS.making).toBe(1);
    Object.values(lost).forEach((run) => run());
    expect(SHEETS.making).toBe(0);
    expect(closed, 'the pictures read for it are let go').toBe(2);
    for (const id of ['whole', 'half']) expect(store.take(body(id), 'base'), id).toBeNull();
    await pass(1);
    for (const id of ['whole', 'half']) expect(store.take(body(id), 'base'), id).not.toBeNull();
  });

  it('asks for none while only an outline is drawn, and has a body made ahead in the game', async () => {
    const menus = new SheetStore(card(), SHEETS.menus);
    menus.outline = true;
    expect(menus.take(body('a'), 'base')).toBeNull();
    menus.ahead(body('b'), 'base');
    expect([menus.lacking, asked]).toEqual([false, []]);
    const game = new SheetStore(card(), SHEETS.game);
    game.ahead(body('b', undefined, true), 'base');
    await pass(1);
    for (const skin of ['base', 'white']) expect(game.take(body('b', undefined, true), skin), `whole when the change comes, and what it turns to: ${skin}`).not.toBeNull();
    expect(asked).toEqual(['b', 'b', 'b_white']);
  });
});

describe('a body and its sheet', () => {
  it('asks for it as it is first drawn, so that a loading waits for it', async () => {
    const model = read('public/creatures/models/deep_one.s7m');
    const sizes = new Map(model.sheet!.pieces.map((p) => [p.texture, p.size]));
    vi.stubGlobal('createImageBitmap', async (picture: Blob) => {
      const url = await picture.text();
      const [width, height] = sizes.get(url.split('/').pop()!.replace('.jpg', ''))!;
      return { width, height, close() {} };
    });
    const [renderer, scene] = [card(), new THREE.Scene()];
    const batch = createModelBatch(scene, model, 'base', 4, 'bilinear');
    const step = (): void => {
      batch.begin();
      batch.put(0);
      batch.finish();
    };
    const worn = (): string => (batch.material.uniforms.uMap.value as THREE.Texture).name;
    step();
    for (const o of scene.children as THREE.Mesh[]) if (o.visible) o.onBeforeRender(renderer, scene, null as never, o.geometry, o.material as never, null as never);
    expect(worn(), 'the small page').toBe('creature:deep_one:base');
    let lifted = false;
    void sheetsOf(renderer).behindVeil().then(() => (lifted = true));
    for (let f = 0; f < 60 && !lifted; f++) await pass(0.016);
    expect(lifted).toBe(true);
    step();
    expect(worn(), 'the whole of its pictures, in the first frame that is seen').toBe('creatures:deep_one:base:sheet');
  });

  it('opens the high lights of the palest further than the others', () => {
    const lit = (id: string, uniform: string): number[] =>
      (createModelBatch(new THREE.Scene(), read(`public/creatures/models/${id}.s7m`), 'base', 1, 'bilinear').material.uniforms[uniform].value as THREE.Vector2).toArray();
    for (const [id, light] of Object.entries(PICTURE_GLEAM)) {
      expect(light, id).toBeGreaterThan(PICTURE_LIGHT.vivid[1]);
      expect(lit(id, 'uSpriteVivid'), id).toEqual([PICTURE_LIGHT.vivid[0], light]);
      expect(lit(id, 'uPictureShoulder'), id).toEqual([...PALEST_SHOULDER]);
    }
    expect(lit('deep_one', 'uSpriteVivid')).toEqual([...PICTURE_LIGHT.vivid]);
    expect(lit('deep_one', 'uPictureShoulder')).toEqual([PICTURE_LIGHT.shoulder, 1]);
  });
});

describe('the shadow of a body cut along its pictures’ islands', () => {
  /** How much surface these triangles of a level have (m²), and how much room they close in (m³). */
  const shape = ({ pos }: ModelLod, index: ArrayLike<number>): [area: number, room: number] => {
    let [area, room] = [0, 0];
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3];
      const [x, y, z] = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]];
      const [u, v, w] = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
      const n = [y * w - z * v, z * u - x * w, x * v - y * u];
      area += Math.hypot(...n) / 2;
      room += (pos[a] * n[0] + pos[a + 1] * n[1] + pos[a + 2] * n[2]) / 6;
    }
    return [area, room];
  };

  it('is cast by the triangles it had before, which are fewer and lie in the same surface', () => {
    for (const file of files.filter((f) => f.startsWith(FOLDERS[0]))) {
      const model = read(file);
      if (!model.sheet) continue;
      for (const [i, lod] of model.lods.entries()) {
        const at = `${file}, level ${i}`;
        expect(lod.cast, `${at}: names none (tools/creatures/wear.py)`).toBeDefined();
        expect(lod.cast!.length, at).toBeLessThanOrEqual(lod.index.length);
        expect(lod.cast!.every((v) => v < lod.verts), at).toBe(true);
        const [[area, room], [less, closed]] = [shape(lod, lod.index), shape(lod, lod.cast!)];
        expect(Math.abs(less / area - 1), `${at}: its surface`).toBeLessThan(0.002);
        expect(Math.abs(closed - room) / area / model.height, `${at}: the room in it`).toBeLessThan(0.0005);
      }
    }
  });

  /**
   * How many corners of a level's shadow go elsewhere than the skin they were cut from, where several points lie in one place and part as the body moves (two
   * sheets that touch, the root of a fork): each corner's point has to move as a corner of one of the skin's triangles there that lies in the same surface does.
   */
  const astray = (model: CreatureModel, level: number): number => {
    const { pos, bones, weights, index, verts, cast } = model.lods[level];
    const morphs = morphOffsets(model, level);
    const [alike, off] = [0.05, 0.002 * model.height]; // of its weight, and metres
    const apart = (a: number, b: number): boolean => {
      if (morphs.some((m) => Math.hypot(m[a * 3] - m[b * 3], m[a * 3 + 1] - m[b * 3 + 1], m[a * 3 + 2] - m[b * 3 + 2]) > off)) return true;
      const goes = new Map<number, number>();
      for (const [v, sign] of [[a, 1], [b, -1]]) for (let i = v * 4; i < v * 4 + 4; i++) goes.set(bones[i], (goes.get(bones[i]) ?? 0) + sign * weights[i]);
      return [...goes.values()].reduce((sum, w) => sum + Math.abs(w), 0) / 2 > alike * 255;
    };
    const bits = new Int32Array(pos.buffer, pos.byteOffset, pos.length);
    const numberAt = (v: number): number => Math.imul(bits[v * 3], 73856093) ^ Math.imul(bits[v * 3 + 1], 19349663) ^ Math.imul(bits[v * 3 + 2], 83492791);
    const near = new Map<number, number[]>([...new Set(cast!)].map((v) => [numberAt(v), []]));
    for (let v = 0; v < verts; v++) near.get(numberAt(v))?.push(v);
    const forks = new Map<number, number[]>(); // the points of each place where not all move as one
    for (const at of near.values()) {
      const here = at.filter((v) => [0, 1, 2].every((c) => pos[v * 3 + c] === pos[at[0] * 3 + c]));
      if (here.some((v) => apart(here[0], v))) for (const v of here) forks.set(v, here);
    }
    const has = new Map<number, number[]>([...forks.keys()].map((v) => [v, []])); // the skin's triangles that meet there
    index.forEach((v, i) => has.get(v)?.push(i - (i % 3)));
    const at = (v: number): THREE.Vector3 => new THREE.Vector3().fromArray(pos, v * 3);
    const triangle = (list: ArrayLike<number>, i: number): THREE.Triangle => new THREE.Triangle(at(list[i]), at(list[i + 1]), at(list[i + 2]));
    const [n, m, mid, on] = [0, 1, 2, 3].map(() => new THREE.Vector3());
    let bad = 0;
    cast!.forEach((v, i) => {
      const here = forks.get(v);
      if (!here) return;
      const whole = triangle(cast!, i - (i % 3));
      whole.getNormal(n);
      const lies = (t: number): boolean => {
        const part = triangle(index, t);
        part.getMidpoint(mid);
        return whole.closestPointToPoint(mid, on).distanceTo(mid) < 1e-4 * model.height && part.getNormal(m).dot(n) > 0.9;
      };
      const cut = here.filter((w) => has.get(w)!.some(lies));
      if (cut.length && cut.every((w) => apart(v, w))) bad++;
    });
    return bad;
  };

  it('moves as the skin does, where two sheets lie in one place and part', () => {
    const torn: string[] = [];
    for (const file of files.filter((f) => f.startsWith(FOLDERS[0]))) {
      const model = read(file);
      if (!model.sheet) continue;
      for (const i of model.lods.keys()) {
        const bad = astray(model, i);
        if (bad) torn.push(`${file}, level ${i}: ${bad} corners`);
      }
    }
    expect(torn).toEqual([]);
  });

  it('has the skin’s own points, is drawn as often as the skin is, and goes with it', () => {
    const own = read('public/creatures/models/deep_one.s7m');
    const cast = own.lods[0].index.slice(0, 3);
    const model = { ...own, lods: [{ ...own.lods[0], cast }] };
    const scene = new THREE.Scene();
    const before = castSilhouettes.scene.children.length;
    const batch = createModelBatch(scene, model, 'base', 4, 'bilinear');
    const [skin, shade] = [scene.children[0], castSilhouettes.scene.children[before]].map((o) => (o as THREE.Mesh).geometry as THREE.InstancedBufferGeometry);
    expect(shade.index!.array).toBe(cast);
    expect(Object.keys(shade.attributes)).toEqual(Object.keys(skin.attributes));
    for (const [name, attribute] of Object.entries(skin.attributes)) expect(shade.attributes[name], name).toBe(attribute);
    batch.begin();
    batch.put(0);
    batch.put(0);
    expect([skin.instanceCount, shade.instanceCount]).toEqual([2, 2]);
    const gone = vi.fn();
    shade.addEventListener('dispose', gone);
    skin.dispose();
    expect(gone).toHaveBeenCalledOnce();
  });
});
