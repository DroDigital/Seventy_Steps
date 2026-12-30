/**
 * The four eyes of the HUD's dial on the graphics card (docs/HUD.md "The mind"; 2026-12-29). Each is a sculpt of Tripo Studio's in its own picture (tools/eye/bake.py), a ball of
 * radius one about its middle, its pupil on +z. All that happens to an eye happens here, on the points and on the skin, so that a frame costs the page a few numbers:
 *
 *  - the pupil widens, narrows and divides: the points of the iris are carried outward or in, and the Studio's fibres go with them;
 *  - the next eye's skin comes round from behind in fingers: both are drawn, and each leaves out what is the other's (`lateness`, the same for the two);
 *  - it breaks (the pieces come off and fall), or its pupil opens and swallows it;
 *  - what the Unmoored one has besides: a gulf in the pit, small eyes that look about and shut, feelers that sway.
 *
 * The light is the menus' (render/showcase.ts): a warm key from the upper left, a cool sky, a violet edge from behind; and the wet of it, which the pictures were asked to leave out, so that
 * it stays under the lamp while the eye turns. Colours are the screen's own, end to end.
 */

/** Noise that is the same on every card: no textures, no bits. */
export const NOISE = /* glsl */ `
float hash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;

/** How late the next eye's skin comes to a place on the ball: 0 at the back of it, 1 at the rim of the iris. It comes along the meridians, in fingers. */
const LATENESS = /* glsl */ `
float lateness(vec3 d) {
  float a = acos(clamp(d.z, -1.0, 1.0));
  float run = (3.14159 - a) / (3.14159 - 0.6);
  vec2 m = d.xy / max(length(d.xy), 1e-4);
  float finger = 1.0 - abs(2.0 * noise(vec3(m * 3.1 + 5.0, a * 0.9)) - 1.0);
  float branch = 1.0 - abs(2.0 * noise(vec3(m * 7.3, a * 2.4 + 3.0)) - 1.0);
  return run - (finger * 0.62 + branch * 0.38 - 0.62) * 0.46 + (noise(d * 17.0) - 0.5) * 0.09;
}`;

export const EYE_CELLS = 46;
export const EYE_WATCHERS = 9;

export const EYE_VERT = /* glsl */ `
precision highp float;
in vec3 position;
in vec3 normal;
in vec2 uv;
in vec4 aOwn; // the small eye it belongs to, from one up; whether it lies on the border of a piece
in float aCell;
in float aAo;
uniform mat3 uTurn;
uniform float uFit; // the ball's radius, in halves of the picture it is drawn into
uniform float uScale;
uniform vec3 uDisc; // as sculpted: how wide the pupil is and how wide the iris; the pit's width, for the one that has one
uniform vec3 uPupil; // how wide it stands now, how far it has divided (0..1), along which line
uniform float uTime;
uniform float uBreak; // 0..1: it breaks into its pieces
uniform float uOpen; // radians: how far the pupil has opened over the ball; 0 while it has not
uniform vec3 uCells[${EYE_CELLS}];
uniform vec2 uFeel; // how far the feelers are out, how far they are flung wide
uniform float uSwell; // how wide the pit stands, 1 as it was sculpted
uniform vec4 uWatch[${EYE_WATCHERS}]; // a small eye: where it lies, how wide its white is
uniform vec3 uWink[${EYE_WATCHERS}]; // which way it looks, how far it is open
uniform float uStare; // when the great one stares, all of them open and look where it looks
out vec3 vN;
out vec3 vD; // the place on the skin, as a way from the middle
out vec3 vP; // where it is now, as it is seen
out vec3 vO; // where it is on the ball
out vec2 vUv;
out float vAo;
out float vIris; // 0 the middle of the pupil, 1 the rim of the iris
out float vHole; // the same for the pupil alone
out float vCrack;
out float vGone; // how far its piece has fallen
out vec2 vLid; // the place in a small eye
flat out float vShut; // how far that is shut; below nothing for what is no small eye's

const float PI = 3.14159265;

/** Where the pupil ends that way: a circle, which draws out, is waisted and all but parts (Cassini's ovals), as a cell does that divides. */
float pupilEdge(float way) {
  float e2 = uPupil.y * uPupil.y;
  float c = cos(2.0 * (way - uPupil.z)), s = sin(2.0 * (way - uPupil.z));
  return uPupil.x * (1.0 - 0.16 * uPupil.y) * sqrt(max(e2 * c + sqrt(max(1.0 - e2 * e2 * s * s, 0.0)), 0.0));
}

