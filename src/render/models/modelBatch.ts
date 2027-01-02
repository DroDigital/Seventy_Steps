/**
 * Every creature of one model drawn at once (docs/CREATURE_MODELS.md, "Drawing"): an instanced mesh for each level of detail, in
 * the world's material with its skinning block (shaders/skin.ts), and a float texture with a row for each creature: its state and
 * its bones' places in the world. The same geometry is drawn again, depth only and by its far faces, into the moon's, the
 * lantern's and the lamps' shadow maps (render/silhouetteCasters.ts), so a body casts its own shape and takes its own shadow. A form
 * (the bodiless plan) is drawn the same way from its ribbons laid out as one level (formRibbons.ts), both faces, and casts nothing;
 * a body's veils over it (the same ribbons beside a mesh) are drawn so too, from its row, on their own page, at every level.
 * What a blade has parted (flesh.ts) is a mesh of its own from then on, drawn from a row like any other: `carve`.
 */

import * as THREE from 'three';
import { BREATH, FAR_READ, MODEL_RIM, PALEST_SHOULDER, PICTURE_GLEAM, PICTURE_LIGHT, PRISM, SIGHT, SMOKE_EDGE } from '../../data/creatureFx';
import { CAST } from '../../data/fxTuning';
import { BLOOD, goreOf, type BloodKind } from '../../data/gore';
import type { Matter } from '../../data/impact';
import { CUTAWAY } from '../../data/stumpTuning';
import { castSilhouettes } from '../silhouetteCasters';
import { DEATH_KEYS, deathKey } from '../../data/bossDeaths';
import { MORPH_ROW, SKIN_PARTS } from '../shaders/skin';
import { SKIN_CAST_FRAG, SKIN_CAST_VERT } from '../shaders/skinCast';
import { UV_PER_TEXTURE } from '../textures';
import { furGeometry, type FurState } from './colossusFur';
import { layNightRead } from '../nightRead';
import { createWorldMaterial, worldUniforms } from '../worldMaterial';
import { formOf, hasVeils, isForm, veilPage, type FormLaid } from './formRibbons';
import type { Flesh } from './flesh';
import { fleshPage, PAGE } from './fleshPage';
import type { CreatureModel, ModelLod } from './modelFormat';
import { GLOBES_MOST } from '../shaders/globes';
import { MOMENTS, wantMoments } from '../moments';
import { emptyBox, layBounds, reachOf, type Reach } from './modelBounds';
import { globesOf } from './modelGlobes';
import { beyondOf } from './modelBeyond';
import { gleamOf } from './modelGleam';
import { MORPHS_OWN, morphBend, morphNames, morphOffsets, morphShades, morphTexels, morphTurn } from './modelMorphs';
import { rowLength, swells } from './modelPose';
import { partJoints } from './modelParts';
import { sheetsOf, skinsWorn } from './modelSheet';
import { MODELS, type ModelFilter } from './modelSwitch';
import { partVerts, plainVerts, vertsOf, type Carried } from './modelVerts';

export interface ModelBatch {
  readonly model: CreatureModel;
  /** A row's floats: `SKIN_HEADER` texels of state, then eight floats a bone, sixteen for a body whose bones swell (modelPose.ts `skinTexels`). */
  readonly rows: Float32Array;
  /** Floats to a row. */
  readonly stride: number;
  readonly material: THREE.ShaderMaterial;
  begin(): void;
  /** A creature to draw at level of detail `lod`: its row, or -1 when the batch is full. */
  put(lod: number): number;
  fur?: (row: number, lod: number, state: FurState, joints: Float32Array, dt: number, scale: number) => void;
  /** A mesh for one body alone, that a blade has parted: its skin in the creature's own page, what lies open in the raw flesh of its matter, wet with its blood. */
  carve(flesh: Flesh, matter: Matter, spilt: BloodKind): Carved;
  finish(): void;
  /** Triangles asked of the picture this frame (not the shadow maps'). */
  readonly triangles: number;
}

