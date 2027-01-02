#!/bin/bash
# few.sh <name> <test files…>: one worker at a time, so that it lives beside the helpers
n=$1; shift; S=/tmp/claude-0/s/094454384426/scratchpad; cd ${ROOT:-/home/user/Seventy_Steps}
: > $S/work/logs/few_$n.log
for f in "$@"; do npx vitest run --maxWorkers=1 $f > $S/work/logs/one_$n.log 2>&1; r=$?; echo "$f exit $r $(grep -E '^ +Tests ' $S/work/logs/one_$n.log)" >> $S/work/logs/few_$n.log; [ $r -ne 0 ] && grep -E "FAIL|Error:|✗|×" $S/work/logs/one_$n.log | head -20 >> $S/work/logs/few_$n.log; done; cat $S/work/logs/few_$n.log
