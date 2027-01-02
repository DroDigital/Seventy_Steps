import { KEY } from '../../data/keyLights';
import { SPILL } from '../../data/mistLight';
import { MOON_PANE } from '../../data/moonlight';

const gl = (n: number): string => n.toFixed(6);

/** The window's soft projection belongs to the receiving surface, before its texture and normal take the light. */
export const WINDOW_LIGHT_GLSL = /* glsl */ `
float windowBar(float x, float at, float width, float penumbra) {
  return 1.0 - smoothstep(width * 0.4, width * penumbra, abs(x - at));
}

// A stage's great light falls in a beam (2026-12-27; render/keyLights.ts): the way it points along the ground (xy; it points level or
// down, never up), and the cosine at the beam's edge (z; over 0, or it is an ordinary lamp's). Outside it is what the lit floor throws back.
float beamAt(vec3 p, vec3 source, vec3 beam) {
  vec3 way = vec3(beam.x, -sqrt(max(0.0, 1.0 - dot(beam.xy, beam.xy))), beam.y);
  float c = dot(normalize(p - source), way);
  return mix(${gl(KEY.beam.spill)}, 1.0, smoothstep(beam.z, mix(beam.z, 1.0, ${gl(KEY.beam.edge)}), c));
}

// How much of a bar's shadow, width metres wide, lies x from its middle, its edges soft over soft to either side.
float barShade(float x, float width, float soft) {
  return clamp((0.5 * width + soft - abs(x)) / (2.0 * soft), 0.0, 1.0) * min(1.0, width / soft);
}

// How much of the moon comes through a house's window at a place across and up of it (metres from its middle), its edges soft over soft to either side: the panes, less the
// bars between them, or what is left between boards. window: half the pane's breadth in z (under 0: its head is round), and in w -2 less half its height
// (-12: it is boarded). fine: what the bars' and the boards' own edges are soft over.
float paneShape(float across, float up, float soft, float fine, vec4 window) {
  bool slats = window.w < -11.0;
  vec2 size = vec2(abs(window.z), -window.w - (slats ? 12.0 : 2.0));
  float spring = size.y - (window.z < 0.0 ? size.x : 0.0); // where a round head begins
  float outside = max(abs(across) - size.x, -up - size.y);
  outside = max(outside, up > spring && window.z < 0.0 ? length(vec2(across, up - spring)) - size.x : up - size.y);
  float rows = max(1.0, floor(2.0 * size.y / (slats ? ${gl(MOON_PANE.slat[0])} : ${gl(MOON_PANE.pane)}) + 0.5));
  float pitch = 2.0 * size.y / rows;
  float row = mod(up + size.y + 0.5 * pitch, pitch) - 0.5 * pitch; // from the nearest bar between two panes
  float bars = slats ? mix(barShade(row, ${gl(MOON_PANE.slat[1])}, 0.4 * fine), ${gl(MOON_PANE.slat[1])} / pitch, smoothstep(0.2, 0.55, 0.4 * fine / pitch)) : (1.0 - barShade(across, ${gl(MOON_PANE.bar)}, fine)) * (1.0 - barShade(row, ${gl(MOON_PANE.bar)}, fine));
  return (1.0 - smoothstep(-soft, soft, outside)) * bars;
}

// A place in a window's own light: metres across and up of its panes where its ray came through them, and metres in from the wall (the light goes aside by
// slant.x and down by slant.y for each of those).
vec3 paneSpace(vec3 from, vec2 inward, vec2 slant) {
  float f = dot(from.xz, inward);
  return vec3(dot(from.xz, vec2(-inward.y, inward.x)) - f * slant.x, from.y + f * slant.y, f);
}

// The moon through a house's window (2026-12-31; render/roomWindows.ts): it comes in at one slant, so each place is asked where its own ray came
// through the wall, and the panes and their bars lie on the floor, up the far wall and over whoever crosses them. source: the pane's middle; inward: the way it looks
// into the room (xz); window: how far the light goes aside and down for each metre in, and the pane's size (paneShape).
float moonPane(vec3 p, vec3 source, vec2 inward, vec4 window) {
  vec3 from = p - source;
  vec3 at = paneSpace(from, inward, window.xy);
  float soft = ${gl(MOON_PANE.soft[0])} + ${gl(MOON_PANE.soft[1])} * at.z;
  float shape = paneShape(at.x, at.y, soft, soft, window);
  return mix(${gl(MOON_PANE.back)} * 9.0 / (9.0 + dot(from, from)), 1.0, shape);
}

float windowLightAt(vec3 p, vec3 source, vec4 window) {
  if (window.w <= 0.0) return window.z > 0.0 && window.w > -1.5 ? beamAt(p, source, window.xyz) : 1.0; // ordinary lamps keep their original light (and the moon through a house's window is moonPane's: common.ts windowLight)
  vec2 normal = window.xy;
  vec2 fromGlass = p.xz - (source.xz - normal * window.z);
  float forward = dot(fromGlass, normal);
  float outward = smoothstep(0.0, 0.3, forward);
  if (outward <= 0.0) return 0.0; // a window cannot illuminate the far side of its wall
  float side = dot(fromGlass, vec2(-normal.y, normal.x));

  // Continue the pane-to-surface ray down to the ground. A raised rock or body
  // receives the same projection on its own surface instead of a patch beneath it.
  float height = window.w;
  float projection = height / max(source.y - p.y, height * 0.08);
  float reach = ${gl(SPILL.reach)} * (0.75 + ${gl(SPILL.tall)} * height);
  float along = forward * projection / reach;
  float width = 0.5 * mix(${gl(SPILL.near)}, ${gl(SPILL.far)}, clamp(along, 0.0, 1.0));
  float across = side * projection / width;
  float edge = 1.0 - smoothstep(0.35, 1.0, abs(across));
  float onset = smoothstep(0.0, ${gl(SPILL.soft)}, along);
  float fall = pow(max(1.0 - along, 0.0), ${gl(SPILL.fall)});
  float penumbra = mix(1.2, 2.8, clamp(along, 0.0, 1.0));
  float bars = max(windowBar(across, 0.0, ${gl(SPILL.bars[0])}, penumbra), windowBar(along, ${gl(SPILL.bars[1])}, ${gl(SPILL.bars[2])}, penumbra));
  float pattern = edge * onset * fall * (1.0 - (1.0 - ${gl(SPILL.bars[3])}) * bars);

  // A room is an extended source: retain a faint, broad fill near and above the
  // pane, with a softer shaped component below it. Existing distance falloff,
  // surface colour, normals and shadows still determine the resulting light.
  float broad = 1.0 - smoothstep(0.4, 1.2, abs(side) / (${gl(SPILL.near)} + forward * 0.8));
  return outward * (0.28 * broad + ${gl(SPILL.gain)} * pattern);
}
`;
