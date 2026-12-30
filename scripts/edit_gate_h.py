import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:200])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
D='/home/user/Seventy_Steps/src/render/deep/'
sub(D+'pane.ts', [
("""  vec2 q = p - vec2(0.0, ${GATE_MIDDLE.toFixed(3)});
  float far = length(q * vec2(1.0, 0.82)), round_ = atan(q.y, q.x);
  float shaft = pow(0.5 + 0.5 * sin(round_ * 11.0 - uTime * 0.35) * sin(round_ * 7.0 + uTime * 0.27 + 1.0), 2.0);
  float metre = 1.0 / (length(rays[0]) * deep); // how large one is there (pixels)
  o.r = (1.0 + 0.9 * min(uFlare, 1.0)) * (0.34 * exp(-far / 2.5) * (0.35 + 0.9 * shaft) + 0.06 * exp(-far / 7.4)) + kindled * 0.34 * exp(min(d + lick, 0.0) * metre / 4.5);
}`;
""","""  // What it throws into the water lies close about the opening, uneven and never still: no star, and nothing that is brighter than what is seen in it.
  vec2 way = normalize(p - vec2(0.0, ${GATE_MIDDLE.toFixed(3)}));
  float off = max(-(d + lick), 0.0), metre = 1.0 / (length(rays[0]) * deep); // how large one is there (pixels)
  float uneven = 0.45 + 1.1 * mix(vnoise(way * 2.1 + vec2(uTime * 0.09, 3.0 - uTime * 0.05)), vnoise(way * 5.3 + off * 0.35 - vec2(uTime * 0.13, uTime * 0.07)), 0.4);
  float wide = mix(0.35, 1.0, smoothstep(0.3, 3.5, abs(stands.z))); // (close by it, what lies beside the opening is beside us)
  o.r = uneven * wide * (1.0 + 0.5 * min(uFlare, 1.0)) * (0.26 * exp(-off / 0.5) + 0.15 * exp(-off / 2.1)) + kindled * 0.34 * exp(-off * metre / 4.5);
}`;
"""),
])
sub(D+'water.ts', [
("""  if(gate.a>.5) ground=mix(ground,gate.rgb*255.,door); else if(door>0.) c+=burn(tint.rgb,floor(door*gate.r*gain*26.+d)/26.);
""","""  if(gate.a>.5) ground=mix(ground,gate.rgb*255.,door);
  else if(door>0.) c=mix(c,burn(tint.rgb,min(1.,v*1.7)),min(1.,door*gate.r*3.)*(1.-l.b))+burn(tint.rgb,floor(door*gate.r*gain*26.+d)/26.);   // (the snow about it is seen in its light)
"""),
])
