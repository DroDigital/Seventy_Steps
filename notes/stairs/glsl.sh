#!/bin/bash
# glsl.sh: the stairs' own shaders compiled by themselves, in a second
S=/tmp/claude-0/s/642189531854/scratchpad; cd /home/user/Seventy_Steps
npx esbuild $S/stairs/glsl/entry.ts --bundle --format=esm --platform=node --outfile=$S/stairs/glsl/b.mjs --log-level=error --define:__DEMO__=false
node -e '
import("'$S'/stairs/glsl/b.mjs").then((m)=>{const fs=require("fs");for(const k in m){const v=k.endsWith("VERT");
const head="#version 300 es\n"+(v?"#define attribute in\n#define varying out\nuniform mat4 modelMatrix,modelViewMatrix,projectionMatrix,viewMatrix;uniform vec3 cameraPosition;\nin vec3 position,normal;in vec2 uv;in mat4 instanceMatrix;\n":"#define varying in\n#define texture2D texture\nprecision highp float;precision highp int;precision highp sampler2D;out highp vec4 fc;\n#define gl_FragColor fc\nuniform mat4 viewMatrix;uniform vec3 cameraPosition;\n");
fs.writeFileSync("'$S'/stairs/glsl/"+k+(v?".vert":".frag"),head+m[k]);}})'
for f in $S/stairs/glsl/*.vert $S/stairs/glsl/*.frag; do LD_LIBRARY_PATH=$S/sky/glslang/x/usr/lib/x86_64-linux-gnu $S/sky/glslang/x/usr/bin/glslang $f 2>&1 | grep -E "ERROR: 0" | sed "s|^|$(basename $f) |" | head -6; done
