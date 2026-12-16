import * as THREE from 'three';

/**
 * Find the long axis of each connected patch once, after batching. A shelf
 * and its uprights can share a draw, and the long edges may be subdivided.
 * Estimate the principal axis from the vertex covariance in a centred frame.
 * Compact or round patches keep the material's usual triplanar orientation.
 */
export function grainAxes(g: THREE.BufferGeometry): void {
  const pos = g.getAttribute('position');
  if (!pos || g.hasAttribute('aGrainAxis')) return;
  const count = pos.count;
  const parent = new Int32Array(count);
  for (let i = 0; i < count; i++) parent[i] = i;
  const root = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]!]!;
    return i;
  };
  const join = (i: number, j: number): void => { parent[root(j)] = root(i); };
  const uses = new Uint8Array(count);
  if (g.index) {
    const index = g.index.array;
    for (const i of index) uses[i] = Math.min(2, uses[i]! + 1);
    for (let k = 0; k < index.length; k += 3) {
      join(index[k]!, index[k + 1]!);
      join(index[k]!, index[k + 2]!);
    }
  }
  // The prop batcher also accepts triangle soup with a sequential index.
  // Weld isolated triangles only. Keep adjoining boards separate at seams.
  if (!g.index || uses.includes(1)) {
    const seen = new Map<string, number>();
    const normal = g.getAttribute('normal');
    const index = g.index?.array;
    for (let k = 0; k < (index?.length ?? count); k += 3) {
      if (index && (uses[index[k]!] !== 1 || uses[index[k + 1]!] !== 1 || uses[index[k + 2]!] !== 1)) continue;
      for (let j = k; j < k + 3; j++) {
        const i = index?.[j] ?? j;
        if (!index) join(k, i);
        const key = [pos.getX(i), pos.getY(i), pos.getZ(i), normal?.getX(i), normal?.getY(i), normal?.getZ(i)].join(',');
        const other = seen.get(key);
        if (other === undefined) seen.set(key, i);
        else join(other, i);
      }
    }
  }
  const patches = new Map<number, number[]>();
  for (let i = 0; i < count; i++) {
    const id = root(i);
    const patch = patches.get(id);
    if (patch) patch.push(i);
    else patches.set(id, [i]);
  }
  const axes = new THREE.Int16BufferAttribute(new Int16Array(3 * count), 3, true);
  const centre = new THREE.Vector3(), v = new THREE.Vector3(), axis = new THREE.Vector3();
  const covariance = new THREE.Matrix3();
  for (const patch of patches.values()) {
    centre.setScalar(0);
    for (const i of patch) centre.add(v.fromBufferAttribute(pos, i));
    centre.divideScalar(patch.length);
    let xx = 0, yy = 0, zz = 0, xy = 0, yz = 0, xz = 0;
    for (const i of patch) {
      const { x, y, z } = v.fromBufferAttribute(pos, i).sub(centre);
      xx += x * x; yy += y * y; zz += z * z;
      xy += x * y; yz += y * z; xz += x * z;
    }
    covariance.set(xx, xy, xz, xy, yy, yz, xz, yz, zz);
    axis.setScalar(0).setComponent(xx >= yy && xx >= zz ? 0 : yy >= zz ? 1 : 2, 1);
    for (let j = 0; j < 8; j++) axis.applyMatrix3(covariance).normalize();
    if (v.copy(axis).applyMatrix3(covariance).dot(axis) <= 0.7 * (xx + yy + zz)) continue;
    for (const i of patch) axes.setXYZ(i, axis.x, axis.y, axis.z);
  }
  g.setAttribute('aGrainAxis', axes);
}

/** Run only on finished meshes so intermediate merges keep matching attributes. */
export function alignGrain(g: THREE.BufferGeometry, m: THREE.ShaderMaterial): THREE.BufferGeometry {
  if (m.defines.ORIENT_GRAIN !== undefined) grainAxes(g);
  return g;
}
