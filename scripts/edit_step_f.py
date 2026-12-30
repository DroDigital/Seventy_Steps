import sys
ROOT='/home/user/Seventy_Steps/'
def edit(path, pairs):
    p=ROOT+path; s=open(p).read()
    for old,new in pairs:
        n=s.count(old)
        if n!=1: sys.exit(f'{path}: {n} times: {old[:90]!r}')
        s=s.replace(old,new)
    open(p,'w').write(s)
edit('src/render/shaders/gateWindow.ts',[
(""" * window says how; and in \\`themPast\\` how many metres past the pane that is, and in \\`burns\\` the light of their lantern's flame, as much of it as they do not hide.
 */
vec4 themAt(vec3 o, vec3 d, float front);
float themPast;
vec3 burns;
""",""" * window says how; and in \\`closes\\` how much that is the line where the skin closes about them, and in \\`burns\\` the light of their lantern's flame, as much of it as they do not hide.
 */
vec4 themAt(vec3 o, vec3 d, float front);
float closes;
vec3 burns;
"""),
("""    themPast = 0.0;
    burns = vec3(0.0);
    vec4 them = themAt(vec3(from, 0.0), normalize(way), front);
    col = mix(col, vec3(0.0), them.a) + (uLamp * 1.3 + uEdge * 0.7) * them.a * exp(-max(themPast, 0.0) / 0.035) * skin + burns;
""","""    closes = 0.0;
    burns = vec3(0.0);
    vec4 them = themAt(vec3(from, 0.0), normalize(way), front);
    col = mix(col, vec3(0.0), them.a) + (uLamp * 1.3 + uEdge * 0.7) * closes * skin + burns;
"""),
])
edit('src/render/shaders/portal.ts',[
("""  if (uThem > 0.5) {
    vec2 size = vec2(textureSize(tThem, 0));
    float past = themPastAt(ivec2(gl_FragCoord.xy), size, front); // (as if there were no skin; where nobody is, as far off as they would be about here)
    vec3 to = o + d * (past < 0.0 ? 0.5 : past) / max(d.z, 0.05);
    vec4 c = uThemTo * vec4(-front * to.x, to.y, -front * to.z, 1.0);
    ivec2 px = clamp(ivec2(floor((c.xy / c.w * 0.5 + 0.5) * size)), ivec2(0), ivec2(size) - 1);
    past = themPastAt(px, size, front);
    them = texelFetch(tThem, px, 0);
    them.a = past >= 0.0 && them.a > 0.5 ? 1.0 : 0.0;
    themPast = max(past, 0.0);
    if (them.a > 0.0) hides = themPast;
  }
""","""  if (uThem > 0.5) {
    vec2 size = vec2(textureSize(tThem, 0));
    float past = themPastAt(ivec2(gl_FragCoord.xy), size, front); // (as if there were no skin; beside them, as far off as they stand: a thing as thin as a cane is bent as what is about it, or it falls between the two)
    vec3 to = o + d * (past < 0.0 ? max(uSoles.z, 0.0) : past) / max(d.z, 0.05);
    vec4 c = uThemTo * vec4(-front * to.x, to.y, -front * to.z, 1.0);
    ivec2 px = clamp(ivec2(floor((c.xy / c.w * 0.5 + 0.5) * size)), ivec2(2), ivec2(size) - 3);
    past = themPastAt(px, size, front);
    if (past >= 0.0) {
      them = vec4(texelFetch(tThem, px, 0).rgb, 1.0);
      hides = past;
      if (past < 0.1) { // a thread of light where they go through: along the edge of what is through, and not all over a back that is flat to it
        float by = 0.0;
        for (int i = 0; i < 4; i++) {
          ivec2 step_ = i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(0, 1) : ivec2(0, -1);
          if (texelFetch(tThemDepth, px + step_, 0).r > 0.99999) by = 1.0;
          else if (texelFetch(tThemDepth, px + 2 * step_, 0).r > 0.99999) by = max(by, 0.4);
        }
        closes = by * smoothstep(0.1, 0.01, past);
      }
    }
  }
"""),
])
edit('src/render/portalViews.ts',[
("""    for (let i = 0; i < PORTAL.burst; i++) mote(v, 2);
    ring(v, 1);
  });
""","""    for (let i = 0; i < PORTAL.burst; i++) mote(v, 2);
  });
"""),
])
