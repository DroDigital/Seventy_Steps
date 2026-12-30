import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:120])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
sub('src/render/shaders/passage.ts', [
("""flat out vec4 vInk;    // how bright; how old (0..1); its own colour's share; its hash
flat out vec3 vOwn;
""","""flat out vec4 vInk;    // how bright; how old (0..1); its own colour's share; its hash
flat out vec3 vOwn;
flat out float vInto;  // how far it has flown into the light it goes to (0..1)
"""),
("""  vInk = vec4(0.0);
  vOwn = vec3(0.0);
""","""  vInk = vec4(0.0);
  vOwn = vec3(0.0);
  vInto = 0.0;
"""),
("""  vOwn = c;
}
`;""","""  vOwn = c;
  vInto = smoothstep(0.62, 0.14, length(head - uEye) / uSize.y) * smoothstep(0.0, 0.09, a);
}
`;"""),
("""flat in vec4 vInk;
flat in vec3 vOwn;
""","""flat in vec4 vInk;
flat in vec3 vOwn;
flat in float vInto;
"""),
("""  if (uLight.r + uLight.g + uLight.b > 0.0) lit = mix(lit, uLight * (0.42 + shine * 1.15), 0.8); // (it flies through the light of a gate, and is never darker than that)
  if (vInk.w > 0.985 && vInk.y < 0.6) lit = vec3(0.91, 0.84, 0.98);
  gl_FragColor = vec4(mix(lit, vOwn, vInk.z * 0.6), 1.0);""","""  float into = uLight.r + uLight.g + uLight.b > 0.0 ? vInto : 0.0;
  if (uLight.r + uLight.g + uLight.b > 0.0) lit = mix(mix(lit, uLight * (0.42 + shine * 1.15), 0.8), 0.35 * uLight + 0.65, into); // (it flies through the light of a gate, is never darker than that, and is lost in it at the last)
  if (vInk.w > 0.985 && vInk.y < 0.6) lit = vec3(0.91, 0.84, 0.98);
  gl_FragColor = vec4(mix(lit, vOwn, vInk.z * 0.6 * (1.0 - into)), 1.0);"""),
])
