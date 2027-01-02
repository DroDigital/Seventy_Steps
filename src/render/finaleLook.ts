/**
 * What the endings stand in the world (round 98): the silver key before the Court sign, the tall man
 * aside, the clock tower, and the arch the Guide opens. Drawn while the court is open, and through
 * the scene that ends it. No collider. Render only.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { COURT_SIGN, UMR, courtOpen, ended } from '../systems/endings';
import type { Fight, Game } from '../systems/components';
import { courtPlaces } from '../data/finale';
import { keyTriedAt } from '../systems/finale';
import { heraldOpen } from '../systems/outsideness';
import type { SetLook } from '../world/props';
import { worldLayout } from '../world/placements';
import { tallMan, type TallMan } from './finaleMan';
import { crumbleOf, finaleHand, finaleScene, reachOf, stepHand } from './finalePose';
import { createDreamedKey, inFingers, type DreamedKey } from './dreamedKey';
import { modelPiecesOf, modelsReady } from './modelKit';
import type { Rgb } from './palette';
import { sayTurning, triedKey, tryTurning } from './turningHand';
import type { PropMat } from './propShapes';
import { casting } from './moonShadow';
import { createWorldMaterial, type WorldMaterialOptions } from './worldMaterial';

const STONE: Rgb = [0.56, 0.53, 0.5];
const MAT: Partial<Record<PropMat, WorldMaterialOptions>> = {
  stone: { texture: 'hewn', seed: 6, vertexColors: true, vary: 0.45 },
  wood: { texture: 'wood', seed: 6, vertexColors: true, vary: 0.35 },
  metal: { texture: 'cloth', seed: 8, vertexColors: true, vary: 0.12, emissive: 0.2 },
  slab: { texture: 'slab', seed: 5, vertexColors: true, vary: 0.4 },
};

// the key laid across his open left palm, in the hand's own frame (playerFrame.ts): its shaft along the roots of his fingers, its bow out past his thumb
const [HOLD, LAID] = [new THREE.Vector3(-0.026, -0.074, -0.1), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))];
const [palm, laid, hung] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion()];

/** How much of the key's light is its own: as it hangs, and with the last of the words said over it (it is held beside a talk's shade, and was lost in it: 2027-01-02). */
const SHINES = { own: 0.62, said: 1.25 } as const;

function model(look: SetLook, key: boolean, shines: number = SHINES.own): THREE.Group {
  const g = new THREE.Group();
  for (const p of modelPiecesOf(look, STONE)) {
    const base = MAT[p.mat] ?? MAT.stone!;
    const face = !key && look.id === 'fn_clock' && p.mat === 'metal';
    const mat = createWorldMaterial({ ...base, emissive: key ? shines : face ? 0.85 : base.emissive, coat: key || face ? false : undefined });
    const mesh = new THREE.Mesh(p.geo, mat);
    g.add(key ? mesh : casting(mesh)); // (the key is its own light)
  }
  return g;
}

const KEY: SetLook = { id: 'fn_key', dye: { metal: [0.8, 0.82, 0.86] }, keep: 0.62 };

export interface FinaleLook {
  update(time: number, g: Game): void;
}

