/**
 * The ring that is left where the investigator stood under the thing in the night sky (docs/OUTSIDENESS.md 4.3): the one proof of it, there for the whole journey. All that grows lies straight
 * outward from where his feet were (shaders/world.ts, the SWAY block: every stem knows for itself, so it is there from any distance and never rises); and where nothing grows, on a street,
 * on sand or snow, whatever lay loose lies outward, leaf and stalk and dust (claimStrewn.ts). It comes with the one breath in the dark, or behind the back of whoever looked away, and is
 * never seen to come. Render only: the rules keep where it is (systems/claim.ts, `ringKey`).
 */

import * as THREE from 'three';
import { RING_KEY } from '../data/outsideKeys';
import type { Game } from '../systems/components';
import { groundAt } from '../world/groundKind';
import { LIES_ON, leavesOf, MARKS_FRAG, MARKS_VERT, marksOf, strewnFor } from './claimStrewn';
import { LAYERS } from './groundLayers';
import { createWorldMaterial, worldUniforms } from './worldMaterial';

export const CLAIM_RING = {
  reach: 2.45, // metres: how far about him it lies where stems grow...
  bare: 1.6, // ...and on bare ground, where it has to be seen whole by a lens that stands two metres behind him (data/claimWhen.ts `CLAIM_GRASS`)
  sight: 70, // ...and from how far off it is seen
  lift: 0.03, // what is drawn of it on bare ground, over that
} as const;

const STEP = 0.5; // metres: how far above or below the middle the ground is followed

export interface ClaimRing {
  /** Each drawn frame. `comes`: where it lies already though the rules have not kept it yet, and how much of it (0 to 1: it runs outward from his feet); null: only what they have kept. */
  update(eye: { x: number; z: number }, comes: { x: number; z: number; share: number } | null): void;
}

/** Where the ring of this journey is, as the rules keep it. */
export function ringOf(told: ReadonlySet<string>): { x: number; z: number } | null {
  for (const k of told) {
    if (!k.startsWith(RING_KEY)) continue;
    const [x, z] = k.slice(RING_KEY.length).split(',').map(Number);
    if (Number.isFinite(x) && Number.isFinite(z)) return { x: x!, z: z! };
  }
  return null;
}

export function createClaimRing(scene: THREE.Scene, g: Game): ClaimRing {
  const w = worldUniforms;
  let marks: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  let leaves: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  let upTo: (far: number) => number = () => 0;
  let lies: { x: number; y: number; z: number; plain: number } | null = null;
  let told = -1; // how much had been told when it was last looked for
  let kept: { x: number; z: number } | null = null;

  const hang = (geo: THREE.BufferGeometry, material: THREE.ShaderMaterial, name: string): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> => {
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  /** Lays it on the ground about (x, z), as that lies. */
  const lay = (x: number, z: number): void => {
    const y = g.world.ground(x, z);
    const ground = groundAt(g, x, y, z);
    const at = (px: number, pz: number): number => {
      const h = g.world.ground(x + px, z + pz) - y;
      return Math.abs(h) > STEP ? 0 : h;
    };
    lies = { x, y, z, plain: LIES_ON[ground]?.plain ?? 0 };
    const all = strewnFor(Math.abs(Math.sin(x * 12.9898 + z * 78.233)) % 1, ground, CLAIM_RING.bare);
    const [lines, bodies] = [marksOf(all, at, CLAIM_RING.lift), leavesOf(all.leaves, at)];
    if (marks && leaves) {
      marks.geometry.dispose();
      leaves.geometry.dispose();
      [marks.geometry, leaves.geometry] = [lines, bodies.geo];
    } else {
      marks = hang(lines, new THREE.ShaderMaterial({
        uniforms: { uFogNear: w.uFogNear, uFogFar: w.uFogFar, uLies: { value: new THREE.Vector2() } },
        vertexShader: MARKS_VERT, fragmentShader: MARKS_FRAG,
        transparent: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
        blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, // (twice what it says times what is under it: it darkens and lightens, and the ground keeps its own tag)
        blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      }), 'claim ring');
      marks.renderOrder = LAYERS.ring;
      const leaf = createWorldMaterial({ texture: 'cloth', neutralCloth: true, vertexColors: true, vertexSnap: false });
      leaf.side = THREE.DoubleSide; // (a curled one is seen from under)
      leaves = hang(bodies.geo, leaf, 'claim ring leaves');
    }
    upTo = bodies.upTo;
    for (const m of [marks, leaves]) m.position.set(x, y, z);
  };
  const away = (): void => {
    w.uRingLaid.value.w = 0;
    for (const m of [marks, leaves]) if (m) m.visible = false;
  };

  return {
    update(eye, comes) {
      const known = g.overworld?.told;
      if (!known) return away();
      if (known.size !== told) [told, kept] = [known.size, ringOf(known)]; // (nothing that has been told is taken back but by another journey)
      const at = comes ?? kept;
      if (!at || Math.hypot(at.x - eye.x, at.z - eye.z) > CLAIM_RING.sight) return away();
      if (!lies || Math.hypot(lies.x - at.x, lies.z - at.z) > 0.2) lay(at.x, at.z); // (kept to the tenth of a metre)
      const share = comes?.share ?? 1;
      const out = share * CLAIM_RING.reach;
      w.uRingLaid.value.set(lies!.x, lies!.y, lies!.z, out);
      const there = comes ? share * CLAIM_RING.bare : Infinity;
      marks!.visible = out > 0.05 && lies!.plain > 0;
      marks!.material.uniforms.uLies!.value.set(there, lies!.plain);
      const n = upTo(there);
      leaves!.visible = n > 0;
      leaves!.geometry.setDrawRange(0, n);
    },
  };
}
