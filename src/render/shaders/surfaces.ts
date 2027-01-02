/**
 * What the dungeons' models are made of when it is not stone (round 79: the brief asked for glass, liquid, reflection and wax, and a mirror was a framed dark
 * panel): the world fragment shader's last word on a face, chosen by a define. Glass is clear until it is seen aslant or catches a lamp, and a pale band
 * crosses it as the eye moves; liquid is lit from within, rippling at its top, with bubbles rising through it; wax takes the lamps through itself in a
 * warm glow at its edges; a mirror is the room drawn again from behind it (render/mirrorView.ts), dimmed, cooled and a little tarnished, and a dark
 * silvered panel where none is drawn; and (2027-01-02) the black glass of the land of globes has an oil's film on it, the same as on Him whose land it is
 * (shaders/globes.ts). Each reads `n`, `toEye`, `streak` (the lamps' sheen), `lamp`, `col` and `alpha` of the world shader's main().
 */

import { WAY } from '../../data/plantWays';
import { GLOBE_OIL } from './globes';

const f = (x: number): string => x.toFixed(4);

export const SURFACE_UNIFORMS = /* glsl */ `
#ifdef SURF_FILM
${GLOBE_OIL}
#endif
#ifdef SURF_MIRROR
uniform sampler2D uMirrorMap; // the room drawn from behind the mirror, and the matrix that takes a world point to it (mirrorMath.ts)
uniform mat4 uMirrorMat;
uniform vec4 uMirrorPlane; // the plane of the mirror that is drawn: the normal toward the room, and its offset
uniform float uMirrorOn;
uniform float uMirrorGain;
#endif
`;

