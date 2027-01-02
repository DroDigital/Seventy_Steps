/**
 * The dark under a foot on the stair (2027-01-02, asked for: "make them better in every way"): where skin lies on stone no light gets in, and a foot that has none of that about it seems to float. It is as
 * long as what of the foot is near the stone: it goes from the heel on as that comes up, and comes back under the toes as they feel for the next step. It lies on whatever the picture has there, the worn edge
 * of the step and the rim of the sole as well as the stone (softParticles.ts: it is drawn after them, and reads how far off they are). It only takes light away, and leaves the marks the film's passes read
 * as they were. Render only.
 */

import * as THREE from 'three';
import { drawnSoftly, SOFT_GLSL } from '../softParticles';
import type { Actor } from './filmCast';
import type { Kit } from './setKit';
import { treadEdge, type Well } from './wellStair';

const ROUND = { heel: 0.028, ball: 0.041 } as const; // metres from the middle line of a sole to its sides
const SOFT = { heel: 0.04, toes: 0.022 } as const; // ...and on from there to where the dark ends: toes are low, and keep less light from the stone about them
const DEEP = 0.82; // how much of the light it takes right by the foot
const FADES = 0.02; // metres a sole is over the stone when a third of that is left
const RIM = 0.012; // metres up from the stone to where a foot's own side has none of it
const FALLS = 0.05; // ...and down, over the edge of the step
const LEAVES = 0.045; // metres before the edge of its step from which the dark goes, as the ball of a foot passes over that
const HEEL = -0.038; // metres from the ankle to the middle of the heel
const TOES = { under: -0.009, ahead: 0.068 } as const; // from where a bare foot bends to its sole and to the tips of its toes (bareFeet.ts)
const SHOE = 0.165; // and from the ankle to there in a shoe

const VERT = /* glsl */ `
attribute vec4 iHeel; // where its heel is, how dark it is there, and how high its step lies
attribute vec3 iToes; // where its toes are, and how dark it is there
varying vec3 vAt; // along the foot from its heel, over its step, and across
flat varying vec3 vEye; // the lens, as seen from there
flat varying vec3 vLong;
const float R = ${(ROUND.ball + SOFT.heel).toFixed(4)};
void main() {
  vec2 way = iToes.xy - iHeel.xy;
  float l = max(length(way), 1e-4);
  way /= l;
  vec2 side = vec2(-way.y, way.x);
  vAt = vec3(mix(-R, l + R, position.x), mix(-${FALLS.toFixed(3)}, ${RIM.toFixed(3)}, position.y), mix(-R, R, position.z));
  vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - vec3(iHeel.x, iHeel.w, iHeel.y);
  vEye = vec3(dot(eye.xz, way), eye.y, dot(eye.xz, side));
  vLong = vec3(l, iHeel.z, iToes.z);
  vec2 at = iHeel.xy + way * vAt.x + side * vAt.z;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at.x, iHeel.w + vAt.y, at.y, 1.0);
}
`;
const FRAG = /* glsl */ `
#include <packing>
varying vec3 vAt;
flat varying vec3 vEye;
flat varying vec3 vLong;
${SOFT_GLSL}
void main() {
  if (uSoft <= 0.0) discard; // (where nothing says how far off things are)
  vec3 p = mix(vEye, vAt, sceneMetres() * gl_FragCoord.w); // what is seen there
  float t = clamp(p.x / vLong.x, 0.0, 1.0);
  float off = length(vec2(p.x - t * vLong.x, p.z)) - mix(${ROUND.heel.toFixed(3)}, ${ROUND.ball.toFixed(3)}, smoothstep(0.25, 0.7, t));
  float near = 1.0 - smoothstep(-0.012, mix(${SOFT.heel.toFixed(3)}, ${SOFT.toes.toFixed(3)}, smoothstep(0.3, 0.9, t)), off);
  float lies = p.y > 0.0 ? 1.0 - smoothstep(0.001, ${RIM.toFixed(3)}, p.y) : 1.0 - smoothstep(0.0, ${FALLS.toFixed(3)}, -p.y);
  gl_FragColor = vec4(0.0, 0.0, 0.0, mix(vLong.y, vLong.z, smoothstep(0.2, 0.65, t)) * near * near * lies);
}
`;

/** The dark under the feet of `n` of them on this stair: `under` lays that of one of them, as they stand. */
export function underfoot(kit: Kit, w: Well, n: number): { under(i: number, a: Actor): void } {
  const block = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', block.getAttribute('position'));
  geo.setIndex(block.getIndex());
  geo.instanceCount = 2 * n;
  const [heels, tips] = ([['iHeel', 4], ['iToes', 3]] as const).map(([name, size]) => {
    const all = new THREE.InstancedBufferAttribute(new Float32Array(2 * n * size), size);
    geo.setAttribute(name, all.setUsage(THREE.DynamicDrawUsage));
    return all;
  });
  const mesh = drawnSoftly(new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { uSoftDepth: { value: null }, uSoft: { value: 0 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide,
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  })));
  mesh.name = 'underfoot';
  mesh.frustumCulled = false;
  mesh.renderOrder = -1; // (before the glow about the candles)
  kit.root.add(mesh);

  const [each, edge] = [(2 * Math.PI) / w.round, treadEdge(w)];
  const [heel, ball, tip] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const dark = (over: number): number => DEEP * Math.exp(-Math.max(0, over) / FADES);
  return {
    under(i, a) {
      const { f } = a;
      for (const [k, ankle, toe] of [[0, f.footR, f.toeR], [1, f.footL, f.toeL]] as const) {
        ankle.updateWorldMatrix(true, true);
        heel.set(0, -f.ankle, HEEL).applyMatrix4(ankle.matrixWorld);
        if (toe) {
          ball.set(0, TOES.under, 0).applyMatrix4(toe.matrixWorld);
          tip.set(0, TOES.under, TOES.ahead).applyMatrix4(toe.matrixWorld);
        } else {
          ball.set(0, -f.ankle, 0.6 * SHOE).applyMatrix4(ankle.matrixWorld);
          tip.set(0, -f.ankle, SHOE).applyMatrix4(ankle.matrixWorld);
        }
        for (const p of [heel, ball, tip]) kit.root.worldToLocal(p);
        let step = Math.round((w.top - ball.y) / w.rise) - 2; // (the step under the ball of it: the first whose edge is not behind that)
        const before = (): number => edge - ball.z * Math.cos(each * step) + ball.x * Math.sin(each * step);
        while (before() < 0) step++;
        const high = w.top - w.rise * step;
        const on = Math.min(1, before() / LEAVES);
        heels.setXYZW(2 * i + k, heel.x, heel.z, on * dark(heel.y - high), high);
        tips.setXYZ(2 * i + k, tip.x, tip.z, on * dark(Math.min(ball.y, tip.y) - high));
      }
      heels.needsUpdate = true;
      tips.needsUpdate = true;
    },
  };
}
