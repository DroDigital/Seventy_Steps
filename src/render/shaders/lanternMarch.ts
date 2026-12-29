/**
 * The procession the oil of Dothur shows (2026-12-28; docs/LANTERN.md "The light"): "torches dipt in the oil of Dothur their walls shewed vast paintings of kings and armies, of a splendour
 * at once inspiring and stupefying to the beholder". It is a show for walls: kings under their sunshades, spearmen, bearers of standards and riders go slowly round him there, upright, as tall
 * as men and taller the farther the wall. They are painted as the old vessels were, black figures with red laid on and fine lines drawn over, and the lines are light: gold that gleams as the flame
 * moves, as plain on black boards as on pale stone. (Shadows alone, dark on dark, could not be told from the wall's own stains.) Over open ground there is nothing to paint on, and only their long
 * shadows lie there, one to each place in the line, faint: a street's stones hide what lies on them, and twice as many were a wheel of dark spokes about him in a fight.
 * They walk: a foot goes back along the ground as quickly as the man goes forward, and comes on lifted; robes sway, the cloth of the standards flies, and each keeps his own step.
 * And as the oil runs out, those who have read how that city ended see it: place by place the line is no longer men, but "green voiceless things with bulging eyes, pouting, flabby lips, and
 * curious ears; things which danced horribly, bearing in their paws golden platters set with rubies and diamonds containing uncouth flames".
 * The world's shader alone, after NOISE_GLSL, LANTERN_CAST_GLSL and what declares its clock (ELDRITCH_FRAG).
 */
import { LANTERN_FRIEZE as K } from '../../data/lanternLook';

const f = (n: number): string => n.toFixed(4);
/** How far a foot swings to either side of the hip, in heights of a man; and so how quickly he must step, going as fast as the line does. */
const SWING = 0.155, HORSE = 0.17;
const pace = (K.goes * 2 * Math.PI / K.places) * (K.at / K.tall); // heights of a man a second
const STEPS = (Math.PI / 2) * pace / SWING;

