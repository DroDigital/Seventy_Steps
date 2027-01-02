/**
 * The five stones one hides behind from Ghatanothoa's look (2026-12-22; systems/arenaChanges.ts `monoliths` stands them): signs down their
 * sides, bleached where his look has lain on them, and lit by what burns under the crypt's floor where it stands in the crypt.
 */

import * as THREE from 'three';
import type { V3, XZ } from '../../core/geom';
import { createRng, hash2 } from '../../core/rng';
import { drain } from '../../core/slicer';
import { BOSS } from '../../data/tuning';
import { dungeonRoomAt } from '../../world/terrain';
import { casting } from '../moonShadow';
import { cutCarvings, steleOf } from './carvings';
import { cryptOf } from './crypt';
import { fireUnder } from './floor';
import { bakeGlow, stonework, unit, v } from './mason';
import { carvedMaterial, stoneMaterial } from './materials';

/** The stone that stands at `at` in a fight about `heart`, in its own frame (unturned). */
export function standingStone(at: V3, heart: XZ): THREE.Group {
  const here = dungeonRoomAt(at.x, at.z, at.y);
  const burners = here && cryptOf(here.layout) === here.room ? fireUnder(here.room).burners : [];
  const sheet = drain(cutCarvings()); // (cut already, where the crypt stands)
  const [stone, carved] = [stonework({ x: 0, z: 0 }), stonework({ x: 0, z: 0 })];
  const rng = createRng((hash2(Math.round(at.x * 2), Math.round(at.z * 2), 407) * 4294967296) >>> 0);
  steleOf(carved, stone, sheet, at, BOSS.monolith[0], BOSS.monolith[1], unit(v(heart.x - at.x, 0, heart.z - at.z)), rng);
  const root = new THREE.Group();
  for (const [work, material] of [[stone, stoneMaterial()], [carved, carvedMaterial(sheet)]] as const) {
    root.add(casting(new THREE.Mesh(drain(bakeGlow(work.done(), burners)).translate(-at.x, -at.y, -at.z), material)));
  }
  return root;
}
