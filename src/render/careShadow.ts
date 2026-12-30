/**
 * The second shadow (2026-12-29; data/careShadows.ts; docs/IN_YOUR_CARE.md 3.2). There is nobody there: a body of coat, hat and what was in the hand stands beside the
 * investigator on the one layer that only the lamps' maps are drawn from (casterScene.ts `LAMP_CASTER`), so no eye sees it, his own lantern and the moon know nothing of it,
 * and every lamp, torch and fire throws its shadow next to his. It stands across the light from him, so that the two lie side by side whichever way he turns; its legs
 * go as far as the ground goes by, and its coat sways. Render only.
 */

import * as THREE from 'three';
import { CARE_SHADOW as S, CARE_SHAPES, type CareShape } from '../data/careShadows';
import type { CareId } from '../data/careFolk/types';
import type { Game } from '../systems/components';
import { secondShadow } from '../systems/careLedger';
import { LAMP_CASTER } from './casterScene';
import { LIGHT_VIEW } from './worldLights';

const DEG = Math.PI / 180;
const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

interface Body {
  root: THREE.Group;
  trunk: THREE.Group;
  head: THREE.Group;
  legs: readonly [THREE.Group, THREE.Group];
  arms: readonly [THREE.Group, THREE.Group];
}

/** One of them, made of what a shadow shows. */
export function shadowBody(s: CareShape): Body {
  const root = new THREE.Group();
  const k = s.tall / 1.74;
  const joint = (to: THREE.Object3D, x: number, y: number, z = 0): THREE.Group => {
    const j = new THREE.Group();
    j.position.set(x, y, z);
    to.add(j);
    return j;
  };
  const put = (to: THREE.Object3D, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    to.add(m);
    return m;
  };
  const hip = 0.9 * k;
  const trunk = joint(root, 0, hip);
  const chest = 0.55 * k;
  put(trunk, new THREE.CylinderGeometry(s.broad * 0.95, s.broad * 0.82, chest * 0.7, 12).scale(1, 1, 0.62), 0, chest * 0.35);
  put(trunk, new THREE.SphereGeometry(s.broad, 12, 8).scale(1.02, 0.55, 0.62), 0, chest * 0.78); // the shoulders, that slope
  put(trunk, new THREE.CylinderGeometry(s.broad * 0.82, s.broad * 1.12, hip - s.coat + 0.04, 12, 1, true).scale(1, 1, 0.72), 0, -(hip - s.coat) / 2 + 0.02); // the coat
  const head = joint(trunk, 0, chest * 0.98, 0.02);
  put(head, new THREE.CylinderGeometry(0.052, 0.06, 0.1, 8), 0, 0.03);
  put(head, new THREE.SphereGeometry(0.098, 12, 10).scale(0.88, 1.18, 1), 0, 0.17, 0.015);
  if (s.hat === 'felt') {
    put(head, new THREE.CylinderGeometry(0.17, 0.178, 0.014, 18).scale(0.92, 1, 1.06), 0, 0.235, 0.01);
    put(head, new THREE.CylinderGeometry(0.082, 0.102, 0.12, 14).scale(0.92, 1, 1.06), 0, 0.295, 0.005);
  } else if (s.hat === 'bowler') {
    put(head, new THREE.CylinderGeometry(0.142, 0.15, 0.016, 18), 0, 0.235, 0.01);
    put(head, new THREE.SphereGeometry(0.108, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.12, 1.05), 0, 0.236, 0.005);
  } else if (s.hat === 'cap') {
    put(head, new THREE.SphereGeometry(0.12, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1.08), 0, 0.225);
    put(head, new THREE.CylinderGeometry(0.09, 0.095, 0.014, 14).scale(1, 1, 0.8), 0, 0.225, 0.1);
  }
  const arm = (side: 1 | -1): THREE.Group => {
    const j = joint(trunk, side * s.broad * 0.98, chest * 0.8);
    put(j, new THREE.CylinderGeometry(0.056, 0.042, 0.56 * k, 8), 0, -0.28 * k);
    put(j, new THREE.SphereGeometry(0.046, 8, 6), 0, -0.59 * k);
    return j;
  };
  const arms = [arm(1), arm(-1)] as const;
  const far = arms[0];
  const palm = -0.6 * k;
  if (s.hand === 'bottle') {
    put(far, new THREE.CylinderGeometry(0.043, 0.043, 0.15, 10), 0, palm - 0.1);
    put(far, new THREE.CylinderGeometry(0.016, 0.024, 0.12, 8), 0, palm + 0.03);
  } else if (s.hand === 'bag') {
    put(far, new THREE.BoxGeometry(0.13, 0.26, 0.4), 0, palm - 0.2);
    put(far, new THREE.TorusGeometry(0.06, 0.009, 5, 10, Math.PI).rotateY(Math.PI / 2), 0, palm - 0.07);
  } else if (s.hand === 'case') {
    put(far, new THREE.BoxGeometry(0.1, 0.2, 0.32), 0, palm - 0.14, -0.1);
    put(far, new THREE.BoxGeometry(0.08, 0.1, 0.38), 0, palm - 0.12, 0.2);
  } else if (s.hand === 'stick') {
    put(far, new THREE.CylinderGeometry(0.012, 0.01, 0.84, 6), 0.03, palm - 0.38, 0.09).rotation.x = -0.12;
    put(far, new THREE.CylinderGeometry(0.013, 0.013, 0.13, 6).rotateX(Math.PI / 2), 0.03, palm + 0.035, 0.05);
  } else if (s.hand === 'legs') { // over his shoulder, the three of them strapped together
    const legs = joint(trunk, s.broad * 0.72, chest * 0.98, -0.06);
    legs.rotation.set(-1.02, 0, 0);
    for (const [x, z] of [[-0.03, 0], [0.03, 0], [0, 0.05]] as const) put(legs, new THREE.CylinderGeometry(0.018, 0.012, 1.5, 6), x, 0.1, z);
    put(legs, new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), 0, 0.86, 0.015);
  }
  const leg = (side: 1 | -1): THREE.Group => {
    const j = joint(root, side * 0.095, hip);
    put(j, new THREE.CylinderGeometry(0.082, 0.055, hip - 0.06, 8), 0, -(hip - 0.06) / 2);
    put(j, new THREE.BoxGeometry(0.095, 0.07, 0.26), 0, -hip + 0.035, 0.05);
    return j;
  };
  const legs = [leg(1), leg(-1)] as const;
  trunk.rotation.x = s.stoop * DEG;
  head.rotation.x = -s.stoop * DEG * 0.35;
  for (const a of arms) a.rotation.x = -s.stoop * DEG;
  root.traverse((o) => o.layers.set(LAMP_CASTER));
  return { root, trunk, head, legs, arms };
}