/** The props, parented to `scene`, built once the model pack has been read. */
export function createFinaleLook(scene: THREE.Scene): FinaleLook {
  const root = new THREE.Group();
  scene.add(root);
  let built = false;
  let key!: THREE.Group;
  let arch!: THREE.Group;
  let clock!: THREE.Group;
  let man!: TallMan;
  let dreamed!: DreamedKey; // the key the Guide is shown, which is only dreamt
  let grown = 0;
  let last = 0;
  const hover = new THREE.Vector3();
  let trial = -1; // the frame of the last trying of the key that was seen
  let heard: Game | null = null;

  const build = (): void => {
    key = model(KEY, true);
    arch = model({ id: 'fn_arch', keep: 0.4 }, false);
    clock = model({ id: 'fn_clock', keep: 0.45 }, false);
    man = tallMan();
    const shown = model(KEY, true, SHINES.said); // (only ever seen in a talk's shade)
    dreamed = createDreamedKey(shown);
    root.add(key, arch, clock, man.root, shown);
    built = true;
  };

  return {
    update(time, g) {
      const dt = last ? Math.min(0.05, Math.max(0, time - last)) : 1 / 60;
      last = time;
      stepHand(dt);
      if (!built && modelsReady()) build();
      if (!built) return;
      dreamed.update(time, dt, g, finaleHand());
      if (heard !== g) {
        heard = g;
        g.events.on('Holding', ({ what, share }) => {
          if (what === 'voices') sayTurning(share);
        });
      }
      const sign = g.overworld && worldLayout().signs.find((s) => s.id === COURT_SIGN);
      const show = !!sign && courtOpen(g) && (!ended(g) || g.cutscene);
      clock.visible = show;
      grown += ((show ? 1 : 0) - grown) * Math.min(1, dt * 0.55);
      man.root.visible = show;
      man.writhe(time, heraldOpen(g) ? 0 : grown); // (his coat is whole when the one who kneels to him has it open: render/playerGrowth.ts)
      const at = sign && show ? courtPlaces(sign) : null;
      if (at) {
        hover.set(at.key.x, at.key.y + Math.sin(time * 1.5) * 0.05, at.key.z);
        man.root.position.set(at.man.x, at.man.y, at.man.z);
        man.root.rotation.set(Math.sin(time * 0.7) * 0.012, at.man.yaw + Math.sin(time * 0.45) * 0.04, 0);
        clock.position.set(at.clock.x, at.clock.y, at.clock.z);
        clock.rotation.y = at.clock.yaw;
      }
      const hand = finaleHand();
      const fall = crumbleOf();
      if (at) {
        key.position.copy(hover);
        key.rotation.set(0.22 + Math.sin(time * 0.9) * 0.06, at.key.yaw + Math.sin(time * 0.55) * 0.28, 0.06);
        const frame = keyTriedAt(g) ?? -1;
        if (frame !== trial && frame >= 0) tryTurning();
        trial = frame;
        const tried = triedKey();
        for (const part of key.children) ((part as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uEmissive!.value = SHINES.own + (SHINES.said - SHINES.own) * (tried?.lit ?? 0);
        if (tried && hand) { // he has it by the bow and turns it, as far as it will go and no farther (2026-12-29), and lets go of it
          hung.copy(key.quaternion);
          inFingers(key, hand, tried.turn);
          key.position.lerpVectors(hover, palm.copy(key.position), tried.held);
          key.quaternion.slerpQuaternions(hung, laid.copy(key.quaternion), tried.held);
        }
      }
      if (hand && reachOf() > 0 && at) { // it comes to him as his hand comes up, and is laid in it
        hand.updateWorldMatrix(true, false);
        const k = fall > 0 ? 1 : THREE.MathUtils.smootherstep(reachOf(), 0.1, 1);
        hand.localToWorld(palm.copy(HOLD));
        hand.getWorldQuaternion(laid).multiply(LAID);
        hung.copy(key.quaternion);
        key.position.lerp(palm, k).y += 0.16 * Math.sin(Math.PI * k);
        key.quaternion.slerpQuaternions(hung, laid, THREE.MathUtils.smoothstep(k, 0.35, 1));
      }
      key.visible = !!sign && show && fall < 0.98;
      key.scale.setScalar(Math.max(0.001, 1 - fall));
      let guide: [Entity, Fight] | undefined;
      for (const pair of g.ecs.c.fight) if (pair[1].id === UMR) guide = pair;
      const open = guide?.[1].sig.up === 1;
      const passing = !__DEMO__ && finaleScene() === 'ending:silver_key';
      arch.visible = !!guide && (open || passing) && (!ended(g) || g.cutscene);
      if (arch.visible && guide && open) {
        const [e, f] = guide;
        const tr = g.ecs.c.transform.get(e)!;
        const y = g.world.ground(f.sig.gx!, f.sig.gz!);
        arch.position.set(f.sig.gx!, y, f.sig.gz!);
        arch.rotation.y = Math.atan2(f.sig.gx! - tr.pos.x, f.sig.gz! - tr.pos.z);
        dreamed.raise(arch, time);
      }
    },
  };
}
