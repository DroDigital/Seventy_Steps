/** Parallax occlusion mapping. Convert a metre of view-ray travel into UV with the
 * local surface derivatives. This also handles mirrored UVs and non-uniform tiling.
 * A texel bound and a grazing fade prevent long streaks at a silhouette. */
export const PARALLAX_GLSL = /* glsl */ `
uniform vec2 uRelief; // base and road, metres

vec2 reliefRay(vec2 gx, vec2 gy) {
  vec3 dx = dFdx(vWorld), dy = dFdy(vWorld);
  vec3 eye = cameraPosition - vWorld;
  float dist = length(eye);
  vec3 normal = cross(dx, dy);
  float area = length(normal);
  if (dist >= 14.0 || dist < 0.001 || area < 1e-10) return vec2(0.0);
  normal /= area;
  eye /= dist;
  float angle = abs(dot(eye, normal));
  vec2 slope = gx * dot(eye, cross(dy, normal)) + gy * dot(eye, cross(normal, dx));
  float fade = smoothstep(0.08, 0.25, angle) * (1.0 - smoothstep(6.0, 14.0, dist));
  return -slope * (fade / (area * max(angle, 0.18)));
}

vec2 parallaxUv(sampler2D map, vec2 uv, vec2 ray, vec2 gx, vec2 gy) {
  float span = length(ray);
  if (span < 0.00025) return uv;
  ray *= min(1.0, 0.045 / span);
  // Step into the height field until the first covered layer, then interpolate
  // between the last two samples. Mip selection stays on the undisturbed face.
  float prev = 1.0 - textureGrad(map, uv, gx, gy).a;
  for (int i = 1; i <= 10; i++) {
    float t = float(i) * 0.1;
    float gap = 1.0 - textureGrad(map, uv + ray * t, gx, gy).a - t;
    if (gap <= 0.0) return uv + ray * (t + 0.1 * gap / max(prev - gap, 1e-5));
    prev = gap;
  }
  return uv + ray;
}
`;
