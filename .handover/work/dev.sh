#!/bin/bash
# dev.sh: (re)starts my own dev server on 5173, so no module of the page stands twice after an edit
S=/tmp/claude-0/s/094454384426/scratchpad
if [ -f $S/dev.pid ]; then kill $(cat $S/dev.pid) 2>/dev/null; sleep 1; fi
cd /home/user/Seventy_Steps
nohup node node_modules/vite/bin/vite.js --port 5173 --strictPort > $S/dev.log 2>&1 &
echo $! > $S/dev.pid
for i in $(seq 40); do curl -s -o /dev/null http://localhost:5173/ && break; sleep 0.5; done
tail -3 $S/dev.log