/** What is left of a body, or what has come off it, as it is drawn: always at its finest. */
export interface Carved {
  /** To be drawn this frame: its row, or -1 when the batch is full. */
  put(): number;
  /** The blood in it has come up (fleshPage.ts `redden`): its page's places are sent anew. */
  reddened(): void;
  /** It is gone for good. */
  drop(): void;
}

/** Its vertices and faces as the graphics card has them, for so many of it at once. */
export function geometryOf(carried: Readonly<Record<string, Carried>>, index: Uint16Array | Uint32Array, capacity: number): { geo: THREE.InstancedBufferGeometry; row: THREE.InstancedBufferAttribute } {
  const geo = new THREE.InstancedBufferGeometry();
  for (const [name, { data, size, scaled }] of Object.entries(carried)) geo.setAttribute(name, new THREE.BufferAttribute(data, size, !!scaled));
  const row = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aRow', row);
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.instanceCount = 0;
  return { geo, row };
}

/** What a level casts its shadow by, drawn as often as the level is: the same points, by the triangles it had before its skin was cut along its pictures'
 * islands. They lie in the very same surface, and there are half as many (2027-01-02: what is drawn into the world is drawn into a dozen maps as well). */
function castingOf(geo: THREE.InstancedBufferGeometry, cast: Uint16Array | Uint32Array): THREE.InstancedBufferGeometry {
  const shade = new THREE.InstancedBufferGeometry();
  for (const [name, attribute] of Object.entries(geo.attributes)) shade.setAttribute(name, attribute);
  shade.setIndex(new THREE.BufferAttribute(cast, 1));
  Object.defineProperty(shade, 'instanceCount', { get: () => geo.instanceCount });
  geo.addEventListener('dispose', () => shade.dispose());
  return shade;
}

