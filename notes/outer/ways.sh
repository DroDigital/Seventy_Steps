S=/tmp/claude-0/s/642189531854/scratchpad; cd /home/user/Seventy_Steps
export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs
for w in "$@"; do IFS='|' read way view extra <<< "$w"; timeout 900 node tools/plant_studio.mjs $S/outer/p/way_$way.png --url http://127.0.0.1:5175 --near 1 --cols 3 --width 640 --phase 0.3 --way $way $extra "$view" > $S/outer/p/way_$way.log 2>&1; done
