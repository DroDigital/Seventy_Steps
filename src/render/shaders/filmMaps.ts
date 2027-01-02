/** The maps of a film's shadows as its passes read them (render/film/filmMaps.ts draws them): the three lamps that throw any, and the sun, which has two. Depths, to be read as they are. Pure GLSL. */

export const FILM_MAPS_GLSL = /* glsl */ `
uniform sampler2D uLampMap[3]; // what each of the three lamps sees, and how it is looked through...
uniform mat4 uLampView[3];
uniform mat4 uLampProj[3];
uniform vec4 uLampInfo[3]; // ...near, far, a point, and what it is (0: no lamp; 1: a lamp; 2: a beam, and there is no light of it beside its map)
uniform vec3 uLampBroad; // how broad each is, metres: so soft are the edges of its shadows
uniform vec3 uHood[3]; // the shade over each: the cosines its light ends between, and what comes through (render/film/filmLight.ts, lampHoods)
uniform sampler2D uSunMap; // the sun's two: what is looked at, and the whole of the room...
uniform sampler2D uSunFarMap;
uniform mat4 uSunMat;
uniform mat4 uSunFarMat;
uniform vec3 uSunSet; // ...whether there is a sun, how far a depth is held from its own shadow, and metres off the face
uniform vec3 uSunFarSet;

float lampMetres(int k, vec2 uv) {
  float d = k == 0 ? textureLod(uLampMap[0], uv, 0.0).r : k == 1 ? textureLod(uLampMap[1], uv, 0.0).r : textureLod(uLampMap[2], uv, 0.0).r;
  vec2 nf = uLampInfo[k].xy;
  return nf.x * nf.y / (nf.y - d * (nf.y - nf.x));
}

// How far within one of the sun's maps a place is: 1 well in it, 0 outside.
float inMap(vec3 c, float from) {
  if (c.z <= 0.0 || c.z >= 1.0) return 0.0;
  vec2 e = abs(c.xy * 2.0 - 1.0);
  return 1.0 - smoothstep(from, 0.98, max(e.x, e.y));
}
`;
