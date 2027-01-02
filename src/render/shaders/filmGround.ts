/**
 * What stands on a floor, for the shade it keeps under itself (2026-12-26, asked for: "the chairs look like they are floating"). The room is looked at from just over
 * its floor, straight up: how high over each point the first thing hangs (`UNDER`: a leg stands on it, a seat is knee high). From that comes the share of the room's
 * light each point of the floor does not get (`GROUND`): a leg shuts out half of it at its foot and nothing a step away, a table a soft deal of it all over.
 */

export const UNDER_VERT = /* glsl */ `
varying float vHigh;
void main() {
  vec4 at = modelMatrix * vec4(position, 1.0);
  vHigh = at.y;
  gl_Position = projectionMatrix * viewMatrix * at;
}
`;

/** Seen from within (a leg cut across by the height it is looked at from), a thing stands on the floor. */
export const UNDER_FRAG = /* glsl */ `
uniform vec2 uFloor; // its height, and how far up is looked
varying float vHigh;
void main() {
  gl_FragColor = vec4(gl_FrontFacing ? clamp((vHigh - uFloor.x) / uFloor.y, 0.0, 1.0) : 0.0, 0.0, 0.0, 1.0);
}
`;

export const GROUND_FRAG = /* glsl */ `
uniform sampler2D tUnder;
uniform vec2 uFloor;
uniform vec2 uAcross; // the breadth looked at, metres, and one over the points across the answer

void main() {
  vec2 uv = gl_FragCoord.xy * uAcross.y;
  float shut = 0.0;
  for (int i = 0; i < 14; i++) {
    float a = (float(i) + 0.5) * 0.448799;
    vec2 way = vec2(cos(a), sin(a));
    float most = 0.0;
    float d = 0.012;
    for (int k = 0; k < 6; k++) {
      float high = texture(tUnder, uv + way * d / uAcross.x).r * uFloor.y;
      float open = d * d / (d * d + high * high); // the light from a ring of the sky is as the square of its height's sine: this is what is shut out over that
      most = max(most, open * (1.0 - smoothstep(0.1, 0.75, d)) * step(high, uFloor.y * 0.98));
      d *= 2.05;
    }
    shut += most;
  }
  gl_FragColor = vec4(shut / 14.0, 0.0, 0.0, 1.0);
}
`;