export interface CareShadow {
  update(alpha: number, time: number): void;
}

export function createCareShadow(scene: THREE.Scene, g: Game): CareShadow {
  const holder = new THREE.Group();
  holder.name = 'care-shadow';
  holder.visible = false;
  scene.add(holder);
  let whose: CareId | null = null;
  let body: Body | undefined;
  let asked = -1;
  let was = 0;
  let across = NaN; // the way from him to it, an angle over the ground
  let phase = 0;
  let speed = 0;
  let yaw = 0;
  const last = { x: 0, z: 0 };

  return {
    update(alpha, time) {
      const dt = Math.min(0.1, Math.max(0, time - was));
      was = time;
      if (time - asked > 0.5 || time < asked) { // (the book is not read at every frame)
        asked = time;
        const now = secondShadow(g);
        if (now !== whose) {
          whose = now;
          holder.clear();
          body = now ? shadowBody(CARE_SHAPES[now]) : undefined;
          if (body) holder.add(body.root);
          across = NaN;
        }
      }
      const tr = g.ecs.c.transform.get(g.player.id);
      holder.visible = !!body && !!tr && !g.player.mount.active && !g.player.falling && !g.cutscene;
      if (!body || !tr || !holder.visible) return;
      const at = { x: tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, y: tr.prev.y + (tr.pos.y - tr.prev.y) * alpha, z: tr.prev.z + (tr.pos.z - tr.prev.z) * alpha };
      const lamp = LIGHT_VIEW.seen.find((l) => l.d < S.lamp && l.v > 0.2 && l.s.kind !== 'window' && l.s.kind !== 'moon');
      // Across the light from him, always to the same hand of it; as another lamp has its say it comes round behind him, never through him.
      const [dx, dz] = lamp ? [at.x - lamp.s.x, at.z - lamp.s.z] : [Math.sin(tr.yaw), Math.cos(tr.yaw)];
      const out = Math.hypot(dx, dz) < 0.2 ? yaw : Math.atan2(dx, dz);
      const want = out + Math.PI / 2 - Math.atan2(S.behind, S.beside);
      if (Number.isNaN(across)) [across, yaw, last.x, last.z] = [want, tr.yaw, at.x, at.z];
      const turn = (from: number, to: number, share: number): number => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * share;
      const share = 1 - Math.exp(-dt / S.late);
      across = turn(across, want, share);
      yaw = turn(yaw, tr.yaw, share);
      const reach = Math.hypot(S.beside, S.behind);
      const [x, z] = [at.x + Math.sin(across) * reach, at.z + Math.cos(across) * reach];
      holder.position.set(x, at.y, z);
      holder.rotation.y = yaw;
      const gone = Math.hypot(at.x - last.x, at.z - last.z);
      [last.x, last.z] = [at.x, at.z];
      speed += ((dt > 0 && gone < 2 ? gone / dt : 0) - speed) * (1 - Math.exp(-dt / 0.14));
      phase += gone < 2 ? (gone / S.stride) * Math.PI * 2 : 0;
      const goes = Math.min(1, speed / S.walks);
      const swing = Math.sin(phase) * S.swing * DEG * goes;
      const stoop = CARE_SHAPES[whose!].stoop * DEG;
      body.legs[0].rotation.x = swing;
      body.legs[1].rotation.x = -swing;
      body.arms[0].rotation.x = -stoop + swing * -0.25; // (that hand has something to carry)
      body.arms[1].rotation.x = -stoop + swing * 0.8;
      const breath = Math.sin(time * 1.5);
      body.trunk.rotation.set(stoop + 0.012 * breath + 0.05 * goes, 0.09 * Math.sin(phase) * goes, 0.03 * Math.sin(phase) * goes + 0.008 * Math.sin(time * 0.6));
      body.trunk.position.y = 0.9 * (CARE_SHAPES[whose!].tall / 1.74) + 0.02 * Math.abs(Math.cos(phase)) * goes;
      body.head.rotation.set(-stoop * 0.35 + 0.01 * breath, 0.1 * Math.sin(time * 0.37), 0);
    },
  };
}