vec3 about(vec3 v, vec3 axis, float a) {
  float c = cos(a);
  return v * c + cross(axis, v) * sin(a) + axis * dot(axis, v) * (1.0 - c);
}

void main() {
  vec3 p = position, n = normal;
  float rad = length(p);
  vD = p / rad;
  vIris = 9.0;
  vHole = 9.0;
  vLid = vec2(0.0);
  vShut = -1.0;

  if (uDisc.z == 0.0 && p.z > 0.0) { // the iris, and the pupil in it
    float u = length(p.xy);
    vIris = u / uDisc.y;
    vHole = u / uDisc.x;
    if (u < uDisc.y && u > 1e-5) {
      float edge = min(pupilEdge(atan(p.y, p.x)), uDisc.y * 0.92);
      p.xy *= (u < uDisc.x ? u * edge / uDisc.x : edge + (u - uDisc.x) * (uDisc.y - edge) / (uDisc.y - uDisc.x)) / u;
      float aside = smoothstep(0.78, 0.2, uTurn[2].z); // seen from the side it is as round as the cornea that stands over it
      p.z = mix(p.z, sqrt(max(1.0 - dot(p.xy, p.xy), 0.0)) * 1.02, aside);
    }
  }
  if (uOpen > 0.0) { // it swallows itself: what was round the pupil is drawn back over the ball
    float a = acos(clamp(vD.z, -1.0, 1.0)), from = asin(uDisc.x) * 1.04;
    float to = a < from ? a / from * uOpen : uOpen + (a - from) * (PI - uOpen) / (PI - from);
    vec2 m = vD.xy / max(length(vD.xy), 1e-4);
    vec3 way = vec3(m * sin(to), cos(to));
    float lip = exp(-pow((to - uOpen) / 0.16, 2.0));
    float far = smoothstep(from, 0.9, uOpen);
    n = normalize(mix(n, way + vec3(-m * lip * 0.7, 0.0), far));
    p = way * mix(rad, 1.0 + 0.05 * lip, far);
  }
  if (uDisc.z > 0.0) {
    if (p.z > 0.0 && rad < 1.12) { // the pit widens and narrows, and the lip with it
      float u = length(p.xy) / 0.74;
      p.xy *= 1.0 + (uSwell - 1.0) * exp(-u * u * u * u);
    }
    float over = max(rad - 1.05, 0.0);
    if (over > 0.0) { // a feeler
      vec3 t1 = normalize(cross(vD, vec3(0.31, 0.9, 0.3))), t2 = cross(vD, t1);
      float ph = dot(vD, vec3(9.1, 7.3, 5.9));
      float out_ = over * uFeel.x;
      p = vD * (1.05 + out_ * (1.0 + 0.35 * uFeel.y)) + (t1 * sin(uTime * 1.25 + ph + over * 9.0) + t2 * cos(uTime * 0.93 + ph * 1.4 + over * 8.0)) * out_ * (0.5 + 0.3 * uFeel.y);
    }
    int own = int(aOwn.x + 0.5) - 1;
    if (own >= 0) { // a small eye, which looks about
      vec4 w = uWatch[own];
      vec3 k = uWink[own];
      vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), w.xyz)), up = cross(w.xyz, right);
      vec3 player = vec3(0.0, 0.0, 1.0) * uTurn;
      k = mix(k, vec3(clamp(vec2(dot(player, right), dot(player, up)) * 1.5, -1.0, 1.0), 1.0), uStare);
      vec3 off = vD - w.xyz;
      vLid = vec2(dot(off, right), dot(off, up)) / w.w;
      float near = max(1.0 - dot(vLid, vLid) / 1.44, 0.0);
      p += (right * k.x + up * k.y) * w.w * 0.42 * near * near;
      vShut = 1.0 - k.z;
    }
  }

  vO = p;
  vec3 v = uTurn * p * uScale;
  vN = uTurn * n;
  vCrack = aOwn.y / 255.0;
  vGone = 0.0;
  if (uBreak > 0.0) { // the pieces about the pupil go first
    vec3 c = uTurn * uCells[int(aCell + 0.5)];
    float seed = fract(sin(aCell * 78.233 + 1.7) * 43758.5453), other = fract(seed * 91.7);
    float t = clamp((uBreak - 0.16 - 0.3 * smoothstep(1.0, 0.2, uCells[int(aCell + 0.5)].z) - 0.2 * seed) / 0.36, 0.0, 1.0);
    vec3 axis = normalize(cross(c, vec3(seed - 0.5, 1.0, other - 0.5)));
    float turn = (seed > 0.5 ? 1.0 : -1.0) * t * (0.35 + 2.4 * t);
    v = about(v - c, axis, turn) * (1.0 - 0.3 * t) + c;
    vN = about(vN, axis, turn);
    v += c * (0.16 * sqrt(t) + 0.34 * t) + vec3((other - 0.5) * 0.5 * t, -1.15 * t * t, 0.0);
    vGone = t;
  }
  vP = v;
  vUv = uv;
  vAo = aAo;
  gl_Position = vec4(v.xy * uFit / (1.0 - 0.1 * v.z), -v.z * 0.3, 1.0);
}`;

export const EYE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uSkin;
uniform mat3 uTurn;
uniform vec3 uDisc;
uniform float uTime;
uniform float uSide; // 0: the eye that is being overgrown; 1: the one that comes round from behind
uniform float uCreep; // how far that has come, 0..1; 9: all of it
uniform float uFade; // 0..1: it dissolves (with Reduced motion)
uniform float uBreak;
uniform float uOpen;
uniform float uBare; // how far the skin had come round when the change began: what lies beyond is laid bare by it
uniform float uDawn; // 0..1: how far that has come into the light
uniform vec3 uSeam; // what the border between the two is
uniform vec4 uGas; // the light of the tube about it, and how strong
uniform vec3 uGlint; // how much of a window is mirrored in it; how much of a flame; how far the window is broken
uniform float uBurn; // an iris that burns
uniform vec2 uDeep; // the gulf in the pit: how far it is open; what kindles far down in it
uniform float uBeat;
in vec3 vN;
in vec3 vD;
in vec3 vP;
in vec3 vO;
in vec2 vUv;
in float vAo;
in float vIris;
in float vHole;
in float vCrack;
in float vGone;
in vec2 vLid;
flat in float vShut;
out vec4 colour;
${NOISE}
${LATENESS}
const vec3 KEY = normalize(vec3(-0.56, 0.62, 0.62));
const vec3 RIM = normalize(vec3(0.72, 0.1, -0.68));

/** A window as it lies mirrored on something round: four panes. \`p\`: the place in its plane, its half sides one. */
float panes(vec2 p, float soft) {
  p.x *= 1.25;
  vec2 q = abs(p);
  float frame = smoothstep(1.0 + soft, 1.0 - soft, max(q.x, q.y));
  float bars = smoothstep(0.1 - soft, 0.1 + soft, min(q.x, abs(p.y - 0.1)));
  return frame * bars;
}

/** What turns far down in the pit, looked at from \`at\` along \`into\` (in the ball's own frame). */
vec3 gulf(vec3 at, vec3 into) {
  vec2 slip = into.xy / max(-into.z, 0.3);
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float deep = 0.25 + 0.55 * float(i);
    vec2 q = at.xy + slip * deep;
    float r = length(q) + 1e-4;
    float turn = uTime * (0.16 - 0.035 * float(i)) + 1.9 * log(r + 0.08) + float(i) * 2.1;
    vec2 w = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q / r;
    float arms = noise(vec3(w * (1.7 + float(i)), r * 7.0 - uTime * 0.12)) * 0.65 + noise(vec3(w * 4.6, r * 15.0 + 4.0)) * 0.35;
    float lit = smoothstep(0.5, 0.86, arms) * smoothstep(0.02, 0.16, r) * exp(-r * 2.6);
    sum += mix(vec3(0.52, 0.12, 0.5), vec3(0.2, 0.16, 0.62), float(i) * 0.5) * lit * (0.62 - 0.14 * float(i));
    vec2 cell = floor(q * 17.0 + float(i) * 5.0), in_ = fract(q * 17.0 + float(i) * 5.0) - 0.5;
    float star = step(0.93, hash(vec3(cell, float(i) + 0.5)));
    sum += vec3(0.8, 0.76, 1.0) * star * smoothstep(0.2, 0.0, length(in_)) * (0.45 + 0.35 * sin(uTime * 1.7 + cell.x * 3.0)) * smoothstep(0.55, 0.2, r);
  }
  if (uDeep.y > 0.001) { // the three-lobed burning eye
    vec2 q = at.xy + slip * 0.5;
    float r = length(q), a = atan(q.y, q.x) - 1.5708;
    float licks = noise(vec3(q * 15.0, uTime * 2.2)) - 0.5;
    float lobes = 0.2 * (1.0 + 0.42 * cos(3.0 * a)) + licks * 0.05;
    float body = smoothstep(lobes, lobes - 0.09, r);
    float slits = smoothstep(0.0, 0.05, abs(sin(1.5 * a)) * r) + smoothstep(0.1, 0.17, r) * 0.6;
    vec3 fire = mix(vec3(0.62, 0.05, 0.03), vec3(1.0, 0.56, 0.2), smoothstep(lobes, lobes * 0.3, r));
    sum += (fire * body * mix(0.3, 1.0, min(slits, 1.0)) + vec3(0.5, 0.07, 0.05) * exp(-r * 8.0) * 0.8) * uDeep.y;
  }
  return sum;
}

void main() {
  float late = uCreep > 0.0 && uCreep < 5.0 ? lateness(vD) : 0.5;
  float past = late - uCreep; // over nothing: still the old one's
  if (uCreep < 5.0 && (uSide < 0.5 ? past < 0.0 : past >= 0.0)) discard;
  if (uFade > 0.0 && noise(vD * 26.0) * 0.98 + 0.01 < uFade) discard;
  bool human = uDisc.z == 0.0;
  if (uOpen > 0.0 && human && vHole < 1.0) discard;

  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 skin = texture(uSkin, vUv).rgb;
  float iris = human ? smoothstep(1.03, 0.95, vIris) : 0.0;
  float r = length(vP.xy);
  vec3 ahead = uTurn[2]; // where it looks

  if (uSide < 0.5 && uCreep > 0.0) skin = mix(uSeam, skin, smoothstep(0.0, 0.085, past) * 0.75 + 0.25);
  if (uSide > 0.5 && uCreep < 5.0) skin *= 1.0 + 0.3 * smoothstep(-0.05, 0.0, past);

  float shut = 0.0;
  if (vShut >= 0.0) { // a small eye: its lids are the skin's
    float gap = (1.0 - vShut) * sqrt(max(1.0 - vLid.x * vLid.x * 0.6, 0.0)) * 1.25;
    float in_ = smoothstep(1.35, 1.1, length(vLid));
    shut = smoothstep(gap - 0.12, gap + 0.12, abs(vLid.y)) * in_ * smoothstep(0.04, 0.3, vShut);
    skin = mix(skin, vec3(0.2, 0.12, 0.3) * (0.8 + 0.5 * noise(vD * 30.0)) * (1.0 - 0.55 * exp(-pow(vLid.y * 7.0, 2.0))), shut);
  }

  // the light
  float key = dot(n, KEY);
  float wrap = max((key + 0.34) / 1.34, 0.0);
  vec3 light = mix(vec3(0.2, 0.17, 0.22), vec3(0.44, 0.45, 0.55), n.y * 0.5 + 0.5) + vec3(1.24, 1.13, 0.98) * mix(wrap * wrap, max(key, 0.0), 0.5);
  float dusk = smoothstep(-0.55, -0.05, key) * smoothstep(0.42, 0.02, key);
  light += (human ? vec3(0.13, 0.035, 0.02) : vec3(0.12, 0.04, 0.2)) * dusk; // it goes a little way into the flesh
  light *= mix(0.42, 1.0, vAo * vAo);
  light *= 1.0 - 0.46 * smoothstep(0.6, 1.0, r) * smoothstep(-0.9, 0.8, dot(normalize(vP.xy + 1e-4), vec2(0.6, -0.75))); // the case stands about it

  vec3 lit = skin * light;
  if (iris > 0.0) { // what comes in at one side lights the iris at the other
    vec2 at = normalize((uTurn * vec3(vO.xy, 0.0)).xy + 1e-4);
    float across = dot(at, normalize(-KEY.xy)) * smoothstep(0.2, 0.75, vIris);
    lit = mix(lit, skin * (0.92 + 0.62 * across + 0.16 * light), iris * 0.85);
    float ember = smoothstep(0.12, 0.42, skin.r - skin.b) * smoothstep(0.25, 0.6, skin.r);
    lit += skin * ember * iris * uBurn * (0.75 + 0.35 * noise(vec3(vO.xy * 9.0, uTime * 1.6)));
    lit *= mix(1.0, smoothstep(0.92, 1.08, vHole), uOpen > 0.0 ? 0.0 : 1.0 * step(vHole, 1.08) * 0.6); // (the pupil is a hole)
  }

  // the pit
  if (!human) {
    float pit = smoothstep(uDisc.z * 1.02, uDisc.z * 0.8, length(vO.xy)) * smoothstep(0.88, 0.7, length(vO)) * step(0.0, vO.z);
    float down = smoothstep(0.82, 0.24, vO.z);
    vec3 into = transpose(uTurn) * vec3(0.0, 0.0, -1.0);
    vec3 hollow = lit * mix(0.85, 0.05, down) + (into.z < 0.0 ? gulf(vO, into) * down * uDeep.x : vec3(0.0));
    lit = mix(lit, hollow, pit);
    float sick = smoothstep(0.12, 0.34, skin.r - skin.g) * smoothstep(0.02, 0.2, skin.b - skin.g); // the lip's own light
    lit += skin * vec3(1.5, 0.7, 1.5) * sick * (0.75 + 0.3 * sin(uTime * 1.1) + 0.7 * uDeep.y) * uDeep.x * (1.0 - shut);
  }

  // the wet of it
  vec3 up = vec3(0.0, 0.0, 1.0);
  vec3 h = normalize(KEY + up);
  float bump = max(dot(n, h), 0.0);
  float wet = (pow(bump, 26.0) * 0.12 + pow(bump, 150.0) * 0.5) * (1.0 - iris) * mix(0.3, 1.0, vAo);
  vec3 shine = vec3(1.0, 0.97, 0.92) * wet;
  if (!human) shine = vec3(0.74, 0.7, 1.0) * (pow(bump, 14.0) * 0.2 + pow(bump, 70.0) * 0.55) * vAo * smoothstep(0.6, 0.9, length(vO));
  vec2 lens = (vP.xy - ahead.xy * 0.42) / 0.7; // the cornea, a smaller ball let into the front
  float on = 1.0 - dot(lens, lens);
  if (human && on > 0.0 && ahead.z > 0.0) {
    vec3 c = vec3(lens, sqrt(on));
    float cap = smoothstep(0.66, 0.78, dot(c, ahead));
    if (cap > 0.0) {
      vec3 back = 2.0 * c.z * c - up;
      vec3 e1 = normalize(cross(vec3(0.0, 1.0, 0.0), KEY)), e2 = cross(KEY, e1);
      vec2 w = vec2(dot(back, e1), dot(back, e2)) / max(dot(back, KEY), 0.05) / 0.36;
      if (uGlint.z > 0.0) { // (a broken one: each piece of it leans its own way)
        vec2 cell = floor(w * 1.1 + 0.6 * vec2(noise(vec3(w * 1.6, 1.0)), noise(vec3(w * 1.6, 9.0))));
        w += (vec2(hash(vec3(cell, 3.0)), hash(vec3(cell, 8.0))) - 0.5) * 1.1 * uGlint.z;
      }
      float soft = max(length(fwidth(w)) * 0.6, 0.05);
      float flame = exp(-dot(w * vec2(1.7, 1.0), w * vec2(1.7, 1.0)) * (1.5 + 0.5 * noise(vec3(uTime * 6.0, 0.0, 0.0)))) * (0.8 + 0.3 * noise(vec3(uTime * 9.0, 4.0, 0.0)));
      shine = mix(shine, max(vec3(0.97, 0.98, 1.0) * panes(w, soft) * uGlint.x * dot(back, KEY), vec3(1.25, 0.82, 0.42) * flame * uGlint.y), cap);
      float brim = pow(1.0 - c.z, 3.0) * 0.4 * cap;
      shine += vec3(0.4, 0.42, 0.52) * brim * smoothstep(-0.2, 0.9, dot(normalize(c.xy + 1e-4), KEY.xy));
    }
  }
  lit += shine;
  float edge = pow(1.0 - max(n.z, 0.0), 2.4);
  lit += vec3(0.44, 0.36, 0.7) * edge * smoothstep(-0.3, 0.7, dot(n, RIM)) * 0.42;
  lit += uGas.rgb * edge * uGas.a * 0.34; // the tube of the mind burns all round it
  lit += vec3(0.5, 0.05, 0.03) * uBeat * edge * 0.8;

  if (uBreak > 0.0) { // cracked before it falls
    float open_ = smoothstep(0.0, 0.16, uBreak - 0.1 * (1.0 - vD.z));
    lit *= 1.0 - 0.94 * smoothstep(0.42, 0.9, vCrack) * open_ * (1.0 - vGone);
    lit *= 1.0 - 0.35 * vGone;
  }
  if (uDawn < 1.0) {
    float fresh = smoothstep(-0.03, 0.07, lateness(vD) - uBare);
    float sun = smoothstep(0.0, 0.5, uDawn * 1.7 - (1.0 - 0.3 * noise(vD * 5.0)) * acos(clamp(vD.z, -1.0, 1.0)) * 0.42);
    lit *= mix(1.0, sun, fresh);
  }
  lit = min(lit, vec3(1.0) - exp(-lit * 1.5)); // (what is bright rolls off and keeps its colour)
  float whole = 1.0 - smoothstep(0.7, 1.0, vGone);
  colour = vec4(lit * whole, whole);
}`;
