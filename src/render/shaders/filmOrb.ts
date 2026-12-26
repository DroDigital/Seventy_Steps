/** A globe with something in it (2026-12-26; render/film/setGate.ts): the sphere the Guide carries. Looked into and not at: light turns slowly in its depth, and its skin throws back the colours of oil. Pure GLSL. */

export const ORB_VERT = /* glsl */ `
varying vec3 vWay;
varying vec3 vAt;
void main() {
  vec4 at = modelMatrix * vec4(position, 1.0);
  vAt = at.xyz;
  vWay = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * at;
}
`;

export const ORB_FRAG = /* glsl */ `
uniform float uDepthOnly;
uniform float uTime;
uniform float uBeat; // how far the light in it is up
uniform vec3 uCore; // its colour
varying vec3 vWay;
varying vec3 vAt;
float hash3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y);
  float b = mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y);
  return mix(a, b, f.z);
}
void main() {
  if (uDepthOnly > 0.5) {
    gl_FragColor = vec4(1.0);
    return;
  }
  vec3 n = normalize(vWay), v = normalize(cameraPosition - vAt);
  float face = max(dot(n, v), 0.0);
  vec3 c = vec3(0.0);
  float left = 1.0;
  for (int i = 0; i < 9; i++) { // from where it is looked into to its other side
    vec3 q = n - v * 2.0 * face * (float(i) + 0.5) / 9.0;
    float deep = length(q), turn = uTime * 0.35 + 2.6 * (1.0 - deep);
    q.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q.xz;
    float curl = noise(q * 2.3 + vec3(0.0, uTime * 0.22, 0.0) + 1.4 * noise(q * 3.1 + 7.0));
    float smoke = smoothstep(0.4, 0.78, curl) * smoothstep(1.02, 0.7, deep);
    float core = exp(-7.0 * deep * deep) * uBeat;
    c += left * (uCore * (smoke * (0.16 + 0.5 * uBeat * exp(-2.4 * deep)) + 0.34 * core) + vec3(1.0, 0.96, 0.9) * core * core * 0.3);
    left *= 1.0 - 0.2 * smoke;
  }
  float rim = pow(1.0 - face, 2.6);
  vec3 film = 0.5 + 0.5 * cos(6.2832 * ((0.9 * (1.0 - face) + 0.3 * noise(n * 2.0 + uTime * 0.1)) * vec3(1.0, 1.18, 1.42) + vec3(0.62, 0.34, 0.02)));
  c += rim * mix(uCore, film, 0.6) * (0.3 + 0.35 * uBeat);
  c += vec3(1.0, 0.9, 0.72) * pow(max(dot(reflect(-v, n), normalize(vec3(0.35, 0.5, -1.0))), 0.0), 90.0) * 0.8;
  gl_FragColor = vec4(c, 1.0);
}
`;
