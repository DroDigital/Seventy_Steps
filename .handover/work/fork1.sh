#!/bin/bash
# fork1.sh <id>...: wear.py over my bodies one after another, bare -> worn; the last lines to fork1.log
S=/tmp/claude-0/s/094454384426/scratchpad
cd /home/user/Seventy_Steps/tools/creatures
for i in "$@"; do python3 -I wear.py $i --from $S/bare --out $S/worn > $S/work/fork1_$i.log 2>&1; grep -v Warning $S/work/fork1_$i.log | tail -3 | tr '\n' ' ' | cut -c1-560 >> $S/work/fork1.log; echo >> $S/work/fork1.log; done
echo "done $*" >> $S/work/fork1.log
