/**
 * Every creature of one model drawn at once (docs/CREATURE_MODELS.md, "Drawing"): an instanced mesh for each level of detail, in
 * the world's material with its skinning block (shaders/skin.ts), and a float texture with a row for each creature: its state and
 * its bones' places in the world. The same geometry is drawn again, depth only and by its far faces, into the moon's, the
 * lantern's and the lamps' shadow maps (render/silhouetteCasters.ts), so a body casts its own shape and takes its own shadow. A form
 * (the bodiless plan) is drawn the same way from its ribbons laid out as one level (formRibbons.ts), both faces, and casts nothing;
 * a body's veils over it (the same ribbons beside a mesh) are drawn so too, from its row, on their own page, at every level.
 */

import * as THREE from 'three';
import { BREATH, FAR_READ, MODEL_RIM, PICTURE_LIGHT, PRISM, SIGHT, SMOKE_EDGE } from '../../data/creatureFx';
import { CAST } from '../../data/fxTuning';
import { BLOOD, goreOf } from '../../data/gore';
import { castSilhouettes } from '../silhouetteCasters';
import { DEATH_KEYS, deathKey } from '../../data/bossDeaths';
import { MORPH_ROW, SKIN_BONE, SKIN_HEADER, SKIN_PARTS } from '../shaders/skin';
import { SKIN_CAST_FRAG, SKIN_CAST_VERT } from '../shaders/skinCast';
import { UV_PER_TEXTURE } from '../textures';
import { furGeometry, type FurState } from './colossusFur';
import { layNightRead } from '../nightRead';
import { createWorldMaterial } from '../worldMaterial';
import { formOf, hasVeils, isForm, veilPage, type FormLaid } from './formRibbons';
import type { CreatureModel, ModelLod } from './modelFormat';
import { GLOBES_MOST } from '../shaders/globes';
import { MOMENTS, wantMoments } from '../moments';
import { globesOf } from './modelGlobes';
import { beyondOf, beyondVerts, type Beyond } from './modelBeyond';
import { gleamOf, gleamVerts, type Gleam } from './modelGleam';
import { MORPHS_OWN, morphBend, morphNames, morphOffsets, morphShades, morphTexels, morphTurn } from './modelMorphs';
import { swells } from './modelPose';
import { partJoints } from './modelParts';
import { sheetsOf, sheetSkin } from './modelSheet';
import { MODELS, type ModelFilter } from './modelSwitch';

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
  finish(): void;
  /** Triangles asked of the picture this frame (not the shadow maps'). */
  readonly triangles: number;
  /** Whose graphics card its sheet is on, once it has been drawn; null for a body without one. */
  readonly drawnBy: THREE.WebGLRenderer | null;
}

