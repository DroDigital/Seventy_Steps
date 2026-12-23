/**
 * The chariot's reins on its modelled horse (docs/MOUNTS.md): two straps of leather, each from the bit's ring back through the terret
 * on the hame and the one on the saddle to the driver's hand, and the bight between the hands. Slack they sag and sway; a haul draws
 * them straight; a slap sends its ripple down them to the bit (reinLines.ts draws the coach's plain lines). Rewritten each frame.
 */
import * as THREE from 'three';
import { MOUNT_COLORS, type MountBuilder } from './mountKit';
import { NO_CUE, type ReinCue } from './reinLines';

const [WIDE, THICK] = [0.011, 0.0032]; // half a strap's width and thickness, metres
const RUNS = [ // from the hand to the bit: how many lengths each run is drawn in, and how far it sags when slack
  { cuts: 18, sag: 0.15 }, { cuts: 5, sag: 0.012 }, { cuts: 9, sag: 0.05 },
] as const;
const LINE = RUNS.reduce((n, r) => n + r.cuts, 1);
const BIGHT = 13;
const RINGS = LINE * 2 + BIGHT;

export interface Reins {
  readonly mesh: THREE.Mesh;
  /** `left` and `right`: the hand, the saddle's terret, the hame's and the bit's ring, in the mesh's parent's frame. */
  draw(left: readonly THREE.Vector3[], right: readonly THREE.Vector3[], time: number, speed: number, cue?: ReinCue, held?: boolean): void;
}

export function reinRibbons(b: MountBuilder, parent: THREE.Object3D): Reins {
  const position = new THREE.BufferAttribute(new Float32Array(RINGS * 4 * 3), 3);
  const normal = new THREE.BufferAttribute(new Float32Array(RINGS * 4 * 3), 3);
  const color = new Float32Array(RINGS * 4 * 3);
  for (let i = 0; i < color.length; i++) color[i] = MOUNT_COLORS.leather[i % 3] * (Math.floor(i / 3) % 4 < 2 ? 1.25 : 0.8);
  const index: number[] = [];
  let at = 0;
  for (const rings of [LINE, LINE, BIGHT]) {
    for (let i = 0; i < rings - 1; i++) for (let k = 0; k < 4; k++) {
      const [a, c] = [(at + i) * 4 + k, (at + i) * 4 + ((k + 1) % 4)];
      index.push(a, c, a + 4, c, c + 4, a + 4);
    }
    at += rings;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setAttribute('normal', normal);
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(RINGS * 4 * 2), 2));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, b.material());
  mesh.name = 'reins';
  mesh.frustumCulled = false;
  parent.add(mesh);

  const points = Array.from({ length: Math.max(LINE, BIGHT) }, () => new THREE.Vector3());
  const [ahead, side, up, q] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const strap = (count: number, first: number): void => {
    for (let i = 0; i < count; i++) {
      ahead.subVectors(points[Math.min(count - 1, i + 1)], points[Math.max(0, i - 1)]);
      side.set(ahead.z, 0, -ahead.x);
      if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
      side.normalize();
      up.crossVectors(ahead, side).normalize();
      if (up.y < 0) up.negate();
      for (let k = 0; k < 4; k++) {
        const [x, y] = [k === 0 || k === 3 ? 1 : -1, k < 2 ? 1 : -1];
        q.copy(points[i]).addScaledVector(side, x * WIDE).addScaledVector(up, y * THICK);
        position.setXYZ((first + i) * 4 + k, q.x, q.y, q.z);
        q.copy(up).multiplyScalar(y).addScaledVector(side, x * 0.4).normalize();
        normal.setXYZ((first + i) * 4 + k, q.x, q.y, q.z);
      }
    }
  };
  return {
    mesh,
    draw(left, right, time, speed, cue = NO_CUE, held = true) {
      const slack = (0.12 + 0.88 * (1 - cue.pull)) * (1 - 0.45 * cue.lift) * (1 + 0.9 * cue.snap);
      const lively = Math.min(1, speed / 6);
      [left, right].forEach((line, s) => {
        const out = s ? -1 : 1;
        let n = 0;
        RUNS.forEach(({ cuts, sag }, run) => {
          const [from, to] = [line[run], line[run + 1]];
          const hang = sag * slack * (1 + (0.1 + 0.12 * lively) * Math.sin(time * 6.3 + s * 1.9 + run));
          for (let i = run ? 1 : 0; i <= cuts; i++) {
            const t = i / cuts, all = n / (LINE - 1);
            const bow = 4 * t * (1 - t);
            const wave = cue.ripple < 0 ? 0 : Math.exp(-(((all - cue.ripple) / 0.13) ** 2)) * bow ** 0.5;
            points[n].lerpVectors(from, to, t);
            points[n].y += 0.19 * wave - hang * bow;
            points[n].x += out * (0.03 * wave + (run ? 0 : 0.012 * bow * lively * Math.sin(time * 4.1 + s * 2.3)));
            n++;
          }
        });
        strap(LINE, s * LINE);
      });
      // what is over hangs from hand to hand, or down behind the dash when nobody holds them
      const drop = held ? 0.13 : 0.2;
      for (let i = 0; i < BIGHT; i++) {
        const t = i / (BIGHT - 1);
        points[i].lerpVectors(left[0], right[0], t);
        points[i].y -= drop * 4 * t * (1 - t);
        points[i].z += (held ? 0.05 : -0.1) * Math.sin(Math.PI * t);
      }
      strap(BIGHT, LINE * 2);
      position.needsUpdate = normal.needsUpdate = true;
    },
  };
}
