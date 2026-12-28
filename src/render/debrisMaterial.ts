/** Instanced chips. The material keeps Three's instance transforms and colours, and a hot edge that cools as the chips
 * settle. Its facets take every light the ground they lie on takes, and what stands before it (2026-12-28: they took
 * the moon and the lantern alone, through whatever stood there, and lay pale in the dark of a hall). */
import * as THREE from 'three';
import CustomShaderMaterial from 'three-custom-shader-material/vanilla';
import { LAMPS_GLSL, LANTERN_GLSL } from './shaders/common';
import { SHADOW_GLSL } from './shaders/shadow';
import { worldUniforms as w } from './worldMaterial';

export function debrisMaterial() {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshBasicMaterial,
    toneMapped: false,
    uniforms: { ...w },
    vertexShader: /* glsl */ `
      varying vec3 vChipAt;
      varying vec3 vFacet;
      varying vec3 vTint;
      attribute float heat;
      varying float vHeat;
      void main() {
        mat4 pose = modelMatrix * instanceMatrix;
        vChipAt = (pose * vec4(position, 1.0)).xyz;
        vFacet = normalize(mat3(pose) * normal);
        vTint = instanceColor; // (by hand: the library lays its own colour over the one Three gives an instance)
        vHeat = heat;
      }
    `,
    fragmentShader: /* glsl */ `
      ${LANTERN_GLSL}
      ${LAMPS_GLSL}
      ${SHADOW_GLSL}
      varying vec3 vChipAt;
      varying vec3 vFacet;
      varying vec3 vTint;
      varying float vHeat;
      uniform vec3 uLightDir, uLightColor, uAmbient, uFogColor;
      uniform float uClipY, uFogFar, uFogNear;
      void main() {
        if (vChipAt.y < uClipY) discard;
        vec3 lamp = uLanternPos - vChipAt;
        float moon = max(0.0, dot(vFacet, uLightDir));
        vec3 lit = uAmbient + uLightColor * moon * mix(1.0, moonLit(vChipAt, vFacet, moon), uShadow.x);
        lit += uLanternColor * lanternAt(lamp) * (0.25 + 0.75 * max(0.0, dot(vFacet, normalize(lamp)))) * mix(1.0, lanternLit(vChipAt, vFacet), uLShadow.x);
        lit += lampLight(vChipAt, vFacet, 1.0);
        float rim = 1.0 - abs(dot(vFacet, normalize(cameraPosition - vChipAt)));
        vec3 col = vTint * (lit + vHeat * (0.4 + 2.5 * rim * rim));
        csm_DiffuseColor = vec4(mix(col, uFogColor, smoothstep(uFogNear, uFogFar, distance(cameraPosition, vChipAt))), 1.0);
      }
    `,
  });
}
