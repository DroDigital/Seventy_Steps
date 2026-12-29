/**
 * The growth on the investigator as the menus show him in the round (docs/OUTSIDENESS.md 7.1; the pause menu's figure and the character's page:
 * showpieces.ts, showcase.ts). He stands there as he stands in the world: with the limbs he has now, bent as they have bent him, his coat open
 * and the lantern in the limb that has taken it. (Not a stage ahead: that is only for glass and still water.) The menus have a light and a
 * renderer of their own, so the limbs are laid here into one plain mesh of their own flesh, by the same hand as in the world (playerGrowth.ts). Render only.
 */

import * as THREE from 'three';
import type { Figure } from './figures';
import { growthNow } from './growthComing';
import { hangLantern, HELD, reachLantern } from './growthLantern';
import { BEAT, lengthFor, YOUNG } from './growthPlace';
import { newStoop, stoop } from './growthPosture';
import { bodyOf } from './growthViews';
import { createOpenCoat, type OpenCoat } from './openCoat';
import { hangCoat } from './playerBody';
import { createGrowth, createState, GREY, type Growth } from './playerGrowth';
import type { CreatureModel, ModelPage } from './models/modelFormat';
import { showMaterial } from './showcase';

/** How bright they are shown (he is brought to a brightness of his own there: showpieces.ts `TONE`), and their gloss. */
const SHOWN = { paint: 0.62, gloss: [0.3, 26, 0.15] } as const;

let limbs: Growth | null = null; // (one set for every picture of him: only one of them is ever drawn at a time, and each lays them anew)
let asked = false;
let page: THREE.DataTexture | null = null;

