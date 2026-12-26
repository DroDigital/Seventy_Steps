/**
 * Where things meet (2026-12-25, asked for: the films' "lighting, shadows, AO"): the share of the light a place keeps that lies close under or beside another thing, found
 * from the depth the picture was drawn with. The post pass's own (shaders/indirect.ts) looks half a metre about and is what a room's corners need; this one looks a hand's
 * breadth, for what stands on a table, a hand on a sleeve, a boot on a floor. It is found at each pixel from a dozen points turned a different way at every one of a
 * block of four by four, and the print smooths it over that block without crossing an edge (shaders/filmFinish.ts).
 */

export const SHADE_FRAG = /* glsl */ `
uniform sampler2D tDepth;
uniform vec2 uRes;
uniform mat4 uProjInv;
uniform mat4 uProj;
uniform vec3 uCrease; // the most it takes, metres it looks about, metres from the lens it is gone by
uniform mat4 uCamWorld;
uniform sampler2D tGround; // the shade under what stands on the floor (shaders/filmGround.ts)...
uniform mat4 uGroundFrom; // ...where it lies
uniform vec3 uGround; // ...the floor's height, how high it reaches, and the most it takes

vec3 viewAt(vec2 uv) {
  vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, texture(tDepth, uv).r * 2.0 - 1.0, 1.0);
  return v.xyz / v.w;
}

void main() {
  vec2 px = 1.0 / uRes;
  vec2 uv = gl_FragCoord.xy * px;
  vec3 p = viewAt(uv);
  vec3 r = viewAt(uv + vec2(px.x, 0.0)) - p, l = p - viewAt(uv - vec2(px.x, 0.0));
  vec3 u = viewAt(uv + vec2(0.0, px.y)) - p, d = p - viewAt(uv - vec2(0.0, px.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
  vec3 at0 = (uCamWorld * vec4(p, 1.0)).xyz;
  float open = 1.0;
  if (abs(at0.y - uGround.x) < 0.05 && dot(uCamWorld[1].xyz * n.y + uCamWorld[0].xyz * n.x + uCamWorld[2].xyz * n.z, vec3(0.0, 1.0, 0.0)) > 0.7) {
    vec2 on = (uGroundFrom * vec4(at0, 1.0)).xy;
    vec2 rim = smoothstep(vec2(0.0), vec2(0.06), min(on, 1.0 - on));
    open -= uGround.z * smoothstep(0.02, 0.62, texture(tGround, on).r) * rim.x * rim.y;
  }
  if (-p.z > uCrease.z) {
    gl_FragColor = vec4(open, 0.0, 0.0, 1.0);
    return;
  }
  float reach = min(uCrease.y, 0.03 + 0.12 * -p.z); // (a lens a foot from a hand sees the shade under its fingers, not a cloud about it)
  float wide = clamp(reach * uProj[1][1] * 0.5 / -p.z, 3.0 * px.y, 0.14); // its reach, a share of the picture's height
  vec2 cell = mod(gl_FragCoord.xy, 4.0);
  float turn = (cell.x * 4.0 + cell.y) * 0.3927 + 1.7 * mod(cell.x + cell.y, 2.0);
  float shut = 0.0;
  for (int i = 0; i < 14; i++) {
    float k = (float(i) + 0.5) / 14.0;
    float a = turn + float(i) * 2.399963;
    vec2 at = uv + vec2(cos(a) * uRes.y / uRes.x, sin(a)) * k * wide;
    vec3 to = viewAt(at) - p;
    float far = length(to);
    float over = max(dot(to, n) / max(far, 1e-4) - 0.12, 0.0);
    shut += over * smoothstep(reach * 1.6, reach * 0.3, far);
  }
  float close = 1.0 - uCrease.x * mix(0.84, 1.0, smoothstep(0.3, 1.5, -p.z)) * smoothstep(0.0, 0.62, shut / 14.0 * 1.9);
  gl_FragColor = vec4(open * mix(close, 1.0, smoothstep(0.6, 1.0, -p.z / uCrease.z)), 0.0, 0.0, 1.0);
}
`;
