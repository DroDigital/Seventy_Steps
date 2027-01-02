#!/bin/bash
cd /tmp
/tmp/claude-0/s/094454384426/scratchpad/work/dslot.sh nice python3 -I /tmp/claude-0/s/094454384426/scratchpad/work/rc.py /tmp/claude-0/s/094454384426/scratchpad/work/rc elder_thing --clips elder_pipe || { echo RECLIP FAILED; exit 1; }
cp /tmp/claude-0/s/094454384426/scratchpad/work/rc/elder_thing.s7m /tmp/claude-0/s/094454384426/scratchpad/bare/elder_thing.s7m
/tmp/claude-0/s/094454384426/scratchpad/work/dslot.sh nice -n 2 python3 -I /tmp/claude-0/s/094454384426/scratchpad/work/wear_quick.py elder_thing --from /tmp/claude-0/s/094454384426/scratchpad/bare --out /tmp/claude-0/s/094454384426/scratchpad/worn || { echo DRESS FAILED; exit 1; }
sed "s|/home/user/Seventy_Steps/public/creatures/models/|/tmp/claude-0/s/094454384426/scratchpad/worn/|" /tmp/claude-0/s/094454384426/scratchpad/work/clipcheck/out2.mjs > /tmp/claude-0/s/094454384426/scratchpad/work/clipcheck/out3.mjs
node /tmp/claude-0/s/094454384426/scratchpad/work/clipcheck/out3.mjs | grep "straight"
until cmp -s /tmp/claude-0/s/094454384426/scratchpad/worn/elder_thing.s7m /home/user/Seventy_Steps/public/creatures/models/elder_thing.s7m; do sleep 3; done
cd /home/user/Seventy_Steps && node tools/creatures/hurt_bake.mjs elder_thing | tail -1
echo ALL DONE
