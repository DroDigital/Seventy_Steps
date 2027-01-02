#!/bin/bash
# wait_worn.sh <asset> …: ends when each of these has been dressed since it was called (newer than the marker), or after 40 minutes
S=/tmp/claude-0/s/094454384426/scratchpad; m=$(mktemp $S/work/mark.XXXX); end=$((SECONDS+2400))
[ "$1" = "--since" ] && { touch -d "$2" $m; shift 2; }
for a in "$@"; do until [ $S/worn/$a.s7m -nt $m ] || [ $SECONDS -gt $end ]; do sleep 5; done; [ $S/worn/$a.s7m -nt $m ] && echo "$(date -u +%H:%M) $a: $(tail -n 1 $S/work/logs/$a.log | cut -c1-420)" || echo "$a: not yet"; done; rm -f $m
