#!/bin/bash
# kt.sh <file.ts>: bundles a scratch script that imports the kit as 'kit/...' and runs it
S=/tmp/claude-0/s/191717298338/scratchpad
cd $S/wt/kit && npx esbuild "$1" --bundle --platform=node --format=esm --log-level=error --alias:kit=$S/wt/kit/src/render/chambers/kit --alias:three=$S/wt/kit/node_modules/three --outfile=$S/kitwork/t/out.mjs && node $S/kitwork/t/out.mjs
