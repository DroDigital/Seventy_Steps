/** Extract only the triangles the fragments can reach. The indirect BVH leaves draw
 * order untouched and the weak keys go away with the streamed chunk geometry. */
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { V3 } from '../core/geom';

const trees = new WeakMap<THREE.BufferGeometry, MeshBVH>();

export function debrisSurface(surfaces: ReadonlySet<THREE.BufferGeometry>, at: V3, radius: number) {
  const centre = new THREE.Vector3(at.x, at.y, at.z);
  const area = new THREE.Sphere(centre, radius);
  const down = new THREE.Ray(centre.clone().add(new THREE.Vector3(0, 0.6, 0)), new THREE.Vector3(0, -1, 0));
  const points: number[] = [];
  let floor = false;
  for (const geo of surfaces) {
    // Rendering has normally already computed this for frustum culling.
    if (geo.boundingSphere && !geo.boundingSphere.intersectsSphere(area)) continue;
    if (!geo.boundingBox) geo.computeBoundingBox();
    if (!geo.boundingBox!.intersectsSphere(area) || geo.index?.count === 0) continue;
    let tree = trees.get(geo);
    if (!tree) {
      tree = new MeshBVH(geo, { indirect: true });
      trees.set(geo, tree);
    }
    floor ||= !!tree.raycastFirst(down, THREE.DoubleSide, 0, 1.2);
    tree.shapecast({
      intersectsBounds: (box) => box.intersectsSphere(area),
      intersectsTriangle(triangle) {
        if (triangle.intersectsSphere(area)) {
          for (const p of [triangle.a, triangle.b, triangle.c]) points.push(p.x - at.x, p.y - at.y, p.z - at.z);
        }
        return false;
      },
    });
  }
  return { floor, vertices: new Float32Array(points), indices: Uint32Array.from({ length: points.length / 3 }, (_, i) => i) };
}
