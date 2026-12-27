/** Where anybody in a film's scene, or its lens, is jerked (2026-12-27): the page's half of tools/film_motion.mjs. */

import * as THREE from 'three';
import { lengthOf, lensOf, shotAt } from '../src/data/film';
import { FILMS } from '../src/data/films';
import { bringHands } from '../src/render/film/handModel';
import { momentOf } from '../src/render/film/filmSet';
import { bringLaid } from '../src/render/film/laid';
import { bringMoves } from '../src/render/film/moves';
import { bringProps } from '../src/render/film/propModel';
import { SETS } from '../src/render/film/sets';
import { loadCreatureModels } from '../src/render/models/modelLoad';

const HZ = 60;
const JOINTS = /^(torso|head|elbow[RL]|hand[RL]|knee[RL]|foot[RL])$/;
const APART = 0.12; // seconds between two jerks of one joint that are told as one

export async function jerks(id, most) {
  const scene = Object.values(FILMS).flatMap((f) => f.scenes).find((s) => s.id === id);
  const ids = [...new Set([scene.set, ...scene.shots.map((s) => s.set ?? scene.set)])];
  await Promise.all([bringHands(), bringMoves(), bringLaid([id]), bringProps(ids.flatMap((i) => SETS[i].things ?? [])), loadCreatureModels(ids.flatMap((i) => SETS[i].bodies ?? []))]);
  const sets = new Map(ids.map((i) => [i, SETS[i].make()]));
  const ways = new Map(); // by joint: its last two places
  const found = [];
  const open = new Map();
  const p = new THREE.Vector3();
  const goes = (key, who, joint, t, x, y, z, least) => {
    const way = ways.get(key) ?? [];
    ways.set(key, way);
    if (way.length && t - way.at(-1)[0] > 1.5 / HZ) way.length = 0;
    way.push([t, x, y, z]);
    if (way.length > 3) way.shift();
    if (way.length < 3) return;
    const much = Math.hypot(...[1, 2, 3].map((k) => way[0][k] - 2 * way[1][k] + way[2][k])) * HZ * HZ;
    if (much < least) return;
    const step = Math.hypot(...[1, 2, 3].map((k) => way[1][k] - way[0][k]));
    const was = open.get(key);
    if (was && t - was.to < APART) {
      was.to = t;
      if (much > was.much) Object.assign(was, { much, when: t - 1 / HZ, step });
      return;
    }
    const it = { who, joint, from: t, to: t, when: t - 1 / HZ, much, step };
    open.set(key, it);
    found.push(it);
  };
  let shot = -1;
  for (let n = 0; n / HZ < lengthOf(scene); n++) {
    const t = n / HZ;
    const { index } = shotAt(scene, t);
    if (index !== shot) ways.clear();
    shot = index;
    const set = sets.get(scene.shots[index].set ?? scene.set);
    set.tick(momentOf(scene, t, 1 / HZ, index));
    set.root.updateMatrixWorld(true);
    for (const [who, a] of set.cast?.people ?? []) {
      if (!a.place.visible || !a.f.skin) continue;
      a.f.skin.names.forEach((name, i) => {
        if (!JOINTS.test(name) || !a.f.skin.bones[i]) return;
        p.setFromMatrixPosition(a.f.skin.bones[i].matrixWorld);
        goes(`${who} ${name}`, who, name, t, p.x, p.y, p.z, name === 'head' || name === 'torso' ? most * 0.6 : most);
      });
    }
    const lens = lensOf(scene, t, 1);
    goes('the lens', 'the lens', 'eye', t, ...lens.eye, most * 0.4);
  }
  for (const s of sets.values()) s.dispose();
  return found.sort((x, y) => y.much - x.much).slice(0, 60);
}
