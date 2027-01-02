S=/tmp/claude-0/s/642189531854/scratchpad
bash $S/outer/ways.sh "turning|k=100,2376,0:4:2.2:8:60|--frames 6 --gap 700 --walk 2.2" "stilled|k=100,2376,0:4:2.2:8:60|--frames 3 --gap 300"
cd /home/user/Seventy_Steps; export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs
timeout 900 node tools/plant_studio.mjs $S/outer/p/c.png --url http://127.0.0.1:5175 --near 1 --cols 2 --width 720 --phase 0.35 "lattice=4864,3730,0:0.5:1.7:10:50/stands=prism_foot" > $S/outer/p/c.log 2>&1
