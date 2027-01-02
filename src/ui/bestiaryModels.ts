/**
 * `?bestiary`'s cards for the creatures that have a model (docs/CREATURE_MODELS.md §7: models show in `?bestiary`): the body
 * itself, turning, played through its clips in the game's own material, where the sprite's frames would cycle. One small renderer
 * serves every card, as the colossi's does.
 */

import * as THREE from 'three';
import { castOf, type Cast } from '../data/motion/casts';
import type { Variant } from '../data/registry';
import type { EntityDef } from '../data/schema';
import { FX } from '../data/tuning';
import { createModelBatch, type ModelBatch } from '../render/models/modelBatch';
import type { CreatureModel } from '../render/models/modelFormat';
import { loadCreatureModels, loadedModel } from '../render/models/modelLoad';
import { livingPlayer } from '../render/models/modelLiving';
import type { ModelPlayer, PlayInput } from '../render/models/modelPlayer';
import { boneMatrices, createScratch, skinTexels } from '../render/models/modelPose';
import { MODELS } from '../render/models/modelSwitch';
import { SKIN_HEADER, SKIN_MORPH } from '../render/shaders/skin';
import { worldUniforms } from '../render/worldMaterial';
import { toCombatant } from '../systems/creatures';

const SIZE = 192;
/** What a card plays, in turn: a state, for how many frames, and what the game would tell the player of it. */
const SHOW: readonly [string, number, Partial<PlayInput>][] = [
  ['idle', 150, {}], ['walk', 110, { travelled: 1.1 / 60 }], ['run', 90, { travelled: 3.8 / 60 }], ['turn', 60, { turned: 0.03 }],
  ['attack', 0, { kind: 'attack' }], ['idle', 30, {}], ['stagger', 0, { kind: 'reaction', move: 'stagger' }], ['idle', 40, {}], ['death', 0, { kind: 'death', move: 'death' }],
];

interface Card {
  ctx: CanvasRenderingContext2D;
  caption: HTMLElement;
  model: CreatureModel;
  batch: ModelBatch;
  player: ModelPlayer;
  attack: string;
  cast: Cast | null; // what kind of a blow that is, if it strikes at nothing of itself
  window: readonly [number, number] | undefined; // or when it strikes
  step: number;
  frame: number;
  time: number;
}

export interface ModelTiles {
  /** Takes the card of a creature that has a model: false if it has none (its sprite's card is made). */
  add(def: EntityDef, variant: Variant | undefined, canvas: HTMLCanvasElement, caption: HTMLElement): boolean;
  paint(dt: number): void;
}

export async function createModelTiles(): Promise<ModelTiles | null> {
  if (!MODELS.on) return null;
  await loadCreatureModels();
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setSize(SIZE, SIZE, false);
  renderer.setClearColor(new THREE.Color(...FX.fogColor));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.3, 200);
  const cards: Card[] = [];
  return {
    add(def, variant, canvas, caption) {
      const model = def.model && loadedModel(def.model.asset);
      if (!model || !def.model) return false;
      [canvas.width, canvas.height] = [SIZE, SIZE];
      canvas.style.imageRendering = 'pixelated';
      canvas.dataset.creature = `${def.id}${variant ? `#${variant}` : ''}`;
      canvas.dataset.model = model.id;
      const attack = def.behavior.attacks.find((a) => model.clips.has(a)) ?? def.behavior.attacks[0];
      const move = toCombatant(def).moves[attack];
      cards.push({
        ctx: canvas.getContext('2d')!, caption, model, batch: createModelBatch(scene, model, def.model.skin ?? 'base', 1, MODELS.filter), player: livingPlayer(model, model.height, 0.4),
        attack, cast: move ? castOf(move) : null, window: move?.hit?.window, step: 0, frame: 0, time: 0,
      });
      return true;
    },
    paint(dt) {
      worldUniforms.uRes.value.set(SIZE, SIZE);
      worldUniforms.uFogAmount.value = 0;
      worldUniforms.uSnap.value = 1;
      worldUniforms.uAffine.value = 1;
      for (const c of cards) {
        for (const other of cards) other.batch.begin();
        const [state, frames, part] = SHOW[c.step];
        const clip = c.model.clips.get(state === 'attack' ? c.attack : state) ?? c.model.clips.get('idle')!;
        const length = frames || clip.frames;
        c.time += dt;
        c.frame += dt * 60;
        if (c.frame >= length) [c.step, c.frame] = [(c.step + 1) % SHOW.length, 0];
        const k = dt * 60;
        const blow = state === 'attack' ? { move: c.attack, cast: c.cast, window: c.window } : { move: null };
        const pose = c.player.update({ time: c.time, dt, kind: 'carried', ...blow, frame: c.frame, frames: length, seed: 0.4, ...part, travelled: (part.travelled ?? 0) * k, turned: (part.turned ?? 0) * k });
        const row = c.batch.put(0);
        const o = row * c.batch.stride;
        c.batch.rows.fill(0, o, o + SKIN_HEADER * 4);
        c.batch.rows.set([1, 0, 1, 0, c.model.height, 0, 0, 0], o + 4);
        c.batch.rows.set(pose.morph, o + SKIN_MORPH.at * 4);
        const [place, scratch] = [{ x: 0, y: 0, z: 0, yaw: c.time * 0.5, scale: 1 }, createScratch(c.model.bones.length)];
        boneMatrices(c.model, pose, place, scratch, new Float32Array(c.model.bones.length * 12), 0);
        skinTexels(c.model, scratch, place, c.batch.rows, o + SKIN_HEADER * 4);
        for (const other of cards) other.batch.finish();
        const h = c.model.height;
        camera.position.set(0, h * 0.62, h * 2.35);
        camera.lookAt(0, h * 0.4, 0);
        worldUniforms.uTime.value = c.time;
        worldUniforms.uCamPos.value.copy(camera.position);
        renderer.render(scene, camera);
        c.ctx.drawImage(renderer.domElement, 0, 0);
        c.caption.textContent = `model · ${c.player.state.clip} · ${c.model.lods[0].tris} triangles`;
      }
    },
  };
}
