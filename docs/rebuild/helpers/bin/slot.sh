#!/bin/bash
# slot.sh <kind> <command ...>: runs the command when one of the few places of its kind is free, and gives the place back when it ends.
#   kinds: browser (2 places: anything that opens Chromium), heavy (2 places: vitest over several files, tsc, a bake), blender (1 place)
# The machine has 4 cores: more at once makes every one of them slower than waiting does. The lock is held by the command and all it started, and falls when the last of them ends.
S=/tmp/claude-0/s/191717298338/scratchpad
kind=$1; shift
case "$kind" in browser) n=2;; heavy) n=2;; blender) n=1;; *) echo "slot.sh: browser, heavy or blender?" >&2; exit 2;; esac
[ $# -gt 0 ] || { echo "slot.sh $kind <command ...>" >&2; exit 2; }
began=$(date +%s)
while :; do
  for i in $(seq 1 $n); do
    exec 9>"$S/slots/$kind.$i"
    if flock -n 9; then
      waited=$(( $(date +%s) - began )); [ $waited -gt 5 ] && echo "slot.sh: waited $waited s for a $kind" >&2
      "$@" # it holds the lock too: a browser left over by a killed run still counts as one
      code=$?
      exec 9>&-
      exit $code
    fi
    exec 9>&-
  done
  sleep 1
done
