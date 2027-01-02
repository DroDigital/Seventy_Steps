#!/bin/bash
# packed2.sh: the built game in the desktop shell once more, until the veil has lifted
S=/tmp/claude-0/s/094454384426/scratchpad
cd /home/user/check_copy && xvfb-run -a node $S/work/packed2.mjs > $S/runtime/packed2.log 2>&1
echo "$(date -u +%H:%M) packed2 $(tail -n 1 $S/runtime/packed2.log | cut -c1-100)" >> $S/runtime/done.log
