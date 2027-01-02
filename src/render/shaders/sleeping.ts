/**
 * What goes on in a sleeper's face, seen by a lens that is near (2027-01-02, asked for: "Their eyes move under the lids, as if they were reading"; render/film/asleep.ts says where and when). A closed lid
 * is round over the ball behind it, and stands out a little more where the ball looks: that lies on the skin as a slope, so a low light shows it go. And a jaw goes down about its hinge by the two or three
 * degrees that a word without a voice asks for, the lips parting over the dark behind them. Pure GLSL; nobody has it but who sleeps in a film: who only blinks there does it as they do in the world.
 */

/** Before the vertex stage's `main`: a point of a head, as it was made, with the jaw down. */
export const MOUTH_VERT = /* glsl */ `
#ifdef FILM_MOUTH
uniform vec4 uMouth; // the middle of the mouth's line as the head was made, metres, and how far the jaw is down, radians
uniform vec3 uMouthFrom; // ...and from where this piece's own points are told
vec3 jawDown(vec3 p) { // how far a point goes
  vec3 q = p + uMouthFrom - uMouth.xyz;
  float under = smoothstep(0.001, -0.005, q.y) * smoothstep(-0.115, -0.055, q.y); // the lower lip, the chin, and less and less down the throat
  float its = under * (1.0 - smoothstep(0.022, 0.066, abs(q.x))) * smoothstep(-0.095, -0.03, q.z) * uMouth.w;
  vec2 arm = q.yz - vec2(0.03, -0.085); // from the hinge, before the ear
  return vec3(-0.35 * q.x * its, -arm.y * its, arm.x * its);
}
#endif
`;

/** Before the fragment stage's `main`. */
export const SLEEPING_FRAG = /* glsl */ `
#if defined(FILM_DREAMS) && defined(FIGURE_EYES)
uniform vec3 uUnder; // where the balls of the eyes look under closed lids, metres aside and up, and how far they stand out, of the whole
uniform vec3 uLid; // what the skin under the eyes is painted with
const vec2 LID = vec2(0.0205, 0.0128); // half as wide and as high as what of the ball a lid is round over, metres...
const vec2 FRONT = vec2(0.0047, 0.0042); // ...and how broad the front of the ball is, that stands out a little more
vec2 eyeOf(vec3 at) { return at.xy - (at.x < 0.5 * (uEyes.x + uEyes.z) ? uEyes.xy : uEyes.zw); }

// How high the ball of the eye stands behind a point of a closed lid, 0..1; and the front of it, which goes where the eye looks.
float ballAt(vec2 e) { // (it rises out of the socket by degrees: where its rim was sharp, a closed eye wore the outline of a goggle)
  vec2 q = e / LID;
  float b = max(0.0, 1.0 - dot(q, q));
  return b * b * (3.0 - 2.0 * b);
}
float frontAt(vec2 e) {
  vec2 d = (e - uUnder.xy - vec2(0.0, -0.0008)) / FRONT;
  return exp(-0.5 * dot(d, d)) * (0.45 + 0.55 * uUnder.z) * smoothstep(0.0, 0.5, ballAt(e));
}

// How steep a closed lid is at a point, aside and up.
vec2 lidSlope(vec2 e) {
  const float STEP = 0.0004;
  vec2 to = vec2(ballAt(e + vec2(STEP, 0.0)) - ballAt(e - vec2(STEP, 0.0)), ballAt(e + vec2(0.0, STEP)) - ballAt(e - vec2(0.0, STEP)));
  vec2 front = vec2(frontAt(e + vec2(STEP, 0.0)) - frontAt(e - vec2(STEP, 0.0)), frontAt(e + vec2(0.0, STEP)) - frontAt(e - vec2(0.0, STEP)));
  vec2 slope = (to * 0.0019 + front * 0.0043) / (2.0 * STEP);
  return slope * smoothstep(0.75, 1.0, uBlink);
}

// What a closed lid is painted with: the skin of the cheek, thin and a little red, a fold over it, and the lashes lying on the cheek below. It is round: light lies along the top of its curve and on
// what stands out most of it, and goes toward both corners.
vec3 lidPaint(vec3 tex, vec2 e) {
  float shut = smoothstep(0.0, 0.22, uBlink * 2.2 + e.y / 0.009 - 1.0);
  float round_ = length((e - vec2(0.0, 0.0016)) / vec2(0.0285, e.y > 0.0016 ? 0.0136 : 0.0142));
  float cover = (1.0 - smoothstep(0.62, 1.0, round_)) * shut;
  float by = (e.x - uUnder.x) / FRONT.x;
  float edge = -0.0064 + 11.0 * e.x * e.x - 0.0012 * exp(-0.5 * by * by) * uUnder.z; // the line the lids meet in: what goes by behind it pushes it down a little, and the lashes with it
  float fold = 0.0089 - 12.0 * e.x * e.x;
  float ball = ballAt(e), front = frontAt(e), on = smoothstep(edge - 0.0002, edge + 0.0012, e.y);
  vec3 lid = uLid * vec3(0.9, 0.82, 0.8) * (0.95 + 0.1 * vnoise(e * 900.0) - 0.05 * vnoise(e * vec2(2400.0, 700.0)));
  lid = mix(vec3(dot(lid, vec3(0.3, 0.59, 0.11))), lid, 0.82); // (under some eyes the cheek is red: that is no colour for a lid)
  lid *= mix(1.0, 0.56 + 0.29 * ball + 0.6 * front, on);
  lid *= 1.0 - 0.24 * exp(-pow((e.y - fold) / 0.0015, 2.0)) * smoothstep(0.021, 0.012, abs(e.x)) - 0.16 * smoothstep(fold - 0.001, fold + 0.005, e.y); // (over the fold it goes in under the brow)
  lid *= mix(vec3(1.0), vec3(0.88, 0.72, 0.7), smoothstep(edge + 0.0019, edge + 0.0003, e.y) * on); // (its rim is moist, and redder)
  float own = vnoise(vec2(e.x * 1500.0, 7.0)), far = 0.0021 + 0.0024 * vnoise(vec2(e.x * 800.0, 3.0)); // no lash is like the next
  float hairs = smoothstep(0.1, 0.75, 0.5 + 0.5 * sin(e.x * 4300.0 + 9.0 * vnoise(vec2(e.x * 420.0, 5.0)) + (e.y - edge) * 1100.0 * e.x / 0.012) - 0.35 * own);
  float lashes = smoothstep(edge + 0.0005, edge - 0.0002, e.y) * smoothstep(edge - far, edge - 0.3 * far, e.y) * mix(1.0, hairs, smoothstep(edge - 0.0002, edge - 0.0012, e.y));
  lid = mix(lid, vec3(0.06, 0.045, 0.04), 0.82 * lashes * smoothstep(0.0165, 0.012, abs(e.x)));
  return mix(tex, lid, cover * 0.96);
}
#endif
#ifdef FILM_MOUTH
uniform vec4 uMouth;
// The dark between lips that part.
float lipsApart(vec3 at) {
  vec2 q = (at.xy - uMouth.xy - vec2(0.0, -0.0022)) / vec2(0.021, 0.0034);
  return (1.0 - smoothstep(0.35, 1.0, dot(q, q))) * smoothstep(0.004, 0.03, uMouth.w) * step(0.0, at.z);
}
#endif
`;
