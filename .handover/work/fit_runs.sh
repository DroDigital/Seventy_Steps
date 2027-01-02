#!/bin/bash
# fit_runs.sh <log>: reads lines "tag|args" from stdin, two at a time
export S=/tmp/claude-0/s/094454384426/scratchpad; export WEAR_TOOLS=$S/fit/tools/creatures; cd /tmp
one() { IFS='|' read -r tag args <<< "$1"; timeout 1500 nice -n 6 python3 -I $S/work/fit_try.py $args 2>&1 | grep -v '^set' | tail -n 4 | cut -c1-640 | sed "s/^/[$tag] /" >> "$2"; }
export -f one
xargs -d '\n' -P 1 -I{} bash -c 'one "$1" "$2"' _ {} "$1"
echo "done $(date -u +%H:%M:%S)" >> "$1"
