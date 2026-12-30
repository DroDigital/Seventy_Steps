import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:200])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
R='/home/user/Seventy_Steps/'
sub(R+'src/render/shaders/gateWindow.ts', [
("""  vec2 near = vec2(-(p.x - run.x * BACK), p.y - ${f(FAR_VIEW.up)} - run.y * BACK) / BACK / HALF;
  float s = BACK / (BACK + past), was = s, gap = 1.0;
  float each = s / 30.0;
  for (int i = 0; i < 30; i++) {
    float w = farAt(0.5 + 0.5 * (far + near * s));
    float g = s - w; // over nothing: the ray is still before what stands there
    if (g <= 0.0) break;
    was = s;
    gap = g;
    s -= each;
  }
  s = max(s, 0.0);
  float g1 = s - farAt(0.5 + 0.5 * (far + near * s));
  if (g1 < 0.0) s = mix(was, s, clamp(gap / max(gap - g1, 1e-4), 0.0, 1.0));
  return 0.5 + 0.5 * (far + near * s);
}
""","""  vec2 near = vec2(-(p.x - run.x * BACK), p.y - ${f(FAR_VIEW.up)} - run.y * BACK) / BACK / HALF;
  float s = BACK / (BACK + past), was = s, gap = 1.0;
  // A step is no longer than two pixels of the picture, so that no thin thing near the pane is stepped over: it stands whole, and not in stripes.
  float steps = clamp(length(near * s * PIXELS) / 2.0, 24.0, 128.0), each = s / steps;
  for (int i = 0; i < 128; i++) {
    float g = s - farAt(0.5 + 0.5 * (far + near * s)); // over nothing: the ray is still before what stands there
    if (g <= 0.0) break;
    was = s;
    gap = g;
    s -= each;
    if (s <= 0.0) break;
  }
  s = max(s, 0.0);
  float g1 = s - farAt(0.5 + 0.5 * (far + near * s));
  if (g1 < 0.0) s = mix(was, s, clamp(gap / max(gap - g1, 1e-4), 0.0, 1.0));
  return 0.5 + 0.5 * (far + near * s);
}
"""),
("""const float BACK = ${f(FAR_VIEW.back)};
""","""const float BACK = ${f(FAR_VIEW.back)};
const vec2 PIXELS = vec2(${f(FAR_VIEW.wide / 2)}, ${f(FAR_VIEW.wide / FAR_VIEW.aspect / 2)}); // half the picture, in its own pixels
"""),
])
sub(R+'src/data/portalTuning.ts', [
("""/** How the picture of the land beyond is taken: metres the eye stood behind the veil and over its foot, its field from top to bottom (degrees), and its breadth over its height. */
export const FAR_VIEW = { back: 2.5, up: 1.9, fov: 100, aspect: 1.5 } as const;
""","""/** How the picture of the land beyond is taken: metres the eye stood behind the veil and over its foot, its field from top to bottom (degrees), its breadth over its height, and how many pixels wide it is kept. */
export const FAR_VIEW = { back: 2.5, up: 1.9, fov: 100, aspect: 1.5, wide: 1152 } as const;
"""),
])
sub(R+'src/render/deep/pane.ts', [
("""  o.r = uneven * wide * (1.0 + 0.5 * min(uFlare, 1.0)) * (0.23 * exp(-off / 0.45) + 0.16 * exp(-off / 1.9)) * smoothstep(reach, reach * 0.6, off) + kindled * 0.24 * exp(min(d + lick, 0.0) * metre / 2.8);
""","""  float v = uneven * wide * (1.0 + 0.5 * min(uFlare, 1.0)) * (0.23 * exp(-off / 0.45) + 0.16 * exp(-off / 1.9)) * smoothstep(reach, reach * 0.6, off) + min(kindled, 1.0) * 0.24 * exp(min(d + lick, 0.0) * metre / 2.8);
  v = v < 0.45 ? v : 0.45 + 0.24 * (1.0 - exp((0.45 - v) / 0.24)); // (it keeps the colour of the land's light: white is only where the beat goes by)
  o.r = v + max(kindled - 1.0, 0.0) * 0.3 * exp(min(d + lick, 0.0) * metre / 2.8);
"""),
])
