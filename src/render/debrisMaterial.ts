/** Instanced chips. The material keeps Three's instance transforms and colours, with
 * faceted moon and lantern lighting and a hot edge that cools as the chips settle. */
import * as THREE from 'three';
import CustomShaderMaterial from 'three-custom-shader-material/vanilla';
import { LANTERN_GLSL } from './shaders/common';
import { worldUniforms as w } from './worldMaterial';

export function debrisMaterial() {
  return new CustomShaderMaterial({
    baseMaterial: THREE.MeshBasicMaterial,
    toneMapped: false,
    uniforms: {
      uAmbient: w.uAmbient, uLightDir: w.uLightDir, uLightColor: w.uLightColor,
      uLanternPos: w.uLanternPos, uLanternColor: w.uLanternColor,
      uLanternRange: w.uLanternRange, uLanternDecay: w.uLanternDecay,
      uClipY: w.uClipY, uFogFar: w.uFogFar, uFogNear: w.uFogNear, uFogColor: w.uFogColor,
    },
    vertexShader: /* glsl */ `
      varying vec3 vChipAt;
      varying vec3 vFacet;
      attribute float heat;
      varying float vHeat;
      void main() {
        mat4 pose = modelMatrix * instanceMatrix;
        vChipAt = (pose * vec4(position, 1.0)).xyz;
        vFacet = normalize(mat3(pose) * normal);
        vHeat = heat;
      }
    `,
    fragmentShader: /* glsl */ `
      ${LANTERN_GLSL}
      varying vec3 vChipAt;
      varying vec3 vFacet;
      varying float vHeat;
      uniform vec3 uLightDir, uLightColor, uAmbient, uFogColor;
      uniform float uClipY, uFogFar, uFogNear;
      void main() {
        if (vChipAt.y < uClipY) discard;
        vec3 lamp = uLanternPos - vChipAt;
        vec3 lit = uAmbient + uLightColor * max(0.0, dot(vFacet, uLightDir));
        lit += uLanternColor * lanternAt(lamp) * (0.25 + 0.75 * max(0.0, dot(vFacet, normalize(lamp))));
        float rim = 1.0 - abs(dot(vFacet, normalize(cameraPosition - vChipAt)));
        vec3 col = csm_DiffuseColor.rgb * (lit + vHeat * (0.4 + 2.5 * rim * rim));
        csm_DiffuseColor = vec4(mix(col, uFogColor, smoothstep(uFogNear, uFogFar, distance(cameraPosition, vChipAt))), 1.0);
      }
    `,
  });
}