export const SURFACE_APPLY = /* glsl */ `
#ifdef SURF_GLASS
  {
    float fres = pow(1.0 - abs(dot(n, toEye)), 3.0);
    float spec = pow(max(dot(reflect(-toEye, n), uLightDir), 0.0), 40.0);
    float sweep = fract(dot(vWorld, vec3(0.7, 0.9, 0.7)) * 0.9 + dot(toEye, vec3(0.8, 0.0, 0.6)) * 1.3);
    float band = smoothstep(0.0, 0.07, 0.5 - abs(sweep - 0.5)); // a pale band across old glass that moves as the eye does
    col += (streak * 1.8 + uLightColor * spec * 0.9) * (0.4 + fres) + fres * uFogColor * 0.5 + vec3(0.55, 0.62, 0.66) * band * 0.11 * (0.4 + fres);
    alpha = clamp(alpha + 0.5 * fres + 0.55 * spec + 0.5 * length(streak) + 0.05 * band, 0.0, 0.92);
  }
#endif
#ifdef SURF_LIQUID
  {
    float up = smoothstep(0.6, 0.95, n.y); // its surface
    float rip = 0.6 * vnoise(vWorld.xz * 9.0 + vec2(uTime * 0.55, -uTime * 0.4)) + 0.4 * vnoise(vWorld.xz * 17.0 - vec2(uTime * 0.45, -uTime * 0.3));
    float current = 0.7 + 0.5 * vnoise(vec2(vWorld.y * 6.0 - uTime * 0.35, dot(vWorld.xz, vec2(0.7, 0.7)) * 4.0)); // slow turnings within
    float bubble = step(0.965, vnoise(vec2(dot(vWorld.xz, vec2(5.0, 7.0)), vWorld.y * 14.0 - uTime * 1.6))); // and the odd bubble rising
    float fres = pow(1.0 - abs(dot(n, toEye)), 2.5);
    col = col * (1.25 + 0.55 * rip * up) * current + streak * 0.8 * up + bubble * 0.45 * vec3(0.75, 0.9, 0.85) + fres * 0.18 * col;
    alpha = clamp(alpha + 0.3 * fres + 0.35 * up, 0.0, 0.9);
  }
#endif
#ifdef SURF_WAX
  {
    float rim = pow(1.0 - max(dot(n, toEye), 0.0), 1.6);
    vec3 warm = vec3(1.0, 0.8, 0.52);
    col = col * mix(vec3(1.0), warm * 1.15, 0.28) + (lamp * 0.7 + 0.04) * warm * rim * 0.9 + streak * 0.35; // lit through itself, soft at its edges
  }
#endif
#ifdef SURF_FILM
  { // a globe of black glass: dark to look into, its film thick at its edge and running, the sky small at its top, and the moon a point on it
    float c = clamp(dot(n, toEye), 0.0, 1.0);
    float round_ = sqrt(1.0 - c * c); // how far out from its middle a pixel is, as a share of its half breadth, and how much of that one pixel is
    float pixel = min(fwidth(round_), 1.0);
    float off = smoothstep(0.02, 0.09, pixel); // (so far off that its rim is no wider than a pixel or two: it is held that wide, or the globe is a hole in the land)
    round_ = clamp(round_, 0.0, max(1.0 - 0.8 * pixel, 0.0));
    c = sqrt(1.0 - round_ * round_);
    float edge = max(pow(1.0 - c, 1.6), off * smoothstep(1.0 - 2.6 * pixel, 1.0 - pixel, round_));
    vec2 own = vTint.gb / max(vTint.r, 0.001); // (its place in the count, and what its film goes by: outerForms.ts)
    vec3 grown = n * (1.0 + 0.25 * clamp((own.x - 0.8) / 0.6, 0.0, 1.0)); // (the greater it is the more there is on it)
    vec3 film = 0.5 * (globeFilm(grown, c, own.y * 5.0, 1.15, uTime) + globeFilm(grown, c, own.y * 5.0, 1.19, uTime)); // (between two layers, for on so large a one each band's edge is seen)
    film.r = mix(film.r, min(film.r, film.g), smoothstep(0.0, 0.08, film.b - film.r)); // (no violet: that is an anomaly's)
    film = mix(vec3(dot(film, vec3(0.3, 0.55, 0.15))) * vec3(0.9, 1.04, 1.06), film, 0.74);
    film = mix(film, vec3(0.34, 0.41, 0.4), 0.3 + 0.4 * off); // (calm: it is a skin of oil on black glass, and not an agate)
    float d = (fract(uTime * ${f(WAY.counted.count)} + (vWorld.x + vWorld.z) * 0.006) * ${f(WAY.counted.rest)} - (own.x - 0.8) / 0.6) * ${f(WAY.counted.narrow * 0.7)};
    float told = exp(-d * d); // the light that goes from one to the next, as in what grows there (shaders/ways.ts)
    float lightOn = min(dot(lit, vec3(0.33)), 1.2);
    vec3 sky = mix(uFogColor, vec3(0.62, 0.72, 0.74), 0.35) * smoothstep(0.25, 1.0, reflect(-toEye, n).y) * 0.34;
    float point_ = pow(max(dot(reflect(-toEye, n), uLightDir), 0.0), mix(90.0, 16.0, off));
    col = col * 0.55 + film * ((0.20 + 0.26 * told + 1.0 * edge) * (0.46 + 0.9 * lightOn + 0.5 * told)) + vec3(0.30, 0.38, 0.35) * told * c * c * 0.26 + sky * (0.3 + 0.7 * edge) + uLightColor * point_ * 0.85 + streak * 0.5;
    col *= 1.0 - 0.4 * (1.0 - off) * smoothstep(0.42, 0.6, 1.0 - c) * (1.0 - smoothstep(0.6, 0.8, 1.0 - c)); // the dark line inside its rim
    col = mix(col, min(lit, vec3(0.9)) * vec3(0.17, 0.2, 0.19) * (0.4 + 0.6 * smoothstep(-1.0, -0.3, n.y)), 0.6 * (1.0 - edge) * smoothstep(0.05, -0.55, n.y)); // its lower half has the ground in it, darker to where it stands
    col += mix(uFogColor, vec3(0.62, 0.74, 0.76), 0.4) * off * (0.5 * edge * (0.55 + 0.45 * n.y) + 0.3 * smoothstep(0.55, 0.95, reflect(-toEye, n).y)); // the air about it at its rim, and a small sky on its crown
  }
#endif
#ifdef SURF_MIRROR
  {
    vec4 mc = uMirrorMat * vec4(vWorld, 1.0);
    vec2 muv = mc.xy / max(mc.w, 1e-4);
    float shown = uMirrorOn * (1.0 - smoothstep(0.08, 0.16, abs(dot(vWorld, uMirrorPlane.xyz) + uMirrorPlane.w))) * step(0.0, mc.w);
    muv += 0.0025 * vec2(sin(vWorld.y * 21.0 + uTime * 0.6), cos(vWorld.x * 17.0 + vWorld.z * 13.0 - uTime * 0.5)); // the faint swim of old glass
    vec3 seen = texture2D(uMirrorMap, clamp(muv, 0.002, 0.998)).rgb * vec3(0.78, 0.9, 0.9) * uMirrorGain + vec3(0.02, 0.026, 0.03);
    seen *= 0.8 + 0.12 * vnoise(vWorld.xy * 5.0 + vWorld.z * 5.0 + 3.0); // tarnish
    col = mix(col * 0.35, seen, shown) + streak * 1.2;
  }
#endif
`;