function geometryOf(lod: ModelLod, capacity: number, morphs: readonly Float32Array[], morphAt = -1, beyond: Beyond | null = null, gleam: Gleam | null = null): { geo: THREE.InstancedBufferGeometry; row: THREE.InstancedBufferAttribute } {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(lod.pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(lod.nrm, 4, true));
  geo.setAttribute('uv', new THREE.BufferAttribute(lod.uv, 2, true));
  const shade = new Uint8Array(lod.verts * 3);
  for (let i = 0; i < lod.verts; i++) shade[i * 3] = shade[i * 3 + 1] = shade[i * 3 + 2] = lod.ao[i];
  geo.setAttribute('color', new THREE.BufferAttribute(shade, 3, true)); // the occlusion baked into each vertex, as the world's vertex colours are
  geo.setAttribute('aSkinIndex', new THREE.BufferAttribute(lod.bones, 4, false));
  geo.setAttribute('aSkinWeight', new THREE.BufferAttribute(lod.weights, 4, true));
  geo.setAttribute('aPart', new THREE.BufferAttribute(lod.part, 1, false));
  if (beyond) geo.setAttribute('aBeyond', new THREE.BufferAttribute(beyondVerts(beyond, lod.part), 1, false)); // what its part is to the opening it carries (shaders/beyond.ts)
  if (gleam) geo.setAttribute('aGleam', new THREE.BufferAttribute(gleamVerts(gleam, lod.part), 1, false)); // what is lit from within (shaders/gleam.ts)
  morphs.slice(0, MORPHS_OWN).forEach((m, i) => geo.setAttribute(`aMorph${i}`, new THREE.BufferAttribute(m, 3))); // a soft body's (shaders/skin.ts SKIN_MORPHS: four, the absent ones none)
  for (let i = morphs.length; morphs.length > 0 && i < MORPHS_OWN; i++) geo.setAttribute(`aMorph${i}`, new THREE.BufferAttribute(new Float32Array(lod.verts * 3), 3));
  if (morphAt >= 0) geo.setAttribute('aMorphAt', new THREE.BufferAttribute(Float32Array.from({ length: lod.verts }, (_, v) => morphAt + v), 1)); // its texels in the morphs past the fourth (SKIN_MORPHS_MORE)
  const row = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aRow', row);
  geo.setIndex(new THREE.BufferAttribute(lod.index, 1));
  geo.instanceCount = 0;
  return { geo, row };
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

/** The parts of `model` named, as bits by part index (shaders/skin.ts `uBreath`). */
function partBits(model: CreatureModel, names: readonly string[]): number {
  return model.parts.reduce((bits, p, i) => (names.includes(p.name) ? bits + 2 ** i : bits), 0);
}

/** A batch of `model` in the skin `skin` (its variant's pages), for at most `capacity` creatures at once. `wrong`: how far its tier refuses to hold its shape (render/eldritch.ts). */
export function createModelBatch(scene: THREE.Scene, model: CreatureModel, skin: string, capacity: number, filter: ModelFilter, wrong = 0): ModelBatch {
  const stride = (SKIN_HEADER + model.bones.length * (swells(model) ? SKIN_BONE.swollen : SKIN_BONE.plain)) * 4;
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
      m.uniforms.uSpriteVivid = { value: new THREE.Vector2(...PICTURE_LIGHT.vivid) };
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
    const own = deathKey(model.id);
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
    const { geo, row } = geometryOf(lod, capacity, ribbons ? [] : soft[i], !ribbons && more ? more.start[i] : -1, beyond, gleam);
    if (ribbons) geo.setAttribute('aForm', new THREE.BufferAttribute(ribbons.form, 3));
    if (!ribbons && bend) geo.setAttribute('aBend', new THREE.BufferAttribute(morphBend(model, i)!.turns, 3)); // a shape pressed in it is lit as one (shaders/skin.ts SKIN_BEND)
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
    if (!ribbons) castSilhouettes.join(new THREE.Mesh(geo, cast), () => MODELS.shadows && geo.instanceCount > 0); // (a form casts no shadow: there is nothing there to stop the light)
    return { geo, row, mesh, tris: lod.tris };
  };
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
  const names = Object.keys(model.skins);
  const wear = (renderer: THREE.WebGLRenderer): void => {
    const store = sheetsOf(renderer);
    const whole = store.take(model, sheetSkin(sheet!, names, skin)) ?? page;
    for (const m of dressed) m.uniforms.uMap.value = whole;
    if (turned) material.uniforms.uTurn.value = store.take(model, model.pages[turn!.page].name) ?? turned;
  };
  let used = 0;
  let triangles = 0;
  return {
    model, rows, stride, material, fur: fur?.put,
    get triangles() { return triangles; },
    get drawnBy() { return drawnBy; },
    begin() {
      fur?.begin();
      used = 0;
      triangles = 0;
      for (const l of all) l.geo.instanceCount = 0;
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
      for (const l of all) {
        l.mesh.visible = l.geo.instanceCount > 0;
        if (l.geo.instanceCount > 0) l.row.needsUpdate = true;
      }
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
