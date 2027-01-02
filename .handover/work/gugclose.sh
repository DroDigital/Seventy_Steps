export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs
cd /home/user/Seventy_Steps
for s in 90 40 150; do node tools/impact_shots.mjs /tmp/claude-0/s/094454384426/scratchpad/runtime/gug_close_$1/s$s --url http://127.0.0.1:$2 --frames 0,8 --cols 2 --bright 0 --resolution 3 --crop 0,0,1,1 --side $s him:gug:gug_talons:0; done
