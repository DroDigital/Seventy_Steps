/**
 * A streamed mesh can span a whole dungeon. Three tests its bounding sphere as a unit,
 * even when a lamp or the camera sees just one corner. Bound successive triangle runs
 * once, then submit only the runs that can reach each view. No reordering, new vertex
 * buffers or per-frame index uploads. Bridge short gaps to keep draw overhead small.
 */
import * as THREE from 'three';
import { BLAST, BODY_PUSH } from '../data/groundSkin';
import { WIND } from '../data/windTuning';
import { isMoving } from './motion';
import { worldUniforms as u } from './worldMaterial';

const BLOCK = 256 * 3;
const GAP = 2048 * 3;
const BAND = 16; // runs looked at together first (2026-12-27: a lamp's six faces ask it six times over, and most of a mesh is before none of them)
const IDENTITY = new THREE.Matrix4();

interface Batch {
  mesh: THREE.Mesh;
  count: number;
  boxes: THREE.Box3[];
  bands: THREE.Box3[]; // each `BAND` of the boxes in one
  sway: number | null;
}

function bounds(mesh: THREE.Mesh): Batch | null {
  const geo = mesh.geometry;
  const pos = geo.getAttribute('position');
  const index = geo.index;
  const count = index?.count ?? pos.count;
  if (count < GAP || geo.groups.length || Array.isArray(mesh.material) || mesh.material.transparent || isMoving(geo)) return null; // (what moves of itself is not where its boxes would say)
  const sway = geo.getAttribute('aSway');
  const boxes: THREE.Box3[] = [];
  const point = new THREE.Vector3();
  let max = 0;
  for (let start = 0; start < count; start += BLOCK) {
    const box = new THREE.Box3();
    const end = Math.min(count, start + BLOCK);
    for (let i = start; i < end; i++) {
      const v = index ? index.getX(i) : i;
      box.expandByPoint(point.fromBufferAttribute(pos, v));
      if (sway) max = Math.max(max, Math.abs(sway.getX(v)));
    }
    boxes.push(box);
  }
  const bands: THREE.Box3[] = [];
  boxes.forEach((box, i) => {
    if (i % BAND) bands[bands.length - 1]!.union(box);
    else bands.push(box.clone());
  });
  // Three draws the groups in order with the same material and the original sort key.
  mesh.material = [mesh.material];
  geo.addGroup(0, count, 0);
  return { mesh, count, boxes, bands, sway: sway ? max : null };
}

/** Conservative per-axis travel from shaders/wind.ts, the SWAY block and blast.ts.
 * Wind attributes are normalised bytes. A shadow leaf only receives wind. */
function travel(sway: number, shadow: boolean): number {
  const strength = Math.abs(u.uWind.value);
  const lean = sway * strength * (WIND.calm + WIND.push + WIND.ring.share);
  const stem = Math.max(lean + sway * strength * WIND.across.share, lean * lean * WIND.bow);
  const branch = WIND.branch.reach * (WIND.branch.calm + WIND.branch.push) * 1.35;
  const flutter = WIND.flutter.reach * (WIND.flutter.calm + 1);
  const wind = stem + strength * (branch + flutter);
  const horizontal = BODY_PUSH.slots * 0.55 + 0.9 * 0.85 + BLAST.most;
  const vertical = 6.25 * (sway * 0.85 + 0.12 * BLAST.flatten);
  return wind + (shadow ? 0 : Math.max(horizontal, vertical));
}

export function streamCulling(scene: THREE.Scene) {
  const batches = new Map<THREE.Mesh, Batch>();
  const clip = new THREE.Matrix4();
  const view = new THREE.Frustum();
  const padded = new THREE.Box3();
  const eye = new THREE.Plane();
  // Only vertices in front of the eye snap. Keep runs crossing the eye plane,
  // where widening the perspective frustum moves the rear half the other way.
  const reaches = (box: THREE.Box3, margin: number, snap: number): boolean => {
    padded.copy(box).expandByScalar(margin);
    return view.intersectsBox(padded) || (snap > 0 && padded.intersectsPlane(eye));
  };

  scene.onBeforeRender = (_renderer, drawn, camera) => {
    const shadow = !!(drawn as THREE.Scene).overrideMaterial; // (a flame's maps are drawn of a scene of their own: render/casterScene.ts)
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    // Snapping can move a vertex by half a grid step across a side plane.
    const snap = shadow ? 0 : u.uSnap.value;
    if (snap > 0) {
      const e = clip.elements;
      eye.setComponents(e[3], e[7], e[11], e[15]); // clip.w = 0
      for (let i = 0; i < 16; i += 4) {
        clip.elements[i] /= 1 + snap / u.uRes.value.x;
        clip.elements[i + 1] /= 1 + snap / u.uRes.value.y;
      }
    }
    view.setFromProjectionMatrix(clip);
    for (const { mesh, count, boxes, bands, sway } of batches.values()) {
      if (!mesh.layers.test(camera.layers)) continue;
      const geo = mesh.geometry;
      geo.clearGroups();
      // The sanity effect twists space nonlinearly. Keep the whole original batch then.
      if ((!shadow && u.uDisplace.value > 0) || !mesh.matrixWorld.equals(IDENTITY)) {
        geo.addGroup(0, count, 0);
        continue;
      }
      const margin = 0.05 + (sway === null ? 0 : travel(sway, shadow)); // also cover float rounding
      let start = -1;
      let end = 0;
      for (let i = 0; i < boxes.length; i++) {
        if (i % BAND === 0 && !reaches(bands[i / BAND]!, margin, snap)) {
          i += BAND - 1;
          continue;
        }
        if (!reaches(boxes[i]!, margin, snap)) continue;
        const at = i * BLOCK;
        if (start >= 0 && at - end >= GAP) {
          geo.addGroup(start, end - start, 0);
          start = -1;
        }
        if (start < 0) start = at;
        end = Math.min(count, at + BLOCK);
      }
      if (start >= 0) geo.addGroup(start, end - start, 0);
    }
  };

  return {
    add(mesh: THREE.Mesh) {
      if (!mesh.matrixAutoUpdate && !mesh.matrix.equals(IDENTITY)) return; // (what lies by a matrix of its own is drawn whole, and looked at by its own sphere)
      const batch = bounds(mesh);
      if (batch) batches.set(mesh, batch);
    },
    remove(mesh: THREE.Mesh) {
      if (!batches.delete(mesh)) return;
      mesh.geometry.clearGroups();
      if (Array.isArray(mesh.material)) mesh.material = mesh.material[0];
    },
  };
}