/** Their page, its greens halved toward grey as in the world, the red of their mouths left. */
function greyed(of: ModelPage): THREE.DataTexture {
  const to = new Uint8Array(of.rgba);
  for (let i = 0; i < to.length; i += 4) {
    const [r, g, b] = [to[i], to[i + 1], to[i + 2]];
    const keep = GREY + (1 - GREY) * Math.min(1, Math.max(0, (r - Math.max(g, b)) / 24));
    const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    for (let k = 0; k < 3; k++) to[i + k] = light + (to[i + k] - light) * keep;
    to[i + 3] = 255;
  }
  const map = new THREE.DataTexture(to, of.size, of.size, THREE.RGBAFormat);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

interface Flesh { mesh: THREE.Mesh; lay(growth: Growth): void }

/** One mesh of all six, whose points are laid where the bones have them. */
function fleshOf(model: CreatureModel): Flesh {
  const lod = model.lods[0];
  const geo = new THREE.BufferGeometry();
  const [pos, nrm] = [new THREE.BufferAttribute(new Float32Array(lod.verts * 3), 3), new THREE.BufferAttribute(new Float32Array(lod.verts * 3), 3)];
  const uv = Float32Array.from(lod.uv, (x) => x / 65535);
  const shade = new Float32Array(lod.verts * 3);
  for (let v = 0; v < lod.verts; v++) shade.fill(lod.ao[v] / 255, v * 3, v * 3 + 3);
  geo.setAttribute('position', pos.setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', nrm.setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(lod.index), 1));
  page ??= greyed(model.pages[0]);
  const material = showMaterial(page, 'cloth', { uv: 1, gloss: SHOWN.gloss });
  material.uniforms.uPaint.value = SHOWN.paint;
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'growth';
  mesh.frustumCulled = false;
  const [p, n, q] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion()];
  return {
    mesh,
    lay({ flesh: { pose: { wq, wp, ws }, on } }) {
      const [to, way] = [pos.array as Float32Array, nrm.array as Float32Array];
      to.fill(0);
      way.fill(0);
      for (let v = 0; v < lod.verts; v++) {
        if (!on(lod.part[v])) continue; // (drawn to a point)
        for (let k = 0; k < 4; k++) {
          const weight = lod.weights[v * 4 + k] / 255;
          if (!weight) continue;
          const bone = lod.bones[v * 4 + k];
          const { at } = model.bones[bone];
          const [x, y, z] = [ws[bone * 3], ws[bone * 3 + 1], ws[bone * 3 + 2]];
          q.set(wq[bone * 4], wq[bone * 4 + 1], wq[bone * 4 + 2], wq[bone * 4 + 3]);
          p.set((lod.pos[v * 3] - at[0]) * x, (lod.pos[v * 3 + 1] - at[1]) * y, (lod.pos[v * 3 + 2] - at[2]) * z).applyQuaternion(q);
          n.set(lod.nrm[v * 4] / (127 * Math.max(x, 1e-3)), lod.nrm[v * 4 + 1] / (127 * Math.max(y, 1e-3)), lod.nrm[v * 4 + 2] / (127 * Math.max(z, 1e-3))).normalize().applyQuaternion(q);
          to[v * 3] += weight * (p.x + wp[bone * 3]);
          to[v * 3 + 1] += weight * (p.y + wp[bone * 3 + 1]);
          to[v * 3 + 2] += weight * (p.z + wp[bone * 3 + 2]);
          way[v * 3] += weight * n.x;
          way[v * 3 + 1] += weight * n.y;
          way[v * 3 + 2] += weight * n.z;
        }
      }
      pos.needsUpdate = nrm.needsUpdate = true;
    },
  };
}

/** Dresses a figure of him on show: call what it gives once he is posed, with the time shown. Does nothing for one who has none of it. */
export function growthShown(f: Figure): (time: number) => void {
  const state = createState();
  const bent = newStoop();
  let flesh: Flesh | null = null;
  let coat: OpenCoat | null = null;
  let last = -Infinity;
  return (time) => {
    const g = bodyOf();
    const now = g && growthNow(g);
    const any = !!now?.limbs.some((l) => l.flesh);
    if (flesh) flesh.mesh.visible = any;
    if (f.lantern?.userData.belt) f.lantern.position.copy(f.lantern.userData.belt as THREE.Vector3);
    if (!any && !now?.bent && !now?.open) return void (coat?.set(0));
    if (!asked) {
      asked = true;
      void createGrowth(new THREE.Scene()).then((made) => (limbs = made));
    }
    if (!limbs || !now || !f.root.parent) return; // (they are read already where he has them: this is the next frame)
    const dt = time > last && time - last < 0.5 ? time - last : 1 / 60;
    if (time - last >= 0.5 || time < last) limbs.hide(); // (shown again, or somebody else's picture was: they hang there already)
    last = time;
    stoop(f, undefined, bent, { bent: now.bent, open: now.open, look: 0, shut: 0, loose: true, afoot: true, bare: true, speed: 0, phase: 0, time, dt });
    if (f.skin && now.open > 0) (coat ??= createOpenCoat(f.skin)).set(now.open);
    else coat?.set(0);
    // laid as if he stood by himself: he is turned about by whoever looks at him, and they are not flung by that
    const { parent } = f.root;
    f.root.parent = null;
    f.root.updateMatrixWorld(true);
    state.floor = f.root.position.y;
    state.beat = now.open > 0.5 ? BEAT.struck : BEAT.breath;
    state.time = 2 * Math.PI * BEAT.drums * time;
    now.limbs.forEach((l, i) => Object.assign(limbs!.shows[i], { on: l.flesh, ahead: false, out: l.out, fell: l.fell, hand: 0, long: (i === 0 && !now.bent ? YOUNG : 1) * lengthFor(0, 0, 0, 0, 0) }));
    const held = now.open > 0.6 && now.limbs[HELD.limb].flesh && now.limbs[HELD.limb].out > 0.98 ? 2 : 0;
    reachLantern(f, limbs, state, held);
    const rig = f.skin?.coat;
    if (rig) {
      hangCoat(f, rig);
      rig.live = true;
    }
    limbs.follow(f, state, dt);
    hangLantern(f, limbs, held);
    if (rig) rig.live = false;
    f.root.parent = parent;
    f.root.updateMatrixWorld(true);
    if (!flesh) {
      flesh = fleshOf(limbs.flesh.model);
      parent.add(flesh.mesh);
    }
    flesh.lay(limbs);
  };
}