export const LANTERN_MARCH_GLSL = /* glsl */ `
uniform float uMarchTurned; // how many places of the line are men no longer

// All of them in profile, going the way +x, and 1 is a man's height. Each part says how deep inside it a point is, and under 0 how far outside.
float marchLimb(vec2 q, vec2 a, vec2 b, vec2 r) { // from a to b, so thick at either end (half of it)
  vec2 p = q - a, v = b - a;
  float k = clamp(dot(p, v) / dot(v, v), 0.0, 1.0);
  return mix(r.x, r.y, k) - length(p - v * k);
}
float marchBall(vec2 q, vec2 at, float r) { return r - length(q - at); }
float marchLeg(vec2 q, vec2 hip, vec3 reach, vec4 thick, float t) { // reach: how high the knee is, how far the foot swings, how high it is lifted; thick: at the hip, the knee, the calf, the ankle
  float swing = sin(t), lift = max(cos(t), 0.0);
  vec2 knee = vec2(hip.x + reach.y * 0.42 * swing + 0.05 * lift, reach.x + reach.z * 0.5 * lift), foot = vec2(hip.x + reach.y * swing, 0.03 + reach.z * lift), calf = mix(knee, foot, 0.36);
  return max(marchLimb(q, hip, knee, thick.xy), max(marchLimb(q, knee, calf, thick.yz), marchLimb(q, calf, foot, thick.zw)));
}
float marchFoot(vec2 q, float t) {
  float swing = ${f(SWING)} * sin(t), lift = max(cos(t), 0.0);
  return marchLimb(q, vec2(swing - 0.008, 0.026 + 0.06 * lift), vec2(swing + 0.062, 0.016 + 0.05 * lift), vec2(0.025, 0.014));
}
float marchArm(vec2 q, vec2 shoulder, vec2 elbow, vec2 hand) {
  return max(max(marchLimb(q, shoulder, elbow, vec2(0.034, 0.024)), marchLimb(q, elbow, hand, vec2(0.024, 0.016))), marchBall(q, hand, 0.021));
}
float marchTicks(float x, float each) { return abs(fract(x / each) - 0.5) * each; } // how far off the nearest of many upright lines is
// A drawing is laid part over part, as a painter does it, with a line about each that hides what it covers. x: how deep inside the drawing a point is; y: how far off the nearest line is; z: how red
// the part is that lies uppermost there.
void marchLay(inout vec3 s, float part, float red) { s = vec3(max(s.x, part), part > 0.0 ? part : min(s.y, -part), part > 0.0 ? red : s.z); }
void marchMark(inout vec3 s, float part, float line) { if (part > 0.0) s.y = min(s.y, line); } // a line drawn on a part

vec3 marchMan(vec2 q, float who, float t) { // 0 a king, 1 the bearer of his sunshade, 2 a spearman, 3 the bearer of a standard
  q.y -= 0.012 * cos(2.0 * t); // (highest over his foot)
  vec3 s = vec3(-1.0, 1.0, 0.0);
  bool robed = who < 1.5;
  if (who < 0.5) { // his cloak, bordered
    float cloak = min(marchLimb(q, vec2(-0.05, 0.78), vec2(-0.17 - 0.015 * sin(t), 0.16), vec2(0.05, 0.085)), q.y - 0.085);
    marchLay(s, cloak, 1.0);
    marchMark(s, cloak, abs(cloak - 0.024));
  } else if (robed) { // the pole, and over the king before him the sunshade, ribbed and fringed
    marchLay(s, max(marchLimb(q, vec2(0.1, 0.55), vec2(0.375, 1.38), vec2(0.0115)), marchLimb(q, vec2(0.38, 1.46), vec2(0.38, 1.54), vec2(0.016, 0.004))), 0.0);
    vec2 c = q - vec2(0.38, 1.25);
    float shade = min(0.235 - length(c), c.y - 0.045), wide = sqrt(max(0.0552 - c.y * c.y, 1e-4));
    marchLay(s, shade, 1.0);
    marchMark(s, shade, min(abs(c.y - 0.085), c.y > 0.085 ? marchTicks(c.x / wide, 0.5) * wide : marchTicks(c.x, 0.03)));
  } else if (who < 2.5) { // his spear
    marchLay(s, max(marchLimb(q, vec2(0.185, 0.03), vec2(0.215, 1.24), vec2(0.011)), marchLimb(q, vec2(0.215, 1.21), vec2(0.219, 1.36), vec2(0.032, 0.002))), 0.0);
  } else { // the staff of his standard with its orb, and the cloth that flies from it, an eye on it
    marchLay(s, max(marchLimb(q, vec2(0.165, 0.3), vec2(0.19, 1.4), vec2(0.011)), marchBall(q, vec2(0.19, 1.41), 0.024)), 0.0);
    vec2 c = vec2(q.x - 0.03, q.y - 1.235 - 0.02 * sin(q.x * 22.0 + t * 2.0) * clamp((0.19 - q.x) * 5.0, 0.0, 1.0));
    float cloth = min(min(0.12 - abs(c.y), 0.155 - c.x), c.x + 0.2 + 0.055 * cos(c.y * 26.0));
    marchLay(s, cloth, 1.0);
    marchMark(s, cloth, min(max(0.1 - abs(c.y), abs(abs(c.y) - 0.095)), min(abs(length(c * vec2(0.6, 1.0)) - 0.052), max(length(c) - 0.014, 0.0))));
  }
  float trunk = max(marchLimb(q, vec2(0.0, 0.79), vec2(-0.008, 0.58), vec2(0.086, 0.058)), marchLimb(q, vec2(0.012, 0.87), vec2(0.0, 0.8), vec2(0.032, 0.045)));
  if (robed) { // a robe to the ground, a shawl wound about it, its hems fringed; and his feet under it
    marchLay(s, max(marchFoot(q, t), marchFoot(q, t + 3.1416)), 0.0);
    trunk = max(trunk, min(marchLimb(q, vec2(-0.01, 0.56), vec2(-0.02 - 0.03 * sin(t), 0.06), vec2(0.066, 0.14)), q.y - 0.05));
    marchLay(s, trunk, who < 0.5 ? 0.35 : 0.0);
    float wound = q.y - 0.2 - (0.16 - q.x) * 1.35; // (over his far shoulder, down across him)
    marchMark(s, trunk, min(min(abs(q.y - 0.09), q.y < 0.09 ? marchTicks(q.x, 0.024) : 1.0), min(abs(q.y - 0.575), who < 0.5 ? min(abs(wound), abs(wound - 0.045)) * 0.6 : abs(q.y - 0.16))));
  } else { // bare legs in greaves, and a fringed tunic over them, belted, straps crossed on his breast
    vec3 reach = vec3(0.25, ${f(SWING)}, 0.06);
    vec4 thick = vec4(0.058, 0.034, 0.037, 0.019);
    marchLay(s, max(marchLeg(q, vec2(0.0, 0.44), reach, thick, t + 3.1416), marchFoot(q, t + 3.1416)), 0.0);
    marchLay(s, max(marchLeg(q, vec2(0.0, 0.44), reach, thick, t), marchFoot(q, t)), 0.0);
    trunk = max(trunk, min(marchLimb(q, vec2(-0.008, 0.56), vec2(0.0, 0.42), vec2(0.064, 0.105)), q.y - 0.345));
    marchLay(s, trunk, q.y < 0.575 ? 0.8 : 0.0);
    marchMark(s, trunk, min(min(abs(q.y - 0.385), q.y < 0.385 ? marchTicks(q.x, 0.026) : 1.0), min(min(abs(q.y - 0.558), abs(q.y - 0.592)), q.y > 0.592 ? abs(abs(q.x + 0.004) - abs(q.y - 0.7) * 0.75) * 0.8 : 1.0)));
  }
  marchLay(s, max(marchLimb(q, vec2(-0.02, 0.9), vec2(-0.052, 0.842), vec2(0.045, 0.036)), -1.0), 0.0); // his hair, his face and his eye
  float head = max(max(marchLimb(q, vec2(0.01, 0.915), vec2(0.036, 0.878), vec2(0.05, 0.03)), marchLimb(q, vec2(0.056, 0.908), vec2(0.079, 0.893), vec2(0.011, 0.006))), marchLimb(q, vec2(0.05, 0.873), vec2(0.066, 0.868), vec2(0.011, 0.006)));
  marchLay(s, head, 0.0);
  marchMark(s, head, max(length((q - vec2(0.041, 0.914)) * vec2(0.6, 1.0)) - 0.004, 0.0));
  if (robed) {
    if (who < 0.5) { // his beard in rows of curls, the tall crown with its spike, his staff
      float beard = min(marchLimb(q, vec2(0.04, 0.858), vec2(0.066, 0.76), vec2(0.03, 0.034)), q.y - 0.752);
      marchLay(s, beard, 0.0);
      marchMark(s, beard, marchTicks(q.y, 0.028));
      float crown = max(min(marchLimb(q, vec2(0.003, 0.94), vec2(-0.002, 1.12), vec2(0.062, 0.036)), min(q.y - 0.94, 1.09 - q.y)), marchLimb(q, vec2(-0.002, 1.09), vec2(-0.002, 1.14), vec2(0.015, 0.003)));
      marchLay(s, crown, 1.0);
      marchMark(s, crown, min(abs(q.y - 0.97), abs(q.y - 1.062)));
      marchLay(s, max(marchLimb(q, vec2(0.2, 0.03), vec2(0.2, 1.02), vec2(0.0115)), max(marchBall(q, vec2(0.2, 1.04), 0.03), marchLimb(q, vec2(0.2, 1.06), vec2(0.2, 1.1), vec2(0.014, 0.004)))), 0.0);
    }
    marchLay(s, who < 0.5 ? marchArm(q, vec2(-0.004, 0.775), vec2(0.06, 0.63), vec2(0.198, 0.7)) : marchArm(q, vec2(-0.004, 0.775), vec2(0.08, 0.66), vec2(0.181, 0.795)), who < 0.5 ? 0.35 : 0.0);
  } else {
    float helmet = min(marchLimb(q, vec2(0.004, 0.945), vec2(-0.004, 1.08), vec2(0.057, 0.003)), q.y - 0.932); // pointed, with a crest
    vec2 c = q - vec2(-0.012, 0.985);
    marchLay(s, max(min(0.018 - abs(length(c) - 0.088), min(0.03 - c.x, c.y + 0.02 - c.x * 0.6)), helmet), 1.0);
    marchLay(s, helmet, 0.0);
    marchMark(s, helmet, abs(q.y - 0.962));
    if (who < 2.5) { // a round shield, bossed and studded
      vec2 h = q - vec2(0.095, 0.635);
      float shield = 0.142 - length(h);
      marchLay(s, shield, 1.0);
      marchMark(s, shield, min(min(abs(shield - 0.024), abs(shield - 0.104)), length(vec2(length(h) - 0.078, marchTicks(atan(h.y, h.x) / 6.2831853, 0.1) * 0.49)) - 0.004));
    } else marchLay(s, marchArm(q, vec2(-0.004, 0.775), vec2(0.07, 0.65), vec2(0.175, 0.72)), 0.0);
  }
  return s;
}
vec3 marchRider(vec2 q, float t) {
  q.y -= 0.014 * cos(2.0 * t);
  vec3 s = vec3(-1.0, 1.0, 0.0), reach = vec3(0.31, ${f(HORSE)}, 0.07);
  vec4 thick = vec4(0.064, 0.033, 0.026, 0.02);
  marchLay(s, max(marchLimb(q, vec2(0.09, 0.7), vec2(0.26, 1.6), vec2(0.011)), marchLimb(q, vec2(0.252, 1.555), vec2(0.277, 1.7), vec2(0.032, 0.002))), 0.0); // his lance; then the horse, its far legs first
  marchLay(s, max(marchLeg(q, vec2(0.17, 0.56), reach, thick, t + 3.1416), marchLeg(q, vec2(-0.3, 0.56), reach, thick, t + 5.3416)), 0.0);
  marchLay(s, max(marchLimb(q, vec2(-0.35, 0.68), vec2(-0.47 - 0.02 * sin(t), 0.55), vec2(0.03, 0.042)), marchLimb(q, vec2(-0.47 - 0.02 * sin(t), 0.55), vec2(-0.5 - 0.04 * sin(t), 0.26), vec2(0.042, 0.012))), 0.0);
  marchLay(s, max(marchLeg(q, vec2(0.23, 0.56), reach, thick, t), marchLeg(q, vec2(-0.24, 0.56), reach, thick, t + 2.2)), 0.0);
  marchLay(s, max(marchLimb(q, vec2(0.37, 1.07), vec2(0.17, 0.78), vec2(0.024, 0.036)), marchLimb(q, vec2(0.4, 1.06), vec2(0.36, 1.18), vec2(0.012, 0.03))), 1.0); // its mane, and a plume
  float horse = max(max(marchLimb(q, vec2(-0.06, 0.635), vec2(0.2, 0.62), vec2(0.105, 0.122)), marchBall(q, vec2(-0.235, 0.63), 0.138)), marchLimb(q, vec2(-0.2, 0.65), vec2(-0.02, 0.635), vec2(0.11, 0.105)));
  horse = max(horse, max(marchLimb(q, vec2(0.22, 0.69), vec2(0.4, 0.98), vec2(0.115, 0.056)), max(marchLimb(q, vec2(0.42, 1.0), vec2(0.55, 0.855), vec2(0.054, 0.029)), marchLimb(q, vec2(0.4, 1.03), vec2(0.397, 1.1), vec2(0.02, 0.004)))));
  marchLay(s, horse, 0.0);
  marchMark(s, horse, min(max(length(q - vec2(0.465, 0.968)) - 0.004, 0.0), min(abs(length(q - vec2(0.42, 0.86)) - 0.2) + (q.x > 0.36 ? 1.0 : 0.0), -marchLimb(q, vec2(0.44, 0.92), vec2(0.51, 0.965), vec2(0.0))))); // (a strap about its neck, and its bridle)
  float cloth = min(horse, min(0.17 - abs(q.x + 0.03), q.y - 0.505)); // a fringed cloth under him, and the reins
  marchLay(s, cloth, 1.0);
  marchMark(s, cloth, min(abs(q.y - 0.545), min(q.y < 0.545 ? marchTicks(q.x, 0.03) : 1.0, abs(cloth - 0.03) + (q.y < 0.545 ? 1.0 : 0.0))));
  s.y = min(s.y, -marchLimb(q, vec2(0.15, 0.97), vec2(0.53, 0.875), vec2(0.0)));
  float trunk = max(marchLimb(q, vec2(0.0, 0.82), vec2(-0.02, 1.09), vec2(0.07, 0.084)), marchLimb(q, vec2(-0.01, 1.12), vec2(0.0, 1.19), vec2(0.045, 0.032)));
  marchLay(s, trunk, 0.0);
  marchMark(s, trunk, min(abs(q.y - 0.875), abs(q.y - 0.905)));
  marchLay(s, max(marchLimb(q, vec2(0.0, 0.79), vec2(0.075, 0.62), vec2(0.062, 0.042)), max(marchLimb(q, vec2(0.075, 0.62), vec2(0.06, 0.43), vec2(0.042, 0.022)), marchLimb(q, vec2(0.055, 0.415), vec2(0.13, 0.405), vec2(0.024, 0.014)))), 0.0);
  vec2 h = q - vec2(-0.015, 0.31); // (his head is a spearman's)
  marchLay(s, max(max(marchLimb(h, vec2(0.01, 0.915), vec2(0.036, 0.878), vec2(0.05, 0.03)), marchLimb(h, vec2(0.056, 0.908), vec2(0.079, 0.893), vec2(0.011, 0.006))), marchLimb(h, vec2(-0.02, 0.9), vec2(-0.045, 0.85), vec2(0.04, 0.03))), 0.0);
  float helmet = min(marchLimb(h, vec2(0.004, 0.945), vec2(-0.004, 1.08), vec2(0.057, 0.003)), h.y - 0.932);
  marchLay(s, helmet, 0.0);
  marchMark(s, helmet, abs(h.y - 0.962));
  marchLay(s, marchArm(q, vec2(-0.018, 1.075), vec2(0.045, 0.93), vec2(0.15, 0.97)), 0.0);
  return s;
}
// What goes there as the oil fails. It does not walk: it dances from foot to foot, and holds up a dish with a flame in it.
vec3 marchThing(vec2 q, float t) {
  q /= 0.88; // (less tall than a man)
  float beat = sin(t);
  q.y -= 0.05 * abs(beat);
  q.x -= 0.09 * cos(t) * q.y;
  vec3 s = vec3(-1.0, 1.0, 0.0);
  for (int side = 0; side < 2; side++) { // its bent legs and flat webbed feet
    vec2 hip = vec2(side == 0 ? -0.08 : -0.01, 0.34), knee = hip + vec2(0.14, -0.1 + (side == 0 ? 0.05 : -0.05) * beat), foot = vec2(hip.x + 0.01, 0.036);
    marchLay(s, max(max(marchLimb(q, hip, knee, vec2(0.078, 0.042)), marchLimb(q, knee, foot, vec2(0.042, 0.024))), max(marchLimb(q, foot, foot + vec2(0.14, -0.02), vec2(0.024, 0.008)), marchLimb(q, foot, foot + vec2(0.12, 0.012), vec2(0.02, 0.006)))), 0.0);
  }
  float body = max(marchLimb(q, vec2(0.0, 0.62), vec2(-0.035, 0.4), vec2(0.095, 0.155)), marchBall(q, vec2(0.03, 0.79), 0.1)); // its slack trunk, its head
  marchLay(s, body, 0.0);
  float back = length(q - vec2(0.17, 0.5)) - 0.235; // a pale belly, and warts along its back
  vec2 wart = vec2(atan(q.y - 0.5, 0.17 - q.x) * 9.0, back / 0.036);
  marchMark(s, body, q.y < 0.7 ? min(abs(back), back > 0.0 ? max((length(vec2(fract(wart.x + 0.5 * mod(floor(wart.y), 2.0)) - 0.5, fract(wart.y) - 0.5)) - 0.2) * 0.03, 0.0) : 1.0) : 1.0);
  vec2 e = q - vec2(-0.035, 0.8); // a curious ear, like a fin: ribbed, and scalloped between its ribs
  float sweep = atan(e.y, -e.x), ribs = marchTicks(sweep, 0.36), reach = length(e);
  float ear = min(0.165 - 0.16 * (0.18 - ribs) - reach, min(sweep + 0.18, 1.62 - sweep) * reach);
  marchLay(s, ear, 0.0);
  marchMark(s, ear, max(abs(ribs - 0.18) * reach, 0.05 - reach));
  marchLay(s, max(marchLimb(q, vec2(0.08, 0.788), vec2(0.165, 0.8), vec2(0.042, 0.03)), marchLimb(q, vec2(0.165, 0.8), vec2(0.176, 0.782), vec2(0.03, 0.026))), 0.0); // its lips, pouting and slack
  marchLay(s, max(marchLimb(q, vec2(0.07, 0.732), vec2(0.15, 0.715), vec2(0.045, 0.033)), marchLimb(q, vec2(0.15, 0.715), vec2(0.17, 0.695), vec2(0.033, 0.024))), 0.0);
  float eye = marchBall(q, vec2(0.075, 0.875), 0.056);
  marchLay(s, eye, 0.0);
  marchMark(s, eye, min(max(length(q - vec2(0.094, 0.878)) - 0.014, 0.0), abs(eye - 0.017)));
  vec2 dish = vec2(0.31, 0.95 + 0.03 * cos(2.0 * t));
  float up = q.y - dish.y, flame = marchLimb(vec2(q.x - 0.22 * up * sin(up * 17.0 - t * 2.6), q.y), dish + vec2(0.0, 0.06), dish + vec2(0.0, 0.34), vec2(0.055, 0.003));
  marchLay(s, flame, 0.0);
  marchMark(s, flame, max(0.024 - flame, 0.0)); // (it alone is all light)
  float plate = max(marchLimb(q, dish - vec2(0.12, 0.0), dish + vec2(0.12, 0.0), vec2(0.021)), marchLimb(q, dish - vec2(0.05, 0.03), dish + vec2(0.05, -0.03), vec2(0.016))); // set with stones
  marchLay(s, plate, 1.0);
  marchMark(s, plate, max(length(vec2(marchTicks(q.x - dish.x, 0.048), up)) - 0.005, 0.0));
  marchLay(s, max(max(marchLimb(q, vec2(0.0, 0.6), vec2(0.21, 0.58), vec2(0.046, 0.03)), marchLimb(q, vec2(0.21, 0.58), dish - vec2(0.02, 0.06), vec2(0.03, 0.02))), marchLimb(q, dish - vec2(0.075, 0.056), dish + vec2(0.05, -0.05), vec2(0.014))), 0.0); // its arm, and the paw that is spread under it
  return vec3(s.xy * 0.88, s.z);
}
// What they do to the lantern's light \`to\` a point (from the flame) that looks the way n, where a pixel is \`px\` metres: x, the share of it they let through; y and z, how much gold and how much red is
// painted there; w, how far that gold is no longer gold.
vec4 marchShows(vec3 to, vec3 n, float px) {
  const vec4 NOTHING = vec4(1.0, 0.0, 0.0, 0.0);
  if (uCage.w <= 0.0 || n.y < -0.3) return NOTHING;
  float off = length(to.xz);
  float shows = uCage.w * smoothstep(${f(K.near[0])}, ${f(K.near[1])}, off) * (1.0 - smoothstep(${f(K.far[0])}, ${f(K.far[1])}, off / max(uLanternRange, 0.001)));
  if (shows <= 0.0) return NOTHING;
  float turn = atan(to.z, to.x) / 6.2831853 * ${f(K.places)} + uTime * ${f(K.goes)};
  float place = floor(turn), across = (0.5 - (turn - place)) * ${f(2 * Math.PI / K.places)};
  place = mod(place, ${f(K.places)});
  bool lies = n.y > 0.55; // upright on a wall, from the floor up; lying on the ground with their feet to him, as shadows do
  float tall = ${f(K.tall)} * clamp(off / ${f(K.at)}, ${f(K.grows[0])}, ${f(K.grows[1])});
  vec2 q = vec2(across * off, to.y + ${f(K.stands)}) / tall;
  if (lies) {
    float feet = mix(${f(K.ground.feet[0])}, ${f(K.ground.feet[1])}, hash12(vec2(place, 3.0))); // (each at his own distance: all at one, their feet cut a circle round him)
    q = vec2(across * (feet + (off - feet) * ${f(K.ground.widens)}) / ${f(K.ground.wide)}, (off - feet) / ${f(K.ground.long)});
  }
  if (q.y < -0.04 || q.y > 1.78) return NOTHING;
  float t = uTime * ${f(STEPS)} + place * 2.1;
  float changed = clamp(uMarchTurned - mod(place * 4.0, ${f(K.places)}), 0.0, 1.0); // (not one after the other round the line)
  shows *= abs(changed * 2.0 - 1.0);
  bool rides = place == 3.0 || place == 7.0, thing = changed > 0.5;
  vec2 who = place == 0.0 || place == 5.0 ? vec2(0.0, 1.0) : place == 2.0 ? vec2(3.0, 2.0) : place == 6.0 ? vec2(2.0, 3.0) : vec2(2.0);
  vec2 stands = thing ? vec2(0.15, -0.34) : who.x < 0.5 ? vec2(0.2, -0.28) : vec2(0.33, -0.33); // (a king's shade is close behind him)
  vec3 s = vec3(-1.0, 1.0, 0.0);
  for (int k = 0; k < 2; k++) { // two to a place, who goes before hiding who comes after; one on a horse; and one of those that lie on the ground
    float at = lies || (rides && !thing) ? 0.0 : k == 0 ? stands.x : stands.y;
    vec2 p = q - vec2(at, 0.0);
    vec3 one = vec3(-1.0, 1.0, 0.0);
    if (thing) one = marchThing(p, t * 1.9 + float(k) * 2.4);
    else if (rides) one = marchRider(p, t * ${f(SWING / HORSE)});
    else if (abs(p.x - 0.12) < 0.56) one = marchMan(p, k == 0 ? who.x : who.y, t + float(k) * 1.3);
    s = vec3(max(s.x, one.x), min(s.y, one.y), one.x > 0.0 ? one.z : s.z);
    if (s.x > 0.0 || lies || (rides && !thing)) break;
  }
  shows *= 0.8 + 0.2 * vnoise(vec2(turn * 3.0, uTime * 0.7));
  if (lies) return vec4(1.0 - shows * ${f(K.ground.deep)} * smoothstep(-${f(K.ground.soft)}, ${f(K.ground.soft)}, s.x), 0.0, 0.0, 0.0);
  float pixel = max(px / tall, 1e-4), wide = max(${f(K.gold.wide)}, 0.5 * pixel); // (a line is never thinner than a pixel: it would break up; it is fainter for it)
  float line = clamp((wide - s.y) / pixel + 0.5, 0.0, 1.0) * sqrt(${f(K.gold.wide)} / wide), about = s.y / ${f(K.gold.glows)};
  float gleams = mix(${f(K.gold.gleams[0])}, ${f(K.gold.gleams[1])}, smoothstep(0.3, 0.8, vnoise(q * vec2(4.0, 3.0) + vec2(place * 7.0 + uTime * 0.31, uTime * 0.23)))); // as gold leaf does when the flame before it moves
  float inside = smoothstep(-${f(K.wall.soft)}, ${f(K.wall.soft)}, s.x);
  return vec4(1.0 - shows * ${f(K.wall.deep)} * inside, shows * gleams * (line + ${f(K.gold.glow)} * exp(-about * about)), shows * inside * s.z * (1.0 - line), thing && s.z < 0.5 ? 1.0 : 0.0);
}
// The light of that paint, where so much of the flame's comes.
vec3 marchPaint(vec4 march, float lit) {
  vec3 gold = mix(vec3(${K.gold.colour.map(f).join(', ')}), vec3(${K.gold.sick.map(f).join(', ')}), march.w);
  return uLanternColor * lit * (gold * march.y * ${f(K.gold.light)} + vec3(${K.red.colour.map(f).join(', ')}) * march.z * ${f(K.red.light)});
}
`;
