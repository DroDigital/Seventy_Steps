/**
 * What blows have left on the investigator's clothes (docs/IMPACT.md §4; `FIGURE_WOUNDS` in shaders/world.ts; render/struckWounds.ts lays them): rents side by side where an edge went through,
 * with frayed lips, dark inside, the blood come through the cloth about them and run down it; or, from a crushing blow, dirt ground in and, on his face, a dull bruise. Each is told by where it
 * is on him at rest (vBind), so it goes with his body. Needs, before it: vnoise, hash12, PAGE_GRAIN, `tex`, `sheen`, uv.
 */

import { STRUCK_WOUNDS as W } from '../../data/struckWounds';

const f = (n: number): string => n.toFixed(4);
const v3 = (c: readonly number[]): string => `vec3(${c.map(f).join(', ')})`;

export const FIGURE_WOUNDS_HEAD = /* glsl */ `
#ifdef FIGURE_WOUNDS
uniform highp sampler2D uWounds; // a row each: the place and half its length; the way it runs, and what it is (1..3 rents, 4 crushed) with how far its blood has come (its fraction); the way his skin looks there, and how fresh it is
uniform int uWoundCount;
#endif
`;

export const FIGURE_WOUNDS_FRAG = /* glsl */ `
#ifdef FIGURE_WOUNDS
  if (uWoundCount > 0) {
    vec2 page = PAGE_GRAIN; // (the cells of his page, whatever picture he wears: shaders/world.ts)
    float thread = hash12(floor(uv * page) * 0.61 + 7.3);
    float ragged = vnoise(vBind.xy * 31.0 + vBind.z * 23.0);
    float broad = vnoise(vBind.xy * 13.0 + vBind.z * 11.0 + 4.7);
    float bare = smoothstep(${f(W.bare.from - 0.01)}, ${f(W.bare.from + 0.01)}, vBind.y) * smoothstep(${f(W.bare.to + 0.01)}, ${f(W.bare.to - 0.01)}, vBind.y) * step(${f(W.bare.ahead)}, vBind.z);
    for (int i = 0; i < ${W.most}; i++) {
      if (i >= uWoundCount) break;
      vec4 at = texelFetch(uWounds, ivec2(0, i), 0);
      vec3 r = vBind - at.xyz;
      if (dot(r, r) > 20.0 * at.w * at.w) continue;
      vec4 along = texelFetch(uWounds, ivec2(1, i), 0);
      vec4 looks = texelFetch(uWounds, ivec2(2, i), 0);
      float through = dot(r, looks.xyz);
      if (through < -1.3 * at.w || through > ${f(W.through)}) continue; // (not on the far side of a limb, nor on his hat's brim before his face)
      float kind = floor(along.w);
      float soak = fract(along.w) * ${f(W.soak.far[1] / 0.96)};
      vec3 blood = mix(${v3(W.blood.dry)}, ${v3(W.blood.fresh)}, looks.w);
      vec3 q = r - looks.xyz * (through * 0.75); // (through what he wears: his coat and what is under it)
      q.y = q.y < 0.0 ? q.y / (1.0 + ${f(W.soak.run)} * soak * (0.55 + 0.9 * broad) * (1.0 + 1.6 * bare)) : q.y * 1.2; // it runs down, in tongues, and faster over skin than through wool
      q.xz *= 1.0 + 0.7 * bare;
      float out1 = length(q) / at.w + (ragged - 0.5) * 0.6 + (thread - 0.5) * 0.1;
      float stain = soak > 0.0 ? 1.0 - smoothstep(soak * 0.72, soak, out1) : 0.0;
      if (kind > 3.5) { // crushed: dirt, or a bruise; the blood only of a hard one
        float k = 1.0 - smoothstep(0.55, 1.25, length(r - looks.xyz * (through * 0.75)) / (at.w * ${f(W.broad)}) + (broad - 0.5) * 0.9 + (thread - 0.5) * 0.3);
        float light = dot(tex, vec3(0.2126, 0.7152, 0.0722));
        vec3 dirt = mix(tex * 0.55, ${v3(W.dirt)} * (0.45 + 1.1 * light), 0.35 + 0.5 * thread);
        tex = mix(tex, mix(dirt, tex * ${v3(W.bruise)}, bare), k * 0.85 * min(1.0, looks.w * 6.0 + step(0.001, looks.w)));
        tex = mix(tex, blood * (0.8 + 0.5 * thread), stain * mix(0.6, 0.25, bare));
      } else {
        vec3 beside = normalize(cross(looks.xyz, along.xyz));
        float to = dot(r, beside) / at.w;
        float mid = (kind - 1.0) * 0.5;
        float line = clamp(floor(to / ${f(W.gap)} + mid + 0.5), 0.0, kind - 1.0);
        float x = abs(to - (line - mid) * ${f(W.gap)} + (ragged - 0.5) * 0.13);
        float t = dot(r, along.xyz) / (at.w * (1.0 - 0.16 * abs(line - mid)));
        float lens = max(0.0, 1.0 - t * t);
        float open = ${f(W.open)} * lens * (0.6 + 0.8 * ragged);
        float gash = open > 0.0 ? 1.0 - smoothstep(open * 0.6, open + 0.03, x) : 0.0;
        float lip = open > 0.0 ? (1.0 - smoothstep(open, open + 0.13, x + (thread - 0.5) * 0.1)) : 0.0;
        vec3 wet = blood * (0.75 + 0.5 * thread);
        tex = mix(tex, mix(wet, tex * wet * 3.2, 0.45), stain * 0.92);
        tex = mix(tex, mix(tex * 1.35 + 0.06, tex * 0.7, bare), lip * 0.55 * (1.0 - 0.5 * stain)); // the threads of it, paler than the cloth
        tex = mix(tex, mix(blood * 0.5, blood * 1.2, bare), gash * mix(0.94, 0.8, bare));
      }
#ifdef FIGURE_LIT
      sheen.x = mix(sheen.x, 0.42 * looks.w, stain * 0.8); // wet as it is new
#endif
    }
  }
#endif
`;
