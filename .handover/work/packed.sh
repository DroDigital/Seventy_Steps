#!/bin/bash
# packed.sh: builds the game and starts it in the real desktop shell (Electron, no graphics card), looks at the bestiary's cards there
S=/tmp/claude-0/s/094454384426/scratchpad
cd /home/user/check_copy
[ -d node_modules/electron/dist ] || cp -r /home/user/Seventy_Steps/node_modules/electron/dist node_modules/electron/dist
[ -f node_modules/electron/path.txt ] || cp /home/user/Seventy_Steps/node_modules/electron/path.txt node_modules/electron/path.txt
NODE_OPTIONS=--max-old-space-size=3000 npx vite build > $S/work/logs/packed_build.log 2>&1 || { echo "build failed"; tail -n 20 $S/work/logs/packed_build.log; exit 1; }
du -sh dist
xvfb-run -a node $S/work/packed.mjs
