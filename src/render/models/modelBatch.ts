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
import { BREATH, FAR_READ, HALF_SEEN, MODEL_RIM, PRISM, SIGHT, SMOKE_EDGE } from '../../data/creatureFx';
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
import { ailsIn, createBodyAils } from '../ails/bodyAils';
import type { AilSkin } from '../ails/layers';
import { createWorldMaterial } from '../worldMaterial';
import { VEIL_SOLID } from '../shaders/formRibbon';
import { drawnHalf, halfSeen, veilsLast } from '../halfSeen';
import { softenVeils } from '../softVeils';
import { veilDepth, wholeDepth } from '../veilDepth';
import { formOf, hasVeils, isForm, veilPage, type FormLaid } from './formRibbons';
import type { Flesh } from './flesh';
import { fleshPage, PAGE } from './fleshPage';
import type { CreatureModel, ModelLod } from './modelFormat';
import { GLOBES_MOST } from '../shaders/globes';
import { MOMENTS, wantMoments } from '../moments';
import { emptyBox, layBounds, reachOf, type Reach } from './modelBounds';
import { echoesIn, globesOf } from './modelGlobes';
import { beyondOf } from './modelBeyond';
import { gleamOf } from './modelGleam';
import { MORPHS_OWN, morphBend, morphNames, morphOffsets, morphShades, morphTexels, morphTurn } from './modelMorphs';
import { rowLength, swells } from './modelPose';
import { partJoints } from './modelParts';
import { MODELS, type ModelFilter } from './modelSwitch';
import { partVerts, plainVerts, vertsOf, type Carried } from './modelVerts';

