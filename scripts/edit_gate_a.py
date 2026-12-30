import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:120])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
sub('/home/user/Seventy_Steps/src/render/shaders/portal.ts', [
(""" * whoever stands before it. Where no picture is there""",""" * whoever stands before it. Stepping in, the veil draws back to the stone altogether and the land comes clear to its edge: nothing is ever laid over it
 * (2026-12-29, asked: "the portals should still have the cool lookthrough effect and your bright starburst covers the cool effect"): the touch sends one swell
 * through the skin, and what blazes is the rim. Where no picture is there"""),
("""uniform float uFlare; // stepping in (0 .. 1.4), or just come through""","""uniform float uFlare; // stepping in (0 .. 1.4), or just come through: the rim blazes, and what is seen through it does not"""),
("""  slope += out2 * sin(r * 14.0 - uTime * 16.0) * 0.12 * stress;
  float ringAt""","""  float past = (bd - uFlare * 2.7) / 0.55; // the touch: a few crests that run out from them through the skin, once
  float swell = sin(past * 5.0) * exp(-past * past) * smoothstep(0.0, 0.12, uFlare) * exp(-bd * 0.35);
  float ringAt"""),
("""  look.xy += slope * (0.055 + 0.3 * rim + 0.2 * uBody.z * exp(-bd * 1.4) + 0.3 * (stress + ring)); // hardly at all in the middle, that the land is seen for what it is; strongly at the stone
  look.xy -= out2 * r * 0.16 * stress; // stepping in, it rushes up
""","""  look.xy += slope * (0.055 + 0.3 * rim + 0.2 * uBody.z * exp(-bd * 1.4) + 0.3 * ring) + b / max(bd, 1e-3) * swell * 0.05; // hardly at all in the middle, that the land is seen for what it is; strongly at the stone
"""),
("""* 0.08 * (rim + stress);""","""* 0.08 * rim;"""),
("""(0.004 + 0.035 * rim + 0.02 * stress);""","""(0.004 + 0.035 * rim);"""),
("""    col *= 0.92 + 0.25 * uWake;
""","""    col *= 0.92 + 0.25 * uWake + 0.14 * min(stress, 1.0);
"""),
("""  vec3 n = normalize(vec3(-slope * 1.6, 1.0));
""","""  slope += b / max(bd, 1e-3) * swell * 0.22;
  vec3 n = normalize(vec3(-slope * 1.6, 1.0));
"""),
("""  // Stepping in, and coming through.
  float rays = pow(vnoise(vec2(along * 5.0, uTime * 1.4 - r * 1.2)), 3.0);
  col += uLamp * stress * (exp(-r * r * (3.0 - 1.8 * min(stress, 1.0))) * 1.7 + rays * 1.2 * smoothstep(0.1, 0.9, r)) + stress * stress * exp(-r * r * 2.2) * 0.8;
  col += (uLamp + 0.3) * ring * 1.6;
""","""  // Stepping in, and coming through: its light leaps from the stone, a hand's breadth into the opening and no farther.
  float rays = pow(vnoise(vec2(along * 5.0, uTime * 1.4 - r * 1.2)), 3.0);
  col += mix(uEdge, uLamp, 0.6) * stress * rays * exp(-max(d, 0.0) / 0.13) * 1.6;
  col += (uLamp + 0.3) * ring * 0.9;
"""),
])
