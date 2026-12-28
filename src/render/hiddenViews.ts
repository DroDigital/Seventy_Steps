/**
 * Draws hidden-layer geometry (spec §3A): dark stone blocks banded with glyphs that glow in the
 * piece's anomaly colour, shown while their layer is; a hidden door's seal is plain wall until then.
 * For a moment as a piece comes or goes it flickers between there and not there. Read-only on the
 * simulation.
 * Round 61: the secret passages, the doorways and the bridges (render/passageShapes.ts), are drawn by what the
 * simulation says of them (systems/passages.ts, `Layer.open`): a wall until the mind can see them, a wall with a
 * faint outline of the door once it can, and, as the investigator comes near, the slab drawing aside into the wall
 * in a gout of dust, or the stones of the bridge rising across the gap one after another, each lit as it forms,
 * with the sound of stone that is heavy and old. The rest (the arena's standing stones) are as they were.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Entity } from '../core/ecs';
import { ARENA, type HiddenPieceDef } from '../data/arena';
import { FEEDBACK } from '../data/tuning';
import type { Game } from '../systems/components';
import type { GameAudio } from './audio/gameAudio';
import { box, worldUv } from './meshKit';
import { ANOMALY, BASE, scaleRgb } from './palette';
import { createPassageView, type PassageView } from './passageViews';
import type { Particles } from './particles';
import { wallAbout } from './passageShapes';
import { casting } from './moonShadow';
import { material } from './siteMaterials';
import { trueUv } from './trueUv';
import { createWorldMaterial } from './worldMaterial';

interface View {
  root: THREE.Group;
  seal: THREE.Object3D | null; // stands in while the piece is hidden: plain wall where a hidden door will open, or a sealed door
  shown: boolean;
  since: number; // render seconds of the last change
}

const STONE = scaleRgb(BASE.seaGrey, 1.8); // cold stone, unlike the arena's
const SHEEN = 0.2; // it glows faintly, so it reads in the dark beyond the lantern

function build(p: HiddenPieceDef): THREE.Group {
  const stone: THREE.BufferGeometry[] = [];
  const glyphs: THREE.BufferGeometry[] = [];
  const glow = ANOMALY[p.glow];
  for (const [dx, dz, hw, hd, y0, y1] of p.boxes) {
    const [x, z, h] = [p.x + dx, p.z + dz, y1 - y0];
    stone.push(trueUv(box(hw * 2, h, hd * 2, x, (y0 + y1) / 2, z, STONE, ARENA.lightCell)));
    // Glyph bands 5 cm proud of every face (round 19: at 1.5 cm the PS1's snapping sank them into the stone and out), two per metre of height.
    for (let y = y0 + 0.3; y < y1 - 0.1; y += 0.5) glyphs.push(box(hw * 2 + 0.1, 0.09, hd * 2 + 0.1, x, y, z, glow));
    if (h < 0.5) glyphs.push(box(hw * 2 + 0.1, 0.08, hd * 2 + 0.1, x, (y0 + y1) / 2, z, glow));
  }
  const root = new THREE.Group();
  root.add(casting(new THREE.Mesh(mergeGeometries(stone), createWorldMaterial({ texture: 'stone', seed: 5, emissive: SHEEN, vertexColors: true }))));
  root.add(new THREE.Mesh(mergeGeometries(glyphs), createWorldMaterial({ texture: 'hewn', seed: 5, emissive: 1, vertexColors: true })));
  return root;
}

const WALL = scaleRgb(BASE.bone, 0.9);
/**
 * What stands while a piece is hidden: the plain wall a hidden door hides behind, or Kadath's sealed
 * door, a slab banded with glowing glyphs (round 12: it must read as a door that will open); an
 * unseen chasm edge draws nothing.
 */
function buildSeal(p: HiddenPieceDef): THREE.Object3D | null {
  if (!p.seal || p.seal.look === 'none') return null;
  if (p.seal.look === 'sealed') return build({ ...p, boxes: p.seal.boxes });
  const { texture, at } = wallAbout(p);
  const parts = p.seal.boxes.map(([dx, dz, hw, hd, y0, y1]) => worldUv(box(hw * 2, y1 - y0, hd * 2, p.x + dx, (y0 + y1) / 2, p.z + dz, WALL, 1), at));
  return casting(new THREE.Mesh(mergeGeometries(parts), material(texture))); // (the very material of the walls either side)
}

/** A steady pseudo-random 0..1 per flicker tick. */
const coin = (tick: number): number => {
  const s = Math.sin(tick * 91.7) * 43758.5453;
  return s - Math.floor(s);
};

export function createHiddenViews(scene: THREE.Scene, g: Game, fx?: { audio: GameAudio; particles: Particles }): { update(seconds: number): void } {
  const views = new Map<Entity, View>();
  const passages = new Map<Entity, PassageView>(); // the doorways and bridges (round 61): drawn by what the simulation says of their opening
  for (const [id, p] of g.ecs.c.piece) {
    if (fx && (p.def.door || p.def.bridge)) {
      passages.set(id, createPassageView(scene, g, id, p.def, fx));
      continue;
    }
    const root = build(p.def);
    const seal = buildSeal(p.def);
    scene.add(root);
    if (seal) scene.add(seal);
    views.set(id, { root, seal, shown: g.ecs.c.layer.get(id)?.shown ?? false, since: -Infinity });
  }
  g.events.on('PassageOpening', ({ id }) => passages.get(id)?.begin());
  let last = -1;
  return {
    update(seconds) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, seconds - last));
      last = seconds;
      for (const v of passages.values()) v.update(seconds, dt);
      for (const [id, v] of views) {
        const shown = g.ecs.c.layer.get(id)?.shown ?? false;
        if (shown !== v.shown) [v.shown, v.since] = [shown, seconds];
        const k = (seconds - v.since) / FEEDBACK.revealSeconds; // 0 → 1 through the flicker
        v.root.visible = k >= 1 ? shown : coin(Math.floor(seconds * 24)) < (shown ? k : 1 - k);
        if (v.seal) v.seal.visible = !v.root.visible;
      }
    },
  };
}