export interface ModelBatch {
  readonly model: CreatureModel;
  /** A row's floats: `SKIN_HEADER` texels of state, then eight floats a bone, sixteen for a body whose bones swell (modelPose.ts `skinTexels`). */
  readonly rows: Float32Array;
  /** Floats to a row. */
  readonly stride: number;
  readonly material: THREE.ShaderMaterial;
  /** What an affliction's fire, rime and boils are laid on: none for a form. */
  readonly ailSkin: AilSkin | null;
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

export function pageTexture(model: CreatureModel, page: number, filter: ModelFilter): THREE.DataTexture {
  const p = model.pages[page];
  const tex = new THREE.DataTexture(p.rgba, p.size, p.size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.name = `creature:${model.id}:${p.name}`;
  tex.magFilter = filter === 'bilinear' ? THREE.LinearFilter : THREE.NearestFilter;
  tex.minFilter = filter === 'bilinear' ? THREE.LinearMipmapLinearFilter : THREE.NearestMipmapNearestFilter;
  tex.generateMipmaps = true;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

const rawPages = new Map<string, THREE.DataTexture>();
/** The page of raw flesh of a matter and its blood (fleshPage.ts), one for all that are made of it. */
function rawPage(matter: Matter, spilt: BloodKind, filter: ModelFilter): THREE.DataTexture {
  const key = `${matter}:${spilt}:${filter}`;
  let tex = rawPages.get(key);
  if (tex) return tex;
  tex = new THREE.DataTexture(fleshPage(matter, spilt), PAGE.width, PAGE.height, THREE.RGBAFormat, THREE.UnsignedByteType);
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
  const page = pageTexture(model, (model.skins[skin] ?? model.skins.base)[0], filter);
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
  const half = !form && HALF_SEEN.has(model.id);
  const material = half ? halfSeen(dress(false, page)) : dress(!!form, page);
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
  if (turn) { // a second page one of its morphs turns the skin to (shaders/skin.ts SKIN_FRAG_TURN)
    material.defines = { ...material.defines, SKIN_TURN: String(turn.morph) };
    material.uniforms.uTurn = { value: pageTexture(model, turn.page, filter) };
    material.uniforms.uTurnFrom = { value: new THREE.Vector4(...turn.from) };
  }
  if (model.meta.lined) { // garments with nobody in them: their insides are drawn too (shaders/skin.ts SKIN_LINED)
    material.side = THREE.DoubleSide;
    material.defines = { ...material.defines, SKIN_LINED: '' };
  }
  const echo = globes && !half ? ((): THREE.ShaderMaterial => { // its after-images are not its body: one sees through them, and they are laid over the world as all that is half there (render/halfSeen.ts)
    material.defines = { ...material.defines, SKIN_ECHO: 0 };
    material.uniforms.uEcho = { value: globes.echo };
    const m = halfSeen(new THREE.ShaderMaterial({ vertexShader: material.vertexShader, fragmentShader: material.fragmentShader, vertexColors: material.vertexColors, side: material.side, uniforms: material.uniforms, defines: { ...material.defines, SKIN_ECHO: 1 } }));
    m.userData = { ...material.userData };
    return m;
  })() : null;
  const cast = new THREE.ShaderMaterial({
    uniforms: { uBones: { value: bones }, uSkinDual: { value: 1 }, uJoint: { value: joints }, uTime: material.uniforms.uTime, uDeath: material.uniforms.uDeath, uBodyScale: material.uniforms.uBodyScale, uCamPos: material.uniforms.uCamPos, uPage: { value: new THREE.Vector2(page.image.width, page.image.height) }, uCastLeast: { value: 1 - CAST.least }, ...extra, ...opening },
    vertexShader: SKIN_CAST_VERT, fragmentShader: SKIN_CAST_FRAG, side: THREE.BackSide, colorWrite: false,
    defines: { ...morphed, ...(beyond && { SKIN_BEYOND: '' }) },
  });
  interface Echo { mesh: THREE.Mesh; stands: (metres: number) => void }
  /** The after-images of the body in `geo`, where it has any. */
  const echoOf = (geo: THREE.InstancedBufferGeometry): Echo | undefined => {
    if (!echo) return undefined;
    const mesh = new THREE.Mesh(geo, echo);
    mesh.frustumCulled = false;
    mesh.name = `after-images:${model.id}`;
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, stands: drawnHalf(mesh, geo, echo) };
  };
  interface Level { geo: THREE.InstancedBufferGeometry; row: THREE.InstancedBufferAttribute; mesh: THREE.Mesh; echo?: Echo; tris: number; stands?: (metres: number) => void; more?: Level[]; again?: (own: Pick<Level, 'geo' | 'row'>) => Level }
  const level = (lod: ModelLod, i: number, ribbons: FormLaid | null, m: THREE.ShaderMaterial): Level => {
    const made = geometryOf(ribbons ? { ...plainVerts(lod), ...partVerts(model, lod), aForm: { data: ribbons.form, size: 3 } } : vertsOf(model, i), lod.index, capacity);
    if (ribbons) softenVeils(made.geo, half ? 'wind' : ribbons.layers.matter?.kind); // (bent about the body, and less and less there toward their sides; once: what shares these vertices has them soft already)
    return laid(made, ribbons, m);
  };
  const laid = ({ geo, row }: Pick<Level, 'geo' | 'row'>, ribbons: FormLaid | null, m: THREE.ShaderMaterial): Level => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.frustumCulled = false; // (the bones place it: its own box says nothing of where it is)
    mesh.name = `creature:${model.id}:${skin}`;
    scene.add(mesh);
    if (ribbons) mesh.add(veilDepth(geo, m));
    if (ribbons?.form.some((n, k) => k % 3 === 0 && n >= VEIL_SOLID)) mesh.add(wholeDepth(geo, m));
    const stands = ribbons ? veilsLast(mesh) : half ? drawnHalf(mesh, geo, m) : undefined;
    if (!ribbons) castSilhouettes.join(new THREE.Mesh(geo, cast), () => MODELS.shadows && geo.instanceCount > 0); // (a form casts no shadow: there is nothing there to stop the light)
    return { geo, row, mesh, echo: ribbons ? undefined : echoOf(geo), tris: geo.index!.count / 3, ...(stands && { stands, more: [], again: (own) => laid(own, ribbons, m) }) };
  };
  /** Where a body at this level is drawn: with the others, or, where one sees through it or through the veils it wears, in a mesh of its own over the same vertices, for they are laid one after another (render/halfSeen.ts). */
  const roomAt = (l: Level): Level => {
    if (!l.more || !l.again || l.geo.instanceCount === 0) return l;
    let free = l.more.find((o) => o.geo.instanceCount === 0);
    if (!free) {
      const geo = new THREE.InstancedBufferGeometry();
      for (const [name, verts] of Object.entries(l.geo.attributes)) if (name !== 'aRow') geo.setAttribute(name, verts);
      const row = new THREE.InstancedBufferAttribute(new Float32Array(1), 1).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aRow', row);
      geo.setIndex(l.geo.index);
      geo.instanceCount = 0;
      l.more.push((free = l.again({ geo, row })));
      all.push(free);
    }
    return free;
  };
  const reach = 1.4 * Math.max(...[0, 1, 2].map((i) => Math.max(Math.abs(model.box[i]!), Math.abs(model.box[i + 3]!)))) * Math.SQRT2; // how far from where it stands any of it may be, whatever it does
  const levels = (form ? [form.lod] : model.lods).map((lod, i) => level(lod, i, form, material));
  const veil = veils ? level(veils.lod, 0, veils, dress(true, pageTexture(model, veilPage(model), filter))) : null; // (every level of detail wears them)
  const all = veil ? [...levels, veil] : [...levels];
  // Line segments share the skin's page and bones. Only a live body supplies a row of springs.
  const fur = !__DEMO__ && model.id === 'colossus_pyramids' ? (() => {
    const width = model.bones.length;
    const data = new Float32Array(width * capacity * 4);
    const motion = new THREE.DataTexture(data, width, capacity, THREE.RGBAFormat, THREE.FloatType);
    motion.generateMipmaps = false;
    const coat = dress(false, page);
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
  const raws = new Map<string, THREE.ShaderMaterial>();
  /** What lies open in it, in the skin's own program and with all that is laid on the skin, but for its page, how wet it is, and that no realm tones it: blood has its own colour everywhere. */
  const rawOf = (matter: Matter, spilt: BloodKind): THREE.ShaderMaterial => {
    const key = `${matter}:${spilt}`;
    let m = raws.get(key);
    if (m) return m;
    const map = { value: rawPage(matter, spilt, filter) };
    m = new THREE.ShaderMaterial({
      vertexShader: material.vertexShader, fragmentShader: material.fragmentShader, vertexColors: material.vertexColors, side: material.side, defines: material.defines,
      uniforms: {
        ...material.uniforms, uMap: map, ...(material.uniforms.uTurn && { uTurn: map }), uSmoke: { value: 0 },
        uGloss: { value: new THREE.Vector3(...CUTAWAY[matter].gloss) }, uSpriteReveal: { value: new THREE.Vector2(-1, -0.5) }, uSpriteRevealMost: { value: 1 },
      },
    });
    m.userData = { ...material.userData };
    if (half) halfSeen(m);
    raws.set(key, m);
    return m;
  };
  interface CarvedMesh { geo: THREE.InstancedBufferGeometry; row: THREE.InstancedBufferAttribute; mesh: THREE.Mesh; echo?: Echo; reach: Reach | null; stands?: (metres: number) => void }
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
  const ailSkin: AilSkin | null = form ? null : { // (a form has no skin for it to cling to)
    geo: levels[levels.length - 1]!.geo,
    defines: morphed,
    uniforms: { uBones: material.uniforms.uBones, uSkinDual: material.uniforms.uSkinDual, uJoint: material.uniforms.uJoint, uGore: material.uniforms.uGore, uMap: material.uniforms.uMap, ...extra },
  };
  const ails = ailSkin && createBodyAils(scene, ailSkin); // what wraps a body in the hold of an affliction and grows on it
  let used = 0;
  let triangles = 0;
  return {
    model, rows, stride, material, ailSkin, fur: fur?.put,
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
      mesh.visible = false;
      scene.add(mesh);
      const stands = half ? drawnHalf(mesh, geo, material) : undefined;
      const shade = new THREE.Mesh(geo, cast);
      shade.frustumCulled = reach !== null;
      const leave = castSilhouettes.enlist(shade, () => MODELS.shadows && geo.instanceCount > 0, false);
      const its = { geo, row, mesh, echo: echoOf(geo), reach, stands };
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
          if (its.echo) scene.remove(its.echo.mesh);
          leave();
          geo.dispose();
        },
      };
    },
    put(lod) {
      if (used >= capacity) return -1;
      const l = roomAt(levels[Math.min(lod, levels.length - 1)]);
      l.row.setX(l.geo.instanceCount++, used);
      triangles += l.tris;
      if (veil) {
        const worn = roomAt(veil);
        worn.row.setX(worn.geo.instanceCount++, used);
        triangles += worn.tris;
      }
      return used++;
    },
    finish() {
      fur?.finish();
      if (!form) for (let o = 0; o < used * stride; o += stride) castSilhouettes.stand(rows[o + 12]!, rows[o + 13]!, rows[o + 14]!, reach * (rows[o + 8]! / model.height) + 0.5); // (a lamp's map is drawn anew where a body is: render/lampShadows.ts)
      for (const l of [...all, ...carved]) {
        l.mesh.visible = l.geo.instanceCount > 0;
        if (l.echo) l.echo.mesh.visible = l.mesh.visible && echoesIn(globes!, rows, l.row.getX(0) * stride);
        if (l.geo.instanceCount === 0) continue;
        l.row.needsUpdate = true;
        const stands = l.echo?.mesh.visible ? l.echo.stands : l.stands;
        if (!stands) continue;
        const [o, lens] = [l.row.getX(0) * stride, material.uniforms.uCamPos!.value as THREE.Vector3];
        stands(Math.hypot(rows[o + 12]! - lens.x, rows[o + 13]! + rows[o + 8]! / 2 - lens.y, rows[o + 14]! - lens.z)); // (the middle of it)
      }
      for (const c of carved) if (c.geo.instanceCount > 0) bound(c);
      if (used > 0) { // only the rows in use are sent: most are room for a crowd (2026-12-25)
        bones.clearUpdateRanges();
        for (let r = 0; r < used; r++) bones.addUpdateRange(r * stride, stride);
        bones.needsUpdate = true;
      }
      if (used > 0 && globes) wantMoments();
      if (ails) {
        ails.begin();
        for (let r = 0, o = 0; r < used; r++, o += stride) ails.lay(r, rows[o + 8]!, ailsIn(rows, o), rows[o + 10]! / 6.2832);
        ails.finish();
      }
      material.uniforms.uSkinDual.value = cast.uniforms.uSkinDual.value = MODELS.dual;
      layNightRead(model.id, material.uniforms.uNightSky.value, material.uniforms.uNightMoon.value); // a body beyond any lantern
      if (veil) (veil.mesh.material as THREE.ShaderMaterial).uniforms.uSkinDual.value = MODELS.dual;
    },
  };
}
