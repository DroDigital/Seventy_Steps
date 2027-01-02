#!/bin/bash
# update_test.sh [sed on fxTuning.ts]: once no browser looks at 5177, the test copy is brought to the branch's newest commit and its server started anew
S=/tmp/claude-0/s/094454384426/scratchpad; T=/home/user/test_copy
while ps -eo cmd | grep "^node .*5177" | grep -qv "vite.js"; do sleep 3; done
kill $(cat $S/dev_new.pid) 2>/dev/null; sleep 1
h=$(git -C /home/user/Seventy_Steps rev-parse HEAD)
cd $T && git clean -fdq public src tools tests && git checkout -q --force --detach $h && git status --short | head -3
[ -n "$1" ] && sed -i "$1" src/data/fxTuning.ts && git diff --stat
(setsid nohup node node_modules/vite/bin/vite.js --port 5177 --strictPort > $S/work/logs/dev_new.log 2>&1 & echo $! > $S/dev_new.pid)
for i in $(seq 40); do curl -s -o /dev/null http://127.0.0.1:5177/ && break; sleep 1; done
echo "$(date -u +%H:%M) test copy at ${h:0:8}" >> $S/runtime/done.log
