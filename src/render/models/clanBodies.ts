/**
 * The clan of Ulthar in their own bodies (2026-12-31): the cats that answer the old general (render/clanCats.ts) are the cats of the streets
 * (lifeBodies.ts), each in its own coat, at full stretch at a throat: the leap of tools/fauna/cat_clips.py, its claws out as its mark strikes, all
 * four paws drawn up after, and down forepaws first. Render only.
 */

import * as THREE from 'three';
import { CAT_COATS, LIFE_MODELS, LIFE_VIVID, type CatCoat } from '../../data/lifeModels';
import { coated } from './lifeCoats';
import { lifeModel } from './lifeLoad';
import { createLifeShine } from './lifeShine';
import { createLentKind, type LentBody, type LentKind } from './lentBodies';
import { sampleClip } from './modelPose';

const LEAP = 'leap';
const STRIKES = 26; // the frame of the clip it is on them at
const NAMES = Object.keys(CAT_COATS) as CatCoat[];

export interface Leap {
  id: number;
  x: number; y: number; z: number; // its feet
  yaw: number;
  f: number; // frames from its mark's strike (negative: before it)
  size: number; // times a cat of the streets'
  seen: number;
}

export interface ClanBodies {
  begin(eye: THREE.Vector3): void;
  draw(l: Leap, dt: number, t: number): void;
  finish(): void;
}

/** At most `most` of a coat at once. */
export function createClanBodies(scene: THREE.Scene, most: number): ClanBodies {
  const kinds = NAMES.map((name): LentKind => createLentKind(scene, coated(lifeModel('cat')!, CAT_COATS[name], name), most, { tone: { key: `clan:${name}`, share: LIFE_MODELS.cat!.tone, vivid: LIFE_VIVID } }));
  const bodies = new Map<number, LentBody>();
  const met = new Set<number>();
  const eyes = createLifeShine(scene, most);
  return {
    begin(eye) {
      met.clear();
      for (const k of kinds) k.begin(eye);
      eyes.begin(eye);
    },
    draw(l, dt, t) {
      const kind = kinds[l.id % kinds.length];
      const clip = kind.model.clips.get(LEAP);
      if (!clip) return;
      let body = bodies.get(l.id);
      if (!body) bodies.set(l.id, (body = kind.raise((l.id * 0.618) % 1)));
      met.add(l.id);
      sampleClip(clip, STRIKES + l.f, kind.pose);
      kind.put(body, { x: l.x, y: l.y, z: l.z, yaw: l.yaw, scale: LIFE_MODELS.cat!.scale * l.size }, l.seen, dt, t);
      eyes.put(kind, LIFE_MODELS.cat!.shine!, LIFE_MODELS.cat!.scale * l.size, l.seen, body.seed, t);
    },
    finish() {
      for (const id of bodies.keys()) if (!met.has(id)) bodies.delete(id);
      for (const k of kinds) k.finish();
      eyes.end();
    },
  };
}