/** A page as a texture; `standIn`: one that stands in for a sheet (modelSheet.ts), whose alpha runs the other way about. */
export function pageTexture(model: CreatureModel, page: number, filter: ModelFilter, standIn = false): THREE.DataTexture {
  const p = model.pages[page];
  const tex = new THREE.DataTexture(standIn ? p.rgba.map((v, i) => (i % 4 === 3 ? 255 - v : v)) : p.rgba, p.size, p.size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.name = `creature:${model.id}:${p.name}`;
  tex.magFilter = filter === 'bilinear' ? THREE.LinearFilter : THREE.NearestFilter;
  tex.minFilter = filter === 'bilinear' ? THREE.LinearMipmapLinearFilter : THREE.NearestMipmapNearestFilter;
  tex.generateMipmaps = true;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

const rawPages = new Map<string, THREE.DataTexture>();
/** The page of raw flesh of a matter and its blood (fleshPage.ts), one for all that are made of it. `sheeted`: for a body that wears a sheet, whose alpha runs the other way about (as `pageTexture`'s `standIn`). */
function rawPage(matter: Matter, spilt: BloodKind, filter: ModelFilter, sheeted: boolean): THREE.DataTexture {
  const key = `${matter}:${spilt}:${filter}:${sheeted}`;
  let tex = rawPages.get(key);
  if (tex) return tex;
  const rgba = fleshPage(matter, spilt);
  tex = new THREE.DataTexture(sheeted ? rgba.map((v, i) => (i % 4 === 3 ? 255 - v : v)) : rgba, PAGE.width, PAGE.height, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.name = `flesh:${matter}:${spilt}`;
  tex.magFilter = filter === 'bilinear' ? THREE.LinearFilter : THREE.NearestFilter;
  tex.minFilter = filter === 'bilinear' ? THREE.LinearMipmapLinearFilter : THREE.NearestMipmapNearestFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  rawPages.set(key, tex);
  return tex;
}

/** The parts of `model` named, as bits by part index (shaders/skin.ts `uBreath`). */
function partBits(model: CreatureModel, names: readonly string[]): number {
  return model.parts.reduce((bits, p, i) => (names.includes(p.name) ? bits + 2 ** i : bits), 0);
}

/** A batch of `model` in the skin `skin` (its variant's pages), for at most `capacity` creatures at once. `wrong`: how far its tier refuses to hold its shape (render/eldritch.ts). */
export function createModelBatch(scene: THREE.Scene, model: CreatureModel, skin: string, capacity: number, filter: ModelFilter, wrong = 0): ModelBatch {
  const stride = rowLength(model);
  const rows = new Float32Array(stride * capacity);
  const bones = new THREE.DataTexture(rows, stride / 4, capacity, THREE.RGBAFormat, THREE.FloatType);
  bones.magFilter = bones.minFilter = THREE.NearestFilter;
  bones.generateMipmaps = false;
  const { sheet } = model; // (it wears its generator's own pictures, and its pages only till they are in)
  const pageOf = (at: number): THREE.DataTexture => pageTexture(model, at, sheet ? 'bilinear' : filter, !!sheet);
  const page = pageOf((model.skins[skin] ?? model.skins.base)[0]);
  const form = isForm(model) ? formOf(model) : null;
  const veils = hasVeils(model) ? formOf(model) : null; // a form's veils over a body (formRibbons.ts hasVeils), drawn from the same rows
  const globes = globesOf(model);
  const whirl = model.meta.whirl as { bone: number; at: number[]; axis: number[]; across: number[]; r: number } | undefined;
  const joints = Array.from({ length: SKIN_PARTS.most }, (_, i) => { // each part's joint: what is cut away is drawn there (shaders/skin.ts)
    const j = partJoints(model)[i];
    return j ? new THREE.Vector4(j.at[0], j.at[1], j.at[2], j.bone) : new THREE.Vector4();
  });
  const beyond = beyondOf(model);
  const gleam = gleamOf(model);
  const own = deathKey(model.id);
  const opening: Record<string, THREE.IUniform> = beyond ? {
    uBeyondAt: { value: new THREE.Vector4(beyond.at, beyond.frame, beyond.deep, 0) },
    uBeyondRect: { value: new THREE.Vector4(...beyond.outline) },
    uBeyondDeep: { value: new THREE.Vector3(...beyond.deepAt) },
  } : {};
  const dress = (ribbons: boolean, map: THREE.DataTexture): THREE.ShaderMaterial => {
    const m = createWorldMaterial({ texture: 'flesh', vertexColors: true, character: 'creature', skinned: true, form: ribbons, coat: !ribbons, uvScale: [UV_PER_TEXTURE, UV_PER_TEXTURE], eldritch: wrong, bodyScale: model.height });
    m.uniforms.uMap.value = map;
    if (sheet && !ribbons) {
      m.defines = { ...m.defines, SKIN_SHEET: '' };
      m.uniforms.uGrain = { value: new THREE.Vector2(...sheet.grain) };
      const pale = PICTURE_GLEAM[model.id];
      m.uniforms.uSpriteVivid = { value: new THREE.Vector2(PICTURE_LIGHT.vivid[0], pale ?? PICTURE_LIGHT.vivid[1]) };
      m.uniforms.uPictureShoulder = { value: new THREE.Vector2(...(pale === undefined ? [PICTURE_LIGHT.shoulder, 1] as const : PALEST_SHOULDER)) };
    }
    m.uniforms.uBones.value = bones;
    m.uniforms.uModelRim.value = skin === 'eldritch' ? MODEL_RIM[model.id] ?? 1 : 0;
    m.uniforms.uSmoke.value = SMOKE_EDGE[model.id] ?? 0; // an edge of smoke (data/creatureFx.ts)
    const breath = BREATH[model.id]; // the colour its parts change as it breathes (data/creatureFx.ts)
    if (breath) (m.uniforms.uBreath.value as THREE.Vector3).set(partBits(model, breath.tinge), partBits(model, breath.rings), breath.hertz);
    const sight = SIGHT[model.id]; // parts whose colour is not certain (data/creatureFx.ts)
    if (sight) {
      m.defines = { ...m.defines, SKIN_SIGHT: '' };
      Object.assign(m.uniforms, { uSightParts: { value: partBits(model, sight.parts) }, uSightTints: { value: sight.tints.map((t) => new THREE.Vector3(...t)) }, uSightPatch: { value: sight.patch } });
    }
    const prism = PRISM[model.id]; // cloth that splits the light (data/creatureFx.ts)
    if (prism && !ribbons) {
      m.defines = { ...m.defines, SKIN_PRISM: '' };
      m.uniforms.uPrism = { value: new THREE.Vector2(partBits(model, prism.parts), prism.share) };
    }
    if (globes) { // a body of globes: its film, and this place in each a moment off (shaders/globes.ts)
      m.defines = { ...m.defines, SKIN_GLOBE: '' };
      const balls = new THREE.DataTexture(new Float32Array(Array.from({ length: GLOBES_MOST }, (_, k) => globes.balls[k] ?? [0, 0, 0, 1]).flat()), GLOBES_MOST, 1, THREE.RGBAFormat, THREE.FloatType);
      balls.magFilter = balls.minFilter = THREE.NearestFilter;
      balls.needsUpdate = true;
      Object.assign(m.uniforms, { uBalls: { value: balls }, uGlobeRing: { value: globes.ring }, ...MOMENTS });
    }
    if (whirl) { // what stands in a hollow of it (shaders/whirl.ts)
      m.defines = { ...m.defines, SKIN_WHIRL: '' };
      const v = (a: readonly number[]) => ({ value: new THREE.Vector3(a[0], a[1], a[2]) });
      Object.assign(m.uniforms, { uWhirl: { value: new THREE.Vector4(whirl.bone, model.bones[whirl.bone].parent, whirl.r, 0) }, uWhirlAt: v(whirl.at), uWhirlAxis: v(whirl.axis), uWhirlAcross: v(whirl.across) });
    }
    m.uniforms.uDeath.value = own === undefined ? -1 : DEATH_KEYS.indexOf(own); // a horror's own death (shaders/deathModel.ts)
    const far = FAR_READ[model.id]; // how it still reads far off (data/creatureFx.ts)
    if (far) {
      (m.uniforms.uFarRead.value as THREE.Vector4).set(far.from, far.to, far.sheen, 0);
      m.uniforms.uFarMarks.value = far.marks;
      (m.uniforms.uFarGlow.value as THREE.Vector3).set(...(far.halos?.rgb ?? [0, 0, 0])).multiplyScalar(far.glow);
    }
    const spilt = goreOf(model.id)[1];
    if (spilt !== 'none') (m.uniforms.uGore.value as THREE.Color).setRGB(...BLOOD[spilt]); // what its wounds and stumps show (data/gore.ts)
    m.uniforms.uJoint.value = joints;
    if (beyond) { // an opening on somewhere else, with what stands past it (shaders/beyond.ts)
      m.defines = { ...m.defines, SKIN_BEYOND: '' };
      Object.assign(m.uniforms, opening);
    }
    if (gleam) m.defines = { ...m.defines, SKIN_GLEAM: '' }; // a light carried in a thing of its own (shaders/gleam.ts)
    if (swells(model)) m.defines = { ...m.defines, SKIN_SCALES: '' }; // (its rows' bones are four texels: a veil reads them as the body does)
    return m;
  };
  const material = dress(!!form, page);
  const dressed = [material]; // what wears its skin: the body, and the Colossus's coat
  const soft = model.lods.map((_, i) => morphOffsets(model, i));
  const morphed: Record<string, string> = (soft[0]?.length ?? 0) === 0 ? {} : morphNames(model)[0] === 'quiver' ? { SKIN_MORPHS: '', SKIN_QUIVER: '' } : { SKIN_MORPHS: '' }; // (a soft body's first morph its quiver: shaders/skin.ts)
  const more = morphTexels(model, MORPH_ROW); // its morphs past the fourth, from a texture (2026-12-12)
  const extra: Record<string, THREE.IUniform> = {};
  if (more) {
    morphed.SKIN_MORPHS_MORE = String(morphNames(model).length - MORPHS_OWN);
    const tex = new THREE.DataTexture(more.data, more.width, more.height, THREE.RGBAFormat, THREE.FloatType);
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    extra.uMorphs = { value: tex };
    extra.uMorphVerts = { value: more.verts };
    Object.assign(material.uniforms, extra);
  }
  if (swells(model)) morphed.SKIN_SCALES = ''; // its bones swell (a clip's `scale` tracks: shaders/skin.ts)
  if (globes) morphed.SKIN_GLOBE = '';
  material.defines = { ...material.defines, ...morphed };
  const shades = morphShades(model);
  if (shades) { // its morphs darken the skin they move (shaders/skin.ts SKIN_SHADE: the drawn body's alone, not its shadow's)
    material.defines = { ...material.defines, SKIN_SHADE: '' };
    material.uniforms.uMorphShade = { value: new THREE.Vector4(...shades) };
  }
  const bend = morphBend(model, 0);
  if (bend) material.defines = { ...material.defines, SKIN_BEND: String(bend.morph) };
  const turn = morphTurn(model);
  let turned: THREE.DataTexture | null = null;
  if (turn) { // a second page one of its morphs turns the skin to (shaders/skin.ts SKIN_FRAG_TURN)
    material.defines = { ...material.defines, SKIN_TURN: String(turn.morph) };
    turned = pageOf(turn.page);
    material.uniforms.uTurn = { value: turned };
    material.uniforms.uTurnFrom = { value: new THREE.Vector4(...turn.from) };
  }
  if (model.meta.lined) { // garments with nobody in them: their insides are drawn too (shaders/skin.ts SKIN_LINED)
    material.side = THREE.DoubleSide;
    material.defines = { ...material.defines, SKIN_LINED: '' };
  }
  const cast = new THREE.ShaderMaterial({
    uniforms: { uBones: { value: bones }, uSkinDual: { value: 1 }, uJoint: { value: joints }, uTime: material.uniforms.uTime, uDeath: material.uniforms.uDeath, uBodyScale: material.uniforms.uBodyScale, uCamPos: material.uniforms.uCamPos, uPage: { value: new THREE.Vector2(...(sheet?.grain ?? [page.image.width, page.image.height])) }, uCastLeast: { value: 1 - CAST.least }, ...extra, ...opening },
    vertexShader: SKIN_CAST_VERT, fragmentShader: SKIN_CAST_FRAG, side: THREE.BackSide, colorWrite: false,
    defines: { ...morphed, ...(beyond && { SKIN_BEYOND: '' }) },
  });
  let drawnBy: THREE.WebGLRenderer | null = null; // whose graphics card its sheet is to be on: known from the first frame it is drawn in
  const level = (lod: ModelLod, i: number, ribbons: FormLaid | null, m: THREE.ShaderMaterial) => {
    const { geo, row } = geometryOf(ribbons ? { ...plainVerts(lod), ...partVerts(model, lod), aForm: { data: ribbons.form, size: 3 } } : vertsOf(model, i), lod.index, capacity);
    const mesh = new THREE.Mesh(geo, m);
    mesh.frustumCulled = false; // (the bones place it: its own box says nothing of where it is)
    mesh.name = `creature:${model.id}:${skin}`;
    if (sheet) {
      mesh.userData.pages = turned ? [page, turned] : [page]; // (what it wears till its sheet is whole: a stage that lets it go lets them go: render/beastStage.ts)
      mesh.onBeforeRender = (renderer) => { // its sheet is asked for as it is first drawn: a loading waits for what has been asked for
        if (drawnBy !== renderer) wear((drawnBy = renderer));
      };
    }
    scene.add(mesh);
    if (!ribbons) castSilhouettes.join(new THREE.Mesh(lod.cast ? castingOf(geo, lod.cast) : geo, cast), () => MODELS.shadows && geo.instanceCount > 0); // (a form casts no shadow: there is nothing there to stop the light)
    return { geo, row, mesh, tris: lod.tris };
  };
  const reach = 1.4 * Math.max(...[0, 1, 2].map((i) => Math.max(Math.abs(model.box[i]!), Math.abs(model.box[i + 3]!)))) * Math.SQRT2; // how far from where it stands any of it may be, whatever it does
  const levels = (form ? [form.lod] : model.lods).map((lod, i) => level(lod, i, form, material));
  const veil = veils ? level(veils.lod, 0, veils, dress(true, pageTexture(model, veilPage(model), filter))) : null; // (every level of detail wears them)
  const all = veil ? [...levels, veil] : levels;
  // Line segments share the skin's page and bones. Only a live body supplies a row of springs.
  const fur = !__DEMO__ && model.id === 'colossus_pyramids' ? (() => {
    const width = model.bones.length;
    const data = new Float32Array(width * capacity * 4);
    const motion = new THREE.DataTexture(data, width, capacity, THREE.RGBAFormat, THREE.FloatType);
    motion.generateMipmaps = false;
    const coat = dress(false, page);
    dressed.push(coat);
    coat.defines = { ...material.defines, COLOSSUS_FUR: '' };
    coat.uniforms.uFurMotion = { value: motion };
    const locks = model.lods.map((lod, i) => {
      const geo = furGeometry(model, lod, i, soft[i]);
      const row = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aRow', row);
      const lines = new THREE.LineSegments(geo, coat);
      lines.frustumCulled = false;
      lines.name = 'colossus:fur:' + i;
      scene.add(lines);
      return { geo, row, lines };
    });
    return {
      begin() { for (const l of locks) l.geo.instanceCount = 0; },
      put(row: number, lod: number, state: FurState, joints: Float32Array, dt: number, scale: number) {
        const l = locks[lod];
        l.row.setX(l.geo.instanceCount++, row);
        state(joints, dt, scale, data, row * width * 4);
      },
      finish() {
        let visible = false;
        for (const l of locks) {
          l.lines.visible = l.geo.instanceCount > 0;
          if (l.lines.visible) {
            l.row.needsUpdate = true;
            visible = true;
          }
        }
        if (visible) motion.needsUpdate = true;
        coat.uniforms.uSkinDual.value = MODELS.dual;
      },
    };
  })() : undefined;
  const worn = sheet ? skinsWorn(model, skin) : [];
  const wear = (renderer: THREE.WebGLRenderer): void => {
    const store = sheetsOf(renderer);
    const whole = store.take(model, worn[0]) ?? page;
    for (const m of dressed) m.uniforms.uMap.value = whole;
    if (turned) material.uniforms.uTurn.value = store.take(model, worn[1]) ?? turned;
  };
  const raws = new Map<string, THREE.ShaderMaterial>();
  /** What lies open in it, in the skin's own program and with all that is laid on the skin, but for its page, how wet it is, and that no realm tones it: blood has its own colour everywhere. */
  const rawOf = (matter: Matter, spilt: BloodKind): THREE.ShaderMaterial => {
    const key = `${matter}:${spilt}`;
    let m = raws.get(key);
    if (m) return m;
    const map = { value: rawPage(matter, spilt, filter, !!sheet) };
    m = new THREE.ShaderMaterial({
      vertexShader: material.vertexShader, fragmentShader: material.fragmentShader, vertexColors: material.vertexColors, side: material.side, defines: material.defines,
      uniforms: {
        ...material.uniforms, uMap: map, ...(material.uniforms.uTurn && { uTurn: map }), uSmoke: { value: 0 },
        uGloss: { value: new THREE.Vector3(...CUTAWAY[matter].gloss) }, uSpriteReveal: { value: new THREE.Vector2(-1, -0.5) }, uSpriteRevealMost: { value: 1 },
        ...(sheet && { uGrain: { value: new THREE.Vector2(PAGE.width, PAGE.height) }, uSpriteVivid: worldUniforms.uSpriteVivid }), // (flesh is one and the same in a body that wears its generator's pictures and in one that does not)
      },
    });
    m.userData = { ...material.userData };
    raws.set(key, m);
    return m;
  };
  interface CarvedMesh { geo: THREE.InstancedBufferGeometry; row: THREE.InstancedBufferAttribute; mesh: THREE.Mesh; reach: Reach | null }
  const carved = new Set<CarvedMesh>();
  /** Tells the pictures where what a blade has parted lies now: one that does not look its way leaves it out. */
  const bound = ({ geo, row, reach }: CarvedMesh): void => {
    if (!reach) return;
    const box = emptyBox();
    for (let i = 0; i < geo.instanceCount; i++) layBounds(reach, rows, row.getX(i) * stride, box);
    const [x0, y0, z0, x1, y1, z1] = box;
    geo.boundingSphere!.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    geo.boundingSphere!.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
  };
  let used = 0;
  let triangles = 0;
  return {
    model, rows, stride, material, fur: fur?.put,
    get triangles() { return triangles; },
    begin() {
      fur?.begin();
      used = 0;
      triangles = 0;
      for (const l of all) l.geo.instanceCount = 0;
      for (const c of carved) c.geo.instanceCount = 0;
    },
    carve(flesh, matter, spilt) {
      const { geo, row } = geometryOf(flesh.carried, flesh.index, 2); // (a body whose death leaves some of it behind is drawn twice: modelRemains.ts)
      geo.addGroup(0, flesh.raw, 0);
      geo.addGroup(flesh.raw, flesh.index.length - flesh.raw, 1);
      const reach = own === undefined && !beyond ? reachOf(model, flesh.carried, flesh.index, wrong) : null; // (a horror's own death moves its flesh as no bone does: shaders/deathModel.ts)
      geo.boundingSphere = new THREE.Sphere();
      const mesh = new THREE.Mesh(geo, [material, rawOf(matter, spilt)]);
      mesh.frustumCulled = reach !== null;
      mesh.name = `creature:${model.id}:${skin}:cut`;
      if (sheet) mesh.onBeforeRender = (renderer) => { if (drawnBy !== renderer) wear((drawnBy = renderer)); }; // (as the whole body's levels ask)
      mesh.visible = false;
      scene.add(mesh);
      const shade = new THREE.Mesh(geo, cast);
      shade.frustumCulled = reach !== null;
      const leave = castSilhouettes.enlist(shade, () => MODELS.shadows && geo.instanceCount > 0, false);
      const its = { geo, row, mesh, reach };
      carved.add(its);
      return {
        put() {
          if (used >= capacity || geo.instanceCount >= row.count || !carved.has(its)) return -1;
          row.setX(geo.instanceCount++, used);
          triangles += flesh.index.length / 3;
          return used++;
        },
        reddened() {
          geo.getAttribute('uv').needsUpdate = true;
        },
        drop() {
          if (!carved.delete(its)) return;
          scene.remove(mesh);
          leave();
          geo.dispose();
        },
      };
    },
    put(lod) {
      if (used >= capacity) return -1;
      const l = levels[Math.min(lod, levels.length - 1)];
      l.row.setX(l.geo.instanceCount++, used);
      triangles += l.tris;
      if (veil) (veil.row.setX(veil.geo.instanceCount++, used), (triangles += veil.tris));
      return used++;
    },
    finish() {
      fur?.finish();
      if (!form) for (let o = 0; o < used * stride; o += stride) castSilhouettes.stand(rows[o + 12]!, rows[o + 13]!, rows[o + 14]!, reach * (rows[o + 8]! / model.height) + 0.5); // (a lamp's map is drawn anew where a body is: render/lampShadows.ts)
      for (const l of [...all, ...carved]) {
        l.mesh.visible = l.geo.instanceCount > 0;
        if (l.geo.instanceCount > 0) l.row.needsUpdate = true;
      }
      for (const c of carved) if (c.geo.instanceCount > 0) bound(c);
      if (used > 0) { // only the rows in use are sent: most are room for a crowd (2026-12-25)
        bones.clearUpdateRanges();
        for (let r = 0; r < used; r++) bones.addUpdateRange(r * stride, stride);
        bones.needsUpdate = true;
      }
      if (used > 0 && globes) wantMoments();
      if (used > 0 && sheet && drawnBy) wear(drawnBy);
      material.uniforms.uSkinDual.value = cast.uniforms.uSkinDual.value = MODELS.dual;
      layNightRead(model.id, material.uniforms.uNightSky.value, material.uniforms.uNightMoon.value); // a body beyond any lantern
      if (veil) (veil.mesh.material as THREE.ShaderMaterial).uniforms.uSkinDual.value = MODELS.dual;
    },
  };
}
