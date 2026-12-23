/** A limb of two bones bent so that its end comes to a place: a hand to what it holds, a foot to what it stands on (mountSeats.ts). */
import * as THREE from 'three';

const [t, dir, bend, thigh, shin, hinge, v] = Array.from({ length: 7 }, () => new THREE.Vector3());
const [rest, want] = [new THREE.Matrix4(), new THREE.Matrix4()];
const [q, turn] = [new THREE.Quaternion(), new THREE.Quaternion()];
const X = new THREE.Vector3(1, 0, 0);

/** The turn that carries a bone lying along `from`, hinged about x, to lie along `to`, hinged about `about`. */
function carry(from: THREE.Vector3, to: THREE.Vector3, about: THREE.Vector3, out: THREE.Quaternion): THREE.Quaternion {
  const basis = (m: THREE.Matrix4, along: THREE.Vector3, side: THREE.Vector3): THREE.Matrix4 => {
    const y = along.clone().normalize();
    const x = side.clone().addScaledVector(y, -side.dot(y)).normalize();
    return m.makeBasis(x, y, x.clone().cross(y));
  };
  basis(rest, from, X);
  basis(want, to, about);
  return out.setFromRotationMatrix(want.multiply(rest.transpose()));
}

/**
 * Turns `upper` and `lower` so that `end` (a child of `lower`) comes to `target`, in the world, the joint between them drawn toward `pole`
 * (a direction in the world). `knee`: it bends as a knee does, and not as an elbow. Out of reach, the limb is held out toward it.
 */
export function reachTo(upper: THREE.Object3D, lower: THREE.Object3D, end: THREE.Object3D, target: THREE.Vector3, pole: THREE.Vector3, knee = false): void {
  const parent = upper.parent!;
  parent.updateWorldMatrix(true, false);
  parent.worldToLocal(t.copy(target)).sub(upper.position);
  parent.getWorldQuaternion(q).invert();
  const [a, b] = [lower.position.length(), end.position.length()];
  const far = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, t.length()));
  dir.copy(t).normalize();
  bend.copy(pole).applyQuaternion(q);
  bend.addScaledVector(dir, -bend.dot(dir)).normalize();
  const along = (far * far + a * a - b * b) / (2 * far);
  const out = Math.sqrt(Math.max(0, a * a - along * along));
  thigh.copy(dir).multiplyScalar(along).addScaledVector(bend, out);
  shin.copy(dir).multiplyScalar(far).sub(thigh);
  hinge.crossVectors(bend, dir).multiplyScalar(knee ? 1 : -1);
  carry(lower.position, thigh, hinge, upper.quaternion);
  turn.copy(upper.quaternion).invert();
  carry(end.position, v.copy(shin).applyQuaternion(turn), hinge.applyQuaternion(turn), lower.quaternion);
}

/** Turns `end` to stand in the world as `facing` does. */
export function standAs(end: THREE.Object3D, facing: THREE.Quaternion): void {
  end.parent!.updateWorldMatrix(true, false);
  end.quaternion.copy(end.parent!.getWorldQuaternion(q).invert()).multiply(facing);
}
