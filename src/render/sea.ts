/**
 * The sea (round 30: a flat plane, a texture sliding over it): a surface of waves (seaWaves.ts) in
 * four nested rings of grid, fine at the investigator's feet and coarse at the horizon, each ring
 * kept on whole cells so the water never swims as they walk (2026-12-23: and joined to the next corner
 * for corner, one surface wherever it is carried); lit by what is above it: the sky
 * (fogged at the horizon, deeper overhead) in the glancing angle, the moon in a path of glitter, the
 * lamps and the lantern on the swell near them; white where a crest breaks, and where the water
 * runs up the shore (world material `shore`). The wind raises it (`SEA.chop`: weather, realm). Round 55: it is drawn
 * after the ground, thinner where it is shallow (the seabed's window, below, gives it its depth: shaders/sea.ts).
 * Colours are display sRGB, as everything: the sea is dark, as ever. Render only.
 */

import * as THREE from 'three';
import { WORLD } from '../data/tuning';
import { createSeabedWindow } from '../world/seabedWindow';
import { surface } from '../world/terrain';
import type { Rect } from '../world/worldMap';
import { seaRoomMask } from './seaMask';
import { RIPPLES } from './seaRipples';
import { SEA_FRAG, SEA_VERT } from './shaders/sea';
import { wavesTexture } from './waterWaves';
import { worldUniforms } from './worldMaterial';

/** How hard the wind drives the sea: 1 as it lies, raised by weather and by the realm (worldLife.ts); and the cold light it gives where it is stirred (render/wonders/seaGlow.ts; 0 0 0: none). */
export const SEA = { chop: { value: 1 }, fire: { value: new THREE.Vector3() } };

const LEVELS = 4;
const CELLS = 48;
const BASE = 1.625; // metres: the finest ring's cell; a whole number of eighths, so a corner two rings have in common is the same number in both, however far out

/** The corners of a square of grid, `CELLS` cells across of `cell` metres. */
function corners(cell: number): THREE.Float32BufferAttribute {
  const half = (CELLS * cell) / 2;
  const pos: number[] = [];
  for (let j = 0; j <= CELLS; j++) for (let i = 0; i <= CELLS; i++) pos.push(i * cell - half, 0, j * cell - half);
  return new THREE.Float32BufferAttribute(pos, 3);
}

/**
 * The faces of a ring: its square without the part of it that the finer ring covers, half as wide, `off` how many of this one's cells that stands off the middle
 * either way (null: the finest, whole). Its rim is drawn by every other corner alone, those the coarser ring about it has there too, so the two share one edge and
 * no wave can part them (2026-12-23: a corner in the middle of the other's edge rode its own wave, and a broken dark line opened and closed on the water).
 */
function faces(off: readonly [number, number] | null): THREE.Uint16BufferAttribute {
  const onRim = (v: number, across: number): number => (across % CELLS === 0 ? v - (v % 2) : v);
  const corner = (i: number, j: number): number => onRim(j, i) * (CELLS + 1) + onRim(i, j);
  const covered = (v: number, by: number): boolean => v >= CELLS / 4 + by && v < (CELLS * 3) / 4 + by;
  const index: number[] = [];
  const face = (a: number, b: number, c: number): void => {
    if (a !== b && b !== c && c !== a) index.push(a, b, c);
  };
  for (let j = 0; j < CELLS; j++) {
    for (let i = 0; i < CELLS; i++) {
      if (off && covered(i, off[0]) && covered(j, off[1])) continue;
      const [a, b, c, d] = [corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1)];
      face(a, c, b);
      face(b, c, d);
    }
  }
  return new THREE.Uint16BufferAttribute(index, 1);
}

export interface Sea {
  readonly group: THREE.Group;
  /** Keeps the rings under (x, z), each on whole cells of its own. */
  update(x: number, z: number): void;
  /** Metres of sea over (x, z), as the shader has it (negative on land); past the seabed's window, as at its edge. */
  depthAt(x: number, z: number): number;
  /** Whether the seabed's window has been filled. */
  readonly ready: boolean;
}

export function createSea(rooms: readonly Rect[] = []): Sea {
  const mask = seaRoomMask(rooms);
  const bed = createSeabedWindow(surface);
  const bedTexture = new THREE.DataTexture(bed.data, bed.size, bed.size, THREE.RedFormat, THREE.FloatType);
  bedTexture.minFilter = bedTexture.magFilter = THREE.NearestFilter;
  bedTexture.needsUpdate = true;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...worldUniforms,
      uChop: SEA.chop,
      uSeaFire: SEA.fire,
      uSeaLevel: { value: WORLD.seaLevel },
      uSeaMask: { value: mask.texture },
      uSeaMaskBounds: { value: mask.bounds },
      uRipples: RIPPLES,
      uWaves: { value: wavesTexture() },
      uSeabed: { value: bedTexture },
      uSeabedWin: { value: new THREE.Vector4(0, 0, bed.size, bed.cell) },
      uSeabedOn: { value: 0 },
    },
    vertexShader: SEA_VERT,
    fragmentShader: SEA_FRAG,
    transparent: true, // thin in the shallows, where it is drawn over the bed (after the ground; its depth is kept)
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor, // (the picture's alpha is kept as the post pass reads it)
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 2, // what lies in the water's own plane is drawn over it
  });
  const group = new THREE.Group();
  const about = [-1, 0, 1].flatMap((z) => [-1, 0, 1].map((x) => faces([x, z]))); // the finer ring stands in the middle of the coarser, or one cell off it either way
  const rings = Array.from({ length: LEVELS }, (_, k) => {
    const cell = BASE * 2 ** k;
    const geo = new THREE.BufferGeometry().setAttribute('position', corners(cell)).setIndex(k === 0 ? faces(null) : about[4]!);
    const mesh = new THREE.Mesh(geo, material);
    mesh.frustumCulled = false;
    group.add(mesh);
    return { mesh, cell };
  });
  return {
    group,
    depthAt(x, z) { // (past the window its edge goes on)
      const within = (v: number, o: number): number => Math.min((o + bed.size - 1.5) * bed.cell, Math.max((o + 0.5) * bed.cell, v));
      return WORLD.seaLevel - bed.at(within(x, bed.origin.x), within(z, bed.origin.z), WORLD.seaFloor);
    },
    get ready() {
      return bed.ready;
    },
    update(x, z) {
      if (bed.update(x, z)) {
        bedTexture.needsUpdate = true;
        material.uniforms.uSeabedWin!.value.set(bed.origin.x, bed.origin.z, bed.size, bed.cell);
        material.uniforms.uSeabedOn!.value = bed.ready ? 1 : 0;
      }
      rings.forEach(({ mesh, cell }, k) => {
        const step = cell * 2; // on the corners of the coarser ring about it
        const at = mesh.position.set(Math.round(x / step) * step, 0, Math.round(z / step) * step);
        const finer = rings[k - 1]?.mesh.position;
        if (finer) mesh.geometry.setIndex(about[((finer.z - at.z) / cell + 1) * 3 + (finer.x - at.x) / cell + 1]!);
      });
    },
  };
}
